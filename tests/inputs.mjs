// Verify keyboard badges, native editing and the lifetime of real audio sources.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  await p.addInitScript(()=>{
    const scores=Object.fromEntries(Array.from({length:59},(_,i)=>[i,75]));
    localStorage.setItem('citypark.v2.career.v1',JSON.stringify({converted:true,scores}));
  });
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    window.horns=[];
    const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop&&this.loopStart>0){
        const event={duration:this.buffer?.duration,ended:false,start:args[0],offset:args[1]};
        if(!window.horns.length)window.heldSeconds=()=>this.context.currentTime-event.start;
        window.horns.push(event);
        this.stop=at=>{event.tail=at-this.context.currentTime;event.length=at-event.start;stop.call(this,at)};
        this.addEventListener('ended',()=>{event.ended=true});
      }
      return start.apply(this,args);
    };
  });
  const id=k=>p.locator('#'+k),click=k=>id(k).click();
  await p.goto(process.env.BASE||'http://127.0.0.1:8719/');
  await p.waitForSelector('#game[aria-busy=false]');
  await p.locator('#play').click();
  assert.equal(await p.locator('.stage').count(),100);
  for(const [k,label] of Object.entries({wheel:'A D',forward:'W',reverse:'S',brake:'Space',horn:'H',locate:'F',camera:'C',garage:'G',volume:'M',restart:'R',levels:'Esc'})){
    assert.equal(await id(k).evaluate(el=>getComputedStyle(el,'::after').content),JSON.stringify(label));
  }
  await p.keyboard.down('h');
  await p.waitForFunction(()=>window.horns.length>0);
  // The browser's audio device may start well after the key press. Hold
  // through the sample's loop point on the same clock used to schedule stop().
  await p.waitForFunction(()=>window.heldSeconds()>=1.5,null,{timeout:8000});
  assert.ok(await p.evaluate(()=>window.horns[0].duration>1&&!window.horns[0].ended));
  await p.keyboard.up('h');await p.waitForFunction(()=>window.horns[0].ended);
  await click('horn');await p.waitForFunction(()=>window.horns[1]?.ended);
  const [held,tapped]=await p.evaluate(()=>window.horns);
  assert(held.length>1&&held.tail<.06,'release should stop a sustained player horn promptly');
  assert(tapped.offset>.09&&tapped.length>=.09&&tapped.tail<=.14,'tap should skip the quiet lead-in and have a short tail');
  const horn=await id('horn').boundingBox();await p.mouse.move(horn.x+20,horn.y+20);await p.mouse.down();
  await p.mouse.move(351,321);await p.waitForTimeout(650);
  assert.ok(await p.evaluate(()=>!window.horns[2].ended));await p.mouse.up();
  await p.waitForFunction(()=>window.horns[2].ended);
  await click('levels');await click('browse');await click('stage60');await p.keyboard.press('f');
  await p.waitForSelector('#beacon:not([hidden])');
  assert.equal(await id('beacon').textContent(),'A160');
  await p.waitForSelector('#beacon[hidden]',{state:'attached',timeout:5000});
  await click('garage');await click('exterior');await click('tabplate');
  await id('customPlate').fill('京AD');
  await id('customPlate').pressSequentially('whcrg');
  assert.ok(await id('shop').isVisible());
  await p.keyboard.press('Enter');assert.equal(await id('customPlate').inputValue(),'京ADWHCRG');
  await p.keyboard.press('Escape');await click('levels');await click('browse');await click('stage01');
  // Start steering to leave the focused pause button before using Space as a brake.
  await p.keyboard.press('a');
  await p.keyboard.down('Space');await p.keyboard.press('2');await p.keyboard.press('3');
  await p.keyboard.up('Space');await p.waitForTimeout(150);
  assert.equal(await id('gear').textContent(),'P');
  await p.keyboard.down('s');await p.waitForTimeout(200);await p.keyboard.up('s');
  assert.equal(await id('gear').textContent(),'R');
  await p.keyboard.press('p');await id('resume').waitFor();
  await p.keyboard.press('p');assert.ok(!await id('stages').isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS badges, horn press/hold/release, last-stage locator, plate editing, automatic reverse and pause');
}finally{await browser.close()}
