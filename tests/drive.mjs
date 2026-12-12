// Browser-level workshop, head movement, real pedals and first live bay.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const origin=process.env.BASE||'http://127.0.0.1:8719/';
const dir='output/playwright';
mkdirSync(dir,{recursive:true});
const web=process.argv[2]==='webkit',name=web?'webkit':'chrome';
const browser=await (web?webkit:chromium).launch(web?{}:{channel:'chrome'});
try{
  const p=await browser.newPage({viewport:{width:1152,height:720},hasTouch:false});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('切换至俯视'))errors.push(m.text())});
  p.setDefaultTimeout(12500);
  const id=k=>p.locator('#'+k),click=k=>id(k).click(),read=k=>id(k).textContent();
  const snap=k=>p.screenshot({path:dir+'/'+name+'-'+k+'.jpg',quality:91});
  const ready=async()=>{await p.waitForSelector('[aria-busy=false]');assert.ok(await id('camera').isEnabled());await click('play');if(await id('layouts').isVisible())await click('resume')};
  await p.clock.install();await p.goto(origin);await ready();
  assert.equal(await p.locator('.stage').count(),60);
  assert.ok(await id('forward').isVisible());assert.ok(!await id('gas').isVisible());
  await p.keyboard.press('f');await p.waitForSelector('#beacon:not([hidden])');
  assert.equal(await read('beacon'),'B101');
  await click('garage');
  await click('exterior');await click('tabplate');await id('customPlate').fill('粤B·67890');
  await p.waitForTimeout(230);await snap('plate');
  await p.mouse.move(182,352);await p.mouse.down();
  await p.mouse.move(422,352,{steps:9});await p.mouse.up();
  assert.ok(await id('shop').isVisible());
  await click('tabfinish');await click('choice1');
  for(const [tab,n] of [['paint',4],['rim',2],['sticker',2],['kit',1],['trim',1],['wheel',3],['charm',2]]){
    if(tab==='trim')await click('interior');
    await click('tab'+tab);await click('choice'+n);await p.waitForTimeout(115);
    if(tab==='rim'||tab==='charm')await snap(tab);
  }
  await click('finish');
  await click('levels');await click('setup');await click('real');await click('resume');
  await p.reload();await ready();
  assert.ok(await id('gas').isVisible());assert.ok(!await id('forward').isVisible());
  await click('garage');await click('exterior');await click('tabplate');
  assert.equal(await id('customPlate').inputValue(),'粤B67890');
  await click('tabfinish');assert.equal(await id('choice1').getAttribute('aria-pressed'),'true');
  await click('tabpaint');
  assert.equal(await id('choice4').getAttribute('aria-pressed'),'true');
  await click('finish');await click('camera');
  await click('lookL');await p.waitForTimeout(480);await snap('left');
  await click('lookL');await click('feed');assert.equal(await read('feed'),'后视');
  await p.waitForTimeout(500);await snap('reverse');
  await p.keyboard.press('v');assert.equal(await read('feed'),'前视');
  const wheel=await id('wheel').boundingBox();
  const cx=wheel.x+wheel.width/2,cy=wheel.y+wheel.height/2,rad=wheel.width*.413;
  await p.mouse.move(cx,cy-rad);await p.mouse.down();
  for(let j=1;j<=12;j++)await p.mouse.move(cx+rad*Math.sin(j*.129),cy-rad*Math.cos(j*.129));
  await p.waitForTimeout(420);
  assert.notEqual(await p.locator('.rim').evaluate(node=>node.style.transform),'rotate(0deg)');
  await snap('steer');await p.mouse.up();await p.waitForTimeout(460);
  const pedal=async(k,power)=>{
    const {x,y,width,height}=await id(k).boundingBox();
    await p.mouse.move(x+width/2,y+height*(1-power));await p.mouse.down();
    const actual=parseInt(await id(k).locator('b').textContent());
    assert.ok(Math.abs(actual-Math.round(power*100))<2,actual+'%');
  };
  await click('gearD');assert.equal(await read('gear'),'P');
  await p.keyboard.down('Space');await click('gearD');await p.keyboard.up('Space');
  await p.waitForTimeout(950);assert.equal(await read('speed'),'2');
  await pedal('gas',.49);await p.waitForTimeout(350);assert.ok(Number(await read('speed'))>=3);
  await p.mouse.up();await pedal('pressure',.88);await p.waitForTimeout(420);
  assert.equal(await read('speed'),'0');await snap('brake');await p.mouse.up();
  await click('restart');
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+850)));
  const tick=async ms=>{for(let t=ms;t>0;t-=200)await p.clock.fastForward(Math.min(200,t))};
  // A single mouse can hold brake and slide onto Drive.
  await pedal('pressure',.7);const drive=await id('gearD').boundingBox();
  await p.mouse.move(drive.x+drive.width/2,drive.y+drive.height/2,{steps:4});await p.mouse.up();
  await tick(11990);
  await pedal('pressure',.88);await tick(1200);
  assert.equal(await read('gear'),'D');assert.equal(await id('results').isVisible(),false);
  await p.keyboard.press('1');await tick(150);assert.equal(await read('gear'),'P');
  await p.mouse.up();await tick(800);
  assert.match(await read('headline'),/^(满分入库|刷新纪录|顺利过关)$/);await p.clock.resume();await p.waitForTimeout(400);await snap('result');
  assert.ok(await read('review'));assert.ok(await read('losses'));
  assert.deepEqual(errors,[]);
  console.log(origin,name,'PASS',await read('score'),await read('review'));
}finally{await browser.close()}
