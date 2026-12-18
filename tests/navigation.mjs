// Follow each back button through the same dialog stack used on a phone.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';

const apple=process.argv[2]==='webkit';
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
try{
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(9000);
  const id=k=>p.locator('#'+k),tap=k=>id(k).tap();
  const focus=async k=>assert.equal(await p.evaluate(()=>document.activeElement.id),k);
  const view=async name=>assert.equal(await id('stages').getAttribute('data-view'),name);
  const back=async k=>{
    const b=id(k);
    assert.equal(await b.textContent(),k==='backResult'?'返回主页':'返回');
    const r=await b.boundingBox(),parent=await b.locator('xpath=ancestor::dialog').boundingBox();
    assert.ok(r.x-parent.x<36&&r.y-parent.y<36&&r.width>=44&&r.height>=44,k+' '+JSON.stringify(r));
    await b.tap();
  };
  await p.clock.install();
  await p.addInitScript(()=>{
    for(const key of ['fullscreenEnabled','webkitFullscreenEnabled'])Object.defineProperty(document,key,{value:false});
    localStorage.setItem('citypark.v2.stage','66');
    localStorage.setItem('citypark.v2.real','1');
    localStorage.setItem('citypark.v2.real.best.0','97');
    localStorage.setItem('citypark.v2.classic.best.0','85');
    localStorage.setItem('citypark.v2.real.daily.best.79','82');
    localStorage.setItem('citypark.v2.classic.daily.best.79','93');
    localStorage.setItem('citypark.v2.classic.best.66','98');
  });
  await p.goto(process.env.BASE||'http://127.0.0.1:8719/');
  await id('play').waitFor();
  await tap('takeKeys');assert.equal(await id('wallet').textContent(),'54');
  assert.equal(await id('homeNumber').textContent(),'第 01 关');
  assert.equal(await id('wins').textContent(),'2');
  assert.equal(await p.locator('#mode,#modes,#realControls,#pauseGarage').count(),0);
  await tap('play');await id('left').waitFor();await id('forward').waitFor();
  assert.ok(!await id('stages').isVisible());
  await tap('levels');await tap('homeLink');await focus('play');
  await tap('pick');await view('browse');
  assert.equal(await id('completed').textContent(),'2 / 100');
  assert.match(await id('stage01').getAttribute('aria-label'),/最佳 97 分/);
  assert.match(await id('stage80').getAttribute('aria-label'),/最佳 93 分/);
  await tap('jump61');
  const checkGrid=async()=>{
    assert.equal(await id('jump61').getAttribute('aria-pressed'),'true');
    const panel=await id('stages').boundingBox();
    assert.ok(panel.width<=480&&panel.height<=400,JSON.stringify(panel));
    const [grid,a,b]=await Promise.all(['stageGrid','stage61','stage80'].map(k=>id(k).boundingBox()));
    assert.ok(a.y>=grid.y-1&&b.y+b.height<=grid.y+grid.height+1&&b.x+b.width<=grid.x+grid.width+1,JSON.stringify({grid,a,b}));
  };
  await checkGrid();
  assert.ok(await id('stage80').isDisabled());
  assert.equal(await p.locator('.stage:enabled').count(),2);
  await back('backMenu');await focus('pick');
  await p.evaluate(()=>{
    const scores=Object.fromEntries(Array.from({length:79},(_,i)=>[i,70]));
    localStorage.setItem('citypark.v2.career.v1',JSON.stringify({converted:true,scores}));
  });
  await p.reload();await id('play').waitFor();
  await tap('pick');await tap('jump61');await tap('stage80');await id('right').waitFor();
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
  await tap('setup');await view('layout');await focus('buttonsLayout');await tap('wheelLayout');await back('backMenu');await view('pause');await focus('setup');
  assert.ok(await id('left').isVisible());
  await tap('editPad');await back('padCancel');await view('pause');await focus('editPad');
  await tap('browse');await checkGrid();await p.keyboard.press('Escape');await view('pause');
  assert.equal(await id('seconds').textContent(),remaining);
  await back('backMenu');await focus('levels');
  await p.clock.fastForward(100000);await id('results').waitFor();
  const result=await id('headline').textContent();
  assert.equal(result,'超时了');assert.ok(!await id('score').isVisible()&&!await id('losses').isVisible());
  await tap('choose');await back('backMenu');await focus('choose');
  assert.ok(await id('results').isVisible());assert.equal(await id('headline').textContent(),result);
  await tap('choose');await p.keyboard.press('Escape');await focus('choose');
  await back('backResult');await focus('play');
  await p.reload();await id('play').waitFor();
  // The 79 saved wins plus the historical stage 80 score carry into the new district.
  assert.equal(await id('homeNumber').textContent(),'第 81 关');
  assert.deepEqual(errors,[]);
  console.log('PASS',apple?'webkit':'chrome','default buttons, ranges, nested dialogs, focus, clock and save migration');
}finally{await browser.close()}
