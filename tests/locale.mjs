// Run npm start and node crazygames/build.mjs first. Test the exact portal
// bundle inside an iframe. The SDK double never calls production services.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {languageFor} from '../language.js';
const base=process.env.BASE||'http://127.0.0.1:8719/';
const apple=process.argv.includes('webkit');
const edge=process.argv.includes('edge');
const edgeOptions=process.env.EDGE_PATH?{executablePath:process.env.EDGE_PATH}:{channel:'msedge'};
const browser=await (apple?webkit:chromium).launch(apple?{}:
  edge?{...edgeOptions,chromiumSandbox:true}:{channel:'chrome'});
const errors=[];
async function check(locale,platform,mobile){
  const width=mobile?320:907,height=mobile?568:510;
  const p=await browser.newPage({locale,viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  if(platform)await p.clock.install();
  p.on('pageerror',e=>errors.push(e.message));
  const lang=languageFor(platform??locale),english=lang==='en';
  const start=Date.now();
  let f=p;
  if(platform!==null){
    await p.route('**/embed.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{border:0;margin:0}iframe{display:block;width:100vw;height:100vh}</style><iframe src="./crazygames/dist/"></iframe>'}));
    await p.route('https://sdk.crazygames.com/**',r=>!platform?r.abort():r.fulfill({contentType:'text/javascript',body:
      'window.events=[];window.CrazyGames={SDK:{init:async()=>{},user:{systemInfo:'+JSON.stringify({locale:platform,device:{type:mobile?'mobile':'desktop'}})+'},game:{loadingStart:()=>events.push(2),loadingStop:()=>events.push(3),settings:{muteAudio:true},addSettingsChangeListener:f=>window.updateSettings=f,gameplayStart:()=>events.push(1),gameplayStop:()=>events.push(0)}}}'}));
    await p.goto(base+'embed.html');
    f=p.frames().find(q=>q!==p.mainFrame());
  }else await p.goto(base);
  const id=k=>f.locator('#'+k),click=k=>mobile?id(k).tap():id(k).click();
  await f.waitForSelector('#game[aria-busy=false]');
  const ready=Date.now()-start;
  assert.ok(ready<20000);
  assert.equal(await f.locator('html').getAttribute('lang'),lang);
  assert.equal(await f.title(),lang!=='zh-CN'?'Will It Park?':'泊车日常');
  if(platform!==null){
    assert.equal(await id('home').isVisible(),false);
    assert.equal(await id('controls').isVisible(),true);
    assert.equal(await id('number').textContent(),'01');
    if(platform)assert.deepEqual(await f.evaluate(()=>window.events),[2,3,1]);
    await click('levels');await click('homeLink');
  }
  assert.equal(await id('playLabel').textContent(),({en:'Play',es:'Jugar',pt:'Jogar','zh-CN':'开始游戏'})[lang]);
  assert.ok(await id('camera').isEnabled());
  if(platform!==null)assert.equal(await f.locator('#expand,.rotate').count(),0);
  if(platform){
    assert.ok(await id('music').isDisabled());
    await f.evaluate(()=>window.updateSettings({muteAudio:false}));
    assert.ok(await id('music').isEnabled());
  }
  const clean=async()=>{
    if(lang==='zh-CN')return;
    const text=await f.evaluate(()=>document.body.innerText+[...document.querySelectorAll('[aria-label]')].map(b=>b.ariaLabel||b.getAttribute('aria-label')).join(' '));
    assert.doesNotMatch(text,/\p{Script=Han}/u);
  };
  if(mobile){
    assert.equal(await id('quickArrows').getAttribute('aria-pressed'),'true');
    await click('quickWheel');
    assert.equal(await id('quickWheel').getAttribute('aria-pressed'),'true');
  }
  await clean();await click('play');
  if(mobile)await id('wheel').waitFor();
  if(lang==='es'||lang==='pt'){
    assert.equal(await id('goal').textContent(),'De frente');
    assert.equal(await id('wheel').getAttribute('aria-label'),'Volante');
  }
  await id('controls').waitFor();
  const frame=()=>f.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await frame();
  const playable=Date.now()-start;
  assert.ok(playable<20000);
  await clean();
  await click('levels');await clean();
  assert.ok(await id('menuTitle').evaluate(b=>b.scrollWidth<=b.clientWidth+1));
  await click('browse');assert.equal(await f.locator('.stage').count(),100);
  await clean();assert.equal(await f.locator('.stage:enabled').count(),1);
  await click('jump61');assert.ok(await id('stage80').isDisabled());
  await click('site-daily');await clean();assert.equal(await f.locator('.stage:enabled:visible').count(),3);
  await click('backMenu');await click('homeLink');await click('special');await id('job81').waitFor();await clean();
  assert.ok(await id('job81').isEnabled());await click('fleet3');await id('job141').waitFor();await clean();
  await click('backMenu');await click('pick');await click('stage01');await frame();
  await click('levels');await clean();await click('homeLink');await click('customize');
  for(const key of ['looks','exterior','tabplate','interior']){await click(key);await clean()}
  await click('finish');
  if(platform){
    assert.deepEqual(await f.evaluate(()=>window.events),[2,3,1,0,1,0,1,0]);
    assert.equal(await f.evaluate(()=>localStorage.getItem('willitpark.cg.v1.dailyStage')),'0');
    assert.equal(await f.evaluate(()=>localStorage.getItem('citypark.v2.dailyStage')),null);
    await click('play');await frame();
    await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+500)));
    const tick=async ms=>{for(let n=ms;n>0;n-=240)await p.clock.fastForward(Math.min(n,240))};
    await p.keyboard.down('w');await tick(3752);await p.keyboard.up('w');await tick(1800);
    await id('next').waitFor();
    if(lang==='es'||lang==='pt')assert.equal(await id('next').textContent(),lang==='es'?'Siguiente':'Próxima');
    await click('choose');
    assert.equal(await f.locator('.stage:enabled').count(),2);
    await p.clock.resume();
    await p.reload();f=p.frames().find(q=>q!==p.mainFrame());
    if(mobile)assert.equal(await id('quickWheel').getAttribute('aria-pressed'),'true');
    await click('pick');
    assert.equal(await f.locator('.stage:enabled').count(),2);
    assert.ok(await id('stage02').isEnabled()&&await id('stage03').isDisabled());
    if(english){
      await f.evaluate(()=>{
        localStorage.removeItem('willitpark.cg.v1.career.v1');
        localStorage.setItem('willitpark.cg.v1.classic.best.0','93');
      });
      await p.reload();f=p.frames().find(q=>q!==p.mainFrame());
      await id('takeKeys').waitFor();
      assert.equal(await id('rebate').textContent(),'Best score from 1 level · 26 coins');
      await click('takeKeys');
      await p.reload();f=p.frames().find(q=>q!==p.mainFrame());
      await id('play').waitFor();
      assert.equal(await id('wallet').textContent(),'26');
      assert.ok(!await id('returning').isVisible());
    }
  }
  console.log({locale,platform,width,ready,playable});
  await p.close();
}
try{
  for(const args of [['zh-TW',null,false],['en-US',null,true],['de-DE',null,false],['zh-CN','en-US',false],['en-US','zh-CN',true],['zh-CN','',true],['es-AR',null,true],['pt-PT',null,false],['en-US','es-MX',false],['zh-CN','pt_BR',true]])await check(...args);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
