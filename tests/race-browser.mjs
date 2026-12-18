// While the mode is suspended, verify both keyboard access and old links.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {mkdirSync} from 'node:fs';
import {races} from './race-routes.mjs';

const base=process.env.BASE||'http://127.0.0.1:8719/';
const apple=process.argv[2]==='webkit',tag=apple?'webkit':'chrome';
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
try{
  const out='output/rival';
  mkdirSync(out,{recursive:true});
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||/切换至俯视|车模加载失败/.test(m.text()))errors.push(m.text())});
  p.setDefaultTimeout(15000);
  const id=k=>p.locator('#'+k),read=k=>id(k).textContent(),click=k=>id(k).click();
  const shot=k=>p.screenshot({path:out+'/'+tag+'-'+k+'.jpg',quality:93});
  const tick=async ms=>{for(let t=ms;t>0;t-=200)await p.clock.fastForward(Math.min(t,200))};
  await p.clock.install();await p.goto(base);
  await id('game').locator('[aria-label="游戏入口"]').waitFor();
  await shot('home');
  if(!await id('rush').count()){
    await p.keyboard.press('b');
    assert.ok(!await id('stages').isVisible());
    await p.goto(base.split('#')[0]+'#race');await p.reload();
    await id('stage01').waitFor();
    assert.equal(await p.locator('.stage:visible').count(),100);
    assert.equal(await p.locator('#raceTab,#race01').count(),0);
    assert.deepEqual(errors,[]);
    console.log(tag,'PASS suspended mode, old shortcut and links',base);
  }else await raceRegression();

  // Keep the original driving suite ready for reactivation.
  async function raceRegression(){
    await p.keyboard.press('b');await id('stages').waitFor();
    await shot('list');
    assert.equal(await read('completed'),'0 / 15');
    await click('dailyTab');assert.equal(await read('completed'),'0 / 100');
    await click('raceTab');assert.equal(await p.locator('.stage:visible').count(),15);
    await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+800)));
    for(const [i,moves] of races.entries()){
      if(i)await click('choose');
      await click('race'+String(i+1).padStart(2,'0'));
      await tick(50);
      if(i===2||i===3){await p.keyboard.press('c');await tick(40)}
      if(i===4){await p.keyboard.press('c');await tick(40)}
      if(i===7)await shot('gate');
      if(i>9)await shot('approach-'+(i+1));
      const held=new Set();
      for(const [d,s,t] of moves){
        const keys=new Set([d?'w':null,s>0?'d':s<0?'a':null].filter(Boolean));
        for(const k of held)if(!keys.has(k)){await p.keyboard.up(k);held.delete(k)}
        for(const k of keys)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}
        await tick(t);
        if(s&&i===5&&moves[0][2]===t)await shot('turn');
      }
      assert.ok(await id('results').isVisible(),'race '+(i+1));
      assert.equal(await read('headline'),'抢位成功','race '+(i+1));
      assert.equal(await id('next').isVisible(),i!==14);
    }
    await shot('won');await click('choose');
    assert.equal(await read('completed'),'15 / 15');
    await click('race03');await tick(400);
    await p.keyboard.press('f');await tick(120);
    const first=await read('beacon');await p.keyboard.press('f');await tick(120);
    assert.notEqual(await read('beacon'),first);
    await click('levels');const n=await read('seconds');await tick(2000);
    assert.equal(await read('seconds'),n);
    await click('resume');await tick(19600);
    assert.equal(await read('headline'),'车位被抢');
    await shot('lost');
    await click('repeat');await tick(300);
    assert.ok(!await id('results').isVisible());
    await click('levels');await click('browse');await click('dailyTab');await click('stage02');await tick(120);
    assert.equal(await read('goal'),'倒入');
    assert.deepEqual(errors,[]);
    console.log(tag,'PASS race 15/15, two series, hint, loss, pause and retry',base);
  }
}finally{await browser.close()}
