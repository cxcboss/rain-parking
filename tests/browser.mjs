import {veteran} from './driver.mjs';
// Play only through the public controls. Fulfil a loopback origin from the
// project root so tests never need a listening server or a published site.
import {chromium,webkit} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {sequence,needsHorn} from './routes.mjs';

const out=resolve('output/playwright'),origin='http://127.0.0.1:8719/';
mkdirSync(out+'/tmp',{recursive:true});
process.env.TMPDIR=out+'/tmp';
const available={chrome:[chromium,{channel:'chrome'}],chromium:[chromium,{}],webkit:[webkit,{}]};
const targets=process.argv.slice(2);
async function run(name){
  const [engine,options]=available[name];
  const browser=await engine.launch({headless:true,...options});
  const report={engine:name,version:browser.version(),routes:[],errors:[],passed:false};
  const shot=(p,key)=>p.screenshot({path:out+'/'+name+'-'+key+'.png',scale:'css'});
  try{
    async function open(width,height,mobile=false){
      const page=await browser.newPage({locale:'zh-CN',viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1});
      await page.addInitScript(veteran);
      page.setDefaultTimeout(12000);
      page.on('pageerror',e=>report.errors.push(String(e)));
      page.on('console',msg=>{
        if(msg.type()==='error'||/切换至俯视|WebGL 初始化失败|车模加载失败/.test(msg.text()))report.errors.push(msg.text());
      });
      await page.route('**/*',route=>{
        const url=route.request().url();
        if(!url.startsWith(origin))return route.abort();
        const file=url.slice(origin.length).split('?')[0]||'index.html';
        if(!/^(?:web\/)?[a-z]+\.(js|html|css|webp|mp3|glb|bin)$/.test(file))return route.abort();
        return route.fulfill({path:resolve(file)});
      });
      // Read the output of the master bus without replacing any audio node.
      await page.addInitScript(()=>{
        const original=AudioNode.prototype.connect;
        AudioNode.prototype.connect=function(...args){
          const ret=original.apply(this,args);
          if(args[0]===this.context.destination&&this instanceof GainNode){
            const meter=this.context.createAnalyser();original.call(this,meter);
            window.readAudio=()=>{
              const samples=new Float32Array(meter.fftSize);
              meter.getFloatTimeDomainData(samples);
              return {state:this.context.state,level:this.gain.value,peak:Math.max(...samples.map(Math.abs))};
            };
          }
          return ret;
        };
      });
      await page.clock.install();
      await page.goto(origin);
      await page.locator('#game[aria-busy="false"]').waitFor();
      assert.equal(await page.locator('#camera').isEnabled(),true,'WebGL required');
      await page.locator('#play').click();
      if(mobile)await page.locator('#left').waitFor();
      return page;
    }
    const p=await open(1120,700);
    const click=id=>p.locator('#'+id).click();
    const read=id=>p.locator('#'+id).textContent();
    const tick=async ms=>{
      for(let t=ms;t>0;t-=400)await p.clock.fastForward(Math.min(t,400));
    };
    const press=async(code,ms)=>{await p.keyboard.down(code);await tick(ms);await p.keyboard.up(code)};
    const choose=async i=>{
      if(await p.locator('#results').isVisible())await click('choose');
      else {await click('levels');await click('browse')}
      await click('stage'+String(i+1).padStart(2,'0'));await tick(50);
      assert.equal(Number(await read('number')),i+1);
    };
    await shot(p,'entry');
    // One real-time round, without time stepping, including a mid-drive camera switch.
    await p.keyboard.down('w');await p.waitForTimeout(1300);
    await p.keyboard.press('c');await p.waitForTimeout(2230);await p.keyboard.up('w');
    await p.locator('#results[open]').waitFor();
    assert.match(await read('headline'),/^(满分入库|刷新纪录|顺利过关)$/);
    report.realtime=await read('score');
    await click('repeat');await p.waitForTimeout(350);
    report.audio=await p.evaluate(()=>window.readAudio());
    assert.equal(report.audio.state,'running');assert.ok(report.audio.peak>0);
    await click('volume');await p.waitForTimeout(170);
    assert.equal(await p.evaluate(()=>window.readAudio().level),0);
    await p.reload();await p.locator('#game[aria-busy="false"]').waitFor();await click('play');
    assert.equal(await p.locator('#volume').getAttribute('aria-label'),'打开声音');
    await click('volume');
    report.frames=await p.evaluate(async()=>{
      const deltas=[];let t=performance.now();
      for(let i=0;i<70;i++){
        const n=await new Promise(ok=>requestAnimationFrame(ok));if(i>9)deltas.push(n-t);t=n;
      }
      deltas.sort((a,b)=>a-b);
      const c=document.querySelector('#street');
      return {medianMs:deltas[30],p95Ms:deltas[56],pixels:[c.width,c.height]};
    });
    const when=await p.evaluate(()=>Date.now()+1200);
    await p.clock.pauseAt(new Date(when));
    for(const mode of ['chase','seat']){
      for(let i=0;i<100;i++){
        await choose(i);
        if(mode==='seat'&&!i){await p.keyboard.press('c');await tick(60)}
        assert.equal(await p.locator('#cabin').isVisible(),mode==='seat');
        if([2,4,6,7,8,9].includes(i))await shot(p,mode+'-'+(i+1));
        if(needsHorn(i))await p.keyboard.press('h');
        const held=new Set();
        for(const [drive,steer,ms,horn] of sequence(i)){
          if(horn)await p.keyboard.press('h');
          const keys=new Set([drive<0?'s':drive>0?'w':null,steer<0?'a':steer>0?'d':null].filter(Boolean));
          for(const k of held)if(!keys.has(k)){await p.keyboard.up(k);held.delete(k)}
          for(const k of keys)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}
          await tick(ms);
        }
        assert.ok(await p.locator('#results[open]').isVisible(),mode+' '+(i+1));
        assert.match(await read('headline'),/^(满分入库|刷新纪录|顺利过关)$/);
        report.routes.push({mode,level:i+1,score:await read('score'),losses:await read('losses')});
      }
    }
    await choose(4);await press('ArrowDown',2190);await tick(700);await press('ArrowDown',700);
    assert.equal(await read('note'),'跑车轻擦 −12');await shot(p,'scrape');
    await click('restart');await press('s',3020);assert.equal(await read('note'),'跑车重碰 −36');
    await p.keyboard.press('c');await tick(50);await shot(p,'impact');
    await press('w',1040);await tick(750);await press('s',1800);await tick(600);
    assert.equal(await read('headline'),'车损超限');await click('repeat');
    await press('s',1100);await click('levels');
    const left=await read('seconds');await p.clock.fastForward(61000);await click('resume');await tick(50);
    assert.equal(await read('seconds'),left);await p.clock.fastForward(55000);await tick(300);
    assert.equal(await read('headline'),'超时了');await shot(p,'timeout');
    await click('repeat');assert.equal(await read('seconds'),'53');
    await choose(0);await press('w',3140);await tick(1500);assert.match(await read('note'),/^压线10 cm · 可调整$/);
    await choose(2);await p.keyboard.down('d');await tick(540);await p.keyboard.down('s');await tick(2110);
    await p.keyboard.up('d');await tick(1580);await p.keyboard.up('s');await tick(1420);
    assert.match(await read('note'),/偏转/);
    await p.clock.resume();await p.reload();await p.locator('#game[aria-busy="false"]').waitFor();
    await click('play');assert.equal(await read('number'),'03');await click('levels');await click('browse');assert.match(await p.locator('#stage10').getAttribute('aria-label'),/分/);
    await p.close();
    const phone=await open(320,568,true);
    for(const [width,height] of [[320,568],[375,667],[390,844],[568,320],[844,390]]){
      await phone.setViewportSize({width,height});await phone.waitForTimeout(250);
      const outside=await phone.evaluate(()=>Array.from(document.querySelectorAll('#game button,.clock')).filter(b=>b.getClientRects().length).filter(b=>{
        const r=b.getBoundingClientRect();
        return r.left<-.5||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+.5||r.width<43.5||b.tagName==='BUTTON'&&r.height<43.5;
      }).map(b=>b.id||b.className));
      assert.deepEqual(outside,[]);
      await shot(phone,'viewport-'+width);
    }
    await phone.setViewportSize({width:320,height:568});
    await phone.locator('#levels').tap();await phone.locator('#browse').tap();await shot(phone,'stages');
    await phone.locator('#stage02').tap();await phone.locator('#levels').tap();await phone.locator('#view1').tap();
    await phone.locator('#horn').tap();await phone.waitForTimeout(1800);await phone.waitForTimeout(250);
    await shot(phone,'mobile-seat');
    assert.ok(await phone.locator('#cabin').isVisible());
    const pedal=await phone.locator('#reverse').boundingBox();
    await phone.mouse.move(pedal.x+pedal.width/2,pedal.y+pedal.height/2);
    await phone.mouse.down();await phone.waitForTimeout(3930);await phone.mouse.up();
    await phone.locator('#results[open]').waitFor();
    assert.match(await phone.locator('#headline').textContent(),/^(满分入库|刷新纪录|顺利过关)$/);
    assert.equal(await phone.locator('#backResult').textContent(),'返回主页');
    await phone.locator('#backResult').tap();
    await phone.locator('#pick').tap();
    await phone.locator('#stage10').tap();
    for(const k of ['levels','setup','wheelLayout','resume','resume'])await phone.locator('#'+k).tap();
    const wheel=phone.locator('#game.inside #wheel');
    for(const [width,height] of [[568,320],[500,280],[844,390]]){
      await phone.setViewportSize({width,height});await phone.waitForTimeout(250);
      await wheel.focus();
      const r=await wheel.boundingBox(),dash=await phone.locator('#dash').boundingBox();
      const ring=6; // 2px outline + 4px offset, including touch-only focus modes.
      assert.ok(r.width>=108&&r.height>=108&&r.x>=ring&&r.y>=ring&&
        r.y+r.height+ring<=height&&r.x+r.width+ring<=dash.x,JSON.stringify({width,height,r,dash}));
      assert.ok(await wheel.evaluate(b=>{
        const rect=b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(rect.left+rect.width/2,rect.bottom-3));
      }),'wheel lower rim must be interactive');
      await shot(phone,'seat-10-'+width);
    }
    assert.deepEqual(report.errors,[]);report.passed=true;
  }finally{
    writeFileSync(out+'/'+name+'-report.json',JSON.stringify(report,null,2));
    await browser.close();
  }
}
for(const name of targets.length?targets:['chrome','webkit']){
  try{await run(name);console.log(name,'PASS')}
  catch(e){process.exitCode=1;console.error(name,e)}
}
