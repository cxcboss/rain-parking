// Follow each back button through the same dialog stack used on a phone.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';

const apple=process.argv[2]==='webkit';
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
try{
  const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(9000);
  const id=k=>p.locator('#'+k),tap=k=>id(k).tap();
  const focus=async k=>assert.equal(await p.evaluate(()=>document.activeElement.id),k);
  const view=async name=>assert.equal(await id('stages').getAttribute('data-view'),name);
  const back=async k=>{
    const b=id(k);
    assert.equal(await b.textContent(),'返回');
    const r=await b.boundingBox(),parent=await b.locator('xpath=ancestor::dialog').boundingBox();
    assert.ok(r.x-parent.x<36&&r.y-parent.y<36&&r.width>=44&&r.height>=44,k+' '+JSON.stringify(r));
    await b.tap();
  };
  await p.clock.install();
  await p.addInitScript(()=>{
    for(const key of ['fullscreenEnabled','webkitFullscreenEnabled'])Object.defineProperty(document,key,{value:false});
    localStorage.setItem('citypark.v2.stage','66');
    localStorage.setItem('citypark.v2.classic.best.66','98');
  });
  await p.goto(process.env.BASE||'http://127.0.0.1:8719/');
  await id('play').waitFor();
  assert.equal(await id('homeNumber').textContent(),'第 01 关');
  await tap('play');await view('layout');await back('backMenu');await focus('play');
  await tap('pick');await view('browse');
  assert.equal(await id('completed').textContent(),'0 / 80');
  await tap('jump61');await tap('stage61');await view('layout');await back('backMenu');
  await view('browse');await focus('stage61');
  const checkGrid=async()=>{
    assert.equal(await id('jump61').getAttribute('aria-pressed'),'true');
    const panel=await id('stages').boundingBox();
    assert.ok(panel.width<=480&&panel.height<=400,JSON.stringify(panel));
    const [grid,a,b]=await Promise.all(['stageGrid','stage61','stage80'].map(k=>id(k).boundingBox()));
    assert.ok(a.y>=grid.y-1&&b.y+b.height<=grid.y+grid.height+1&&b.x+b.width<=grid.x+grid.width+1,JSON.stringify({grid,a,b}));
  };
  await checkGrid();
  await back('backMenu');await focus('pick');
  await tap('pick');await tap('jump61');await tap('stage80');await tap('buttonsLayout');await tap('resume');
  await id('levels').waitFor();
  await p.keyboard.down('Space');await p.waitForTimeout(180);await p.keyboard.up('Space');
  await tap('levels');await view('pause');
  const remaining=await id('seconds').textContent();
  assert.match(await id('roundName').textContent(),/云顶天文台/);
  await tap('browse');await checkGrid();
  for(const [width,height] of [[568,320],[375,310],[390,844],[1280,720]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(180);
    await tap('jump61');await checkGrid();
  }
  await p.setViewportSize({width:320,height:568});await p.waitForTimeout(180);
  await tap('site-old');await back('backMenu');await view('pause');await focus('browse');
  await tap('setup');await tap('real');await back('backMenu');await view('pause');await focus('setup');
  await tap('pauseGarage');await back('cancelShop');await view('pause');await focus('pauseGarage');
  await tap('editPad');await back('padCancel');await view('pause');await focus('editPad');
  await tap('browse');await checkGrid();await p.keyboard.press('Escape');await view('pause');
  assert.equal(await id('seconds').textContent(),remaining);
  await back('backMenu');await focus('levels');
  await p.clock.fastForward(100000);await id('results').waitFor();
  const score=await id('score').textContent();
  await tap('choose');await back('backMenu');await focus('choose');
  assert.ok(await id('results').isVisible());assert.equal(await id('score').textContent(),score);
  await tap('choose');await p.keyboard.press('Escape');await focus('choose');
  await back('backResult');await focus('play');
  await p.reload();await id('play').waitFor();
  assert.equal(await id('homeNumber').textContent(),'第 80 关');
  assert.deepEqual(errors,[]);
  console.log('PASS',apple?'webkit':'chrome','onboarding, ranges, nested dialogs, focus, clock and save migration');
}finally{await browser.close()}
