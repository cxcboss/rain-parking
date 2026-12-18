// Bundle the same entry and assets for file:// playback without a server or build tools.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=file=>readFileSync(file,'utf8');
const modules=new Map();
function include(file){
  if(!/^\.\/[\w.-]+\.js$/.test(file))throw Error(file);
  if(modules.has(file))return modules.get(file).key;
  const exports=[];
  const code=read(file).replace(/import\s+(\{[^}]+\}|\* as \w+)\s*from\s*'([^']+)';/g,
    (_,names,src)=>'const '+names.replace('* as ','')+'='+include(src)+';')
    .replace(/export (class|function|const) (\w+)/g,(_,type,name)=>{exports.push(name);return type+' '+name})
    .replace("new URL('ling.glb',document.baseURI).href+new URL(import.meta.url).search","modelURL")
    .replace("new URL(name+'.webp',document.baseURI).href","images[name]")
    .replace("new URL(name+'.mp3',document.baseURI).href","sounds[name]");
  // Collect comma-separated exported constants as well.
  const key='mod'+modules.size;
  if(file==='./lot.js')exports.push('TAU','RAD','sin','cos','tan','abs','min','max','hypot');
  modules.set(file,{key,code:'const '+key+'=(()=>{\n'+code+'\nreturn {'+[...new Set(exports)].join(',')+'}})();'});
  return key;
}
include('./game.js');
const pack=include('./depots.js');
const images=Object.fromEntries(['ripple','studio','stops'].map(k=>[k,'data:image/webp;base64,'+readFileSync(k+'.webp').toString('base64')]));
const sounds=Object.fromEntries(['horn','scrape','crash'].map(k=>[k,'data:audio/mpeg;base64,'+readFileSync(k+'.mp3').toString('base64')]));
const body="const modelURL='data:model/gltf-binary;base64,"+readFileSync('ling.glb').toString('base64')+"';"+'const sounds='+JSON.stringify(sounds)+';const images='+JSON.stringify(images)+';\n'+[...modules.values()].map(m=>m.code).join('\n').replace("import('./depots.js')",'Promise.resolve('+pack+')');
const html=read('index.html').replace(/<script type="importmap">[\s\S]*?<\/script>/,'')
  .replace(/\?v=[a-f0-9]+(?=">)/g,'')
  .replace(/<link rel="(?:modulepreload|preload)".*>/g,'')
  .replace('<link rel="stylesheet" href="./web/dash.css">',()=>'<style>'+read('dash.css')+'</style>')
  .replace('<script type="module" src="./web/game.js"></script>',()=>'<script type="module">'+body+'</script>');
mkdirSync('output/playwright',{recursive:true});
writeFileSync('output/泊车日常.html',html);
