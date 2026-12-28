// Verify the actual Pages preview, including the shared model and audio.
// The publisher's SDK, account and score storage never run on this origin.
import {chromium} from 'playwright';
import {readFileSync,readdirSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const base=process.env.BASE||'https://cxcboss.github.io/rain-parking/';
const root='web/toy/',directory=new URL(root,base);
const html=readFileSync(root+'index.html','utf8');
const version=html.match(/game\.js\?v=([a-f0-9]+)/)[1];
const url=new URL('?v='+version,directory);
const browser=await chromium.launch({channel:'chrome'});
const out='output/playwright/toy-'+version;
mkdirSync(out,{recursive:true});
try{
  const context=await browser.newContext({locale:'zh-CN',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[],loaded=new Set(),responses=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error'||/车模加载失败|切换至俯视/.test(msg.text()))errors.push(msg.text())});
  page.on('requestfailed',req=>errors.push(req.url()));
  page.on('response',response=>{
    const resource=new URL(response.url());
    if(!['http:','https:'].includes(resource.protocol))return;
    if(resource.origin!==directory.origin||response.status()>=400)errors.push(resource.href);
    const relative=resource.pathname.slice(new URL(base).pathname.length);
    const file=relative===root?root+'index.html':relative;
    if(!/^(?:web\/toy\/[a-z]+\.(?:html|js|css|webp)|web\/ling\.bin|ling\.glb|[a-z]+\.mp3)$/.test(file)){
      errors.push('Unexpected resource '+file);return;
    }
    // On reload a conditional request can reuse the first verified response.
    if(response.status()===304&&loaded.has(file))return;
    if(!response.ok()){errors.push(response.status()+' '+file);return}
    loaded.add(file);
    responses.push(response.body().then(bytes=>bytes.equals(readFileSync(file))?null:file).catch(e=>file+' '+e.message));
  });
  const id=k=>page.locator('#'+k);
  const tap=k=>id(k).tap();
  const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',scale:'css',quality:90});
  // Use one time origin for the game's first frame and the driving replay.
  // Installing the clock midway through the run can leave a native frame pending.
  await page.clock.install();
  const entry=await page.goto(url.href);
  assert.equal(await entry.text()===html,true,'stale HTML');
  await id('game[aria-busy=false]').waitFor();
  assert.equal(await id('homeModel').textContent(),'青禾');
  assert.equal(await page.locator('#toySdk,#ranking,#connectBili').count(),0);
  await shot('home');
  await tap('openBoard');assert.equal(await page.locator('#badges li').count(),6);
  assert.equal(await page.locator('#recordActions a').getAttribute('href'),'https://www.bilibili.com/toy/parking-daily/index.html');
  await shot('records');await tap('closeRecords');
  await tap('customize');await tap('model-gt');await id('modelName').getByText('凌光GT').waitFor();
  await tap('exterior');await tap('tabplate');
  assert.equal(await page.locator('#choices [id^=plate]').count(),6);
  await tap('cancelShop');await tap('special');await id('job81').waitFor();await tap('fleet3');
  assert.equal(await page.locator('.job:visible').count(),20);await tap('backMenu');
  await tap('today');await page.locator('.postcard').first().waitFor();await tap('backMenu');
  await tap('pick');assert.equal(await page.locator('.stage').count(),100);await tap('stage01');
  if(await id('handoff').isVisible())await tap('handoff');
  await id('controls').waitFor();
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+700)));
  const tick=async ms=>{for(let n=ms;n>0;n-=240)await page.clock.fastForward(Math.min(n,240))};
  await page.keyboard.down('w');await tick(3752);await page.keyboard.up('w');await tick(1900);
  await id('results[open]').waitFor();await page.clock.resume();
  assert.equal(await id('points').innerText(),'100');await shot('result');
  await tap('resultRanks');assert.equal(await page.locator('#totals b').first().textContent(),'100');await tap('closeRecords');
  await tap('next');assert.equal(await id('number').textContent(),'02');
  await tap('levels');await tap('homeLink');
  // Complete lazy asset downloads before navigation discards their response bodies.
  const required=[...readdirSync(root).filter(f=>!f.startsWith('.')).map(f=>root+f),'web/ling.bin','crash.mp3','scrape.mp3','horn.mp3'];
  for(let i=0;i<300&&required.some(file=>!loaded.has(file));i++)await page.waitForTimeout(100);
  assert.deepEqual(required.filter(file=>!loaded.has(file)),[],'missing assets');
  assert.deepEqual((await Promise.all(responses)).filter(Boolean),[],'stale assets');
  await page.reload();await id('play').waitFor();assert.equal(await id('wins').textContent(),'1');
  assert.deepEqual((await Promise.all(responses)).filter(Boolean),[],'stale assets after reload');
  const remote=await context.request.get(new URL('ling.glb?v='+version,base).href);
  assert(remote.ok()&&(await remote.body()).equals(readFileSync('ling.glb')));
  assert.deepEqual(errors,[]);
  console.log('PASS',url.href,'·',loaded.size,'loaded files + GLB · fixed plates · 100 points · next stage · saved records');
}finally{await browser.close()}
