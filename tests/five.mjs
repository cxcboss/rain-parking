// Exercise the real DOM and controls without granting a car or a single win.
import {chromium,webkit} from 'playwright';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const apple=process.argv.includes('webkit'),en=process.argv.includes('en');
const out=process.env.OUT||'output/five/'+(apple?'webkit':'chrome')+(en?'-en':'');
mkdirSync(out,{recursive:true});
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
try{
  const page=await browser.newPage({locale:en?'en-US':'zh-CN',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(12000);
  await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
  const errors=[],assets=[],mini=en?/Pip Five/:/MINI/;
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('response',r=>{if(r.url().includes('stops.webp'))assets.push(r.status())});
  await page.clock.install({time:new Date(2026,11,17,12)});
  const portal=process.env.BASE?.includes('/crazygames/dist/');
  if(portal)await page.route('https://sdk.crazygames.com/**',r=>r.abort());
  await page.goto(process.env.BASE||'http://127.0.0.1:8719/');
  const id=k=>page.locator('#'+k),tap=k=>id(k).tap(),read=k=>id(k).textContent();
  const tick=async ms=>{for(let t=ms;t>0;t-=240)await page.clock.fastForward(Math.min(t,240))};
  const key=async (str,ms)=>{await page.keyboard.down(str);await tick(ms);await page.keyboard.up(str)};
  const shot=async name=>page.screenshot({path:out+'/'+name+'.jpg',quality:90});
  const sizes=[[390,844],[320,568],[500,280],[568,320],[844,390],[1280,720]];
  async function inspect(name){
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});await tick(120);
      await shot(name+width);
      const bad=await page.evaluate(()=>{
        const dialog=document.querySelector('#results'),r=dialog.getBoundingClientRect();
        const list=[];
        if(dialog.scrollWidth>dialog.clientWidth+1||dialog.scrollHeight>dialog.clientHeight+1)list.push(['panel',dialog.scrollHeight,dialog.clientHeight]);
        for(const b of dialog.querySelectorAll('button,.previewCard,strong,small,#reward')){
          if(!b.getClientRects().length)continue;
          const a=b.getBoundingClientRect();
          if(a.bottom>r.bottom+1||a.top<r.top-1||b.scrollWidth>b.clientWidth+1||b.tagName==='BUTTON'&&
             (a.height<44||a.width<44||!b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))))list.push(b.id);
        }
        return list;
      });
      assert.deepEqual(bad,[],name+width+' '+JSON.stringify(bad));
    }
    await page.setViewportSize({width:390,height:844});await tick(120);
  }
  if(portal){
    await id('game').and(page.locator('[aria-busy=false]')).waitFor();
    assert.ok(!await id('home').isVisible());
    await tap('levels');await tap('homeLink');
  }
  await id('play').waitFor();await shot('home');assert.deepEqual(assets,[]);
  const image=page.waitForResponse(r=>r.url().includes('stops.webp'));
  await tap('today');await id('stage03').waitFor();await (await image).finished();
  assert.deepEqual(assets,[200]);
  assert.equal(await page.locator('.trio .stage:visible:enabled').count(),3);
  assert.ok(!await id('sites').isVisible());
  assert.ok(await id('stageGrid').evaluate(n=>n.scrollHeight<=n.clientHeight+1));
  await shot('trio');await tap('stage03');assert.ok(!await id('garage').isVisible());
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+650)));
  await page.keyboard.down('d');await tick(540);await page.keyboard.down('s');await tick(2563);await page.keyboard.up('d');await tick(1913);await page.keyboard.up('s');await tick(2500);
  await id('next').waitFor();assert.match(await read('reward'),/1 \/ 3/);await shot('stamp');
  await tap('next');await tick(180);assert.equal(await read('number'),'22');
  await tap('levels');await tap('homeLink');await tick(130);
  assert.match(await read('todayCount'),/1 \/ 3/);assert.match(await read('homeNumber'),/01/);
  await tap('pick');assert.equal(await page.locator('.stage:enabled').count(),1);await tap('backMenu');
  await tap('play');await tick(160);
  for(let i=1;i<=2;i++){
    await page.keyboard.press('h');await page.clock.fastForward(92000);await tick(200);
    await id('repeat').waitFor();assert.equal(await id('aid').isVisible(),i===2);
    if(i===1){await tap('repeat');await tick(80)}
  }
  await shot('retry');await tap('aid');await tick(150);await shot('aid');
  assert.doesNotMatch(await read('note'),/前进|倒车|箭头|打方向|reverse|drive|follow/i);
  await key('w',3752);await tick(1800);await id('next').waitFor();
  assert.equal(await read('points'),'100');
  assert.match(await read('carKicker'),/1\s*\/\s*2/);
  await inspect('progress');
  await tap('next');await tick(80);
  await page.keyboard.press('h');await tick(1900);await key('s',4165);await tick(1900);
  await id('driveNew').waitFor();assert.match(await read('carName'),mini);
  await inspect('unlock');
  await tap('driveNew');await tick(300);
  assert.equal(await read('number'),'03');await tap('levels');
  assert.match(await read('roundState'),mini);await tap('homeLink');await tick(100);
  assert.match(await read('homeModel'),mini);
  await tap('today');await tap('stage03');await tick(200);await tap('levels');await tap('homeLink');await tick(200);
  assert.match(await read('homeModel'),mini);assert.match(await read('homeNumber'),/03/);
  // A return to the loaner must not overwrite the daily (campaign) car.
  await tap('play');await tick(100);
  await page.keyboard.down('s');await tick(850);await key('d',1900);await tick(1970);
  await page.keyboard.up('s');await tick(2400);
  await id('next').waitFor();
  assert.ok(Number(await read('points'))>=85);
  await shot('mini-pass');
  assert.deepEqual(errors,[]);
  console.log('PASS loan win, stamp, next loan, campaign save, aid after two losses, progress and instant MINI on 6 screens.',out);
}finally{await browser.close()}
