import test,{type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ProjectConflict} from './catalog';
import {newAudioProject,saveAudioProject,listAudioProjects,renameAudioProject,deleteAudioProject} from './audio';
import {newObjectProject,saveObjectProject,listObjectProjects,renameObjectProject,deleteObjectProject} from './objects';
import {draftError,ProjectSaveIssue,ProjectSaveStatus} from './ProjectSaveStatus';
import {setLanguage} from './i18n';

function memoryStorage(t:TestContext){
  const data=new Map<string,string>();
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const store={
    getItem:(key:string)=>data.get(key)??null,
    setItem:(key:string,value:string)=>{data.set(key,value);},
    removeItem:(key:string)=>{data.delete(key);},
  };
  Object.defineProperty(globalThis,'localStorage',{value:store,configurable:true});
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else Reflect.deleteProperty(globalThis,'localStorage');
  });
  return store;
}

test('audio rename reads the latest target and cannot restore a deleted recording',t=>{
  memoryStorage(t);
  const first=saveAudioProject(newAudioProject('A','keyword'));
  const second=saveAudioProject(newAudioProject('B','volume'));
  const changed=saveAudioProject({...first,target:'Fresh'},first);
  assert.throws(()=>saveAudioProject({...first,target:'stale'},first),ProjectConflict);
  assert.throws(()=>saveAudioProject(first,null),ProjectConflict);
  const renamed=renameAudioProject(first.id,'A2');
  assert.equal(renamed.target,'Fresh');
  assert.throws(()=>saveAudioProject(changed,changed),ProjectConflict);
  deleteAudioProject(first.id);
  assert.throws(()=>renameAudioProject(first.id,'A3'),/不存在/);
  assert.throws(()=>saveAudioProject(renamed,renamed),ProjectConflict);
  assert.deepEqual(listAudioProjects(),[second]);
});

test('a stale vision editor cannot overwrite a newer label, a rename, or a deletion',t=>{
  memoryStorage(t);
  const first=saveObjectProject(newObjectProject('A'));
  const changed=saveObjectProject({...first,label:'New label'},first);
  assert.throws(()=>saveObjectProject({...first,label:'Old label'},first),ProjectConflict);
  const renamed=renameObjectProject(first.id,'A2');
  assert.equal(renamed.label,'New label');
  assert.throws(()=>saveObjectProject(changed,changed),ProjectConflict);
  deleteObjectProject(first.id);
  assert.throws(()=>saveObjectProject(renamed,renamed),ProjectConflict);
  assert.throws(()=>renameObjectProject(first.id,'A3'),/不存在/);
  assert.deepEqual(listObjectProjects(),[]);
});

test('an ID-less old vision entry gets a stable ID only after the library can be written',t=>{
  const store=memoryStorage(t);
  const key='motion-object-projects';
  const other=newObjectProject('Other');
  const original=JSON.stringify({version:1,projects:[{...newObjectProject('Old'),id:undefined},other]});
  store.setItem(key,original);
  const write=store.setItem;
  store.setItem=()=>{throw new DOMException('Quota','QuotaExceededError');};
  assert.throws(()=>listObjectProjects(),/Quota/);
  assert.equal(store.getItem(key),original);
  store.setItem=write;
  const [old]=listObjectProjects();
  assert.ok(old.id);
  store.setItem=()=>{throw new Error('clean reads must not write');};
  assert.deepEqual(listObjectProjects().map(p=>p.id),[old.id,other.id]);
});

test('a failed write leaves the original baseline usable, but retry respects intervening changes',t=>{
  const store=memoryStorage(t);
  const original=saveAudioProject(newAudioProject('A','keyword'));
  const updated={...original,target:'Updated'};
  const write=store.setItem;
  store.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError');};
  assert.throws(()=>saveAudioProject(updated,original),/Quota/);
  assert.deepEqual(listAudioProjects(),[original]);
  store.setItem=write;
  const committed=saveAudioProject(updated,original);
  renameAudioProject(original.id,'Other tab');
  assert.throws(()=>saveAudioProject(updated,committed),ProjectConflict);
  assert.equal(listAudioProjects()[0].name,'Other tab');
});

test('validation and conflict messages are distinct from retryable storage errors in both languages',()=>{
  const audio=newAudioProject('A','keyword');
  const vision=newObjectProject('V');
  assert.equal(draftError(audio),'');
  assert.equal(draftError(vision),'');
  const problems=[draftError({...audio,target:' '}),draftError({...vision,label:''}),
    draftError({...vision,yes:''}),draftError({...audio,no:''}),new ProjectConflict().message];
  try{
    for(const language of ['zh','en'] as const){
      setLanguage(language);
      for(const error of [...problems,'本地保存失败，请导出项目']){
        const retryable=!problems.includes(error);
        const status={error,saving:false,retryable,retry:()=>{}};
        assert.equal(renderToStaticMarkup(<ProjectSaveStatus status={status}/>),'');
        const html=renderToStaticMarkup(<ProjectSaveIssue status={status}/>);
        assert.match(html,/role="alert"/);
        assert.equal(html.includes('<button'),retryable);
        assert.equal(/\p{Script=Han}/u.test(html),language==='zh');
      }
      const saving=renderToStaticMarkup(<ProjectSaveStatus status={{error:'',retryable:false,saving:true}}/>);
      assert.doesNotMatch(saving,/lucide-check/);
    }
  }finally{setLanguage('zh');}
});
