import {test} from 'node:test';
import assert from 'node:assert/strict';
import {type Project,validateProject} from './core';
import {trackingProjectFile} from './tracking-project-file';

test('tracking backups preserve legacy recordings and discard unknown fields before re-export',()=>{
  const sample={id:'positive',duration:600,negative:false,frames:Array.from({length:6},(_,i)=>({
    t:i*120,shape:[i,0],root:[.3,.4] as [number,number],scale:.2,
    points:[{x:.3,y:.4,z:.01,visibility:.9}],
  }))};
  const original:Project={
    schemaVersion:1,id:'legacy',name:'Legacy hand project',mode:'hand',feature:'path',labBaseline:true,
    recordingDuration:2.4,recordingDelay:1,updatedAt:'2026-11-24T01:00:00.000Z',
    mqtt:{url:'wss://example.test/mqtt',username:'participant',clientId:'lab',passwordRequired:true},
    actions:[{id:'wave',name:'Wave',effect:'serial',serial:{text:'/success',lineEnding:'lf'},
      mqtt:{topic:'test/wave',payload:'YES',qos:1},color:'#abcdef',trained:true,threshold:.76,
      samples:[sample,{...sample,id:'negative',negative:true,split:'train'},{...sample,id:'held-out',split:'test',testRound:2}],
    }],
  };
  const raw={
    ...original,apiKey:'test-only-marker',
    actions:original.actions.map(action=>({
      ...action,serial:{...action.serial,password:'test-only-marker'},
      mqtt:{...action.mqtt,password:'test-only-marker'},
      samples:action.samples.map(sample=>({...sample,frames:sample.frames.map(frame=>({
        ...frame,points:frame.points.map(point=>({...point,extra:{apiSecret:'test-only-marker'}})),
      }))})),
    })),
  };
  const clean=trackingProjectFile(validateProject(raw));
  assert.deepEqual(JSON.parse(JSON.stringify(clean)),original);
  assert.equal(clean.handPath,undefined);
  assert.equal(raw.apiKey,'test-only-marker');
  assert.notEqual(clean.actions[0].samples[0].frames[0].points,raw.actions[0].samples[0].frames[0].points);
});
