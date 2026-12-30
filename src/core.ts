import {cleanCoordinateConfig,type CoordinateConfig} from './coordinates';
import {cleanOscTarget,type OscTarget} from './osc';
import {validRelation,type RelationConfig} from './relation';
import {usablePoint,validRegion,validLandmark,type RegionConfig} from './region';
import { validateBroker, validateMqttMessage, type BrokerConfig, type MqttMessage } from './mqtt-output';
import { BAUD_RATES, type SerialMessage } from './serial';
export type Mode = 'hand' | 'face' | 'pose';
export type FeatureMode = 'shape' | 'path' | 'both';
export type Point = { x: number; y: number; z?: number; visibility?: number };
export type HandTracking = 'single' | 'dual' | 'mixed';
export type Frame = { handCount?:1|2; handSide?:'left'|'right'; handRoots?:[number,number,number,number]; aspectRatio?:number; blend?:number[]; t: number; points: Point[]; shape: number[]; root: [number, number]; scale: number };
export const MAX_SAMPLES_PER_ACTION = 100;
export type Sample = { id: string; frames: Frame[]; duration: number; negative: boolean; split?: 'train'|'test'; testRound?:number; testValue?:number; lostBefore?:number[]; aspectRatio?: number };
export type Action = { handCount?:1|2; hand?:'any'|'left'|'right'; id: string; name: string; osc?:OscTarget; effect: 'indicator' | 'serial' | 'mqtt' | 'osc'; serial?: SerialMessage; mqtt?: MqttMessage; color: string; samples: Sample[]; trained: boolean; threshold: number; controlValue?:number };
export type Project = { handPath?:'palm'|'index'|'wrist';recommendedFeature?:FeatureMode; handTracking?:HandTracking; labBaseline?:boolean; lab?:{features:boolean;trim:boolean;ensemble:boolean}; id?:string; schemaVersion: 1; name: string; mode: Mode; feature: FeatureMode; focus?:number[]; learning?: 'dynamic'|'pose'|'continuous'|'region'|'relation'|'coordinates'; coordinates?:CoordinateConfig; relation?:RelationConfig; region?:RegionConfig; poseHoldSeconds?: number; actions: Action[]; mqtt?: BrokerConfig; serialBaudRate?: number; recordingDuration?: number; recordingDelay?: 0|1|3; updatedAt: string };
export type Template = { actionId: string; duration: number; sequence: number[][]; energy: number; negative: boolean };

export function appendSample(action: Action, sample: Sample): Action {
  if(action.samples.length>=MAX_SAMPLES_PER_ACTION)throw new Error(`每个动作最多保留 ${MAX_SAMPLES_PER_ACTION} 次录制，请先删除不需要的录制。`);
  if(action.samples.some(s=>s.id===sample.id))throw new Error('这次录制已经存在。');
  return {...action,samples:[...action.samples,sample],trained:sample.split==='test'?action.trained:false};
}

