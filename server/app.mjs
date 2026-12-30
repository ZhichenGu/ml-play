import {createAudioApi} from './audio-api.mjs';
import http from 'node:http';
import {createObjectApi} from './object-api.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml','.png':'image/png','.mp4':'video/mp4','.jpg':'image/jpeg'};
export function createPlatformApi(authorize, env=process.env) {
  const account = req => authorize.account?.(req) || '';
  const deepseek = env.PLATFORM_DEEPSEEK_API_KEY?.trim();
  const objects = createObjectApi({account,managed:deepseek ? {key:deepseek} : undefined});
  const audio = createAudioApi();
  return (req,res,next) => {
    if(req.method==='GET'&&req.url==='/api/managed-providers'){
      const loggedIn=!!account(req);
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify({deepseek:loggedIn&&!!deepseek}));
      return;
    }
    return objects(req,res,()=>audio(req,res,next));
  };
}
export function createPlatformServer(authorize, desktopRoute, env=process.env) {
  const api = desktopRoute ? createPlatformApi({}, {}) : createPlatformApi(authorize, env);
  return http.createServer(async (req, res) => {
    try {
      await authorize(req, res, async () => {
        if (desktopRoute && await desktopRoute(req, res)) return;
        await api(req, res, () => serve(req, res));
      });
    } catch {
      if (!res.headersSent) res.writeHead(500);
      res.end('服务器错误。');
    }
  });
}
async function serve(req,res){
  if(!['GET','HEAD'].includes(req.method??'')){res.writeHead(405);res.end();return;}
  try{
    const url=new URL(req.url,'http://localhost');const pathname=decodeURIComponent(url.pathname);
    let file=path.resolve(dist,'.'+(pathname==='/'?'/index.html':pathname));
    if(!file.startsWith(dist)){res.writeHead(403);res.end();return;}
    let info;try{info=await stat(file);}catch{if(req.headers.accept?.includes('text/html')){file=path.join(dist,'index.html');info=await stat(file);}else throw new Error('not found');}
    if(!info.isFile())throw new Error('not found');
    const type=types[path.extname(file)]??'application/octet-stream';
    const hashed=path.extname(file)!=='.html'&&/^\/assets\/[^/]+-[\w-]{8}\.(js|css)$/.test(pathname);
    const headers={'Content-Type':type,'Cache-Control':hashed?'private, max-age=31536000, immutable':'private, no-cache','X-Content-Type-Options':'nosniff'};
    if(hashed||pathname.startsWith('/wasm/')){
      headers.Vary='Accept-Encoding';
      const acceptsBr=req.headers['accept-encoding']?.split(',').some(token=>{
        const br=token.trim().match(/^br(?:\s*;\s*q\s*=\s*(0(?:\.\d*)?|1(?:\.0*)?))?$/i);
        return br&&Number(br[1]??1)>0;
      });
      if(acceptsBr){
        const packed=await stat(file+'.br').catch(()=>null);
        if(packed?.isFile()){file+='.br';info=packed;headers['Content-Encoding']='br';}
      }
    }
    res.writeHead(200,{...headers,'Content-Length':info.size});
    if(req.method==='HEAD')res.end();else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch{if(!res.headersSent)res.writeHead(404);res.end('文件不存在。');}
}
