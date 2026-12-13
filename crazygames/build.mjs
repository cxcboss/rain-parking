// Reuse the file:// build so the portal only needs one self-contained file.
import '../tests/offline.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(p,'utf8');
const offline=read('output/泊车日常.html');
const entry='<script type="module">';
if(offline.split(entry).length!==2||offline.includes('import.meta.url'))throw Error('Check bundled game entry');
const html=offline.replace(entry,()=>entry+'\n'+read('crazygames/boot.js')+'\n')
  .replace('<title>泊车日常</title>','<title>Will It Park?</title>');
if(Buffer.byteLength(html)>20e6)throw Error('Over the mobile download limit');
mkdirSync('crazygames/dist',{recursive:true});
writeFileSync('crazygames/dist/index.html',html);
console.log('CrazyGames',Buffer.byteLength(html),'bytes',createHash('sha256').update(html).digest('hex'));