export function vectorDistance(a:number[],b:number[]):number {
  if(!a.length||a.length!==b.length)return Infinity;
  let sum=0;
  for(let i=0;i<a.length;i++)sum+=(a[i]-b[i])**2;
  return Number.isFinite(sum)?Math.sqrt(sum/a.length):Infinity;
}
const pointDist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function extract(mode: Mode, points: Point[], blend: number[] = [], t = 0): Frame | null {
  if (points.length < (mode === 'hand' ? 21 : mode === 'pose' ? 33 : 363)) return null;
  if (points.some(p => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  let origin: Point, scale: number, selected: Point[];
  if (mode === 'hand') {
    origin = points[0]; scale = pointDist(points[0], points[9]); selected = points;
  } else if (mode === 'pose') {
    const ids = [11,12,13,14,15,16,23,24,25,26,27,28];
    if (ids.some(i => !usablePoint(mode,points[i]))) return null;
    origin = {x: (points[23].x + points[24].x) / 2, y: (points[23].y + points[24].y) / 2};
    scale = pointDist(origin, {x: (points[11].x + points[12].x) / 2, y: (points[11].y + points[12].y) / 2});
    selected = ids.map(i => points[i]);
  } else {
    origin = points[1]; scale = pointDist(points[33], points[263]);
    selected = [1,4,33,133,263,362,61,291,13,14,152,10].map(i => points[i]);
  }
  if (!Number.isFinite(scale) || scale < .015) return null;
  const geometry = selected.flatMap(p => [(p.x - origin.x) / scale, (p.y - origin.y) / scale]);
  // Facial geometry retains head direction; blendshape coefficients add expression information.
  const shape = mode === 'face' && blend.length ? [...geometry, ...blend.map(v => v * 1.5)] : geometry;
  return {t, points, shape, root: [origin.x, origin.y], scale};
}

export function resample(frames: Frame[], count: number): Frame[] {
  if (frames.length < 2 || count < 2) return [];
  const first = frames[0].t, duration = frames.at(-1)!.t - first;
  if (duration <= 0) return [];
  let j = 0;
  return Array.from({length: count}, (_, i) => {
    const t = first + duration * i / (count - 1);
    while (j < frames.length - 2 && frames[j + 1].t < t) j++;
    const a = frames[j], b = frames[j + 1], u = Math.max(0, Math.min(1, (t-a.t)/(b.t-a.t || 1)));
    return {...a, t, shape: a.shape.map((v,k) => v + (b.shape[k]-v)*u), root: [a.root[0]+(b.root[0]-a.root[0])*u, a.root[1]+(b.root[1]-a.root[1])*u], scale: a.scale+(b.scale-a.scale)*u,...(a.handRoots&&b.handRoots?{handRoots:a.handRoots.map((v,k)=>v+(b.handRoots![k]-v)*u) as Frame['handRoots']}:{})};
  });
}

export function sequence(frames: Frame[], feature: FeatureMode, count = 60): number[][] {
  const sampled = resample(frames, count);
  if (!sampled.length) return [];
  const scales = frames.map(f => f.scale).sort((a,b) => a-b), scale = scales[Math.floor(scales.length/2)];
  const root = sampled[0].root;
  return sampled.map(f => {
    const path = f.handRoots&&sampled[0].handRoots?f.handRoots.map((v,i)=>(v-sampled[0].handRoots![i])/scale):[(f.root[0]-root[0])/scale, (f.root[1]-root[1])/scale];
    if (feature === 'path') return path;
    if (feature === 'shape') return f.shape;
    // Equal group weight in RMS distance, rather than letting the many shape points dominate.
    const n = f.shape.length;
    return [...f.shape.map(v => v * Math.sqrt((n+path.length)/(2*n))), ...path.map(v => v * Math.sqrt((n+path.length)/(2*path.length)))];
  });
}
export function energy(seq: number[][]): number {
  return seq.length ? seq.reduce((sum, f) => sum + vectorDistance(f, seq[0]), 0) / seq.length : 0;
}

export function dtw(a:number[][],b:number[][]):number {
  const n=a.length,dim=a[0]?.length;
  if(!dim || n!==b.length || a.some(v=>v.length!==dim) || b.some(v=>v.length!==dim))return Infinity;
  // Each cell reads only rows i-1 and i-2. Keep the original addition order
  // and strict comparisons: equal costs may have different path lengths.
  const rows=Array.from({length:3},()=>({cost:new Float64Array(n+1).fill(Infinity),length:new Uint16Array(n+1)}));
  rows[0].cost[0]=0;
  const band=Math.ceil(n*.22),above=new Float64Array(n+1);
  for(let i=1;i<=n;i++){
    const row=rows[i%3],prev=rows[(i+2)%3],older=rows[(i+1)%3];
    row.cost.fill(Infinity);
    let left=Infinity;
    for(let j=Math.max(1,i-band);j<=Math.min(n,i+band);j++){
      const local=vectorDistance(a[i-1],b[j-1]);
      let best=prev.cost[j-1]+local,len=prev.length[j-1]+1;
      // At the band edge the corresponding predecessor is unreachable.
      if(i>=2){
        const up=older.cost[j-1]+local+above[j];
        if(up<best){best=up;len=older.length[j-1]+2;}
      }
      if(j>=2){
        const across=prev.cost[j-2]+local+left;
        if(across<best){best=across;len=prev.length[j-2]+2;}
      }
      row.cost[j]=best;row.length[j]=len;
      above[j]=left=local;
    }
  }
  const final=rows[n%3];
  return final.cost[n]/(final.length[n]||1);
}

export function buildTemplates(actions: Action[], feature: FeatureMode): Template[] {
  const seen=new Set<string>();
  return actions.flatMap(a => !a.trained ? [] : a.samples.filter(s=>s.split!=='test').map(s => {
    const seq = sequence(s.frames, feature);
    return {actionId:a.id, duration:s.duration, sequence:seq, energy:energy(seq), negative:s.negative};
  }).filter(t => {if(!t.sequence.length||t.energy<.025)return false;const key=JSON.stringify([t.actionId,t.negative,t.duration,t.sequence]);if(seen.has(key))return false;seen.add(key);return true;}));
}

export function match(buffer:Frame[],templates:Template[],feature:FeatureMode,ensemble=false):Record<string,number>{
  if(buffer.length<10&&!ensemble)return {};
  const end=buffer.at(-1)?.t??0;
  // Group work by requested duration. Only one resampled window lives at a
  // time, even when many recordings have different lengths.
  const positives=templates.filter(t=>!t.negative),negatives=templates.filter(t=>t.negative);
  const groups=new Map<number,Template[]>(),best=new Map<Template,number>();
  for(const template of positives){
    for(const ratio of [.7,.85,1,1.2,1.5]){
      const duration=template.duration*ratio,group=groups.get(duration);
      if(group)group.push(template);else groups.set(duration,[template]);
    }
  }
  for(const [duration,group] of groups){
    const start=end-duration;
    if(buffer.length<10||buffer[0].t>start+90)continue;
    const frames=buffer.filter(f=>f.t>=start);
    if(frames.length<10||end-frames[0].t<duration*.88||frames.some((f,i)=>i>0&&f.t-frames[i-1].t>220))continue;
    const seq=sequence(frames,feature),e=energy(seq),distances=new Map<Template,number>();
    for(const template of group){
      if(e<Math.max(.025,template.energy*.4)||e>template.energy*2.5)continue;
      if(vectorDistance(seq[0],template.sequence[0])>.5||vectorDistance(seq.at(-1)!,template.sequence.at(-1)!)>.5)continue;
      const d=dtw(seq,template.sequence);
      if(negatives.some(n=>{
        if(n.actionId!==template.actionId)return false;
        if(!distances.has(n))distances.set(n,dtw(seq,n.sequence));
        return distances.get(n)!<d+.025;
      }))continue;
      best.set(template,Math.max(best.get(template)??0,Math.exp(-d*3)));
    }
  }
  const byAction=new Map<string,number[]>();
  for(const {actionId} of positives)byAction.set(actionId,[]);
  for(const t of positives)byAction.get(t.actionId)!.push(best.get(t)??0);
  return Object.fromEntries([...byAction].map(([id,scores])=>{
    if(!ensemble||scores.length===1)return [id,Math.max(...scores)];
    scores.sort((a,b)=>b-a);
    return [id,(scores[0]+scores[1])/2];
  }));
}

// Imported IDs can be names such as "constructor" or "__proto__".
export function scoreFor(scores:Record<string,number>,id:string){
  return Object.hasOwn(scores,id)?scores[id]:0;
}
export function rankActions(scores:Record<string,number>,actions:Action[]){
  return actions.filter(a=>a.trained).map(a=>({id:a.id,score:scoreFor(scores,a.id),threshold:a.threshold})).sort((a,b)=>b.score-a.score);
}

export class TriggerGate {
  locked = false;
  private lowSince: number | null = null;
  private lastFire = -Infinity;
  reset() { this.locked=false; this.lowSince=null; this.lastFire=-Infinity; }
  pause() { this.lowSince=null; }
  update(scores: Record<string,number>, actions: Action[], now: number): string | null {
    if(!Number.isFinite(now)){this.pause();return null;}
    const ranked = rankActions(scores,actions);
    const best = ranked[0];
    if (this.locked) {
      if (!best || best.score < Math.max(.25,best.threshold-.2)) {
        this.lowSince ??= now;
        if (now-this.lowSince>=600 && now-this.lastFire>=1200) {this.locked=false; this.lowSince=null;}
      } else this.lowSince=null;
      return null;
    }
    if (best && best.score>=best.threshold && best.score-(ranked[1]?.score??0)>=.06) {
      this.locked=true;this.lastFire=now;this.lowSince=null;return best.id;
    }
    return null;
  }
}

export function validateProject(data: unknown): Project {
  const p = data as Project;
  if (!p || p.schemaVersion!==1 || typeof p.name!=='string' || !p.name.trim() || p.name.length>80 || !['hand','face','pose'].includes(p.mode) || !['shape','path','both'].includes(p.feature) || !Array.isArray(p.actions) || p.actions.length>12) throw new Error('不是支持的项目文件，或项目版本不兼容。');
  if(p.handPath!==undefined&&(p.mode!=='hand'||!['palm','index','wrist'].includes(p.handPath)))throw Error('轨迹参考无效。');
  if(p.recommendedFeature!==undefined&&!['path','shape','both'].includes(p.recommendedFeature))throw Error('推荐方式无效。');
  if(p.id!==undefined&&(typeof p.id!=='string'||!/^[-a-zA-Z0-9_]{1,100}$/.test(p.id)))throw new Error('项目标识无效。');
  if(p.labBaseline!==undefined&&typeof p.labBaseline!=='boolean')throw new Error('实验设置无效。');
  if(p.lab!==undefined&&(!p.lab||['features','trim','ensemble'].some(key=>typeof (p.lab as any)[key]!=='boolean')))throw new Error('实验设置无效。');
  if(p.focus!==undefined&&(!Array.isArray(p.focus)||!p.focus.length||p.focus.length>(p.mode==='face'?478:33)||new Set(p.focus).size!==p.focus.length||p.focus.some((id,i)=>!validLandmark(p.mode,id)||(i>0&&id<=p.focus![i-1]))))throw new Error('关注部位无效。');
  if(p.learning!==undefined&&!['dynamic','pose','continuous','region','relation','coordinates'].includes(p.learning))throw new Error('不支持的学习方式。');
  if((p.learning==='region'||p.learning==='relation')&&p.actions.length>1)throw new Error('区域模式只支持一个触发项。');
  if(p.handTracking!==undefined&&(p.mode!=='hand'||!['single','dual','mixed'].includes(p.handTracking)))throw Error('手数设置无效。');
  if(p.handTracking&&p.handTracking!=='single'&&['region','relation'].includes(p.learning??''))throw Error('区域停留和捏合规则可在单手模式中创建。');
  if(p.coordinates!==undefined)p.coordinates=cleanCoordinateConfig(p.mode,p.coordinates);
  if(p.learning==='coordinates'&&p.actions.length!==1)throw new Error('坐标模式需要一个输出配置。');
  if(p.relation!==undefined&&(!validRelation(p.relation)||p.relation.points?.some(i=>!validLandmark(p.mode,i))))throw new Error('关系设置无效。');
  if(p.region!==undefined&&(!validRegion(p.region)||(p.region.point!==undefined&&!validLandmark(p.mode,p.region.point))))throw new Error('区域设置无效。');
  if(p.poseHoldSeconds!==undefined&&(!Number.isFinite(p.poseHoldSeconds)||p.poseHoldSeconds<.1||p.poseHoldSeconds>3))throw new Error('姿态确认时间无效。');
  if(p.learning==='pose'||p.learning==='continuous')p.feature='shape';
  if(p.recordingDelay!==undefined&&![0,1,3].includes(p.recordingDelay))throw new Error('录制准备时间无效。');
  if(p.recordingDuration!==undefined&&(!Number.isFinite(p.recordingDuration)||p.recordingDuration<1||p.recordingDuration>6))throw new Error('录制时长无效。');
  if(p.serialBaudRate!==undefined&&!BAUD_RATES.includes(p.serialBaudRate))throw new Error('串口波特率无效。');
  if(p.mqtt!==undefined){if(!p.mqtt||typeof p.mqtt.url!=='string'||typeof p.mqtt.username!=='string'||typeof p.mqtt.clientId!=='string'||typeof p.mqtt.passwordRequired!=='boolean')throw new Error('MQTT 连接配置无效。');p.mqtt=validateBroker(p.mqtt);}
  const ids = new Set<string>();
  for (const a of p.actions) {
    if (!a || typeof a.id!=='string' || ids.has(a.id) || typeof a.name!=='string' || !a.name.trim() || a.name.length>60 || !['indicator','serial','mqtt','osc','scene','pulse'].includes(a.effect) || !/^#[0-9a-f]{6}$/i.test(a.color) || typeof a.trained!=='boolean' || !Number.isFinite(a.threshold) || a.threshold<.5 || a.threshold>.98 || !Array.isArray(a.samples) || a.samples.length>MAX_SAMPLES_PER_ACTION) throw new Error('动作数据不完整或超过限制。');
    if(a.handCount!==undefined&&(p.mode!=='hand'||![1,2].includes(a.handCount)))throw Error('动作手数无效。');
    if(a.hand!==undefined&&(p.mode!=='hand'||!['any','left','right'].includes(a.hand)))throw Error('动作手别无效。');
    if(p.handTracking&&p.handTracking!=='mixed'&&(a.handCount??1)!==(p.handTracking==='dual'?2:1))throw Error('动作手数与项目不一致。');
    if(a.controlValue!==undefined&&(!Number.isFinite(a.controlValue)||a.controlValue<0||a.controlValue>1))throw new Error('目标数值须在 0 到 1 之间。');
    if(a.serial!==undefined&&(!a.serial||typeof a.serial.text!=='string'||a.serial.text.length>512||!['none','lf','crlf'].includes(a.serial.lineEnding)))throw new Error('串口发送配置无效。');
    if(['scene','pulse'].includes(a.effect))a.effect='indicator';
    if(a.osc!==undefined)a.osc=cleanOscTarget(a.osc);
    if(a.mqtt!==undefined)validateMqttMessage(a.mqtt);
    ids.add(a.id);
    let dimension: number | null = null;const sampleIds=new Set<string>();
    for (const s of a.samples) {
      if (!s || typeof s.id!=='string' || typeof s.negative!=='boolean' || !Number.isFinite(s.duration) || s.duration<500 || s.duration>7000 || !Array.isArray(s.frames) || s.frames.length<5 || s.frames.length>300) throw new Error('示例长度无效。');
      if(sampleIds.has(s.id))throw new Error('录制 ID 重复。');sampleIds.add(s.id);
      if(s.split!==undefined&&!['train','test'].includes(s.split))throw new Error('录制用途无效。');
      if(s.testRound!==undefined&&(s.split!=='test'||!Number.isSafeInteger(s.testRound)||s.testRound<1||s.testRound>1000000))throw new Error('测试轮次无效。');
      if(s.testValue!==undefined&&(p.learning!=='continuous'||s.split!=='test'||!Number.isFinite(s.testValue)||s.testValue<0||s.testValue>1))throw new Error('测试目标数值无效。');
      if(s.lostBefore!==undefined&&(s.testValue===undefined||!Array.isArray(s.lostBefore)||s.lostBefore.length>300||s.lostBefore.some((n,i)=>!Number.isInteger(n)||n<0||n>s.frames.length||(i>0&&n<s.lostBefore![i-1]))))throw new Error('丢失采样记录无效。');
      if(s.aspectRatio!==undefined&&(!Number.isFinite(s.aspectRatio)||s.aspectRatio<.1||s.aspectRatio>10))throw new Error('示例画面比例无效。');
      for (const [i,f] of s.frames.entries()) {
        if (!f || (f.blend!==undefined&&(!Array.isArray(f.blend)||f.blend.length>100||f.blend.some(v=>!Number.isFinite(v)))) || !Number.isFinite(f.t) || (i>0 && f.t<=s.frames[i-1].t) || !Array.isArray(f.shape) || f.shape.length<2 || f.shape.length>(p.mode==='face'?956:200) || f.shape.some(v=>!Number.isFinite(v)) || !Array.isArray(f.root) || f.root.length!==2 || f.root.some(v=>!Number.isFinite(v)) || !Number.isFinite(f.scale) || f.scale<.015 || !Array.isArray(f.points) || f.points.length>500 || f.points.some(pt=>!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y))) throw new Error('示例包含无效坐标或时间戳。');
        if(f.handCount!==undefined&&![1,2].includes(f.handCount)||f.handSide!==undefined&&!['left','right'].includes(f.handSide)||f.handRoots!==undefined&&(!Array.isArray(f.handRoots)||f.handRoots.length!==4||f.handRoots.some(v=>!Number.isFinite(v))))throw Error('录制手数或手别无效。');
        if(p.handTracking&&((f.handCount??1)!==(a.handCount??1)||f.points.length!==((a.handCount??1)*21)||(a.handCount===2&&!f.handRoots)||(a.handCount!==2&&a.hand&&a.hand!=='any'&&f.handSide!==a.hand)))throw Error('录制与动作的手数或手别不一致。');
        dimension ??= f.shape.length;
        if (f.shape.length!==dimension) throw new Error('示例的特征维度不一致，请重新录制。');
      }
      if(p.mode==='hand'&&new Set(s.frames.map(f=>f.handSide).filter(Boolean)).size>1)throw Error('一次录制需要使用同一只手。');
      if (Math.abs(s.frames.at(-1)!.t-s.frames[0].t-s.duration)>100) throw new Error('示例时长与时间戳不一致。');
    }
  }
  return p;
}
