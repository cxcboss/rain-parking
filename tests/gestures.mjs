// Exercise the shipped DOM and renderer. No game state or input hooks.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const apple=process.argv[2]==='webkit';
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
try{
  const p=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce',hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(()=>{
    Object.defineProperty(document,'fullscreenEnabled',{value:false});
    window.buzzes=[];
    Object.defineProperty(navigator,'vibrate',{value:v=>{window.buzzes.push(v);return true}});
  });
  await p.goto(process.env.BASE||'http://127.0.0.1:8719/');
  const id=name=>p.locator('#'+name),tap=name=>id(name).tap();
  const paint=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const angle=()=>p.locator('#wheel .rim').evaluate(r=>parseFloat(r.style.transform.slice(7)));
  async function expectAngle(expected,tolerance=2){
    await paint();
    const actual=await angle();
    assert(Math.abs(actual-expected)<tolerance,'expected '+expected+'° got '+actual+'°');
  }
  const center=async(name,idNumber=1)=>{
    const r=await id(name).boundingBox();
    return {x:r.x+r.width/2,y:r.y+r.height/2,id:idNumber};
  };
  const wheel=async()=>{
    const {x,y,width,height}=await id('wheel').boundingBox();
    return (deg,id=1,k=.39)=>({id,x:x+width*(.5+k*Math.cos(deg*Math.PI/180)),y:y+height*(.5+k*Math.sin(deg*Math.PI/180))});
  };
  const move=pt=>p.mouse.move(pt.x,pt.y);
  await id('home').waitFor();await paint();
  await p.touchscreen.tap(12,260);
  assert(!await id('shop').isVisible());
  await p.mouse.move(193,393);await p.mouse.down();await p.mouse.move(267,393,{steps:6});
  await p.mouse.move(193,393,{steps:5});await p.mouse.up();await paint();
  assert(!await id('shop').isVisible(),'returning to the start of a drag counts as a tap');
  await p.touchscreen.tap(193,393);await id('shop').waitFor();
  await tap('cancelShop');await tap('play');await id('left').waitFor();
  await p.evaluate(()=>buzzes.length=0);await tap('left');await tap('right');
  assert.deepEqual(await p.evaluate(()=>buzzes.filter(n=>n===32)),[32,32]);
  await tap('levels');await tap('setup');await tap('wheelLayout');await tap('resume');await tap('resume');
  await id('wheel').waitFor();await p.waitForTimeout(440);
  for(let view=0;view<3;view++){
    if(view){await p.keyboard.press('c');await p.waitForTimeout(250)}
    assert.equal(await id('cabin').isVisible(),view===1);
    const rim=await wheel();
    await move(rim(170));await p.mouse.down();await expectAngle(0);
    for(const a of [195,230,260,310,380,456,509,535]){
      await move(rim(a,1,a===230?.63:.39));await expectAngle(Math.min(360,a-170));
    }
    // At one complete turn the spokes look centred, but the tyres aren't.
    const gauge=p.locator('#wheel .tyreAngle');
    await p.waitForFunction(()=>document.querySelector('#wheel .tyreAngle').style.transform==='translateX(40px)');
    assert(await gauge.isVisible());
    await move(rim(480));await expectAngle(305);
    await move(rim(0,1,0));await move(rim(30));await expectAngle(305);
    await move(rim(-15));await expectAngle(260);
    await p.mouse.up();await p.waitForTimeout(500);await expectAngle(0);
    assert.equal(await gauge.evaluate(n=>n.style.transform),'translateX(0px)');
    console.log('PASS view',view,'grab, wrap, off-rim, lock, reversal and recenter');
  }
  // Reproduce a browser merging a 240° clockwise arc into one event.
  // Its endpoint alone would be indistinguishable from -120°.
  const path=await wheel();
  await id('wheel').evaluate(b=>b.addEventListener('pointerdown',e=>{
    window.testPointer=e.pointerId;
  },{once:true}));
  await move(path(0));await p.mouse.down();
  await id('wheel').evaluate((b,points)=>{
    const events=points.map(({x,y})=>new PointerEvent('pointermove',{
      clientX:x,clientY:y,pointerId:window.testPointer,buttons:1,cancelable:true
    }));
    const e=events.at(-1);
    Object.defineProperty(e,'getCoalescedEvents',{value:()=>events});
    b.dispatchEvent(e);
  },[45,90,135,180,225,240].map(a=>path(a)));
  await expectAngle(240);await p.mouse.up();await p.waitForTimeout(460);await expectAngle(0);
  if(!apple){
    const session=await p.context().newCDPSession(p);
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const rim=await wheel();
    for(const name of ['forward','reverse']){
      await p.keyboard.press('r');await paint();
      const pedal=await center(name);
      await send('touchStart',pedal);
      await send('touchMove',rim(0));
      await expectAngle(0);
      assert.equal(await p.locator('#wheel.held').count(),0);
      await send('touchEnd');
      await p.keyboard.press('r');await paint();
      await send('touchStart',pedal);
      await send('touchStart',pedal,rim(-90,2));await expectAngle(0);
      await send('touchMove',pedal,rim(0,2));await expectAngle(90);
      assert.equal(await p.locator('#'+name+'.held').count(),1);
      await send('touchStart',pedal,rim(0,2),rim(160,3));
      await send('touchMove',pedal,rim(0,2),rim(98,3));await expectAngle(90);
      await send('touchCancel');await p.waitForTimeout(310);
      assert.equal(await p.locator('#controls .held').count(),0);
      await expectAngle(0);
    }
    console.log('PASS D/R pointer isolation, simultaneous pedal and wheel, second grab and cancel');
  }
  await p.keyboard.press('r');
  await tap('levels');await tap('stageHeadRotate');await tap('resume');await paint();
  assert(await p.locator('#game.cw, .cw #game').count());
  const rim=await wheel();
  await move(rim(-90));await p.mouse.down();await expectAngle(0);
  await move(rim(0));await expectAngle(90);
  await p.mouse.up();
  assert.deepEqual(errors,[]);
  console.log('PASS',apple?'WebKit':'Chrome','home car, taps, vibration and software rotation');
}finally{await browser.close()}
