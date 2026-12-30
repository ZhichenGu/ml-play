import {defineConfig} from 'vite';
import {createRequire} from 'node:module';
import {createReadStream,readFileSync} from 'node:fs';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {brotliCompress,constants} from 'node:zlib';
import {createPlatformApi} from './server/app.mjs';
import {createAccessGate} from './server/access.mjs';

// Use the six public exports of the same pinned package as the detector.
// Both the classic fallback and the module worker keep their existing URLs.
const resolve=createRequire(import.meta.url).resolve;
const runtime=new Map<string,string>();
for(const variant of ['','module_','nosimd_'])for(const ext of ['js','wasm']){
  const name=`vision_wasm_${variant}internal.${ext}`;
  runtime.set('wasm/'+name,resolve('@mediapipe/tasks-vision/'+name));
}
const compress=promisify(brotliCompress);

export default defineConfig({
  server:{fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/users.json']}},
  plugins:[{
    name:'password-access',
    configureServer(server){
      const gate=createAccessGate();
      server.middlewares.use(gate);
      server.middlewares.use(createPlatformApi(gate));
      server.middlewares.use((req,res,next)=>{
        const file=runtime.get(req.url?.split('?')[0].slice(1)??'');
        if(!file)return next();
        res.setHeader('Content-Type',file.endsWith('.wasm')?'application/wasm':'text/javascript');
        createReadStream(file).on('error',next).pipe(res);
      });
      server.httpServer?.prependListener('upgrade',(req,socket)=>{
        if(!gate.isAuthorized(req)){socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');socket.destroy();}
      });
    },
    configurePreviewServer(server){
      const gate=createAccessGate();
      server.middlewares.use(gate);
      server.middlewares.use(createPlatformApi(gate));
    }
  },{
    name:'local-camera-runtime',
    apply:'build',
    buildStart(){
      for(const [fileName,file] of runtime)this.emitFile({type:'asset',fileName,source:readFileSync(file)});
    },
  },{
    name:'precompress-web-assets',
    apply:(_config,env)=>env.command==='build'&&env.mode!=='desktop',
    async writeBundle({dir},bundle){
      if(!dir)return;
      for(const name of Object.keys(bundle)){
        if(!/\.(js|css|wasm)$/.test(name))continue;
        const file=join(dir,name),bytes=await readFile(file);
        const quality=name.endsWith('.wasm')?5:11;
        await writeFile(file+'.br',await compress(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:quality}}));
      }
    },
  }],
});
