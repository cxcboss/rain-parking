// Compare the actual browser responses to the checkout, including transitive
// imports. A stale or partially updated Pages deployment must fail this check.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {chromium} from 'playwright';

const html=readFileSync('index.html','utf8');
const revision=html.match(/game\.js\?v=([a-f0-9]+)/)[1];
const url=new URL('?v='+revision,process.env.BASE||'https://cxcboss.github.io/rain-parking/');
const files=Object.values(JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports);
const expected=new Map([...files,'./ling.glb?v='+revision,'./dash.css?v='+revision].map(f=>[new URL(f,url).href,f.split('?')[0]]));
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
  const doc=await page.goto(url.href);
  assert.ok(doc.ok()&&await doc.text()===html,'Pages HTML is stale or unavailable');
  await page.locator('#game[aria-busy=false]').waitFor();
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
  assert.equal(await page.locator('.stage').count(),80);
  await id('stage03').click();await id('controls').waitFor();
  await page.keyboard.press('f');await id('beacon').waitFor();
  assert.equal(await id('beacon').textContent(),'C103');
  await shot('bay');
  await id('levels').click();await id('browse').click();await id('jump61').click();
  await id('stage80').click();await id('camera').click();
  await page.keyboard.press('f');
  await page.waitForFunction(()=>!document.querySelector('#beacon').hidden&&document.querySelector('#beacon').textContent==='C180');
  await shot('summit');
  assert.deepEqual(errors,[]);
  console.log('PASS',checks.length,'assets, 80 daily stages, WebGL, garage and target hint',url.href);
}finally{await browser.close()}
