import { spawn, spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const env={...process.env,DB_DIALECT:process.env.DB_DIALECT||'sqlite'};
const children=[];
function start(args,cwd) {
  const child=spawn(process.execPath,args,{cwd,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  children.push(child);
  child.stdout.on('data',d=>process.stdout.write(d));
  child.stderr.on('data',d=>process.stderr.write(d));
  return child;
}
async function ready(url) {
  for(let i=0;i<80;i++) { try { const r=await fetch(url); if(r.ok) return; } catch {} await new Promise(r=>setTimeout(r,250)); }
  throw new Error('Server belum siap: '+url);
}
function run(args,cwd) {
  const p=spawnSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true});
  if(p.stdout)process.stdout.write(p.stdout);
  if(p.stderr)process.stderr.write(p.stderr);
  if(p.status!==0)throw new Error('Perintah gagal: '+args.join(' '));
  return (p.stdout||'')+(p.stderr||'');
}
try {
  run(['scripts/database.js','migrate'],path.join(root,'backend'));
  run(['scripts/database.js','seed'],path.join(root,'backend'));
  start(['src/server.js'],path.join(root,'backend'));
  start(['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort'],path.join(root,'frontend'));
  await ready('http://127.0.0.1:5173');
  for(let i=0;i<80;i++) {
    try { const r=await fetch('http://127.0.0.1:4000/graphql',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:'{ workspace }'})}); if(r.ok)break; } catch {}
    await new Promise(r=>setTimeout(r,250));
    if(i===79)throw new Error('API belum siap');
  }
  const tests=run(['--test','tests/features.test.js'],path.join(root,'backend'));
  const screenshots=run(['scripts/screenshots.mjs'],path.join(root,'frontend'));
  await mkdir(path.join(root,'docs'),{recursive:true});
  await writeFile(path.join(root,'docs','verification.txt'),'Database: '+env.DB_DIALECT+'\n'+tests+'\n'+screenshots);
} finally {
  for(const child of children)if(!child.killed)child.kill();
}
