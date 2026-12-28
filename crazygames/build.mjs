// Flat upload directory for the Developer Portal. Keep the lazy depot and
// vehicle files separate, with the same engine and styles as the Pages build.
import {copyFileSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import '../tests/stamp.mjs';
const dir='crazygames/dist/',read=p=>readFileSync(p,'utf8');
const css=read('web/dash.css')+'\n'+read('crazygames/full.css'),boot=read('crazygames/boot.js');
const game=read('index.html');
const start=`<script type="module">
${boot}
try{await import('./game.js')}
catch(error){
  console.warn('Game unavailable',error);
  portal.ready();
  const retry=document.createElement('button');
  retry.className='control';retry.textContent='Reload game';retry.onclick=()=>location.reload();
  document.getElementById('loading').replaceChildren(retry);
}
</script>`;
const html=game.replace(/<script type="importmap">[\s\S]*?<\/script>\n/,'')
  .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+css+'</style>')
  .replace(/\.\/web\/(\w+\.js)\?v=[a-f0-9]+/g,'./$1')
  .replace('<script type="module" src="./game.js"></script>',()=>start)
  .replace('<title>泊车日常</title>','<title>Will It Park?</title>')
  .replace('<html lang="zh-CN">','<html lang="en" translate="no">')
  .replace('id="reward" hidden','id="reward" aria-live="polite" hidden')
  .replace('data-en="Will It Park?">泊车日常','data-en="Will It Park?">Will It Park?')
  .replace('data-en="Finding your spot…">正在找车位…','data-en="Finding your spot…">Finding your spot…');
if(!html.includes(start)||html.includes('./web/'))throw Error('Check the platform entry');
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'index.html',html);
const js=['game.js','chunk.js','depots.js'];
for(const name of js)writeFileSync(dir+name,read('web/'+name).replaceAll('web/ling.bin','ling.bin'));
const assets=['ripple.webp','studio.webp','stops.webp','horn.mp3','crash.mp3','scrape.mp3','ling.glb'];
for(const file of assets)copyFileSync(file,dir+file);
copyFileSync('web/ling.bin',dir+'ling.bin');
const files=['index.html',...js,...assets,'ling.bin'].sort();
if(files.join()!==readdirSync(dir).filter(f=>!f.startsWith('.')).sort().join())throw Error('Unexpected file in dist');
let bytes=0,initial=0;
const hash=createHash('sha256');
for(const file of files){
  const body=readFileSync(dir+file);
  hash.update(file).update(body);bytes+=body.length;
  if(!/^(depots|ling|stops)\.|\.mp3$/.test(file))initial+=body.length;
}
if(initial>20e6)throw Error('Over the mobile download limit');
console.log('CrazyGames',files.length,'files,',bytes,'bytes, cold start',initial,'bytes, SHA-256',hash.digest('hex'));
