import type {Project} from './core';
import {projectName, withProjectId, ProjectConflict} from './catalog';

function open():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('motion-studio',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('projects');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}

let pending:Promise<unknown>=Promise.resolve();
function transaction<T>(work:(store:IDBObjectStore,done:(v:T)=>void,fail:(error:unknown)=>void)=>void):Promise<T>{
  const task=pending.catch(()=>{}).then(async()=>{
    const db=await open();
    try{
      return await new Promise<T>((resolve,reject)=>{
        let value:T;
        const tx=db.transaction('projects','readwrite');
        tx.oncomplete=()=>resolve(value);
        tx.onerror=()=>reject(tx.error);
        tx.onabort=()=>reject(tx.error);
        const fail=(error:unknown)=>{reject(error);tx.abort();};
        try{work(tx.objectStore('projects'),v=>{value=v;},fail);}
        catch(error){fail(error);}
      });
    }finally{db.close();}
  });
  pending=task;
  return task;
}

function catalog(store:IDBObjectStore,done:(items:Project[])=>void){
  const req=store.getAll();
  req.onsuccess=()=>{
    const projects=new Map<string,Project>();
    for(const raw of req.result as Project[]){
      const p=withProjectId(raw);
      if(!raw.id){store.put(p,'current');store.put(p,'tracking:'+p.id);}
      projects.set(p.id,p);
    }
    done([...projects.values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)));
  };
}
export function listProjects():Promise<Project[]>{return transaction((store,done)=>catalog(store,done));}

// A legacy library can have just the current slot. Never use a different project's current slot.
function readById(store:IDBObjectStore,id:string,done:(project:Project|undefined)=>void){
  const req=store.get('tracking:'+id);
  req.onsuccess=()=>{
    if(req.result){done(req.result);return;}
    const current=store.get('current');
    current.onsuccess=()=>done(current.result?.id===id?current.result:undefined);
  };
}

export function getProject(id:string):Promise<Project|undefined>{
  return transaction((store,done)=>readById(store,id,done));
}

// Check and write in the same IndexedDB transaction, including when two tabs save together.
function writeProject(id:string,edit:(current:Project|undefined)=>Project):Promise<Project>{
  return transaction((store,done,fail)=>readById(store,id,current=>{
    try{
      const project=edit(current);
      const previous=current && Date.parse(current.updatedAt);
      // Two edits within the same millisecond must have distinct revisions.
      const time=previous!==undefined && Number.isFinite(previous)?Math.max(Date.now(),previous+1):Date.now();
      const saved={...project,updatedAt:new Date(time).toISOString()};
      store.put(saved,'tracking:'+id);
      store.put(saved,'current');
      done(saved);
    }catch(error){fail(error);}
  }));
}

export function saveProject(project:Project,expected:Project|null):Promise<Project>{
  const p=withProjectId(project);
  return writeProject(p.id,current=>{
    if(expected ? !current || expected.id!==p.id || current.updatedAt!==expected.updatedAt : current)
      throw new ProjectConflict();
    return p;
  });
}

export function renameProject(id:string,name:string):Promise<Project>{
  return writeProject(id,current=>{
    if(!current)throw new Error('项目不存在。');
    return {...current,name:projectName(name)};
  });
}

export function deleteProject(id?:string):Promise<void>{
  return transaction((store,done)=>catalog(store,items=>{
    const current=store.get('current');
    current.onsuccess=()=>{
      const target=id??current.result?.id;
      if(target){
        store.delete('tracking:'+target);
        if(current.result?.id===target){
          const next=items.find(p=>p.id!==target);
          if(next)store.put(next,'current');else store.delete('current');
        }
      }
      done();
    };
  }));
}
export async function loadProject():Promise<Project|undefined>{const projects=await listProjects();return projects[0];}
