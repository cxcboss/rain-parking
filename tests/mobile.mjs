// Touch UI, save migration and layout persistence through real DOM events.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';

const base=process.env.BASE||'http://127.0.0.1:8719/';
const apple=process.argv[2]==='webkit';
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.addInitScript(()=>{
    localStorage.setItem('citypark.v2.layout','buttons');
    localStorage.setItem('citypark.v2.stage','66');
    localStorage.setItem('citypark.v2.classic.best.0','59');
  });
  const id=k=>p.locator('#'+k),tap=k=>id(k).tap(),box=k=>id(k).boundingBox();
  await p.goto(base+'#race');await p.locator('#takeKeys').tap();
  await id('stage01').waitFor();
  assert.equal(await p.locator('.stage:visible').count(),100);
  assert.equal(await id('completed').textContent(),'0 / 100');
  assert.equal(await p.locator('#rush, #raceTab').count(),0);
  assert.equal(await p.locator('.stage:enabled').count(),1);
  await tap('stage01');
  const horn=await box('horn'),pin=await box('locate');
  assert.ok(pin.x<100&&horn.x>260);
  await tap('locate');await p.locator('#locate.held').waitFor();
  await tap('levels');await tap('editPad');
  const move=async(x,y)=>{
    const b=await box('move-horn');
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();
    await p.mouse.move(x,y,{steps:8});await p.mouse.up();
  };
  await move(pin.x+pin.width/2,pin.y+pin.height/2);
  assert.ok(await id('padSave').isDisabled());
  await move(240,380);
  await id('padScale').fill('160');
  assert.ok(await id('padSave').isEnabled());
  await tap('padSave');await tap('resume');
  const check=async()=>{
    await p.waitForTimeout(240);
    const rect=await box('horn');
    assert.ok(Math.abs(rect.width/horn.width-1.6)<.04);
    assert.ok(Math.abs(rect.x+rect.width/2-240)<3&&Math.abs(rect.y+rect.height/2-380)<3);
  };
  await check();
  await tap('levels');await tap('editPad');await tap('padReset');await tap('padCancel');await tap('resume');
  await check();
  await p.goto(base);await p.reload();await tap('play');await id('horn').waitFor();
  assert.equal(await id('number').textContent(),'01');
  await check();
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(400);
  assert.ok((await box('horn')).x>560);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
  await check();
  await tap('levels');await tap('editPad');await tap('padReset');await tap('padSave');await tap('resume');
  assert.ok(Math.abs((await box('horn')).x-horn.x)<2);
  assert.deepEqual(errors,[]);
  console.log('PASS',apple?'webkit':'chrome','legacy links, score gate, layout drag, overlap, scale, cancel, reload, rotate, reset');
}finally{await browser.close()}
