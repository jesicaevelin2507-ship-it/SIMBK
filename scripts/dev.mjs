import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const demo=process.argv.includes('--demo');
const env={...process.env,...(demo?{DB_DIALECT:'sqlite'}:{})};
const backend=path.join(root,'backend'), frontend=path.join(root,'frontend');
if(demo){
  const result=spawnSync(process.execPath,['scripts/database.js','seed'],{cwd:backend,env,stdio:'inherit',windowsHide:true});
  if(result.status!==0)process.exit(result.status||1);
}
const children=[
  spawn(process.execPath,['src/server.js'],{cwd:backend,env,stdio:'inherit',windowsHide:true}),
  spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort'],{cwd:frontend,env,stdio:'inherit',windowsHide:true})
];
let stopping=false;
function stop(){if(stopping)return;stopping=true;for(const c of children)if(!c.killed)c.kill();}
for(const child of children)child.on('exit',()=>{if(!stopping)stop();});
process.on('SIGINT',stop);
process.on('SIGTERM',stop);
