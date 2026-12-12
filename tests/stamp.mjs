// GitHub Pages serves the source tree directly. An HTML query alone cannot
// invalidate cached ESM dependencies, which have their own request URLs.
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';

const source=readFileSync('index.html','utf8');
const html=source.replace(/<script type="importmap">[\s\S]*?<\/script>\n/,'')
  .replace(/(\.\/(?:dash\.css|draw\.js|game\.js))\?v=[a-f0-9]+/g,'$1');
const modules=readdirSync('.').filter(f=>/^[\w-]+\.js$/.test(f)).sort();
const hash=createHash('sha256').update(html);
for(const name of [...modules,'dash.css','ling.glb'])hash.update(name).update(readFileSync(name));
const rev=hash.digest('hex').slice(0,12);
const imports=Object.fromEntries(modules.map(name=>['./'+name,'./'+name+'?v='+rev]));
const map='<script type="importmap">'+JSON.stringify({imports},null,2)+'</script>\n';
const result=html.replace('<link rel="modulepreload"',map+'<link rel="modulepreload"')
  .replace(/\.\/(?:dash\.css|draw\.js|game\.js)(?=">)/g,file=>file+'?v='+rev);
if(result!==source)writeFileSync('index.html',result);
console.log('https://cxcboss.github.io/rain-parking/?v='+rev);
