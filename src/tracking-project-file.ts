import type {Project} from './core';
import {cleanCoordinateConfig} from './coordinates';

function fields<T extends object, K extends keyof T>(source:T, keys:readonly K[]):Pick<T,K> {
  const result={} as Pick<T,K>;
  for(const key of keys) if(source[key]!==undefined) result[key]=source[key];
  return result;
}

// A project file may carry extra fields from outside Platform. Copy only the
// supported fields at the file boundary, including those of legacy recordings.
export function trackingProjectFile(project:Project):Project {
  const {coordinates, region, relation, lab, mqtt, updatedAt}=project;
  return {
    ...fields(project,['schemaVersion','id','name','mode','feature','focus','learning',
      'handPath','handTracking','recommendedFeature','labBaseline','poseHoldSeconds',
      'serialBaudRate','recordingDuration','recordingDelay']),
    updatedAt:typeof updatedAt==='string'?updatedAt:'',
    ...(coordinates&&{coordinates:cleanCoordinateConfig(project.mode,coordinates)}),
    ...(region&&{region:fields(region,['x','y','width','height','seconds','point'])}),
    ...(relation&&{relation:fields(relation,['rule','threshold','seconds','points'])}),
    ...(lab&&{lab:fields(lab,['features','trim','ensemble'])}),
    ...(mqtt&&{mqtt:fields(mqtt,['url','username','clientId','passwordRequired'])}),
    actions:project.actions.map(action=>{
      const {serial,mqtt,osc,samples}=action;
      return {
        ...fields(action,['id','name','effect','color','trained','threshold','controlValue','handCount','hand']),
        ...(serial&&{serial:fields(serial,['text','lineEnding'])}),
        ...(mqtt&&{mqtt:fields(mqtt,['topic','payload','qos'])}),
        ...(osc&&{osc:{
          ...fields(osc,['host','port','address']),
          ...(osc.trigger&&{trigger:fields(osc.trigger,['type','yes','no'])}),
        }}),
        samples:samples.map(sample=>({
          ...fields(sample,['id','duration','negative','split','testRound','testValue','lostBefore','aspectRatio']),
          frames:sample.frames.map(frame=>({
            ...fields(frame,['t','shape','root','scale','blend','handCount','handSide','handRoots','aspectRatio']),
            points:frame.points.map(point=>fields(point,['x','y','z','visibility'])),
          })),
        })),
      };
    }),
  };
}
