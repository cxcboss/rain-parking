import {veteran} from './driver.mjs';
// Drive the first bay with timed inputs and inspect the real result dialog.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium,webkit} from 'playwright';

const apple=process.argv[2]==='webkit',engine=apple?'webkit':'chrome';
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
try{
  const dir='output/playwright/results-'+engine;
  mkdirSync(dir,{recursive:true});
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await p.addInitScript(veteran);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  const id=k=>p.locator('#'+k),tap=k=>id(k).tap(),read=k=>id(k).textContent();
  await p.addInitScript(()=>{
    for(const key of ['fullscreenEnabled','webkitFullscreenEnabled'])Object.defineProperty(document,key,{value:false});
  });
  await p.clock.install();
  await p.goto(process.env.BASE||'http://127.0.0.1:8719/');
  await tap('play');await id('left').waitFor();
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+650)));
  async function tick(ms){
    for(let t=ms;t>0;t-=200)await p.clock.fastForward(Math.min(t,200));
  }
  async function check(name){
    const bad=await p.evaluate(()=>{
      const dialog=document.getElementById('results'),panel=dialog.getBoundingClientRect();
      const errors=[];
      if(!dialog.open||panel.x<0||panel.y<0||panel.right>innerWidth||panel.bottom>innerHeight||
         dialog.scrollWidth>dialog.clientWidth||dialog.scrollHeight>dialog.clientHeight)errors.push('panel');
      for(const b of dialog.querySelectorAll('button,#stats,#losses,#roundTitle')){
        if(!b.getClientRects().length)continue;
        const r=b.getBoundingClientRect();
        if(r.left<panel.left||r.right>panel.right||r.top<panel.top||r.bottom>panel.bottom||
           b.scrollWidth>b.clientWidth+1)errors.push(b.id+' bounds');
        if(b.tagName==='BUTTON'&&(r.width<44||r.height<44||
           !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))))errors.push(b.id+' tap');
      }
      return errors;
    });
    assert.deepEqual(bad,[],name);
    assert.equal(await read('backResult'),'返回主页');
    await p.screenshot({path:dir+'/'+name+'.png'});
  }
  async function park(ms){
    await p.keyboard.down('w');await tick(ms);await p.keyboard.up('w');await tick(2500);
    await id('results').waitFor();
    const score=Number(await read('points'));
    const costs=(await p.locator('#losses b').allTextContents()).map(s=>Number(s.slice(1)));
    assert.equal(costs.reduce((n,c)=>n-c,100),score);
    assert.deepEqual(costs,[...costs].sort((a,b)=>b-a));
    assert.equal(await id('losses').isVisible(),score<100);
    assert.equal(await id('next').isVisible(),score>=60);
    return score;
  }
  assert.equal(await park(3100),54);
  assert.equal(await read('headline'),'还差 6 分通关');
  await check('short');
  for(const [width,height] of [[320,568],[500,280],[844,390]]){
    await p.setViewportSize({width,height});await tick(150);await check('short-'+width);
  }
  await tap('repeat');await tick(100);
  assert.equal(await park(3150),71);await check('pass');
  await tap('choose');await tap('backMenu');await check('back');
  await tap('repeat');await tick(100);
  assert.equal(await park(3580),100);await check('perfect');
  await tap('backResult');await id('play').waitFor();
  assert.equal(await read('wins'),'48');
  // A WebView can stay physically upright during a landscape game.
  await p.setViewportSize({width:320,height:568});await tick(150);
  await tap('homeToolsRotate');await tick(150);
  assert.ok(await p.locator('html.cw').count());
  assert.equal(await read('homeNumber'),'第 02 关');
  await tap('pick');await tap('stage01');await tap('horn');await p.clock.fastForward(24000);
  assert.equal(await park(3150),65);
  assert.equal(await p.locator('#losses [role=listitem]').count(),3);
  await check('rotated');
  await tap('next');await tick(100);
  assert.equal(await read('number'),'02');
  await tap('levels');await tap('homeLink');
  await tap('homeToolsRotate');await tick(150);
  await p.setViewportSize({width:844,height:390});await tick(150);
  await tap('pick');await tap('stage01');await tap('levels');
  assert.equal(await p.locator('#pauseGarage').count(),0);
  await p.screenshot({path:dir+'/pause.png'});
  await tap('setup');await tap('wheelLayout');await tap('resume');await tap('resume');
  await p.clock.resume();await p.reload();await tap('play');await id('wheel').waitFor();
  assert.ok(!await id('left').isVisible());
  await tap('horn');await p.clock.fastForward(100000);await id('results').waitFor();
  assert.ok(!await id('score').isVisible()&&!await id('losses').isVisible());
  await check('timeout');
  await tap('backResult');await id('play').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,'short, pass, perfect, timeout, home, landscape pause and saved wheel');
}finally{await browser.close()}
