import {veteran} from './driver.mjs';
// Compare repeated stage selection and switching between two car models.
// Timings include synchronous layout, excluding GPU work and presentation.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
try{
  const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  await p.addInitScript(veteran);
  await p.goto(process.env.BASE||'http://127.0.0.1:8719/');
  await p.waitForSelector('#game[aria-busy=false]');
  await p.waitForTimeout(1000);
  const result=await p.evaluate(async()=>{
    const {Scene}=await import('./draw.js');
    const timings={},counts={draw:0,tune:0,reads:0,changes:0,uploads:0};
    const frame=()=>new Promise(r=>requestAnimationFrame(r));
    const observe=(obj,key,field)=>{
      const method=obj[key];
      obj[key]=function(...args){counts[field]++;return method.apply(this,args)};
    };
    observe(Scene.prototype,'draw','draw');
    observe(Scene.prototype,'tune','tune');
    observe(Storage.prototype,'getItem','reads');
    observe(WebGLRenderingContext.prototype,'bufferData','uploads');
    const observer=new MutationObserver(list=>{
      for(const m of list)if(m.target.matches('.stage'))counts.changes++;
    });
    observer.observe(document,{attributes:true,subtree:true});
    const cycle=['pick','site-old','site-all','backMenu','customize','looks','exterior',
      'tabfinish','tabpaint','tabmodel','model-mini','model-gt','cancelShop'];
    for(let i=0;i<12;i++){
      for(const k of cycle){
        await frame();
        const el=document.getElementById(k);
        if(!el.getClientRects().length)throw Error('missing action '+k);
        const t=performance.now();
        el.click();
        void document.body.offsetWidth;
        (timings[k]??=[]).push(performance.now()-t);
      }
      if(!i)counts.uploads=0;
    }
    for(const k in timings){
      const list=timings[k].sort((a,b)=>a-b);
      timings[k]=+(0.5*(list[5]+list[6])).toFixed(2);
    }
    await frame();await frame();
    const active=counts.draw;
    for(let i=0;i<10;i++)await frame();
    return {medianMs:timings,counts,idleDraws:counts.draw-active};
  });
  console.log(JSON.stringify(result));
  assert.ok(result.counts.draw>0&&result.counts.tune>0);
  assert.equal(result.idleDraws,0,'idle home must sleep');
  assert.equal(result.counts.uploads,0,'switching warm car models must reuse their buffers');
}finally{await browser.close()}
