import {veteran} from './driver.mjs';
// Exercise real pointer capture and the camera reached through the UI. When
// native rotation is unavailable the modal and the touch surface must rotate
// together. The observer reads poses and WebGL traffic without changing them.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {STAGES} from '../levels.js';
const apple=process.argv.includes('webkit'),visible=!!process.env.VISIBLE;
const browser=await (apple?webkit:chromium).launch({headless:!visible,...(apple?{}:{channel:'chrome'})});
try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await p.addInitScript(veteran);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  const id=k=>p.locator('#'+k),tap=k=>id(k).tap(),pause=ms=>p.waitForTimeout(ms);
  await p.addInitScript(()=>{
    // Exercise the in-page fallback even if the test host provides a native API.
    Object.defineProperty(document,'fullscreenEnabled',{value:false});
    Object.defineProperty(document,'webkitFullscreenEnabled',{value:false});
    window.flips=0;window.uploads=0;window.poses=[];
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>raf(t=>{if(fn.name==='frame')window.flips++;fn(t)});
    const send=WebGLRenderingContext.prototype.bufferData;
    WebGLRenderingContext.prototype.bufferData=function(...args){window.uploads++;return send.apply(this,args)};
  });
  await p.goto(process.env.BASE||'http://127.0.0.1:8719/');
  await id('play').waitFor();
  await p.evaluate(async()=>{
    const {Camera}=await import('./camera.js'),frame=Camera.prototype.frame;
    Camera.prototype.frame=function(...args){
      const ret=frame.apply(this,args);
      if(this.workshop&&this.preview)window.poses.push([this.orbit,this.elevation,this.zoom,performance.now()]);
      return ret;
    };
  });
  const still=async()=>{
    await pause(380);const n=await p.evaluate(()=>window.flips);
    await pause(250);assert.equal(await p.evaluate(()=>window.flips),n,'no idle animation loop');
  };
  const read=()=>p.evaluate(()=>window.poses.at(-1));
  async function drag(turn){
    const r=await id('orbit').boundingBox();
    assert.ok(r.width>200&&r.height>200);
    const x=r.x+r.width*.32,y=r.y+r.height*.32;
    assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]),'orbit');
    const [angle,elevation]=await read(),uploads=await p.evaluate(()=>window.uploads);
    await p.mouse.move(x,y);await p.mouse.down();
    const target=[x+(turn?-turn*33:109),y+(turn?turn*109:33)];
    await p.mouse.move(...target,{steps:12});await pause(55);
    const [a,b]=await read();assert.ok(a>angle+.55&&b>elevation,'car follows the drag in both axes');
    await p.mouse.up();await pause(850);await still();
    assert.equal(await p.evaluate(()=>window.uploads),uploads,'no mesh uploads while dragging');
    await p.mouse.dblclick(x,y);await pause(150);
    assert.deepEqual((await read()).slice(0,3),[2.37,.203,1]);
  }
  await tap('customize');await still();await drag(0);
  if(!apple){
    const cdp=await p.context().newCDPSession(p);
    const pinch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{id:1,x:190-d,y:150},{id:2,x:190+d,y:150}]:[]});
    await pinch('touchStart',45);await pinch('touchMove',72);await pinch('touchEnd',0);await pause(170);
    assert.ok((await read())[2]>1.45);
  }
  await tap('looks');await tap('style2');await tap('finish');
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('citypark.v2.car')));
  assert.equal(saved.light,2);assert.equal(saved.kit,1);
  await tap('pick');await tap('site-lift');
  const names=await p.locator('.stage:visible').allTextContents();
  assert.deepEqual(names,STAGES.filter(r=>!r.race&&r.site==='lift').map(r=>r.number));
  await tap('stage'+names[0]);await id('left').waitFor();
  await tap('levels');await still();
  await tap('stageHeadRotate');await pause(400);
  assert.ok(await p.evaluate(()=>document.documentElement.classList.contains('cw')));
  assert.equal(await id('pauseGarage').count(),0);
  await tap('homeLink');await tap('customize');await pause(400);await drag(1);
  await tap('cancelShop');await tap('play');await pause(100);
  assert.equal(await p.evaluate(()=>localStorage.getItem('citypark.v2.dailySite')),'lift');
  await tap('levels');await tap('stageHeadRotate');await pause(220);
  await p.setViewportSize({width:844,height:390});await pause(350);
  await tap('stageHeadRotate');await pause(420);
  assert.ok(await p.evaluate(()=>document.documentElement.classList.contains('ccw')));
  assert.equal(await id('pauseGarage').count(),0);
  await tap('homeLink');await tap('customize');await pause(420);await drag(-1);
  await tap('cancelShop');await tap('play');
  assert.deepEqual(errors,[]);
  console.log('PASS',apple?'webkit':'chrome','portrait + rotated garage, zoom, presets, filter, idle, resume');
}finally{await browser.close()}
