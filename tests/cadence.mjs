// Measure the actual game page in regular, foreground Chrome. No fake clock,
// browser flags that unlock frame rate, injected game state or readPixels loop.
import {chromium} from 'playwright';
const base=process.env.BASE||'http://127.0.0.1:8719/';
const width=Number(process.env.WIDTH)||1280,height=Math.round(width*9/16);
const browser=await chromium.launch({channel:'chrome',headless:false});
try{
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:Number(process.env.DPR)||1});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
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
  for(const [stage,mode] of [[1,0],[1,1],[3,1],[22,0],[22,1],[60,0],[60,1]]){
    if(entries<stage)continue;
    await p.locator('#levels').click();await p.locator('#browse').click();
    await p.locator('#chapter'+Math.ceil(stage/10)).click();
    await p.locator('#stage'+String(stage).padStart(2,'0')).click();
    while(view!==mode){await p.keyboard.press('c');view=(view+1)%3}
    await p.waitForTimeout(700);
    if(stage===22)await p.keyboard.press('f');
    const key=stage===3?'s':'w';
    if(stage===3)await p.keyboard.down('d');
    if(stage!==22)await p.keyboard.down(key);
    const results=await observe(2450);
    if(stage!==22)await p.keyboard.up(key);
    if(stage===3)await p.keyboard.up('d');
    rows.push({stage,mode,...results});
  }
  console.log(JSON.stringify({entries,...data,rows,errors}));
}finally{await browser.close()}
