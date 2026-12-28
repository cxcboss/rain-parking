// Real-time driving, sampled frame by frame at 30 Hz. Neither the fixture
// nor these recordings are part of the player build.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {sequence} from '../tests/routes.mjs';
import {paths} from '../tests/special.mjs';
import {ROUTES,STAGES} from '../levels.js';
import {YARDS} from '../freight.js';
import {mkdirSync} from 'node:fs';

const browser=await chromium.launch({channel:'chrome'});
const dir='crazygames/release',proof='output/cg-full/frames';
mkdirSync(proof,{recursive:true});
mkdirSync(dir+'/full',{recursive:true});
const cuts=[
  // level, camera, in point (ms), frame count
  [22,0,12960,106],
  [35,1,11200,98],
  ['T01',0,925,78],
  ['B02',0,1290,78],
  [9,2,12500,88],
  [3,0,1590,113]
];
async function record(width,height,format){
  const p=await browser.newPage({viewport:{width,height},locale:'en-US',reducedMotion:'reduce',isMobile:height>width,hasTouch:height>width});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.setDefaultTimeout(12000);
  await p.route('https://sdk.crazygames.com/**',r=>r.abort());
  await p.addInitScript(([n,dailyCount,jobs])=>{
    const scores={};
    for(let i=0;i<dailyCount;i++)scores[i]=85;
    for(let i=0;i<jobs;i++)scores[n+i]=85;
    localStorage.setItem('willitpark.cg.v1.career.v1',JSON.stringify({converted:true,dailyCount,scores}));
    localStorage.setItem('willitpark.cg.v1.vehicle','gt');
    localStorage.setItem('willitpark.cg.v1.layout','wheel');
  },[STAGES.length,ROUTES.length,YARDS.length]);
  await p.clock.install();
  await p.goto('http://127.0.0.1:8719/crazygames/dist/');
  await p.waitForSelector('[aria-busy=false]');
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+700)));
  const click=id=>p.locator('#'+id).evaluate(b=>{if(b.disabled)throw Error(b.id+' disabled');b.click()});
  const shot=()=>p.screenshot({type:'jpeg',quality:94});
  const ff=spawn('ffmpeg',['-loglevel','error','-framerate','30','-f','image2pipe','-c:v','mjpeg','-i','-','-an','-c:v','libx264','-preset','fast','-crf','17','-maxrate','16M','-bufsize','24M','-pix_fmt','yuv420p','-movflags','+faststart','-y',dir+'/full/'+format+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const write=async buf=>{if(!ff.stdin.write(buf))await once(ff.stdin,'drain')};
  const exit=once(ff,'exit');
  try{
    const cover=await p.request.get('http://127.0.0.1:8719/'+dir+'/'+format+'.jpg');
    assert.equal(cover.status(),200);
    const tab=await browser.newPage({viewport:{width,height}});
    await tab.setContent('<style>body{margin:0}img{width:100%;height:100%}</style><img src="data:image/jpeg;base64,'+(await cover.body()).toString('base64')+'">');
    const first=await tab.screenshot({type:'jpeg',quality:98});
    await tab.close();
    for(let n=0;n<9;n++)await write(first);
    for(const [stage,view,start,frames] of cuts){
      const slot=YARDS.findIndex(r=>r.mark===stage),job=YARDS[slot];
      if(job){
        await click('special');await p.locator('.job:visible').first().waitFor();
        await click('fleet'+job.group);await click('job'+job.number);
      }else{
        await click('pick');await click('stage'+String(stage).padStart(2,'0'));
      }
      await p.clock.fastForward(60);await click('levels');await click('view'+view);
      await p.clock.fastForward(100);
      assert.equal(await p.locator('#number').textContent(),String(stage).padStart(2,'0'));
      const actions=!job?sequence(stage-1):paths[slot].flatMap(([s,ms,d=-1])=>[...(s?[[0,s,800]]:[]),[d,s,ms],[0,0,1200]]);
      let t=0,frame=0;
      const held=new Set();
      for(const [d,s,ms,horn] of actions){
        const keys=[d>0?'w':d<0?'s':'',s>0?'d':s<0?'a':''].filter(Boolean);
        if(horn)await p.keyboard.press('h');
        for(const k of held)if(!keys.includes(k)){await p.keyboard.up(k);held.delete(k)}
        for(const k of keys)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}
        const end=t+ms;
        while(t<end&&frame<frames){
          const time=start+Math.round((frame+1)*1000/30),target=Math.min(end,t+150,time);
          await p.clock.fastForward(target-t);t=target;
          if(t===time){
            const bytes=await shot();
            if([0,Math.floor(frames/2),frames-1].includes(frame)){
              const {writeFileSync}=await import('node:fs');
              writeFileSync(proof+'/'+format+'-'+stage+'-'+frame+'.jpg',bytes);
            }
            await write(bytes);frame++;
          }
        }
        if(frame===frames)break;
      }
      for(const k of held)await p.keyboard.up(k);
      assert.equal(frame,frames);
      const result=await p.locator('#results').isVisible();
      if(result)assert.equal(await p.locator('#results').getAttribute('data-result'),'won','unexpected failure in clip '+stage);
      console.log(format,stage,frame,result?await p.locator('#headline').textContent():'driving');
      if(stage!==3){
        if(result)await click('backResult');else{await click('levels');await click('homeLink')}
      }
    }
    assert.deepEqual(errors,[]);
  }finally{ff.stdin.end();await p.close()}
  const [status]=await exit;assert.equal(status,0);
}
try{
  if(process.argv[2]!=='portrait')await record(1920,1080,'landscape');
  if(process.argv[2]!=='landscape')await record(1080,1620,'portrait');
}finally{await browser.close()}
