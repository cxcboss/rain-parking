// Black-box migration, car locks, in-game purchases and the optional depot.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {paths} from './special.mjs';
const base=process.env.BASE||'http://127.0.0.1:8719/';
const apple=process.argv[2]==='webkit',browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
const out='output/playwright/career-'+(apple?'webkit':'chrome');
mkdirSync(out,{recursive:true});
try{
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(12000);
  const errors=[],loaded=[];
  p.on('request',r=>loaded.push(new URL(r.url()).pathname));
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||/切换至俯视|车模加载失败/.test(m.text()))errors.push(m.text())});
  const id=k=>p.locator('#'+k),tap=k=>id(k).tap(),read=k=>id(k).textContent();
  const shot=async k=>p.screenshot({path:out+'/'+k+'.jpg',quality:93});
  const tick=async ms=>{for(let t=ms;t>0;t-=320)await p.clock.fastForward(Math.min(t,320))};
  const press=async(key,t)=>{await p.keyboard.down(key);await tick(t);await p.keyboard.up(key)};
  await p.clock.install();
  await p.goto(base);await id('play').waitFor();
  assert.ok(!await id('returning').isVisible());
  assert.ok(!loaded.some(path=>/depots|ling\.|\.mp3/.test(path)));
  assert.match(await read('homeModel'),/卡罗拉/);
  await tap('customize');await tap('model-mini');assert.ok(await id('finish').isDisabled());
  await tap('interior');await tap('tabcharm');await tap('choice5');await tap('cancelShop');
  assert.equal(await read('wallet'),'0');
  await tap('play');await id('handoff').waitFor();await tap('handoff');
  await tap('levels');await tap('view1');
  for(const [width,height] of [[568,320],[844,390],[320,568],[390,844]]){
    await p.setViewportSize({width,height});await tick(100);
    // Native resize delivery can trail the simulated clock. Inspect the
    // button only once the cabin has actually painted the new viewport.
    await p.waitForFunction(([w,h])=>{
      const canvas=document.getElementById('cabin');
      return canvas.width*h===canvas.height*w;
    },[width,height]);
    const button=await id('feed').boundingBox();
    assert.ok(button.y>=0&&button.x>=0&&button.x+button.width<=width&&button.y+button.height<=height&&button.height>=44,JSON.stringify(button));
    assert.ok(await id('feed').evaluate(el=>{
      const r=el.getBoundingClientRect();
      return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
    }));
    await tap('feed');await tick(80);await shot('feed-'+width);
  }
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+800)));
  await press('w',3752);await tick(1800);
  assert.equal(await read('points'),'103');assert.match(await read('reward'),/金币 \+33/);
  await tap('next');await tick(50);assert.ok(await id('handoff').isVisible());
  await p.keyboard.press('h');await tick(1900);
  assert.ok(!await id('handoff').isVisible());
  await press('s',4165);await tick(1900);
  assert.match(await read('reward'),/钥匙挂件.*MINI/);
  await shot('keys');await tap('backResult');
  assert.equal(await read('wallet'),'66');
  await tap('customize');await tap('model-mini');assert.ok(await id('finish').isEnabled());
  await tap('interior');await tap('tabinlay');await tap('choice4');assert.ok(await id('finish').isDisabled());
  await tap('choice0');await tap('tabcharm');await tap('choice5');
  assert.match(await read('finish'),/购买并保存 · 19/);
  await tap('finish');assert.equal(await read('wallet'),'47');
  await tap('customize');await tap('model-sedan');await tap('interior');await tap('tabcharm');await tap('choice5');
  assert.doesNotMatch(await read('finish'),/购买/);await tap('cancelShop');
  await tap('pick');await tap('site-daily');assert.equal(await p.locator('.stage:visible').count(),3);
  assert.equal(await id('site-yard').count(),0);await tap('backMenu');await tap('special');await id('job81').waitFor();assert.ok(await id('job82').isDisabled());
  assert.ok(loaded.some(path=>path.endsWith('depots.js')));
  await tap('fleet3');assert.ok(await id('job141').isEnabled());assert.ok(await id('job142').isDisabled());await tap('fleet0');
  await tap('job81');await tick(100);
  for(const [s,ms] of paths[0]){
    if(s){await p.keyboard.down('d');await tick(800)}
    await press('s',ms);if(s)await p.keyboard.up('d');await tick(1200);
  }
  await tick(1000);assert.ok(await id('results').isVisible());
  await tap('next');await tick(200);assert.equal(await read('number'),'T02');
  await tap('levels');await tap('homeLink');await p.clock.resume();
  await p.reload();await id('play').waitFor();assert.match(await read('homeModel'),/MINI/);
  assert.equal(await read('wallet'),'77');
  // Simulate an old install, including competing scores and an old paint job.
  await p.evaluate(()=>{
    localStorage.clear();
    const values={'classic.best.0':95,'real.best.0':99,'classic.daily.best.79':90,vehicle:'gt',dailyStage:34,car:'{"paint":144}'};
    for(const [k,v] of Object.entries(values))localStorage.setItem('citypark.v2.'+k,v);
  });
  await p.reload();await id('takeKeys').waitFor();await shot('returning');
  assert.match(await read('rebate'),/54 金币/);await tap('takeKeys');
  assert.equal(await read('homeNumber'),'第 02 关');assert.match(await read('homeModel'),/卡罗拉/);
  await p.reload();await id('play').waitFor();assert.equal(await read('wallet'),'54');
  assert.ok(!await id('returning').isVisible());
  assert.equal(await p.evaluate(()=>localStorage.getItem('citypark.v2.car')),'{"paint":144}');
  await tap('customize');await tap('model-gt');assert.ok(await id('finish').isDisabled());
  await tap('cancelShop');await tap('pick');await tap('site-front');assert.ok(await id('stage35').isDisabled());
  await tap('site-all');assert.ok(await id('stage80').isDisabled());
  assert.match(await id('stage80').getAttribute('aria-label'),/最佳 90 分/);
  await tap('stage02');await shot('resumed');
  assert.ok(await id('handoff').isVisible());await tap('handoff');assert.ok(!await id('handoff').isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS',apple?'WebKit':'Chrome','trial conversion, driver points, tutorial, upgrade, job unlock and lazy loading');
}finally{await browser.close()}
