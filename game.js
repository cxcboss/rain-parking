import {Drive,ROUTES,CAR,LIMIT,RAD,abs,min,max,clip} from './lot.js';
import {el,Inputs,button,icon} from './controls.js';
import {Scene,maps} from './draw.js';
import {Sound} from './sound.js';
import {Plan} from './lite.js';
const box=el('game'),dialog=el('results'),note=el('note'),clock=el('seconds'),locator=el('locator');
const storeKey='rain07.v1.';
const read=(k,fallback)=>{try{return localStorage.getItem(storeKey+k)??fallback}catch{return fallback}};
const save=(k,v)=>{try{localStorage.setItem(storeKey+k,String(v))}catch{}};
const g=new Drive(),sound=new Sound(read('mute','0')==='1');
let scene,art,shown=false,last=0,lastDraw=0,paused=false,prepared=false,loaded=false,beforeResult=null;
let primedAt=0,stable=0,beganDrawing=0,slowStart=false,sizePending=false;
const playSound=()=>sound.activate();
const controls=new Inputs({
  wake:playSound,step:advance,interrupt:()=>{if(!g.ended)g.interrupt()},
  available:()=>prepared&&!g.ended&&!paused
});
const soundKey=button('tools','volume','静音',icon(sound.muted?'mute':'sound'),'ghost',()=>{
  sound.setMute(!sound.muted);save('mute',Number(sound.muted));if(!sound.muted)playSound();paintSound()
});
function paintSound(){
  soundKey.innerHTML=icon(sound.muted?'mute':'sound');
  soundKey.setAttribute('aria-label',sound.muted?'打开声音':'静音');
}
paintSound();
const viewKey=button('tools','camera','俯视',icon('camera'),'ghost',()=>{
  if(!scene||scene.isLite)return;
  playSound();scene.cam.top=!scene.cam.top;scene.force=true;
  viewKey.innerHTML=icon(scene.cam.top?'above':'camera');viewKey.setAttribute('aria-pressed',scene.cam.top);
  viewKey.setAttribute('aria-label',scene.cam.top?'跟车':'俯视');
});
const restartKey=button('tools','restart','重来',icon('reset'),'ghost',()=>restart());
const repeat=button('actions','repeat','重来',icon('reset')+'重来','primary',()=>restart());
const next=button('actions','next','换个起点','换个起点'+icon('next'),'secondary',()=>restart((g.index+1)%ROUTES.length));
dialog.addEventListener('cancel',ev=>{
  ev.preventDefault();
  if(!ev.isComposing)restart();
});
function restart(index=g.index){
  if(!prepared)return;
  playSound();controls.clear();
  box.removeAttribute('inert');
  box.classList.remove('done');
  if(dialog.hasAttribute('open')){
    if(dialog.close)dialog.close();else dialog.removeAttribute('open');
    if(beforeResult?.isConnected)beforeResult.focus({preventScroll:true});
  }
  g.reset(index);sound.reset();
  shown=false;scene.cam.initial=true;scene.force=true;last=performance.now();
  el('goal').textContent='倒入 07';renderDash();
}
function advance(){
  const now=performance.now(),dt=last?(now-last)/1000:0;
  last=now;
  if(!prepared||paused||g.ended)return;
  // A stalled foreground tab cannot safely replay stale controls. Release
  // the pedals before catching up the clock; a new touch can resume.
  if(dt>.55&&(g.speed||controls.current.drive)){controls.clear();g.interrupt()}
  g.update(min(dt,LIMIT),controls.current);
  sound.sync(g);
}
function setText(node,v){if(node.textContent!==v)node.textContent=v}
function targetArrow(){
  const contact=el('contact');
  if(g.contact&&!scene.isLite){
    const [cx,cy]=scene.cam.project(...g.contact,.47);
    contact.removeAttribute('hidden');contact.style.transform='translate('+Math.round(cx-16)+'px,'+Math.round(cy-16)+'px)';
  }else if(!contact.hasAttribute('hidden'))contact.setAttribute('hidden','');
  if(scene.isLite||g.ended){locator.hidden=true;return}
  const cam=scene.cam,[x,y,d]=cam.project(0,2.28),w=cam.w,h=cam.h;
  if(d>0&&x>12&&x<w-12&&y>64&&y<h*.90){locator.hidden=true;return}
  const dx=(x-w*.5)*Math.sign(d),dy=(y-h*.45)*Math.sign(d),pad=32;
  const k=min((w*.5-pad)/max(.1,abs(dx)),(h*.45-(dy<0?96:84))/max(.1,abs(dy)));
  const px=clip(w*.5+dx*k,pad,w-pad),py=clip(h*.45+dy*k,88,h*.67);
  locator.hidden=false;locator.style.transform='translate('+Math.round(px-16)+'px,'+Math.round(py-16)+'px)';
  locator.querySelector('svg').style.transform='rotate('+Math.atan2(dx,-dy)+'rad)';
}
function renderDash(){
  targetArrow();
  const setup=g.state==='ready'&&!!ROUTES[g.index].setup;
  controls.render(g.steer/CAR.maxSteer,!setup&&g.gear<=0&&g.fit.dz>1.3&&abs(g.car.a)>.16?Math.sign(g.car.a):0);
  const forward=g.gear===1||setup;
  if(controls.nodes.forward.dataset.variant!==(forward?'primary':'secondary')){
    controls.nodes.forward.dataset.variant=forward?'primary':'secondary';
    controls.nodes.reverse.dataset.variant=forward?'secondary':'primary';
  }
  setText(clock,String(Math.ceil(LIMIT-g.seconds)));
  clock.parentNode.classList.toggle('urgent',g.seconds>50);
  setText(el('gear'),g.gear===-1?'R':g.gear===1?'D':'P');
  setText(el('speed'),String(Math.round(abs(g.speed)*3.6)));
  let info='',tone='good';
  const d=g.near.d,fit=g.fit;
  if(g.ended)return;
  if(setup)info='横停挑战';
  else if(g.cancelled&&!fit.inside)info='已刹停';
  else if(g.hold>0)info='停稳中';
  else if(fit.inside&&g.gear<0)info='刹车';
  else if(d<.78){info='间距 '+Math.ceil(d*100)+' cm';tone=d<.34?'bad':'warn'}
  else if(g.gear===-1&&fit.dx<.83&&fit.angle<8*RAD&&abs(g.steer)>.16)info='回正';
  else if(fit.dz<.72&&fit.dx<.92){
    if(g.gear>0)info='倒车入位';
    else if(fit.angle>8*RAD)info='角度 '+Math.round(fit.angle/RAD)+'°';
    else if(fit.edgeX<0)info='车身压线';
  }
  note.hidden=!info;
  if(info){setText(note,info);if(note.dataset.tone!==tone)note.dataset.tone=tone}
}
function complete(){
  beforeResult=document.activeElement;
  shown=true;controls.clear();box.classList.add('done');
  const pass=g.state==='won',bestKey='best.'+g.index;
  const best=clip(Number(read(bestKey,'0'))||0,0,100),score=g.points;
  if(score>best)save(bestKey,score);
  const reason={wall:'碰到护墙',car:'碰到邻车',post:'碰到立柱',curb:'碰到路缘',cone:'碰到锥桶'};
  dialog.dataset.result=pass?'won':'fail';
  setText(el('headline'),pass?'入库成功':g.state==='expired'?'时间到':reason[g.hit?.kind]||'发生碰撞');
  setText(el('score'),pass?score+' 分':g.seconds.toFixed(1)+' 秒');
  const cm=Math.round(100*g.fit.dx);
  setText(el('details'),pass?
    g.seconds.toFixed(1)+' 秒 · 偏 '+cm+' cm / '+(g.fit.angle/RAD).toFixed(1)+'° · 最佳 '+max(score,best):
    ROUTES[g.index].name+'起点 · '+(g.state==='expired'?'未完成入库':'剩余 '+Math.ceil(LIMIT-g.seconds)+' 秒'));
  next.hidden=!pass;box.setAttribute('inert','');
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
  repeat.focus({preventScroll:true});
}
function resize(){
  if(!scene)return;
  if(controls.fingers.size||controls.down.size)controls.cancel();
  // Do not clear the drawing surface in a resize callback. Keep presenting
  // the previous scene until its replacement can be submitted in one frame.
  sizePending=true;
}
function submit(now,dt){
  if(sizePending){
    scene.cam.initial=true;
    scene.size(max(1,box.clientWidth),max(1,box.clientHeight));
    sizePending=false;
  }
  scene.draw(g,dt,(now*.001)%1200);
}
function visibility(hidden){
  if(hidden===paused)return;
  if(hidden)controls.cancel();paused=hidden;sound.suspend(hidden);last=lastDraw=performance.now();
}
window.addEventListener('blur',()=>visibility(true));
window.addEventListener('focus',()=>visibility(document.hidden));
document.addEventListener('visibilitychange',()=>visibility(document.hidden));
window.addEventListener('pagehide',()=>visibility(true));
window.addEventListener('pageshow',()=>visibility(document.hidden));
window.addEventListener('resize',resize);
window.addEventListener('keydown',e=>{
  if(e.repeat||e.isComposing||e.metaKey||e.altKey||e.ctrlKey)return;
  if(dialog.hasAttribute('open')){
    if(e.code==='Escape'&&!dialog.showModal){e.preventDefault();restart()}
    if(e.code==='Tab'){e.preventDefault();(next.hidden||document.activeElement===next?repeat:next).focus()}
    return;
  }
  if(!dialog.open&&e.code==='KeyM')soundKey.click();
  if(!dialog.open&&e.code==='KeyC')viewKey.click();
  if(!dialog.open&&e.code==='KeyR')restartKey.click();
});
function recover(){
  controls.cancel();
  const canvas=el('street'),fresh=canvas.cloneNode(false);
  fresh.style.removeProperty('transform');
  canvas.replaceWith(fresh);scene=new Plan(fresh,art);
  viewKey.innerHTML=icon('above');viewKey.disabled=true;viewKey.setAttribute('aria-label','俯视模式');resize();
}
function firstPaint(dt){
  // The first WebGL submission is not the first composited browser frame.
  // Show the real lot and controls behind the loader; wait for presentation
  // to settle before accepting a drive or starting the countdown.
  const now=performance.now();
  if(!primedAt){
    primedAt=now;box.classList.add('priming');
    slowStart=!scene.isLite&&now-beganDrawing>125;
    for(const k of ['top','controls'])el(k).setAttribute('inert','');
  }
  stable=dt>0&&dt<.074?stable+1:0;
  const elapsed=now-primedAt;
  if(!scene.isLite&&elapsed<2150){
    if(slowStart&&(elapsed<850||scene.frames<20||stable<5))return;
    if(scene.compact&&!slowStart&&(scene.frames<8||stable<3))return;
    if(!scene.compact&&scene.frames<4)return;
  }
  loaded=true;prepared=true;box.classList.remove('priming');
  for(const k of ['top','controls'])el(k).removeAttribute('inert');
  box.setAttribute('aria-busy','false');el('loading').hidden=true;last=performance.now();
}
function frame(){
  if(shown&&scene.isLite&&!sizePending){
    // The recovery canvas retains its pixels. Let the end state rest
    // instead of resampling the full road underneath a closed result.
    requestAnimationFrame(frame);return;
  }
  if(!paused){
    advance();
    const now=performance.now(),dt=lastDraw?(now-lastDraw)/1000:0;
    lastDraw=now;
    try{submit(now,dt)}catch(error){
      if(scene.isLite)throw error;
      console.warn('切换至俯视',error);recover();submit(now,0);
    }
    renderDash();
    if(!loaded)firstPaint(dt);
    if(g.ended&&!shown)complete();
  }
  requestAnimationFrame(frame)
}
async function init(){
  art=await maps();
  beganDrawing=performance.now();
  try{
    scene=new Scene(el('street'),art);resize();
    scene.canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();recover()},{once:true});
  }catch{recover()}
  requestAnimationFrame(frame)
}
init().catch(()=>{
  const loading=el('loading');loading.textContent='加载失败';
  button('loading','retry','重新加载','重试','primary',()=>location.reload());
});

