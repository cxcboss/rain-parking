// Run against the upload bundle. SDK callbacks are controlled here, never in production.
import {chromium,webkit} from 'playwright';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const target=process.argv[2]||'chrome',out='output/cg-full/'+target;
const edgeOptions=process.env.EDGE_PATH?{executablePath:process.env.EDGE_PATH}:{channel:'msedge'};
const browser=target==='webkit'?await webkit.launch():await chromium.launch(target==='edge'?
  {...edgeOptions,chromiumSandbox:true}:{channel:'chrome'});
mkdirSync(out,{recursive:true});
const base='http://127.0.0.1:8719/crazygames/dist/';
const prefix='willitpark.cg.v1.';
async function run(mobile,scenario){
  const viewport=mobile?{width:390,height:844}:{width:907,height:510};
  const p=await browser.newPage({viewport,locale:'zh-CN',isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('requestfailed',r=>errors.push(r.url()));
  p.setDefaultTimeout(6000);
  await p.clock.install({time:new Date(2026,11,17,12)});
  await p.route('https://sdk.crazygames.com/**',r=>r.fulfill({contentType:'text/javascript',body:`
    window.events=[];window.requests=[];window.advances=[];
    window.CrazyGames={SDK:{init:async()=>{},user:{systemInfo:{locale:'en-US',device:{type:'${mobile?'mobile':'desktop'}'}}},
      game:{settings:{muteAudio:false},addSettingsChangeListener:f=>window.settings=f,
      loadingStart:()=>events.push('load'),loadingStop:()=>events.push('ready'),
      reportGameCompletedPercentage:n=>advances.push(n),
      gameplayStart:()=>events.push('start'),gameplayStop:()=>events.push('stop')},
      ad:{requestAd:(kind,cb)=>{requests.push(kind);window.cb=cb;if('${scenario}'==='throw')throw Error('offline')}}}};
  `}));
  const id=k=>p.locator('#'+k),tap=k=>mobile?id(k).tap():id(k).click(),read=k=>id(k).textContent();
  const shot=k=>p.screenshot({path:out+'/'+scenario+'-'+k+'.jpg',quality:90});
  const data=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),prefix+'career.v1');
  const requests=()=>p.evaluate(()=>requests);
  const tick=async t=>{for(;t>0;t-=240)await p.clock.fastForward(Math.min(240,t))};
  const drive=async(key,ms)=>{await p.keyboard.down(key);await tick(ms);await p.keyboard.up(key);await tick(1810)};
  const pullIn=async()=>{await drive('w',3752);await id('next').waitFor()};
  const backIn=async()=>{await p.keyboard.press('h');await tick(1900);await drive('s',4165);await id('next').waitFor()};
  const busy=async()=>{
    assert.equal(await id('results').getAttribute('data-wait'),'Loading ad…');
    assert.ok(await id('results').evaluate(n=>n.inert));
    await p.keyboard.press('r');await p.keyboard.press('Escape');await p.keyboard.press('Enter');
    await tick(200);
    assert.ok(await id('results').isVisible());
    assert.equal(await read('number'),'02');
    assert.equal(await p.evaluate(()=>events.at(-1)),'stop');
  };
  try{
    await p.goto(base);await p.locator('#game[aria-busy=false]').waitFor();
    assert.equal(await id('home').isVisible(),false);
    assert.equal(await id('handoff').isVisible(),false);
    assert.ok(await id('forward').isVisible());
    assert.equal(await read('note'),mobile?'Hold D to drive':'Hold W to drive');
    assert.deepEqual(await p.evaluate(()=>events),['load','ready','start']);
    await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+600)));
    await shot('start');
    if(scenario==='success'||scenario==='blocked'){
      // Move with the pedal or keyboard before touching any menu item.
      if(mobile){
        const b=await id('forward').boundingBox();
        await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();
      }else await p.keyboard.down('w');
      await tick(1500);
      assert.ok(Number(await read('speed'))>0);
      await shot('drive');
      if(mobile)await p.mouse.up();else await p.keyboard.up('w');
      await tap('levels');await tick(120);await tap('retry');await tick(120);
      assert.equal(await read('speed'),'0');
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
      await tick(200);
      await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
      await tick(200);
      assert.deepEqual(await p.evaluate(()=>events),['load','ready','start','stop','start']);
    }
    await pullIn();
    assert.equal(await id('videoBonus').isVisible(),false);
    await tap('next');await tick(80);
    assert.deepEqual(await requests(),[]);
    await backIn();
    assert.ok(await id('videoBonus').isVisible());
    assert.deepEqual(await p.evaluate(()=>advances),[0,1]);
    const coins=(await data()).coins;
    const prize=parseInt((await read('videoBonus')).split('+')[1],10);
    assert.ok(prize>0);
    if(['success','blocked'].includes(scenario)){
      for(const [width,height] of (mobile?[[320,568],[500,280],[568,320],[800,450],[390,844]]:[[1024,600],[907,510]])){
        await p.setViewportSize({width,height});await tick(150);await shot('offer-'+width);
        const bad=await p.evaluate(()=>{
          const d=document.querySelector('#results'),r=d.getBoundingClientRect();
          const bad=[];
          if(d.scrollHeight>d.clientHeight+2||d.scrollWidth>d.clientWidth+2)bad.push('panel overflow');
          for(const b of d.querySelectorAll('button')){
            if(b.hidden||!b.getClientRects().length)continue;
            const a=b.getBoundingClientRect();
            if(a.width<44||a.height<44||a.bottom>r.bottom+1||a.top<r.top-1||b.scrollWidth>b.clientWidth+1||
              !b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))bad.push(b.id);
          }
          const [a,b]=['#next','#videoBonus'].map(k=>document.querySelector(k));
          if(Math.abs(a.offsetWidth-b.offsetWidth)>1||a.offsetHeight!==b.offsetHeight||getComputedStyle(a).backgroundColor!==getComputedStyle(b).backgroundColor)bad.push('unequal choices');
          return bad;
        });
        assert.deepEqual(bad,[],width+' '+JSON.stringify(bad));
      }
    }
    if(scenario.startsWith('mid')){
      // Ordinary replay of a paid stage earns no coins and is a level break.
      await tap('repeat');await tick(100);await backIn();
      assert.ok(!await id('videoBonus').isVisible());
      await tap('next');assert.deepEqual(await requests(),['midgame']);
      await busy();
      if(scenario==='mid-finished'){
        await p.evaluate(()=>cb.adStarted());
        assert.ok(await id('volume').isDisabled());
        await p.evaluate(()=>{cb.adFinished();cb.adFinished()});
      }else await p.evaluate(()=>cb.adError({code:'adCooldown'}));
    }else{
      await tap('videoBonus');
      assert.deepEqual(await requests(),['rewarded']);
      if(scenario!=='throw'){
        await busy();
        assert.ok(await id('volume').isEnabled());
        if(scenario==='success'){
          await p.evaluate(()=>{cb.adStarted();settings({muteAudio:false})});
          assert.ok(await id('volume').isDisabled());await shot('busy');
          await p.evaluate(()=>{settings({muteAudio:true});cb.adFinished();cb.adFinished();cb.adError({code:'unfilled'})});
          assert.ok(await id('volume').isDisabled());
          await p.evaluate(()=>settings({muteAudio:false}));
          assert.ok(await id('volume').isEnabled());
        }else if(scenario==='timeout'){
          await p.clock.fastForward(21000);await p.evaluate(()=>cb.adFinished());
        }else await p.evaluate(()=>{cb.adError({code:'adblock'});cb.adFinished()});
      }
      assert.equal(await id('results').getAttribute('data-wait'),null);
      assert.equal((await data()).coins,coins+(scenario==='success'?prize:0));
      assert.match(await read('reward'),scenario==='success'?/Bonus coins/:/kept your coins/);
      assert.ok(!await id('videoBonus').isVisible());await shot('paid');
      await tap('driveNew');
    }
    await tick(120);
    assert.equal(await read('number'),'03');assert.equal(await p.evaluate(()=>events.at(-1)),'start');
    assert.equal((await requests()).length,1);
    await tap('levels');await tap('homeLink');await tick(100);
    await tap('driverStats');assert.equal(await p.locator('#badges .won').count(),1);await shot('stats');
    await tap('closeRecords');
    const saved=await data();await p.clock.resume();await p.reload();await id('play').waitFor();
    assert.equal(await read('wallet'),String(saved.coins));
    assert.match(await read('homeNumber'),/03/);
    assert.deepEqual(await p.evaluate(()=>events),['load','ready']);
    assert.deepEqual(errors,[]);
    console.log('PASS',target,scenario,viewport,coins,'->',saved.coins);
  }catch(e){await shot('failure');console.error(errors);throw e}
  finally{await p.close()}
}
try{
  for(const [i,name] of ['success','blocked','mid-finished','mid-error','throw','timeout'].entries())await run(i%2===1,name);
}finally{await browser.close()}
