// Real requestAnimationFrame cadence and a separate unpaced, GPU-fenced throughput probe.
import {chromium} from 'playwright';
const unpaced=!!process.env.UNPACED;
const browser=await chromium.launch({channel:'chrome',headless:!process.env.VISIBLE,
  args:unpaced?['--disable-frame-rate-limit','--disable-gpu-vsync']:[]});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 await p.route('**/profile.html',route=>route.fulfill({contentType:'text/html',body:'<canvas id="world"></canvas><canvas id="fascia"></canvas>'}));
 await p.goto((process.env.BASE||'http://127.0.0.1:8719/')+'profile.html');
 p.on('pageerror',console.error);
 const rows=await p.evaluate(async()=>{
   const {Scene,maps}=await import('./draw.js'),{Drive}=await import('./lot.js'),{Cabin}=await import('./cabin.js');
   const sc=new Scene(document.querySelector('#world'),await maps()),cab=new Cabin(document.querySelector('#fascia'));
   if(!sc.gt)throw Error("Expected the Blender car in the render benchmark");
   sc.tune({paint:0xf3891a,kit:0,rim:0,sticker:1,wheel:'#171d25',trim:'#948071',charm:1});
   sc.size(1280,720);
   const gl=sc.gl,info=gl.getExtension('WEBGL_debug_renderer_info');
   const out=[info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown'];
   const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   for(const [stage,mode] of [[0,0],[0,1],[2,1],[21,1],[59,0],[59,1]]){
     sc.cam.mode=mode;sc.cam.initial=true;sc.cam.look=0;sc.cam.feed='auto';
     const g=new Drive(stage);
     function frame(n){
       g.update(1/120,{drive:stage?-.31:.36,steer:stage?.4:.08});
       sc.draw(g,1/120,n/120);if(mode)cab.draw(sc,g,n/120);
     }
     for(let n=0;n<20;n++)frame(n);
     fence();
     const samples=[],raf=()=>new Promise(requestAnimationFrame);
     let last=await raf();
     for(let n=0;n<90;n++){frame(n);const t=await raf();samples.push(t-last);last=t}
     const fps=90000/samples.reduce((a,b)=>a+b,0);
     let draws=0,tris=0;
     const original=gl.drawElements;
     gl.drawElements=function(...args){draws++;tris+=args[1]/3;return original.apply(this,args)};
     const multi=sc.multi?.multiDrawElementsWEBGL;
     if(multi)sc.multi.multiDrawElementsWEBGL=function(...args){
       draws++;
       for(let i=0;i<args[6];i++)tris+=args[1][args[2]+i]/3;
       return multi.apply(this,args);
     };
     frame(91);gl.drawElements=original;
     if(multi)sc.multi.multiDrawElementsWEBGL=multi;
     fence();
     const start=performance.now();
     for(let n=0;n<120;n++)frame(n);
     fence();
     const ms=(performance.now()-start)/120;
     if(gl.getUniform(sc.solid.prog,sc.solid.useProbe)!==1||gl.getError()!==gl.NO_ERROR)
       throw Error("Environment probe disabled or WebGL error on stage "+(stage+1));
     out.push({stage:stage+1,mode,pixels:[sc.W,sc.H],fps:+fps.toFixed(1),p95:samples.sort((a,b)=>a-b)[85],batchMs:+ms.toFixed(2),draws,tris});
   }
   return out
 });
 console.log(JSON.stringify({unpaced,rows}));
}finally{await browser.close()}
