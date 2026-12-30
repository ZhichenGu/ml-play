export function withProjectId<T extends object>(project:T&{id?:string}):T&{id:string}{return {...project,id:project.id??crypto.randomUUID()};}
export function upsertProject<T extends {id?:string}>(items:T[],value:T):T[]{if(!value.id)throw new Error('项目缺少标识。');return [value,...items.filter(p=>p.id!==value.id)];}
export function projectName(name:string){const value=name.trim();if(!value||value.length>80)throw new Error('项目名称需为 1–80 个字符。');return value;}

export function withoutProjects<T extends {id?:string}>(items:T[],id:string|readonly string[]|undefined){
  const ids=new Set(typeof id==='string'?[id]:id??[items[0]?.id]);
  return items.filter(item=>!ids.has(item.id));
}

export class ProjectConflict extends Error {
  constructor(){super('项目已在其他页面修改或删除。请先导出当前修改，再重新打开项目。');}
}

// Audio and vision libraries are each stored as one localStorage value. Lock the whole
// read/compare/write, including changes to different projects in the same library.
export async function withLibraryLock<T>(library:'audio'|'vision',change:()=>T):Promise<T>{
  if(typeof navigator!=='undefined' && navigator.locks)
    return navigator.locks.request('platform:'+library,()=>change());
  return change();
}

// Both snapshots have already passed the same project cleaner. Keep the on-disk format intact.
export function checkStoredProject<T extends {id?:string}>(items:T[],id:string,expected:T|null){
  const current=items.find(item=>item.id===id);
  if(expected ? !current || JSON.stringify(current)!==JSON.stringify(expected) : current)
    throw new ProjectConflict();
}
