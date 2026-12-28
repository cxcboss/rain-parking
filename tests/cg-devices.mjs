// Exercise the distribution build using simulated low-memory profiles.
// CPU throttling and browser hints do not replace physical device tests.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const out='output/cg-full/devices';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [name,width,height,mobile] of [['CrOS',1366,768,false],['Android',360,800,true]]){
  const viewport={width,height};
  const ua='Mozilla/5.0 ('+(mobile?'Linux; Android 13; Mobile':'X11; CrOS x86_64 15917.0.0')+') AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'+browser.version()+(mobile?' Mobile':'')+' Safari/537.36';
  const p=await browser.newPage({viewport,userAgent:ua,isMobile:mobile,hasTouch:true,locale:'en-US'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'deviceMemory',{value:4});
    Object.defineProperty(navigator,'hardwareConcurrency',{value:2});
  });
  const cdp=await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.route('https://sdk.crazygames.com/**',r=>r.fulfill({contentType:'text/javascript',body:
    'window.CrazyGames={SDK:{init:async()=>{},user:{systemInfo:{device:{type:"'+(mobile?'mobile':'desktop')+'"},locale:"en-US"}},game:{gameplayStart(){},gameplayStop(){}}}}'}));
  await p.goto('http://127.0.0.1:8719/crazygames/dist/');
  await p.locator('#game[aria-busy=false]').waitFor();
  const id=s=>p.locator('#'+s);
  assert.equal(await id('number').textContent(),'01');
  assert.equal(await id('note').textContent(),mobile?'Hold D to drive':'Hold W to drive');
  assert.ok(!await id('home').isVisible());
  if(mobile){
    const b=await id('forward').boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
  }else await p.keyboard.down('w');
  const frames=await p.evaluate(async()=>{
    const start=await new Promise(requestAnimationFrame);
    let now=start,n=0;
    while(now-start<1800){now=await new Promise(requestAnimationFrame);n++}
    return Math.round(10000*n/(now-start))/10;
  });
  assert.ok(Number(await id('speed').textContent())>0);
  if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  else await p.keyboard.up('w');
  await p.screenshot({path:out+'/'+name+'.jpg'});
  if(mobile)await p.setViewportSize({width:800,height:360});
  await id('levels').click();
  await id('homeLink').click();
  await id('driverStats').click();
  await id('closeRecords').click();
  await id('play').click();
  await id('game').waitFor();
  assert.ok(await id('forward').isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS',name,'emulated 4GB / 2 cores, 4x CPU slowdown, rAF',frames,viewport);
  await p.close();
 }
}finally{await browser.close()}
