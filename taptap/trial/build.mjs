import {build} from 'esbuild'
import {copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for(const file of ['studio.webp','ripple.webp'])copyFileSync('../../'+file,file)
for(const file of ['horn.mp3','finish.mp3','crash.mp3'])copyFileSync('../../web/touch/assets/'+file,file)
await build({entryPoints:['source.js'],bundle:true,format:'iife',define:{'import.meta.url':'document.baseURI'},minify:true,target:'es2020',outfile:'play.js'})
