// Run npm start and node crazygames/build.mjs first. Test the exact portal
// bundle inside an iframe. The SDK double never calls production services.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {languageFor} from '../language.js';
const base=process.env.BASE||'http://127.0.0.1:8719/';
const apple=process.argv.includes('webkit');
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
const errors=[];
async function check(locale,platform,mobile){
  const width=mobile?320:907,height=mobile?568:510;
  const p=await browser.newPage({locale,viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  const english=languageFor(platform??locale)==='en';
  const start=Date.now();
  let f=p;
  if(platform!==null){
    await p.route('**/embed.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{border:0;margin:0}iframe{display:block;width:100vw;height:100vh}</style><iframe src="./crazygames/dist/"></iframe>'}));
    await p.route('https://sdk.crazygames.com/**',r=>!platform?r.abort():r.fulfill({contentType:'text/javascript',body:
      'window.events=[];window.CrazyGames={SDK:{init:async()=>{},user:{systemInfo:'+JSON.stringify({locale:platform,device:{type:mobile?'mobile':'desktop'}})+'},game:{settings:{muteAudio:true},addSettingsChangeListener:f=>window.updateSettings=f,gameplayStart:()=>events.push(1),gameplayStop:()=>events.push(0)}}}'}));
    await p.goto(base+'embed.html');
    f=p.frames().find(q=>q!==p.mainFrame());
  }else await p.goto(base);
  const id=k=>f.locator('#'+k),click=k=>mobile?id(k).tap():id(k).click();
  await f.waitForSelector('#game[aria-busy=false]');
  const ready=Date.now()-start;
  assert.ok(ready<20000);
  assert.equal(await f.title(),english?'Will It Park?':'泊车日常');
  assert.equal(await id('playLabel').textContent(),english?'Play':'开始游戏');
  assert.ok(await id('camera').isEnabled());
  if(platform!==null)assert.equal(await f.locator('#expand,.rotate').count(),0);
  if(platform){
    assert.ok(await id('music').isDisabled());
    await f.evaluate(()=>window.updateSettings({muteAudio:false}));
    assert.ok(await id('music').isEnabled());
  }
  const clean=async()=>{
    if(!english)return;
    const text=await f.evaluate(()=>document.body.innerText+[...document.querySelectorAll('[aria-label]')].map(b=>b.ariaLabel||b.getAttribute('aria-label')).join(' '));
    assert.doesNotMatch(text,/\p{Script=Han}/u);
  };
  await clean();await click('play');await id('controls').waitFor();
  const frame=()=>f.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await frame();
  const playable=Date.now()-start;
  assert.ok(playable<20000);
  await clean();
  await click('levels');await clean();
  assert.ok(await id('menuTitle').evaluate(b=>b.scrollWidth<=b.clientWidth+1));
  await click('browse');assert.equal(await f.locator('.stage').count(),80);
  await clean();await click('jump61');await click('stage80');await frame();
  await click('levels');await clean();await click('homeLink');await click('customize');
  for(const key of ['looks','exterior','tabplate','interior']){await click(key);await clean()}
  await click('finish');
  if(platform){
    assert.deepEqual(await f.evaluate(()=>window.events),[1,0,1,0]);
    assert.equal(await f.evaluate(()=>localStorage.getItem('willitpark.cg.v1.dailyStage')),'79');
    assert.equal(await f.evaluate(()=>localStorage.getItem('citypark.v2.dailyStage')),null);
  }
  console.log({locale,platform,width,ready,playable});
  await p.close();
}
try{
  for(const args of [['zh-TW',null,false],['en-US',null,true],['de-DE',null,false],['zh-CN','en-US',false],['en-US','zh-CN',true],['zh-CN','',true]])await check(...args);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
