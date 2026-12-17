// Drive through the published DOM. Only the vibration actuator is replaced,
// so requests can be checked on a host without a physical haptic motor.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {mkdirSync} from 'node:fs';
import {cars} from '../vehicles.js';
const base=process.env.BASE||'http://127.0.0.1:8719/';
const apple=process.argv[2]==='webkit',engine=apple?'webkit':'chrome';
const browser=await (apple?webkit:chromium).launch(apple?{}:{channel:'chrome'});
try{
  const out='output/playwright/fleet-'+engine;
  mkdirSync(out,{recursive:true});
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await p.addInitScript(()=>localStorage.setItem('citypark.v2.career.v1',JSON.stringify({
    converted:true,scores:Object.fromEntries(Array.from({length:80},(_,i)=>[i,96]))
  })));
  const issues=[];
  p.on('pageerror',e=>issues.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||/车模加载失败|切换至俯视/.test(m.text()))issues.push(m.text())});
  p.setDefaultTimeout(16500);
  await p.addInitScript(()=>{
    window.pulses=[];
    Object.defineProperty(navigator,'vibrate',{value:v=>{window.pulses.push(v);return true}});
  });
  const id=k=>p.locator('#'+k),tap=k=>id(k).tap(),read=k=>id(k).textContent();
  const store=k=>p.evaluate(k=>localStorage.getItem('citypark.v2.'+k),k);
  const shot=async k=>{await p.waitForTimeout(110);await p.screenshot({path:out+'/'+k+'.jpg',quality:94})};
  await p.goto(base.split('#')[0]+'#garage');
  await id('shop').waitFor();assert.ok(await id('camera').isEnabled());
  for(const v of cars){
    await tap('model-'+v.id);
    assert.equal(await read('modelName'),v.name);
    assert.equal(await id('model-'+v.id).getAttribute('aria-pressed'),'true');
    assert.ok((await read('outputSpec')).includes(v.radius.toFixed(2)));
    for(const n of v.mm)assert.ok((await read('figures')).includes(String(n)));
    if(v.id==='taxi')await shot('taxi');
  }
  assert.equal(await store('vehicle'),null);
  await tap('model-mini');await tap('exterior');await tap('choice3');
  await tap('tabplate');await id('customPlate').fill('苏AD56789');
  await tap('interior');await tap('tabcharm');await tap('choice2');
  await tap('tabmodel');await tap('model-suv');await tap('model-mini');
  await tap('finish');
  assert.equal(await store('vehicle'),'mini');
  assert.equal(await read('homeModel'),cars.find(v=>v.id==='mini').name);
  assert.equal(JSON.parse(await store('car.mini')).paint,0xe73435);
  assert.equal(JSON.parse(await store('car.mini')).charm,2);
  assert.equal(await read('homePlate'),'苏A·D56789');
  await tap('pick');await tap('stage02');await id('left').waitFor();
  assert.equal(await store('layout'),null);
  assert.ok(!await id('stages').isVisible());
  await tap('horn');await id('remark').waitFor();await shot('comment');
  await tap('left');await p.waitForTimeout(350);
  assert.ok((await p.evaluate(()=>window.pulses.length))>0);
  if(!apple){
    const session=await p.context().newCDPSession(p);
    const point=async(k,n)=>{const r=await id(k).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2,id:n}};
    const a=await point('right',1),b=await point('reverse',2);
    const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',[a]);await send('touchStart',[a,b]);await p.waitForTimeout(430);
    assert.ok(await p.locator('#right.held').count());
    assert.ok(await p.locator('#reverse.held').count());
    assert.ok(Number(await read('speed'))>0);
    assert.notEqual(await id('direction').evaluate(e=>e.style.transform),'translateX(0%)');
    await p.screenshot({path:out+'/simultaneous.jpg',quality:94});
    await send('touchEnd',[]);await p.waitForTimeout(540);
    assert.equal(await id('direction').evaluate(e=>e.style.transform),'translateX(0%)');
    assert.equal(await p.locator('#controls .held').count(),0);
  }
  const check=async()=>{
    const bad=await p.evaluate(()=>{
      const list=[...document.querySelectorAll('#game #controls button, #game #top button')].filter(b=>b.getClientRects().length);
      return list.filter(b=>{
        const r=b.getBoundingClientRect();
        if(r.width<43.5||r.height<43.5||r.x<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6||r.y<-.6)return true;
        if(b.id==='wheel')return false;
        return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).map(b=>b.id);
    });
    assert.deepEqual(bad,[],JSON.stringify([p.viewportSize(),bad]));
  };
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(130);await check();await shot('drive-'+width);
  }
  await p.setViewportSize({width:390,height:844});
  await tap('levels');const before=await read('seconds');
  await shot('pause');
  await tap('setup');await shot('setup');
  assert.equal(await id('buttonsLayout').getAttribute('aria-pressed'),'true');
  await tap('wheelLayout');await tap('backMenu');
  assert.equal(await store('layout'),null);
  await tap('setup');await tap('wheelLayout');await tap('vibration');await tap('resume');
  assert.equal(await read('seconds'),before);
  assert.equal(await store('layout'),'wheel');assert.equal(await store('vibrate'),'0');
  await tap('resume');await id('wheel').waitFor();await tap('levels');await tap('homeLink');await tap('customize');
  await tap('model-pickup');assert.equal(await read('finish'),'换车并重开');
  await tap('cancelShop');await tap('play');assert.equal(await store('vehicle'),'mini');
  assert.equal(await read('number'),'02');
  await tap('levels');await tap('homeLink');await tap('customize');await tap('model-pickup');await tap('finish');await tap('play');
  assert.equal(await store('vehicle'),'pickup');assert.equal(await read('seconds'),'70');
  await tap('levels');await tap('setup');await tap('buttonsLayout');await tap('resume');
  await tap('view1');await id('cabin').waitFor();
  for(const [width,height] of [[320,568],[390,844],[500,280],[568,320],[844,390],[768,1024]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(120);await check();await shot('seat-'+width);
  }
  const count=await p.evaluate(()=>window.pulses.length);
  await tap('right');await p.waitForTimeout(370);
  assert.equal(await p.evaluate(()=>window.pulses.length),count);
  // Remove the deep link without starting and aborting an extra navigation.
  await p.evaluate(()=>history.replaceState(null,'',location.pathname+location.search));
  await p.reload();await id('play').waitFor();await tap('play');
  await id('left').waitFor();assert.ok(!await id('layouts').isVisible());
  assert.equal(await store('vehicle'),'pickup');assert.equal(await store('vibrate'),'0');
  assert.deepEqual(issues,[]);
  console.log('PASS',engine,'18 models, garage, touch setup, bystander, vibration calls, pause, switch, reload, cockpit',base);
}finally{await browser.close()}
