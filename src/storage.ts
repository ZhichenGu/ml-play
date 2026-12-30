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
        tx.onabort=()=>reject(tx.error??new Error('项目列表读取失败。'));
        const fail=(error:unknown)=>{reject(error);tx.abort();};
        try{work(tx.objectStore('projects'),v=>{value=v;},fail);}
        catch(error){fail(error);}
      });
    }finally{db.close();}
  });
  pending=task;
  return task;
}

// Check the fields read by the library before migrating or rendering a record.
// Legacy current slots may have no ID. Named records must match their actual key.
export function readableEntry(key:IDBValidKey,p:Project|null|undefined){
  return !!p && (p.id===undefined ? key==='current' :
    typeof p.id==='string' && !!p.id && (key==='current'||key==='tracking:'+p.id))
    && typeof p.name==='string' && typeof p.updatedAt==='string'
    && ['hand','face','pose'].includes(p.mode)
    && (p.learning===undefined||['dynamic','pose','continuous','region','relation','coordinates'].includes(p.learning))
    && Array.isArray(p.actions) && p.actions.every(a=>typeof a?.name==='string'&&typeof a.id==='string'&&Array.isArray(a.samples));
}

function catalog(store:IDBObjectStore,done:(items:Project[],current?:string)=>void){
  // Issued together in one transaction, both requests enumerate the same key order.
  const keys=store.getAllKeys();
  const req=store.getAll();
  req.onsuccess=()=>{
    const projects=new Map<string,Project>();
    let current:string|undefined;
    for(const [i,raw] of (req.result as Project[]).entries()){
      if(!readableEntry(keys.result[i],raw)){store.transaction.abort();return;}
      const p=withProjectId(raw);
      if(keys.result[i]==='current'){
        current=p.id;
        // Some older libraries have an ID but only the current slot. Copy it
        // before a new project replaces current. Never overwrite the named copy.
        if(!raw.id)store.put(p,'current');
        if(!keys.result.includes('tracking:'+p.id))store.put(p,'tracking:'+p.id);
      }
      projects.set(p.id,p);
    }
    done([...projects.values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),current);
  };
}
export function listProjects():Promise<Project[]>{return transaction((store,done)=>catalog(store,done));}

// A legacy library can have just the current slot. Never use a different project's current slot.
function readById(store:IDBObjectStore,id:string,done:(project:Project|undefined)=>void){
  const req=store.get('tracking:'+id);
  req.onsuccess=()=>{
    if(req.result!==undefined){
      if(!readableEntry('tracking:'+id,req.result)){store.transaction.abort();return;}
      done(req.result);return;
    }
    const current=store.get('current');
    current.onsuccess=()=>{
      const previous=current.result;
      if(previous===undefined){done(undefined);return;}
      if(!readableEntry('current',previous)){store.transaction.abort();return;}
      if(previous.id===id){done(previous);return;}
      // A first save can arrive before a successful list/migration. Preserve the
      // only copy, even if a different record caused the list transaction to abort.
      const legacy=withProjectId(previous);
      const key='tracking:'+legacy.id;
      const named=store.getKey(key);
      named.onsuccess=()=>{
        if(named.result===undefined)store.put(legacy,key);
        if(!previous.id)store.put(legacy,'current');
        done(undefined);
      };
    };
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

export function deleteProject(id?:string|readonly string[]):Promise<void>{
  return transaction((store,done)=>catalog(store,(items,current)=>{
    const targets=new Set(typeof id==='string'?[id]:id??[current]);
    for(const target of targets)if(target)store.delete('tracking:'+target);
    // Another window may have added a project while the dialog was open.
    if(current&&targets.has(current)){
      const next=items.find(p=>!targets.has(p.id));
      if(next)store.put(next,'current');else store.delete('current');
    }
    done();
  }));
}
export async function loadProject():Promise<Project|undefined>{const projects=await listProjects();return projects[0];}
