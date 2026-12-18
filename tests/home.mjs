// Exercise the same home screen in the served game and the offline bundle.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1280,height:720},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error'||msg.text().includes('切换至俯视'))errors.push(msg.text())});
  const id=k=>page.locator('#'+k),click=k=>id(k).click(),press=k=>page.keyboard.press(k);
  page.setDefaultTimeout(6000);
  await page.goto(process.env.BASE||'http://127.0.0.1:8719/');
  await id('play').waitFor();
  assert.equal(await id('controls').isVisible(),false);
  assert.equal(await id('playLabel').textContent(),'开始游戏');
  for(const [width,height] of [[320,568],[375,667],[390,844],[500,280],[568,320],[844,390],[768,1024],[1024,768],[1440,900],[1280,720]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const invalid=await page.evaluate(()=>{
      const items=[...document.querySelectorAll('#home button, .wordmark, .homeBottom, .progress')].filter(b=>b.getClientRects().length);
      const errors=[];
      items.forEach((b,i)=>{
        const r=b.getBoundingClientRect(),name=b.id||b.className;
        if(r.x<-.1||r.y<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1||b.tagName==='BUTTON'&&(r.width<43.9||r.height<43.9))errors.push(name+' bounds');
        for(const o of items.slice(i+1)){
          const a=o.getBoundingClientRect();
          if(Math.min(r.bottom,a.bottom)>Math.max(r.top,a.top)+.1&&Math.min(r.right,a.right)>Math.max(r.left,a.left)+.1)errors.push(name+' overlaps '+(o.id||o.className));
        }
      });
      return errors;
    });
    assert.deepEqual(invalid,[],width+'x'+height+' '+invalid.join(', '));
  }
  await press('w');await press('c');await press('h');
  assert.equal(await id('home').isVisible(),true);
  await press('t');assert.equal(await id('mode').count(),0);
  await press('m');assert.equal(await id('music').getAttribute('aria-label'),'打开声音');
  await press('m');await press('g');await click('exterior');await click('tabplate');
  await id('customPlate').fill('粤B96528');await click('finish');
  assert.equal(await id('homePlate').textContent(),'粤B·96528');
  await press('l');assert.ok(await id('stage09').isDisabled());await click('stage01');await id('controls').waitFor();
  assert.equal(await id('number').textContent(),'01');
  await press('Escape');await click('homeLink');await id('home').waitFor();
  assert.equal(await id('homeNumber').textContent(),'第 01 关');
  await click('pick');await click('stage01');
  await page.keyboard.down('w');await page.waitForTimeout(1220);await page.keyboard.up('w');
  await press('c');await press('Escape');await click('homeLink');
  const seconds=await id('seconds').textContent();
  assert.equal(await id('playLabel').textContent(),'继续游戏');
  await page.waitForTimeout(1350);await press('Enter');await id('controls').waitFor();
  assert.equal(await id('cabin').isVisible(),true);
  assert.equal(await id('seconds').textContent(),seconds);
  await press('Escape');await click('homeLink');
  const saved=await id('seconds').textContent();
  await press('j');await id('job81').waitFor();
  assert.equal(await page.locator('.stage:visible, #sites:visible').count(),0);
  for(const [i,n] of [81,101,121,141].entries()){
    await click('fleet'+i);
    assert.equal(await page.locator('.job:visible').count(),20);
    assert.equal(await page.locator('.job:visible:enabled').count(),1);
    assert.ok(await id('job'+n).isEnabled());
    assert.ok(await id('fleetArt').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n)));
  }
  await click('job141');await id('controls').waitFor();
  assert.equal(await id('number').textContent(),'D01');
  await page.mouse.move(640,330);await page.mouse.down();await page.mouse.move(805,330,{steps:4});await page.mouse.up();
  await press('h');await page.waitForTimeout(1250);await press('Escape');await click('homeLink');
  const jobTime=await id('seconds').textContent();
  assert.equal(await id('homeNumber').textContent(),'第 01 关');
  await click('play');assert.equal(await id('seconds').textContent(),saved);
  assert.ok(await id('cabin').isVisible());
  await press('Escape');await click('homeLink');await click('special');
  assert.match(await id('job141').textContent(),/继续/);
  await click('job141');assert.equal(await id('seconds').textContent(),jobTime);
  assert.equal(await id('number').textContent(),'D01');
  await page.reload();await id('home').waitFor();
  assert.equal(await id('homePlate').textContent(),'粤B·96528');
  assert.deepEqual(errors,[]);
  console.log('PASS title, 10 viewports, shortcuts, garage, daily and special resume, reload');
}finally{await browser.close()}
