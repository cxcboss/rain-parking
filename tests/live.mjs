// Compare the actual browser responses to the checkout, including transitive
// imports. A stale or partially updated Pages deployment must fail this check.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {chromium} from 'playwright';

const html=readFileSync('index.html','utf8');
const revision=html.match(/game\.js\?v=([a-f0-9]+)/)[1];
const url=new URL('?v='+revision,process.env.BASE||'https://cxcboss.github.io/rain-parking/');
const files=Object.values(JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports);
const expected=new Map([...files,'./web/ling.bin?v='+revision,'./web/dash.css?v='+revision,'./ripple.webp','./studio.webp','./stops.webp'].map(f=>[new URL(f,url).href,f.split('?')[0]]));
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[],checks=[];
  page.on('console',m=>{if(m.text().includes('车模加载失败'))errors.push(m.text())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',res=>{
    const file=expected.get(res.url());
    if(!file)return;
    expected.delete(res.url());
    checks.push(res.body().then(body=>body.equals(readFileSync(file))?null:file));
  });
  // Install before the engine schedules its first frame, so the driving
  // replay and the game loop use the same clock throughout.
  await page.clock.install();
  const doc=await page.goto(url.href);
  assert.ok(doc.ok()&&await doc.text()===html,'Pages HTML is stale or unavailable');
  await page.locator('#game[aria-busy=false]').waitFor();
  const late=['./stops.webp','./web/depots.js','./web/ling.bin'];
  assert.ok(gunzipSync(readFileSync('web/ling.bin')).equals(readFileSync('ling.glb')));
  assert.deepEqual([...expected.values()].sort(),late.sort(),'initial payload');
  await page.locator('#customize').click();await page.locator('#model-gt').click();
  await page.locator('#cancelShop').click();await page.locator('#pick').click();
  assert.equal(await page.locator('#site-yard').count(),0);
  await page.locator('#backMenu').click();await page.locator('#special').click();await page.locator('#job81').waitFor();
  await page.locator('#fleet3').click();await page.locator('#job141').waitFor();
  assert.ok(await page.locator('#job141').isEnabled());
  assert.ok(await page.locator('#job142').isDisabled());
  assert.ok(await page.locator('#fleetArt').isVisible());
  await page.locator('#backMenu').click();
  await page.locator('#today').click();
  await page.locator('#stageGrid.trio .postcard').first().waitFor();
  await page.locator('#backMenu').click();
  for(let n=0;n<100&&expected.size;n++)await page.waitForTimeout(100);
  assert.deepEqual([...expected.values()],[],'missing versioned resources');
  assert.deepEqual((await Promise.all(checks)).filter(Boolean),[],'stale assets');
  const id=k=>page.locator('#'+k);
  await id('play').waitFor();
  assert.ok(await id('camera').isEnabled());
  const dir='output/playwright/live';
  mkdirSync(dir,{recursive:true});
  const shot=async name=>{
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:96});
  };
  await shot('home');
  for(let i=0;i<9;i++)await page.keyboard.press('ArrowLeft');
  await shot('rear');
  await id('customize').click();
  await id('exterior').click();await id('tabpaint').click();
  await id('choice3').click();
  for(let i=0;i<4;i++)await id('before').click();
  await shot('garage');
  await id('finish').click();
  assert.equal(await page.locator('#rush,#raceTab,#race15').count(),0);
  await id('pick').click();
  assert.equal(await page.locator('.stage').count(),100);
  assert.equal(await page.locator('.stage:enabled').count(),1);
  assert.ok(await id('stage02').isDisabled()&&await id('stage80').isDisabled());
  await id('site-daily').click();assert.equal(await page.locator('.stage:visible:enabled').count(),3);
  await id('site-all').click();await id('stage01').click();
  await id('controls').waitFor();
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+600)));
  const tick=async ms=>{for(let n=ms;n>0;n-=240)await page.clock.fastForward(Math.min(n,240))};
  await page.keyboard.down('w');await tick(3752);await page.keyboard.up('w');await tick(1800);
  await id('next').waitFor();await id('choose').click();
  assert.equal(await page.locator('.stage:enabled').count(),2);
  await page.clock.resume();
  // Isolated browser fixture for late-game assets, never supplied to public players.
  await page.evaluate(()=>{
    const scores=Object.fromEntries(Array.from({length:99},(_,i)=>[i,75]));
    localStorage.setItem('citypark.v2.career.v1',JSON.stringify({converted:true,dailyCount:100,scores}));
  });
  await page.reload();await id('pick').click();
  await id('stage03').click();await id('controls').waitFor();
  await page.keyboard.press('f');await id('beacon').waitFor();
  assert.equal(await id('beacon').textContent(),'C103');
  await shot('bay');
  await id('levels').click();await id('browse').click();await id('jump41').click();
  await id('stage45').click();await id('note').waitFor();
  assert.equal(await id('note').textContent(),'车头朝向相反');
  for(const key of ['forward','reverse'])assert.equal(await id(key).getAttribute('data-variant'),'secondary');
  await shot('loading-doors');
  await id('levels').click();await id('browse').click();await id('jump61').click();
  await id('stage80').click();await id('camera').click();
  await page.keyboard.press('f');
  await page.waitForFunction(()=>!document.querySelector('#beacon').hidden&&document.querySelector('#beacon').textContent==='C180');
  await shot('summit');
  await id('levels').click();await id('browse').click();await id('jump81').click();
  await id('stage100').click();await page.keyboard.press('f');await id('beacon').waitFor();
  assert.equal(await id('beacon').textContent(),'B200');
  assert.equal(await id('goal').textContent(),'倒入');
  await shot('last-bay');
  await id('levels').click();await id('browse').click();await id('stage91').click();
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+650)));
  await page.keyboard.down('w');await tick(1920);await page.keyboard.up('w');
  assert.equal(await id('note').textContent(),'撞到篮球 −5');
  await page.clock.resume();
  assert.deepEqual(errors,[]);
  console.log('PASS',checks.length,'assets, 100 daily stages, WebGL, garage and target hint',url.href);
}finally{await browser.close()}
