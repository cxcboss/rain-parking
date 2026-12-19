// Fast DOM integration on the actual self-contained entry, synthetic clock
// and pointer/keyboard events. This is NOT an engine/layout/browser test.
import './offline.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {createCanvas,Image} from '@napi-rs/canvas';
import {sequence,needsHorn} from './routes.mjs';

const html=readFileSync('output/泊车日常.html','utf8'),store=new Map();
store.set('citypark.v2.career.v1',JSON.stringify({converted:true,scores:Object.fromEntries(Array.from({length:48},(_,i)=>[i,96]))}));
store.set('citypark.v2.vehicle','gt');
async function open(){
  const {document,window}=parseHTML(html);
  const id=k=>document.getElementById(k);
  const create=document.createElement.bind(document);
  const canvases=new WeakMap();
  window.HTMLCanvasElement.prototype.getContext=function(kind){
    if(kind!=='2d')return null;
    if(!canvases.has(this))canvases.set(this,createCanvas(320,568));
    return canvases.get(this).getContext('2d');
  };
  for(const d of document.querySelectorAll('dialog')){
    d.showModal=()=>{d.open=true;d.setAttribute('open','')};
    d.close=()=>{d.open=false;d.removeAttribute('open')};
  }
  for(const [key,value] of Object.entries({clientWidth:320,clientHeight:568}))
    Object.defineProperty(id('game'),key,{value});
  let frame,now=1;
  const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const warnings=[];
  let response=.99;
  runInNewContext(document.querySelector('script').textContent,{
    window,navigator:{language:"zh-CN"},document,localStorage,Image,devicePixelRatio:1,performance:{now:()=>now},
    Math:Object.assign(Object.create(Math),{random:()=>response}),
    requestAnimationFrame:f=>{frame=f},console:{warn:(...msg)=>warnings.push(msg.join(' '))}
  });
  for(let i=0;!frame&&i<500;i++)await new Promise(ok=>setTimeout(ok,10));
  const tick=ms=>{
    for(let t=ms;t>0;t-=300){now+=Math.min(t,300);frame()}
  };
  assert.ok(frame,warnings.join(' | '));
  document.createElement=(name,...args)=>name==='canvas'?createCanvas(1,1):create(name,...args);
  tick(20);
  assert.equal(id('game').getAttribute('aria-busy'),'false');
  assert.match(warnings.join(' '),/WebGL unavailable/);
  const event=(node,type,fields)=>node.dispatchEvent(Object.assign(new window.Event(type,{bubbles:true,cancelable:true}),fields));
  const key=(code,down)=>event(window,down?'keydown':'keyup',{code});
  const click=k=>id(k).click();
  const hold=(code,ms)=>{key(code,true);tick(ms);key(code,false)};
  const choose=i=>{if(id('results').open)click('choose');else {click('levels');click('browse')}click('stage'+String(i+1).padStart(2,'0'));tick(16)};
  const pointer=(name,type,x=270,y=475,pointerId=1)=>{
    const node=id(name);
    node.setPointerCapture=()=>{};node.hasPointerCapture=()=>false;
    node.getBoundingClientRect=()=>name==='wheel'?{x:0,y:376,width:128,height:128}:{x:230,y:435,width:76,height:80};
    id('brakeSlot').getBoundingClientRect=()=>({left:152,right:216,top:470,bottom:532});
    event(node,type,{pointerType:'touch',pointerId,button:0,clientX:x,clientY:y});
  };
  assert.equal(id('playLabel').textContent,store.size&&id('wins').textContent!=='0'?'继续挑战':'开始游戏');
  assert.ok(id('game').classList.contains('atHome'));
  click('play');tick(16);
  assert.ok(!id('game').classList.contains('atHome'));
  return {id,click,tick,key,hold,choose,pointer,event,window,behaviour:value=>{response=value}};
}
let {id,click,tick,key,hold,choose,pointer,event,window,behaviour}=await open();
for(let i=0;i<100;i++){
  choose(i);
  assert.equal(id('number').textContent,String(i+1).padStart(2,'0'));
  if(i===44)assert.equal(id('note').textContent,'车头朝向相反');
  if(i>=29){
    assert.equal(id('forward').dataset.variant,'secondary');
    assert.equal(id('reverse').dataset.variant,'secondary');
  }
  if(needsHorn(i))click('horn');
  for(const [drive,steer,ms,horn] of sequence(i)){
    if(horn)click('horn');
    const keys=[drive<0?'KeyS':drive>0?'KeyW':null,steer<0?'KeyA':steer>0?'KeyD':null].filter(Boolean);
    for(const code of keys)key(code,true);
    tick(ms);
    for(const code of keys)key(code,false);
  }
  assert.match(id('headline').textContent,/^(满分入库|刷新纪录|顺利过关)$/,i+1+' '+id('note').textContent);
  assert.ok(id('results').open);
  console.log('DOM',i+1,id('losses').textContent,id('score').textContent);
}
assert.ok(id('next').hidden);
const lastScore=id('score').textContent;
click('choose');tick(40);assert.ok(id('stages').open);assert.equal(id('completed').textContent,'100 / 100');
click('backMenu');tick(40);
assert.ok(!id('stages').open&&id('results').open);
assert.equal(id('score').textContent,lastScore);
click('choose');click('stage01');tick(40);assert.equal(id('number').textContent,'01');
pointer('forward','pointerdown');tick(3580);pointer('forward','pointerup');tick(1500);
assert.ok(id('results').open);assert.match(id('headline').textContent,/^(满分入库|刷新纪录|顺利过关)$/);
click('repeat');tick(20);
pointer('forward','pointerdown');tick(1000);pointer('forward','pointermove',180,500);tick(500);
assert.equal(id('speed').textContent,'0');pointer('forward','pointerup',180,500);
choose(2);
pointer('wheel','pointerdown',120,440,2);tick(16);
assert.equal(id('wheel').querySelector('.rim').style.transform,'rotate(0deg)');
for(let j=1;j<=16;j++){
  const a=j*Math.PI/8;
  pointer('wheel','pointermove',64+56*Math.cos(a),440+56*Math.sin(a),2);
}
tick(540);pointer('reverse','pointerdown');tick(2680);
pointer('wheel','pointerup',120,440,2);tick(1580);pointer('reverse','pointerup');tick(1400);
assert.ok(id('results').open);assert.match(id('headline').textContent,/^(满分入库|刷新纪录|顺利过关)$/);
choose(0);hold('KeyW',3140);tick(1500);
assert.ok(!id('results').open);assert.match(id('note').textContent,/^压线10 cm · 可调整$/);
// A late horn prompt must not mask the parking angle, even for a pushy driver.
for(const roll of [.02,.5,.99]){
  behaviour(roll);choose(2);hold('KeyD',540);key('KeyD',true);key('KeyS',true);tick(2110);
  key('KeyD',false);tick(1580);key('KeyS',false);tick(1400);
  assert.ok(!id('results').open);assert.match(id('note').textContent,/偏转/);
}
choose(4);
hold('ArrowDown',2190);tick(700);hold('ArrowDown',700);
assert.equal(id('note').textContent,'跑车轻擦 −12');
click('restart');hold('ArrowDown',3080);assert.equal(id('note').textContent,'跑车重碰 −36');
hold('KeyW',1040);tick(750);hold('KeyS',1800);tick(550);
assert.equal(id('headline').textContent,'车损超限');
click('repeat');tick(20);assert.equal(id('seconds').textContent,'53');
hold('ArrowDown',1300);click('levels');const time=id('seconds').textContent;
tick(9000);assert.equal(id('seconds').textContent,time);click('resume');tick(10);
event(window,'blur',{});tick(9000);event(window,'focus',{});tick(10);
assert.equal(id('seconds').textContent,time);
tick(53000);assert.equal(id('headline').textContent,'超时了');
click('repeat');tick(16);assert.equal(id('seconds').textContent,'53');
click('volume');assert.equal(id('volume').getAttribute('aria-label'),'打开声音');
const refreshed=await open();
assert.equal(refreshed.id('number').textContent,'05');
assert.equal(refreshed.id('volume').getAttribute('aria-label'),'打开声音');
refreshed.click('levels');refreshed.click('browse');assert.match(refreshed.id('stage10').getAttribute('aria-label'),/100 分/);
console.log('PASS 100/100 · DOM keyboard / simulated touch / penalties / timeout / pause / blur / in-memory storage');
