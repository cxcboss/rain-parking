// Record the public controls at real game speed, with frame-accurate cuts.
// Run after build.mjs with npm start serving the project.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {sequence} from '../tests/routes.mjs';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome'});
mkdirSync('crazygames/release',{recursive:true});
async function record(width,height,format){
  const p=await browser.newPage({viewport:{width,height},locale:'en-US',reducedMotion:'reduce'});
  p.on('pageerror',err=>console.log(err));
  await p.route('https://sdk.crazygames.com/**',r=>r.abort());
  await p.clock.install();
  await p.goto('http://127.0.0.1:8719/crazygames/dist/');
  await p.waitForSelector('[aria-busy=false]');
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+700)));
  const click=id=>p.locator('#'+id).evaluate(b=>b.click());
  const ff=spawn('ffmpeg',['-loglevel','error','-framerate','30','-f','image2pipe','-c:v','mjpeg','-i','-','-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','-y','crazygames/release/'+format+'.mp4'],{stdio:['pipe','ignore','inherit']});
  await click('pick');
  let current=0;
  for(const [stage,view,start,duration] of [[3,0,540,5100],[65,1,550,4500],[11,0,3700,3000],[1,0,0,4900]]){
    await click('stage'+String(stage).padStart(2,'0'));
    while(current!==view){await p.keyboard.press('c');current=(current+1)%3}
    await p.clock.fastForward(60);
    let t=0,frame=0;
    const held=new Set();
    for(const [d,s,ms,horn] of sequence(stage-1)){
      const keys=[d>0?'w':d<0?'s':'',s>0?'d':s<0?'a':''].filter(Boolean);
      if(horn)await p.keyboard.press('h');
      for(const k of held)if(!keys.includes(k)){await p.keyboard.up(k);held.delete(k)}
      for(const k of keys)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}
      const end=Math.min(t+ms,start+duration);
      while(t<end){
        const target=Math.min(end,t+160,start+Math.round((frame+1)*1000/30));
        await p.clock.fastForward(target-t);t=target;
        if(t===start+Math.round((frame+1)*1000/30)){
          const bytes=await p.screenshot({type:'jpeg',quality:94});
          if(!ff.stdin.write(bytes))await once(ff.stdin,'drain');
          frame++;
        }
      }
      if(t>=start+duration)break;
    }
    for(const k of held)await p.keyboard.up(k);
    const result=await p.locator('#results').isVisible();
    console.log(format,stage,frame,result?await p.locator('#headline').textContent():'driving');
    if(stage!==1){
      if(result)await click('choose');else{await click('levels');await click('browse')}
    }
  }
  ff.stdin.end();
  const [status]=await once(ff,'exit');if(status)throw Error('ffmpeg '+status);
  await p.close();
}
try{await record(1920,1080,'landscape');await record(1080,1620,'portrait')}finally{await browser.close()}
