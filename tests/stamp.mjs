// Keep the editable sources at the project root. Pages loads two initial
// modules, then fetches the service vehicles and their maps on first use.
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {build,transform} from 'esbuild';

const source=readFileSync('index.html','utf8');
const html=source.replace(/<script type="importmap">[\s\S]*?<\/script>\n/,'')
  .replace(/<link rel="modulepreload"[^>]*>\n/g,'')
  .replace(/\.\/(?:web\/)?(dash\.css|game\.js)(?:\?v=[a-f0-9]+)?"/g,'./web/$1"');
mkdirSync('web',{recursive:true});
const result=await build({
  stdin:{contents:"import './game.js';export {Scene} from './draw.js';export {Camera} from './camera.js';",resolveDir:process.cwd()},
  bundle:true,format:'esm',target:'es2020',splitting:true,keepNames:true,minify:true,
  entryNames:'game',chunkNames:'[name]',outdir:'web',write:false,charset:'utf8'
});
const files=new Map(result.outputFiles.map(file=>[file.path.split('/').pop(),file.contents]));
const css=await transform(readFileSync('dash.css','utf8'),{loader:'css',minify:true,charset:'utf8'});
files.set('dash.css',css.code);
files.set('ling.bin',gzipSync(readFileSync('ling.glb'),{level:9}));
const hash=createHash('sha256').update(html);
for(const [name,body] of files){
  hash.update(name).update(body);writeFileSync('web/'+name,body);
}
const rev=hash.digest('hex').slice(0,12),imports={};
for(const file of files.keys())if(file.endsWith('.js'))imports['./web/'+file]='./web/'+file+'?v='+rev;
// The browser profiling tools import the classes used by the live renderer.
imports['./draw.js']=imports['./camera.js']=imports['./web/game.js'];
const map='<script type="importmap">'+JSON.stringify({imports},null,2)+'</script>\n';
const preloads=['game','chunk'].map(file=>'<link rel="modulepreload" href="'+imports['./web/'+file+'.js']+'">\n').join('');
const page=html.replace('</head>',map+preloads+'</head>')
  .replace(/\.\/web\/(?:dash\.css|game\.js)(?=">)/g,file=>file+'?v='+rev);
if(!process.env.PREVIEW&&page!==source)writeFileSync('index.html',page);
console.log('https://cxcboss.github.io/rain-parking/?v='+rev);
