import {Camera,Video} from 'lucide-react';
import {messageT,t} from './i18n';

export const cameraHints={
  hand:'让一只手完整入镜，手指清晰可见。',
  face:'正对镜头，让整张脸入镜，光线要充足。',
  pose:'后退，让肩、髋、手腕和脚踝入镜。',
  dual:'让双手完整入镜，手指清晰可见。',
};

export function CameraPlaceholder({loading=false,loadingModel=true,hint,status,error,onStart}:{loading?:boolean;loadingModel?:boolean;hint?:string;status?:string;error?:string;onStart:()=>void}) {
  return <div className="camera-placeholder camera-idle" aria-busy={loading}>
    <div className="camera-symbol"><Video size={34} strokeWidth={1.3}/></div>
    <h3 role={status&&loading?'status':undefined}>{loading&&status?status:t(loading?loadingModel?'正在加载模型':'正在开启摄像头':'摄像头未开启')}</h3>
    {error&&!loading?<p role="alert">{messageT(error)}</p>:(loading&&status?status.startsWith(t('正在下载检测模型'))&&<p>{t('首次加载随网速而异。')}</p>:(hint||loading&&loadingModel)&&<p>{t(loading&&loadingModel?'首次加载可能需要几秒，请稍候。':hint??'')}</p>)}
    <button className="primary" disabled={loading} onClick={onStart}><Camera size={17}/>{t(loading?loadingModel?'模型加载中…':'正在开启摄像头':'开启摄像头')}</button>
  </div>;
}
