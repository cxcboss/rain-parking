import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {STAGES} from '../levels.js';
import {paths} from './special.mjs';

const apple=process.argv[2]==='webkit';
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
const dir='output/playwright/jobs-'+(apple?'webkit':'chrome');
mkdirSync(dir,{recursive:true});
try{
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||/切换至俯视|WebGL 初始化失败/.test(m.text()))errors.push(m.text())});
  p.setDefaultTimeout(15000);
  if(process.env.BASE)p.setDefaultNavigationTimeout(45000);
  await p.addInitScript(start=>{
    const scores=Object.fromEntries(Array.from({length:8},(_,i)=>[i,90]));
    for(let i=0;i<80;i++)scores[start+i]=90;
    localStorage.setItem('citypark.v2.career.v1',JSON.stringify({scores,dailyCount:100,converted:true}));
  },STAGES.length);
  await p.clock.install();
  await p.goto((process.env.BASE||'http://127.0.0.1:8719/').split('#')[0]+'#freight');
  const id=k=>p.locator('#'+k),tap=k=>id(k).tap();
  const tick=async ms=>{for(let t=ms;t>0;t-=400)await p.clock.fastForward(Math.min(t,400))};
  await id('job81').waitFor();
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+900)));
  for(const i of paths.keys()){
    if(i%20===0)await tap('fleet'+Math.floor(i/20));
    const job='job'+(81+i);
    await tap(job);await tick(50);
    assert.equal(await id('number').textContent(),'TVBD'[Math.floor(i/20)]+String(i%20+1).padStart(2,'0'));
    assert.ok(!await id('garage').isVisible());
    if([3,6,11,15,18,19,25,32,37,44,51,58,63,67,72,78].includes(i)){
      assert.equal(await id('target').textContent(),await id('number').textContent());
      await p.keyboard.press('f');await tick(480);
      assert.equal(await id('beacon').textContent(),await id('number').textContent());
      assert.ok(await id('beacon').isVisible());
    }
    assert.equal(await id('street').evaluate(el=>el.getContext('webgl').getError()),0,job);
    if(i%20===19||i%20===0||i===63||i===78){
      await p.screenshot({path:dir+'/'+job+'.jpg',quality:90});
      await tap('levels');assert.ok(await id('view1').isVisible());await tap('view1');await tick(100);
      assert.ok(await id('cabin').isVisible());
      await p.screenshot({path:dir+'/'+job+'-seat.jpg',quality:92});
      if(i%20===19){await tap('levels');await tap('view2');await tick(80);assert.ok(!await id('cabin').isVisible())}
      for(const [s,ms,d] of paths[i]){
        const steer=s>0?'d':'a';
        if(s){await p.keyboard.down(steer);await tick(800)}
        const key=(d??(i===0||i===60?-1:1))>0?'w':'s';
        await p.keyboard.down(key);await tick(ms);await p.keyboard.up(key);
        if(s)await p.keyboard.up(steer);
        await tick(1200);
        if(i===63&&s===-1)await p.screenshot({path:dir+'/turn-seat.jpg',quality:94});
      }
      await tick(1200);await id('results').waitFor();
      assert.ok(Number(await id('points').textContent())>=85,job);
      await tap('choose');
    }else{
      await tap('levels');await tap('browse');
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 80 rendered depots, first and last of each vehicle and two trailer U-turns, no WebGL errors');
}finally{await browser.close()}
