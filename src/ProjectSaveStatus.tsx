import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AlertCircle, Check} from 'lucide-react';
import {t} from './i18n';
import {ProjectConflict} from './catalog';

type SaveStatus = {saving:boolean; error:string; retryable:boolean};
const saved:SaveStatus={saving:false,error:'',retryable:false};
export type SaveGuard=React.MutableRefObject<null|(()=>Promise<boolean>)>;
type Session<T>={committed:T|null; queued:T|null; attempt:number; pending:Promise<SaveStatus>};

export function outputDraftError(p:{yes:string;no:string;task?:string}) {
  if(!p.yes.trim()&&p.task==='volume')return '请填写数值消息，例如 {value}。';
  if(!p.yes.trim())return '请填写匹配成功时的发送内容。';
  if(!p.no.trim())return '请填写 NO 时的发送内容。';
  return '';
}

export function draftError(p:{yes:string;no:string;target?:string;label?:string;task?:string}) {
  if(p.target!==undefined&&!p.target.trim())return '请填写触发词或声音标签后再保存。';
  if(p.label!==undefined&&!p.label.trim())return '请填写目标标签或画面条件后再保存。';
  return outputDraftError(p);
}

export function useProjectAutosave<T>(project:T|null,existing:boolean,guard:SaveGuard|undefined,
  persist:(project:T,expected:T|null)=>Promise<T>,invalid='') {
  const session=useRef<Session<T>|null>(null);
  const [status,setStatus]=useState(saved);
  const [attempt,retry]=useState(0);
  const persistRef=useRef(persist);
  useLayoutEffect(()=>{persistRef.current=persist;});

  useLayoutEffect(()=>{
    if(!project){session.current=null;setStatus(saved);return;}
    // An existing project has just been read from storage. Opening it is not an edit.
    const current=session.current??={committed:existing?project:null,queued:existing?project:null,attempt,pending:Promise.resolve(saved)};
    let active=true;
    if(current.queued!==project||current.attempt!==attempt){
      current.queued=project;
      current.attempt=attempt;
      const write=persistRef.current;
      setStatus(invalid?{...saved,error:invalid}:{...saved,saving:true});
      current.pending=current.pending.then(async()=>{
        if(invalid)return {...saved,error:invalid};
        try{
          // Only advance the baseline on a successful commit. A failed save must not
          // let the next edit overwrite a newer record from another tab.
          current.committed=await write(project,current.committed);
          return saved;
        }catch(error){
          if(error instanceof ProjectConflict)return {...saved,error:error.message};
          return {...saved,error:'本地保存失败，请导出项目',retryable:true};
        }
      });
    }
    void current.pending.then(result=>{if(active)setStatus(result);});
    const flush=async()=>{
      let task;
      do{task=current.pending;await task;}while(task!==current.pending);
      return !(await task).error;
    };
    if(guard)guard.current=flush;
    return ()=>{active=false;if(guard?.current===flush)guard.current=null;};
  },[project,existing,guard,attempt,invalid]);

  const unsaved=status.saving||!!status.error;
  useEffect(()=>{
    if(!unsaved)return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true;};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[unsaved]);
  return {...status,retry:()=>retry(n=>n+1)};
}

export function ProjectSaveStatus({status,mobile=false}:{status:SaveStatus;mobile?:boolean}) {
  if(status.error)return null;
  return <span className={mobile?'mobile-save-state':'save-state'} role="status">
    {!status.saving&&!mobile&&<Check size={13} aria-hidden="true"/>}
    {t(status.saving?'保存中…':mobile?'本地已保存':'已保存在此浏览器')}
  </span>;
}

export function ProjectSaveIssue({status,exportDraft}:{status:SaveStatus&{retry:()=>void};exportDraft?:()=>void}) {
  if(!status.error)return null;
  return <div className="project-save-issue" role="alert">
    <AlertCircle size={18} aria-hidden="true"/>
    <span>{t(status.error)}</span>
    {status.retryable&&<button type="button" className="secondary small" onClick={status.retry}>{t('重试保存')}</button>}
    {exportDraft&&<button type="button" className="secondary small compact-export" onClick={exportDraft}>{t('导出项目')}</button>}
  </div>;
}

export function LeaveProjectDialog({onCancel,onDiscard}:{onCancel:()=>void;onDiscard:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current!;dialog.showModal();return ()=>dialog.close();},[]);
  return <dialog className="delete-dialog" ref={ref} aria-labelledby="leave-title"
    onCancel={event=>{event.preventDefault();onCancel();}}>
    <form method="dialog">
      <h2 id="leave-title">{t('有修改尚未保存')}</h2>
      <p>{t('离开会丢失未保存的修改。可以继续编辑，修正输入或导出项目。')}</p>
      <div><button type="button" className="primary" autoFocus onClick={onCancel}>{t('继续编辑')}</button>
        <button type="button" className="secondary" onClick={onDiscard}>{t('放弃修改并离开')}</button></div>
    </form>
  </dialog>;
}
