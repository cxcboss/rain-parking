// Count real submissions at fixed camera poses and motion seeds. These are
// workload counters, not FPS. tests/cadence.mjs measures the foreground game.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 await p.route('**/workload.html',r=>r.fulfill({contentType:'text/html',body:'<canvas id="world"></canvas><canvas id="fascia"></canvas>'}));
 await p.goto((process.env.BASE||'http://127.0.0.1:8719/')+'workload.html');
 const result=await p.evaluate(async({all,fallback,shadows})=>{
   if(fallback){
     const get=WebGLRenderingContext.prototype.getExtension;
     WebGLRenderingContext.prototype.getExtension=function(name){
       return name==='WEBGL_multi_draw'||name==='OES_vertex_array_object'?null:get.call(this,name);
     };
   }
   const {Scene,maps}=await import('./draw.js'),{Drive,rnd}=await import('./lot.js'),{Cabin}=await import('./cabin.js');
   const {STAGES,ROUTES}=await import('./levels.js');
   const sc=new Scene(document.querySelector('#world'),await maps()),cab=new Cabin(document.querySelector('#fascia'));
   sc.tune({model:'gt',paint:0x13969a,kit:0,rim:0,sticker:0,wheel:'#171d25',trim:'#948071',charm:1});
   const gl=sc.gl,rows=[];
   let tris=0,calls=0,bytes=0,lines=0,uniforms=0;
   const measure=(obj,key,fn)=>{
     const original=obj[key];obj[key]=function(...args){fn(...args);return original.apply(this,args)};
   };
   measure(gl,'drawElements',(_,count)=>{calls++;tris+=count/3});
   measure(gl,'drawArrays',(_,start,count)=>{calls++;tris+=count/3});
   if(sc.multi)measure(sc.multi,'multiDrawElementsWEBGL',(_,counts,start,type,offsets,offset,n)=>{
     calls++;for(let i=0;i<n;i++)tris+=counts[start+i]/3;
   });
   for(const method of ['uniform1i','uniform1f','uniform2f','uniform3f','uniform3fv','uniform4f','uniformMatrix3fv','uniformMatrix4fv'])
     measure(gl,method,()=>uniforms++);
   measure(gl,'bufferData',(_,data)=>bytes+=data.byteLength||0);
   measure(cab.c,'lineTo',()=>lines++);
   const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   const retries=[];
   for(const i of all?STAGES.keys():[0,2,9,21,36,37,50,59,60,70,74,79,80,90,94,99,100,110,114]){
     const g=new Drive(i,rnd(632));
     sc.size(1280,720);
     for(const mode of [0,1,2]){
       sc.cam.mode=mode;sc.cam.initial=true;sc.cam.look=0;sc.cam.feed='auto';
       const paint=n=>{sc.draw(g,1/120,n/120);if(mode===1)cab.draw(sc,g,n/120)};
       for(let j=0;j<4;j++)paint(j);
       fence();calls=tris=lines=uniforms=0;
       const frames=24;
       for(let j=0;j<frames;j++){g.update(1/120,{drive:.35,steer:.12});paint(j+4)}
       fence();
       if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error in '+(i+1));
       rows.push([i+1,mode,Math.round(tris/frames),Math.round(calls/frames),Math.round(lines/frames),Math.round(uniforms/frames)]);
     }
     if(i===ROUTES.length-1||i===STAGES.length-1){
       // Warm the same participants before checking map uploads. Randomizing
       // the bystanders here would also count their first-use walking meshes.
       const samples=[],parked=sc.parked[0];
       g.random=rnd(632);g.reset();sc.cam.initial=true;sc.draw(g,0,0);fence();bytes=0;
       for(let j=0;j<5;j++){
         g.random=rnd(632);g.reset();sc.cam.initial=true;const t=performance.now();sc.draw(g,0,0);fence();samples.push(performance.now()-t);
       }
       retries.push({stage:i+1,medianMs:samples.sort((a,b)=>a-b)[2],bytes:bytes/5,reused:parked===sc.parked[0]});
     }
   }
   // A separate CPU microbenchmark. Move every actor each iteration so a
   // cached stationary patch cannot make the moving case look faster.
   const effects=[];
   if(shadows)for(const i of [2,21,37,70,74]){
     const g=new Drive(i,rnd(582)),times=[];
     for(let j=0;j<6;j++){
       const start=performance.now();
       for(let n=0;n<700;n++){
         for(const o of g.traffic)o.z+=.0001;
         sc.fx.build(g,n/120,false);
       }
       times.push((performance.now()-start)/.7);
     }
     effects.push({stage:i+1,actors:g.traffic.length,movingUs:times.sort((a,b)=>a-b)[3]});
   }
   return {rows,retries,effects};
 },{all:!!process.env.ALL,fallback:!!process.env.BASIC_GL,shadows:!!process.env.FX});
 console.table(result.rows.map(([stage,view,tris,draws,dashLines,uniforms])=>({stage,view,tris,draws,dashLines,uniforms})));
 console.log(JSON.stringify(result));
 assert.equal(result.retries.length,2);
 for(const r of result.retries)assert.ok(r.reused&&r.bytes===0,'map reuploaded on retry '+r.stage);
 assert.ok(result.rows.every(r=>r[2]>1000&&r[4]<=8),'empty frame or repeated fascia painting');
 if(!process.env.ALL&&!process.env.BASIC_GL){
   assert.ok(result.rows.every(r=>r[2]<740000&&r[5]<190),'representative scene rendering budget exceeded');
 }
}finally{await browser.close()}
