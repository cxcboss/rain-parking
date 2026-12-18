// Measure the actual game page in regular, foreground Chrome. No fake clock,
// browser flags that unlock frame rate, injected engine state or readPixels loop.
import {chromium} from 'playwright';
import {sequence} from './routes.mjs';
const base=process.env.BASE||'http://127.0.0.1:8719/';
const width=Number(process.env.WIDTH)||1280,height=Math.round(width*9/16);
const browser=await chromium.launch({channel:'chrome',headless:false});
try{
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:Number(process.env.DPR)||1});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  // Profile late stages with a saved campaign, without altering the renderer.
  await p.addInitScript(prefix=>{
    const scores=Object.fromEntries(Array.from({length:99},(_,i)=>[i,75]));
    localStorage.setItem(prefix+'career.v1',JSON.stringify({converted:true,dailyCount:100,scores}));
  },base.includes('/crazygames/')?'willitpark.cg.v1.':'citypark.v2.');
  await p.goto(base);
  await p.waitForSelector('#game[aria-busy=false]');
  await p.locator('#play').click();
  const entries=await p.locator('.stage').count();
  const data=await p.evaluate(()=>{
    const canvas=document.getElementById('street');
    const gl=canvas.getContext('webgl'),info=gl?.getExtension('WEBGL_debug_renderer_info');
    return {pixels:[canvas.width,canvas.height],gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown'};
  });
  const observe=duration=>p.evaluate(async duration=>{
    const times=[];
    let start=await new Promise(requestAnimationFrame),last=start;
    while(last<start+duration){
      const now=await new Promise(requestAnimationFrame);times.push(now-last);last=now;
    }
    times.sort((a,b)=>a-b);
    const round=n=>Math.round(n*10)/10;
    return {fps:round(times.length*1e3/(last-start)),p95:round(times[Math.floor(times.length*.95)]),long:times.filter(d=>d>16.9).length};
  },duration);
  const rows=[];
  let view=0;
  const views=[[1,0],[1,1],[3,1],[22,0],[22,1],[60,0],[60,1]];
  if(process.env.EXTRA)views.push([28,1],[46,0],[71,0],[75,1],[82,0],[95,1],[100,0]);
  for(const [stage,mode] of views){
    await p.locator('#levels').click();await p.locator('#browse').click();

    await p.locator('#stage'+String(stage).padStart(2,'0')).click();
    while(view!==mode){await p.keyboard.press('c');view=(view+1)%3}
    await p.waitForTimeout(700);
    if(stage===22)await p.keyboard.press('f');
    // Use the opening manoeuvre. Driving straight ahead on a reverse
    // start can trigger a pedestrian result and measure an idle dialog.
    const [drive,steer]=sequence(stage-1).find(([d])=>d);
    const keys=stage===22?[]:[steer<0?'a':steer>0?'d':null,drive<0?'s':'w'].filter(Boolean);
    for(const key of keys)await p.keyboard.down(key);
    const results=await observe(2450);
    for(const key of keys)await p.keyboard.up(key);
    if(await p.locator('#results').isVisible())throw Error('stage '+stage+' ended during measurement');
    rows.push({stage,mode,...results});
  }
  // Submit mouse movement at display cadence while a real pointer is held.
  // Count the game's actual floor draw calls, independently of browser RAF.
  await p.locator('#garage').click();await p.waitForTimeout(650);
  await p.mouse.move(225,320);await p.mouse.down();
  const garage=await p.evaluate(async()=>{
    const surface=document.querySelector('#orbit'),gl=document.querySelector('#street').getContext('webgl');
    const draw=gl.drawArrays,upload=gl.bufferData;
    let frames=0,uploads=0;
    gl.drawArrays=function(...a){frames++;return draw.apply(this,a)};
    gl.bufferData=function(...a){uploads++;return upload.apply(this,a)};
    const raf=()=>new Promise(requestAnimationFrame);
    const start=await raf();let now=start;
    while(now-start<2450){
      surface.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,pointerType:'mouse',
        clientX:225+166*Math.sin((now-start)/279),clientY:320,bubbles:true}));
      now=await raf();
    }
    gl.drawArrays=draw;gl.bufferData=upload;
    return {frames,fps:Math.round(frames*1e4/(now-start))/10,uploads};
  });
  await p.mouse.up();
  console.log(JSON.stringify({entries,...data,rows,garage,errors}));
  if(!garage.frames||garage.uploads||errors.length)throw Error('garage or browser error');
}finally{await browser.close()}
