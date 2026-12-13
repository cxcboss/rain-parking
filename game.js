import {centimetres,METRES} from './vehicles.js';
import {point,screenMode,touchDevice} from './display.js';
import {pads} from './pads.js';
import {Feedback} from './feedback.js';
import {menus} from './menu.js';
import {Bystanders} from './comments.js';
import {homeMenu} from './home.js';
import {garage} from './garage.js';
import {ROUTES,RACES,STAGES} from './levels.js';
import {Cabin} from './cabin.js';
import {Drive,PASS_SCORE,RAD,gap,abs,min,max,clip} from './lot.js';
import {backButton,el,Inputs,button,icon} from './controls.js';
import {Scene,maps} from './draw.js';
import {Sound} from './sound.js';
import {Plan} from './lite.js';
const box=el('game'),dialog=el('results'),note=el('note'),clock=el('seconds'),locator=el('locator');
box.classList.toggle('touch',touchDevice());
const display=screenMode(resize);
const crowd=new Bystanders(),bubble=el('remark');
const storeKey='citypark.v2.';
const read=(k,fallback)=>{try{return localStorage.getItem(storeKey+k)??fallback}catch{return fallback}};
const save=(k,v)=>{try{localStorage.setItem(storeKey+k,String(v))}catch{}};
const stages=el('stages'),cabin=new Cabin(el('cabin'));
// Older saves used indices 60–74 for the suspended competitive playlist.
const legacy=Number(read('stage','0'));
const saved=Number(read('dailyStage',legacy<60?legacy:0));
const g=new Drive(Number.isInteger(saved)&&ROUTES[saved]?saved:0,Math.random,read('vehicle','gt')),sound=new Sound(read('mute','0')==='1');
let scene,art,shown=false,last=0,lastDraw=0,paused=false,prepared=false,loaded=false,beforeResult=null;
let primedAt=0,stable=0,beganDrawing=0,slowStart=false,sizePending=false;
let atHome=true,drivingView=0,opening=0,scheduled=false,arrival=0;
let background=false,shiftAlert='',alertUntil=0,resultSleep;
const bestKey=i=>(controls.real?'real':'classic')+(i<60?'.best.':'.daily.best.')+i;
const scores=new Map();
function bestScore(i){
  const key=bestKey(i);
  if(!scores.has(key))scores.set(key,clip(Number(read(key,'0'))||0,0,100));
  return scores.get(key);
}
window.addEventListener('storage',e=>{
  if(e.key&&!e.key.startsWith(storeKey))return;
  scores.clear();
  if(atHome&&prepared)refreshHome();
});
const playSound=()=>sound.activate();
const feedback=new Feedback(read('vibrate','1')==='1');
const controls=new Inputs({
  touch:id=>feedback.press(id),
  wake:playSound,step:advance,interrupt:()=>{if(!g.ended)g.interrupt()},
  shift:(gear,pressure)=>{
    const ok=g.shift(gear,pressure);if(!ok)feedback.pulse('reject',2);
    shiftAlert=ok?'':!pressure?'踩住刹车换挡':'停稳后换挡';
    alertUntil=performance.now()+1300;
    return ok;
  },
  available:()=>prepared&&!atHome&&!g.ended&&!paused
});
const orientation=where=>button(where,where+'Rotate','切换到横屏',icon('rotate')+'<span>横屏</span>','secondary',display.flip,'rotate');
display.connect(orientation('homeTools'),orientation('stageHead'));
const stageKey=button('routeSlot','levels','暂停与选关',icon('pause')+'<span class="slot" id="number"></span><span id="goal"></span><span id="place"></span>','secondary',openStages,'goal');
function stageLabel(){
  setText(el('number'),g.route.number);setText(el('target'),g.route.mark);setText(el('goal'),g.route.goal);setText(el('place'),g.route.place.label+' · '+g.route.name);
}
stageLabel();
function setMode(real){
  controls.real=real;controls.clear(true);box.classList.toggle('real',real);save('real',Number(real));
}
setMode(read('real','0')==='1');
const menu=menus({g,controls,feedback,read,save,bestScore,setMode,close:closeStages,start:beginDriving,
  edit:done=>pad.edit(done),camera:()=>scene.isLite?-1:scene.cam.mode,view:setView,find:()=>findKey.click(),
  volume:()=>soundKey.click(),muted:()=>sound.muted,
  garage:()=>{stages.close();shopKey.click();returnPause=true},
  play:(index,selected)=>{
    if(atHome)requestStart(index);
    else {if(selected)menu.commitFilter(index);restart(index)}
  },home:()=>{enterHome();home.focus()}});
function beginDriving(index){menu.commitFilter(index);launch();if(index!==undefined)restart(index)}
function requestStart(index){
  display.enter();
  if(menu.needsSetup()){visibility(true);menu.welcome(index)}
  else beginDriving(index);
}
function openStages(){
  if(!prepared||dialog.open||stages.open||shop.open||g.ended)return;
  visibility(true);
  if(g.ended){visibility(background);return}
  menu.open(atHome,atHome);
}
function closeStages(focusId='pick'){
  stages.close();pad.sync();visibility(background);
  if(dialog.open)choose.focus({preventScroll:true});
  else if(atHome)home.focus(focusId);
  else stageKey.focus({preventScroll:true});
}
const shop=el('shop');
let returnMode=0,returnPause=false;
function preview(config,inside,view,dragging=false){
  if(!scene)return;
  scene.cam.home=false;
  const sameView=scene.cam.workshop&&scene.cam.inside===inside&&
    Object.keys(view).every(k=>scene.cam[k]===view[k]);
  Object.assign(scene.cam,view);
  if(dragging){scene.force=true;wake();return}
  sound.endDemo();
  if(sameView&&scene.custom&&Object.keys(config).every(k=>scene.custom[k]===config[k]))return;
  scene.tune(config);applyFinish(config);
  if(!scene.isLite){
    setView(inside?1:0);scene.cam.workshop=true;scene.cam.preview=!inside;
  }
  resize();
}
function applyFinish(config){
  box.style.setProperty('--leather',config.wheel);
  box.style.setProperty('--inlay',config.trim);
}
function closeShop(commit=false){
  workshop.resolve(commit);scene.tune(workshop.config);applyFinish(workshop.config);
  sound.endDemo();
  const swapped=workshop.config.model!==g.spec.id;
  if(swapped)restart(g.index);
  shop.close();box.classList.remove('shopping');scene.cam.workshop=false;scene.cam.preview=false;
  if(!scene.isLite)setView(returnMode);
  resize();
  if(returnPause&&!swapped){
    returnPause=false;openStages();el('pauseGarage').focus({preventScroll:true});return;
  }
  const origin=returnPause?stageKey:shopKey;returnPause=false;
  if(atHome){enterHome();home.focus('customize')}else origin.focus({preventScroll:true});
  visibility(background);
}
const workshop=garage(read,save,preview,closeShop,id=>{
  sound.demo(id);
});
applyFinish(workshop.config);
const shopKey=button('tools','garage','我的车库',icon('paint'),'ghost',()=>{
  if(!prepared||g.ended)return;
  visibility(true);if(g.ended){visibility(background);return}
  returnMode=scene.cam.mode;box.classList.add('shopping');workshop.open(!atHome||g.seconds>0,controls.real);
});
shop.addEventListener('cancel',e=>{e.preventDefault();if(!e.isComposing)closeShop()});
const horn=button('hornSlot','horn','鸣笛',icon('horn'),'secondary');
const honking=new Set();
function pressHorn(key){
  if(!controls.available()||honking.has(key))return;
  playSound();advance();
  if(g.ended)return;
  honking.add(key);horn.classList.add('held');g.honk();sound.horn(false,g.spec);
}
function releaseHorn(key){
  if(key===undefined)honking.clear();else honking.delete(key);
  if(!honking.size){horn.classList.remove('held');sound.releaseHorn()}
}
horn.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.preventDefault();horn.setPointerCapture(e.pointerId);pressHorn(e.pointerId);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])horn.addEventListener(type,e=>releaseHorn(e.pointerId));
horn.addEventListener('click',e=>{if(!e.detail&&!e.pointerType){pressHorn('tap');releaseHorn('tap')}});
const soundKey=button('tools','volume','静音',icon(sound.muted?'mute':'sound'),'ghost',()=>{
  sound.setMute(!sound.muted);save('mute',Number(sound.muted));if(!sound.muted)playSound();paintSound()
});
function paintSound(){
  soundKey.innerHTML=icon(sound.muted?'mute':'sound');
  soundKey.setAttribute('aria-label',sound.muted?'打开声音':'静音');
}
paintSound();
const viewKey=button('views','camera','驾驶位',icon('seat')+'驾驶位','secondary',()=>{
  if(!prepared||!scene||scene.isLite)return;
  playSound();
  setView((scene.cam.mode+1)%3);
});
const beacon=el('beacon');
const findKey=button('views','locate','找车位',icon('locate')+'找车位','secondary',()=>{
  if(!controls.available())return;
  advance();g.locate();scene.force=true;
});
if(touchDevice()){
  el('controls').append(findKey);
  findKey.innerHTML=icon('locate');
  // Native menus never reach Inputs.begin. Only dispatch once, after the
  // tap has activated the page and pause/reset has released old pulses.
  document.addEventListener('pointerup',e=>{
    const b=e.target.closest?.('button');
    if(!b||b.disabled||controls.nodes[b.id]||['testBuzz','vibration','horn'].includes(b.id))return;
    queueMicrotask(()=>feedback.press(b.id));
  },true);
  horn.addEventListener('pointerdown',()=>feedback.press('horn'));
}
const pad=pads(read,save);
function setView(mode){
  const cam=scene.cam;cam.mode=mode;cam.aim=cam.look=0;cam.feed='auto';feed.textContent='自动';controls.inside=cam.inside;
  cam.initial=true;scene.force=true;
  el(cam.inside&&!touchDevice()?'steer':'controls').append(el('hornSlot'));
  box.classList.toggle('inside',cam.inside);cabin.canvas.hidden=!cam.inside;
  viewKey.innerHTML=icon(['seat','above','camera'][cam.mode])+['驾驶位','俯视','跟车'][cam.mode];
  viewKey.setAttribute('aria-label',['驾驶位','俯视','跟车'][cam.mode]);
}
let drag=null;
function look(value){
  if(!scene?.cam.inside||scene.views?.fixed||!controls.available())return;
  scene.cam.aim=clip(value,-1,1);
}
for(const s of [-1,1]){
  button('look',s<0?'lookL':'lookR',s<0?'左侧后视镜':'右侧后视镜',icon(s<0?'left':'right'),'ghost',()=>look(scene.cam.look*s>.5?0:s*.85));
}
const feed=button('look','feed','切换前后影像','自动','secondary',()=>{
  const cam=scene.cam;if(scene.views?.legacy)return;cam.feed=cam.feed==='auto'?'back':cam.feed==='back'?'front':'auto';
  feed.textContent=({auto:'自动',back:'后视',front:'前视'})[cam.feed];
});
const home=homeMenu({
  launch:()=>requestStart(),levels:openStages,garage:()=>shopKey.click(),
  volume:()=>{soundKey.click();refreshHome()},
  mode:()=>{
    setMode(!controls.real);restart();refreshHome();
  },
  rotate:delta=>{
    if(!atHome||!prepared||shop.open||stages.open)return;
    scene.cam.turn=((scene.cam.turn||0)+delta)%(Math.PI*2);scene.force=true;wake();
  }
});
function refreshHome(){
  const count=STAGES.filter((r,i)=>!!r.race===!!g.contest&&bestScore(i)>=PASS_SCORE).length;
  el('homeModel').textContent=g.spec.name;
  home.show(g.route,count,controls.real,workshop.config.plate,sound.muted,g.seconds>0,(g.contest?RACES:ROUTES).length);
}
function enterHome(){
  if(!atHome)drivingView=scene.cam.mode;
  atHome=true;controls.clear(true);releaseHorn();sound.stopEngines();sound.suspend(true);
  box.classList.add('atHome');
  if(!scene.isLite){
    setView(0);scene.cam.home=true;scene.cam.preview=true;
    scene.cam.dolly=!prepared&&!scene.reduce?.52:0;
  }
  scene.force=true;refreshHome();wake();
}
function arrive(){
  arrival=scene.isLite||scene.reduce||scene.cam.inside||atHome?0:performance.now();
}
function launch(){
  if(!atHome||!prepared)return;
  atHome=false;opening=scene.cam.dolly=0;box.classList.remove('atHome');
  scene.cam.home=scene.cam.preview=false;
  if(!scene.isLite)setView(drivingView);
  controls.clear(true);last=lastDraw=performance.now();arrive();
  sound.suspend(false);playSound();stageLabel();renderDash();wake();
}
const street=el('street');
street.addEventListener('pointerdown',e=>{
  if(!scene?.cam.inside||scene.views?.fixed||!controls.available())return;
  drag={id:e.pointerId,x:point(e).clientX,look:scene.cam.look};
  street.setPointerCapture(e.pointerId);
});
street.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId)look(drag.look+(drag.x-point(e).clientX)/(box.clientWidth*.34));
});
street.addEventListener('lostpointercapture',e=>{
  if(e.pointerId===drag?.id&&e.pointerType==='touch')look(0);
  drag=null;
});
const restartKey=button('tools','restart','重来',icon('reset'),'ghost',()=>restart());
const repeat=button('actions','repeat','重来',icon('reset')+'重来','primary',()=>restart());
const choose=button('actions','choose','选关','选关','secondary',()=>menu.open(false,true));
function resultHome(){
  restart();enterHome();home.focus();
}
backButton('resultHead','backResult',resultHome);
const next=button('actions','next','下一关','下一关'+icon('next'),'secondary',()=>{const i=menu.next();if(i>=0)restart(i)});
dialog.addEventListener('cancel',ev=>{
  ev.preventDefault();
  if(!ev.isComposing)resultHome();
});
function restart(index=g.index){
  if(!prepared)return;
  if(shown&&sound.ctx){
    clearTimeout(resultSleep);
    if(!paused&&!atHome)sound.suspend(false);
  }
  playSound();releaseHorn();controls.clear(true);shiftAlert='';
  box.removeAttribute('inert');
  box.classList.remove('done');
  if(dialog.hasAttribute('open')){
    if(dialog.close)dialog.close();else dialog.removeAttribute('open');
    if(beforeResult?.isConnected)beforeResult.focus({preventScroll:true});
  }
  feedback.stop();feedback.reset();crowd.reset();bubble.hidden=true;g.reset(index,workshop.config.model);scene.cam.aim=scene.cam.look=0;scene.cam.feed='auto';feed.textContent='自动';save('dailyStage',index);if(index<60)save('stage',index);sound.reset();
  shown=false;scene.cam.initial=true;scene.force=true;last=performance.now();
  arrive();stageLabel();renderDash();wake();
}
function advance(){
  const now=performance.now(),dt=last?(now-last)/1000:0;
  last=now;
  if(!prepared||atHome||paused||g.ended)return;
  // A stalled foreground tab cannot safely replay stale controls. Release
  // the pedals before catching up the clock; a new touch can resume.
  if(dt>.55&&(g.speed||controls.current.drive)){controls.clear();g.interrupt()}
  g.update(min(dt,g.limit),controls.current);
  if(honking.size&&g.seconds-g.honkTime>.48)g.honk();
  controls.tick();feedback.sync(g,controls.real);crowd.see(g);sound.sync(g);
}
function setText(node,v){if(node.textContent!==v)node.textContent=v}
function showRemark(){
  const speech=crowd.speech;
  if(!speech||g.ended||g.hint>0){bubble.hidden=true;return}
  const cam=scene.cam,{who,text}=speech;
  const [x,y,d]=scene.isLite?scene.pin(who.x,who.z):cam.project(who.x,who.z,who.footway?1.99:1.85);
  const w=scene.isLite?scene.w:cam.w,h=scene.isLite?scene.h:cam.h;
  // Keep text out of the dash, hotkeys, steering wheel and mirror area.
  const inView=d>0&&x>10&&x<w-10&&y>24&&y<h*(cam.inside?.6:.86);
  if(!inView){bubble.hidden=true;return}
  const edge=Math.min(w*.5,Math.max(74,text.length*7+18));
  const bx=clip(x,edge,w-edge);
  const by=clip(y-12,cam.inside?Math.max(132,h*.25):120,h-42);
  if((by<h*.22&&Math.abs(bx-w*.5)<w*.32+edge)||(bx<132&&by<212)||(by>h-168&&(bx<186||bx>w-200))||
     (cam.inside&&by>h*.52)||(by<142&&abs(bx-w*.5)<148)){
    bubble.hidden=true;return;
  }
  setText(bubble,text);
  bubble.hidden=false;
  bubble.style.transform='translate('+Math.round(bx)+'px,'+Math.round(by)+'px) translate(-50%,-100%)';
  bubble.style.setProperty('--tip',Math.round(x-bx)+'px');
}
function targetArrow(){
  showRemark();
  const contact=el('contact');
  if(g.contact&&!scene.isLite&&!scene.cam.inside){
    const [cx,cy]=scene.cam.project(...g.contact,.47);
    contact.removeAttribute('hidden');contact.style.transform='translate('+Math.round(cx-16)+'px,'+Math.round(cy-16)+'px)';
  }else if(!contact.hasAttribute('hidden'))contact.setAttribute('hidden','');
  const show=g.hint>0&&!g.ended;
  if(findKey.classList.contains('held')!==show)findKey.classList.toggle('held',show);
  if(!show||scene.isLite)beacon.hidden=true;
  if(scene.isLite||g.ended||scene.cam.inside&&!show){locator.hidden=true;return}
  const cam=scene.cam,[x,y,d]=cam.project(g.route.bay.x,g.route.bay.z),w=cam.w,h=cam.h;
  const visible=d>0&&x>12&&x<w-12&&y>64&&y<h*(cam.inside?.56:.9);
  const onScreen=visible&&(!cam.inside||y>h*.18);
  if(show&&(onScreen||cam.inside&&scene.birdPin)){
    const [u,v]=onScreen?[x,y]:scene.birdPin;
    const bx=clip(u,40,w-40),by=onScreen?clip(v-42,74,h*.72):v-24;
    beacon.hidden=false;beacon.classList.toggle('inset',!onScreen);setText(beacon,g.route.mark);
    beacon.style.transform='translate('+Math.round(bx)+'px,'+Math.round(by)+'px) translate(-50%,-50%)';
    locator.hidden=true;return;
  }
  beacon.hidden=true;
  if(!show&&(visible||g.route.lane&&g.car.z< -17)){locator.hidden=true;return}
  const dx=(x-w*.5)*Math.sign(d),dy=(y-h*.45)*Math.sign(d),pad=32;
  const k=min((w*.5-pad)/max(.1,abs(dx)),(h*.45-(dy<0?96:84))/max(.1,abs(dy)));
  let px=clip(w*.5+dx*k,pad,w-pad);
  const py=clip(h*.45+dy*k,Math.min(136,h*.48),h*.67);
  if(py<h*.24)px=dx<0?pad:w-pad;
  locator.hidden=false;locator.style.transform='translate('+Math.round(px-16)+'px,'+Math.round(py-16)+'px)';
  locator.querySelector('svg').style.transform='rotate('+Math.atan2(dx,-dy)+'rad)';
}
function renderDash(){
  if(g.contest){
    setText(el('goal'),'抢车位 · 余 '+g.contest.left);
    setText(el('target'),g.route.mark);
  }
  targetArrow();
  const setup=!g.gear&&g.route.firstGear===1;
  controls.render(g.steer/g.spec.maxSteer,!setup&&g.route.dir<0&&g.gear<=0&&g.fit.dz>1.3&&g.fit.angle>.16?Math.sign(Math.sin(g.car.a-g.route.bay.a)):0);
  const forward=g.gear===1||setup;
  if(controls.nodes.forward.dataset.variant!==(forward?'primary':'secondary')){
    controls.nodes.forward.dataset.variant=forward?'primary':'secondary';
    controls.nodes.reverse.dataset.variant=forward?'secondary':'primary';
  }
  setText(clock,String(Math.ceil(g.limit-g.seconds)));
  clock.parentNode.classList.toggle('urgent',g.limit-g.seconds<=10);
  setText(el('gear'),g.gear===-1?'R':g.gear===1?'D':'P');
  setText(el('speed'),String(Math.round(abs(g.speed)*3.6*METRES)));
  let info='',tone='good';
  const d=g.near.d,fit=g.fit;
  if(g.ended)return;
  const waiting=g.traffic.find(o=>o.wait&&o.response==='phone'&&gap(g.car,o.b)<6);
  // A driver queuing in the aisle no longer blocks the final alignment.
  const aligning=fit.dx<.95&&fit.dz<1.12;
  const blocking=!aligning&&g.traffic.some(o=>o.push&&!o.retreat&&gap(g.car,o.b)<2.9&&
    (o.response==='push'||o.yielding));
  horn.classList.toggle('needed',!!waiting||blocking);
  if(g.flash){
    const kind=g.hit.type==='coupe'?'跑车':({wall:'护墙',post:'立柱',car:'邻车',stop:'挡轮器',pole:'路桩',cart:'购物车',cone:'锥桶',curb:'花台',island:'安全岛',pipe:'管线',hydrant:'消防栓',rail:'护栏'})[g.hit.kind];
    info=kind+(g.heavy?'重碰':'轻擦')+' −'+g.loss;tone='bad';
  }else if(controls.real&&shiftAlert&&performance.now()<alertUntil){info=shiftAlert;tone='warn'}
  else if(controls.real&&g.gear&&fit.parked&&g.entered&&!g.speed)info='踩刹车挂 P 挡';
  else if(controls.real&&!g.gear&&controls.current.drive===0&&!g.entered&&controls.down.has('KeyW'))info='踩住刹车换挡';
  else if(g.touchStop>0)info='已抵住低挡轮器';
  else if(g.index===1&&waiting&&!g.hint){info=touchDevice()?'按右侧喇叭':'按 H 提醒行人';tone='warn'}
  else if(g.index<2&&!g.entered&&!g.hint&&g.seconds-g.honkTime>.85&&g.seconds<14){
    const mobile=touchDevice(),reverse=g.index===1;
    if(reverse&&g.traffic[0].x<1.36)info='等行人走开';
    else if(controls.real&&!g.gear)info='踩刹车挂 '+(reverse?'R':'D')+' 挡';
    else if(g.fit.dz<1.55)info=controls.real?'轻踩刹车':'松手减速';
    else if(!g.speed)info=controls.real?'松刹车缓行':reverse?(mobile?'按住 R 倒车':'按住 S 倒车'):(mobile?'按住 D 前进':'按住 W 前进');
    else info=reverse?'倒入标记车位':'对准箭头开进去';
  }
  else if(waiting){info='行人挡路 · 鸣笛';tone='warn'}
  else if(blocking){info='邻车挡路 · 鸣笛';tone='warn'}
  else if(g.route.lane&&g.car.z< -17&&d>.86&&g.seconds<2.2)info='沿箭头找车位';
  else if(g.contest&&g.seconds-g.contest.switched<1.15)info='对手改抢 '+g.contest.changed;
  else if(g.seconds-g.honkTime<.83)info='已鸣笛';
  else if(g.contest&&g.seconds<1.7)info='抢任意空位，停稳获胜';
  else if(!aligning&&g.seconds-g.beepTime<1.22){info=g.complaint?.end>g.seconds?g.complaint.text:'邻车催促';tone='warn'}
  else if(g.traffic.some(o=>o.walking&&!o.type&&gap(g.car,o.b)<1.9)){info='注意行人';tone='warn'}
  else if(g.traffic.some(o=>o.type&&o.walking&&gap(g.car,o.b)<1.28)){
    info=g.contest?'注意抢位车辆':g.route.street?'注意来车':g.traffic.some(o=>o.walking&&o.reversing&&gap(g.car,o.b)<1.28)?'邻车倒车':'邻车出库';tone='warn';
  }
  else if(g.hold>0&&!fit.inside){info=(g.route.paint?'压线':'越界')+centimetres(fit.over)+' cm · 可调整';tone='warn'}
  else if(g.hold>0)info='停稳中';
  else if(g.route.uturn&&fit.inside&&fit.wrong){info='调头后倒入';tone='warn'}
  else if(fit.inside&&fit.wrong){info='车头反向 −40';tone='warn'}
  else if(fit.inside&&g.entered)info='刹车';
  else if(fit.inside)info=g.route.dir>0?'车头驶入':'倒车入位';
  else if(aligning){
    if(fit.angle>8*RAD)info='偏转 '+Math.round(fit.angle/RAD)+'°';
    else{
      const side=fit.edgeX<fit.edgeZ?(fit.left<fit.right?'左侧':'右侧'):(fit.front<fit.rear?'车头':'车尾');
      const cm=centimetres(-min(fit.edgeX,fit.edgeZ));
      info=side+(g.route.paint?'压线':'越界')+' '+cm+' cm';
    }
    tone='warn';
  }else if(g.route.uturn&&fit.wrong&&fit.dz<4.2)info='调头后倒入';
  else if(d<.78){info='间距 '+centimetres(d)+' cm';tone=d<.34?'bad':'warn'}
  else if(g.near.obj.type==='coupe'&&d<2.46){info='跑车 ×2';tone='warn'}
  else if(g.gear===-1&&fit.dx<.83&&fit.angle<8*RAD&&abs(g.steer)>.16)info='回正';
  else if(g.route.lane&&g.car.z< -17)info='';
  else if(g.contest){
    const marked=g.contest.rivals.filter(o=>o.target?.bay===g.route.bay&&!o.parked).length;
    info=g.route.mark+(marked?' · '+marked+' 车争抢':' · 暂无对手');
    if(marked)tone='warn';
  }
  else if(g.damage){info='损伤 '+g.damage+'/60';tone='warn'}
  note.hidden=!info;
  if(info){setText(note,info);if(note.dataset.tone!==tone)note.dataset.tone=tone}
}
function complete(){
  beforeResult=document.activeElement;
  shown=true;releaseHorn();controls.clear();box.classList.add('done');
  // Let the victory chime or impact finish before putting the mixer to sleep.
  if(sound.ctx)resultSleep=setTimeout(()=>{if(shown)sound.suspend(true)},1500);
  const pass=g.state==='won';
  const best=bestScore(g.index),score=g.points;
  if(pass&&score>best){
    const key=bestKey(g.index);
    save(key,score);scores.set(key,score);
  }
  dialog.dataset.result=pass?'won':'fail';
  setText(el('headline'),pass?(g.points===100?'满分入库':g.points>best&&best?'刷新纪录':'顺利过关'):g.state==='short'?'差 '+(PASS_SCORE-score)+' 分':g.state==='expired'?'超时了':g.state==='pedestrian'?'没让行人':'车损超限');
  setText(el('score'),score+' 分');
  setText(el('roundTitle'),(g.contest?'抢位':'日常')+' '+g.route.number+'  /  '+g.route.name+'  ·  '+g.spec.name);
  setText(el('review'),g.review);
  const losses=el('losses');losses.replaceChildren();
  for(const [item,value] of [...g.deductions].sort((a,b)=>b[1]-a[1])){
    const row=document.createElement('div'),cost=document.createElement('b');
    row.textContent=item;cost.textContent='−'+value;row.append(cost);losses.append(row);
  }
  if(!g.deductions.length)setText(losses,'一分没扣');
  const cm=Math.round(100*METRES*g.fit.dx);
  setText(el('details'),pass?
    g.seconds.toFixed(1)+' 秒 · 偏 '+cm+' cm / '+(g.fit.angle/RAD).toFixed(1)+'°'+' · 最佳 '+max(score,best):
    g.state==='short'?PASS_SCORE+' 分过关 · 再挪一把试试':g.route.name+' · 车损 '+g.damage+'/60');
  const end=menu.next()<0;
  choose.dataset.variant=pass&&end?'primary':'secondary';
  next.hidden=!pass||end;
  repeat.dataset.variant=pass?'secondary':'primary';next.dataset.variant='primary';
  box.setAttribute('inert','');
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
  (pass?(end?choose:next):repeat).focus({preventScroll:true});
}
function resize(){
  if(!scene)return;
  if(controls.fingers.size||controls.down.size)controls.cancel();
  // Do not clear the drawing surface in a resize callback. Keep presenting
  // the previous scene until its replacement can be submitted in one frame.
  sizePending=true;wake();
}
function submit(now,dt){
  if(sizePending){
    scene.cam.initial=true;
    scene.size(max(1,box.clientWidth),max(1,box.clientHeight));
    sizePending=false;
  }
  pad.sync();
  const t=now*.001%1200;
  // Fly from a wider establishing shot to the normal follow camera.
  // The clock and controls remain live throughout, including on retry.
  if(arrival&&(atHome||shop.open||scene.cam.inside||g.hint||now-arrival>=760))arrival=0;
  scene.cam.arrival=arrival?(1-clip((now-arrival)/760))**3:0;
  scene.draw(g,dt,t);
  if(scene.cam.inside){
    cabin.draw(scene,g,t);
    const {sx,sy,sw,sh}=scene.views;
    feed.hidden=scene.views.legacy;
    feed.style.left=Math.round(sx+sw-48)+'px';feed.style.top=Math.round(sy+sh-48)+'px';
  }
}
function visibility(hidden){
  if(!background)wake();
  if(hidden===paused)return;
  if(hidden){releaseHorn();controls.cancel();feedback.stop()}paused=hidden;sound.suspend(hidden||atHome||shown);last=lastDraw=performance.now();
}
function tabChanged(hidden){
  if(hidden)sound.endDemo();
  background=hidden;
  visibility(hidden||stages.open||shop.open||pad.open);
}
window.addEventListener('blur',()=>tabChanged(true));
window.addEventListener('focus',()=>tabChanged(document.hidden));
document.addEventListener('visibilitychange',()=>tabChanged(document.hidden));
window.addEventListener('pagehide',()=>tabChanged(true));
window.addEventListener('pageshow',()=>tabChanged(document.hidden));
window.addEventListener('resize',resize);
window.addEventListener('keydown',e=>{
  if(e.repeat||e.isComposing||e.metaKey||e.altKey||e.ctrlKey)return;
  const modal=pad.open?el('padEditor'):shop.open?shop:stages.open?stages:dialog.open?dialog:null;
  if(modal){
    if(e.code==='Tab'){
      const list=[...modal.querySelectorAll('button:not([hidden]):not(:disabled),input')].filter(b=>b.getClientRects().length);
      e.preventDefault();list[(list.indexOf(document.activeElement)+(e.shiftKey?-1:1)+list.length)%list.length].focus();
    }
    if(modal===shop&&!e.target?.matches?.('input,textarea,[contenteditable]')&&['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();el(e.code==='ArrowLeft'?'before':'after').click();
    }
    if(modal===shop&&!e.target?.matches?.('input,textarea,[contenteditable]')&&workshop.spin.key(e.code))e.preventDefault();
    if(modal===shop&&e.code==='KeyH'&&!e.target?.matches?.('input,textarea,[contenteditable]')&&!el('angles').hidden)el('listen').click();
    if(e.code==='KeyR'&&modal===dialog)restart();
    if(e.code==='KeyP'&&modal===stages)menu.backOut();
    return;
  }
  if(e.target?.matches?.('input,textarea,[contenteditable]'))return;
  if(atHome){if(prepared)home.key(e);return}
  if(e.code==='KeyH')pressHorn('key');
  if(e.code==='KeyF')findKey.click();
  if(controls.real){
    const ratio={Digit1:0,Digit2:-1,Digit3:1,Numpad1:0,Numpad2:-1,Numpad3:1,KeyP:0}[e.code];
    if(ratio!==undefined){e.preventDefault();controls.selectGear(ratio);return}
  }
  if(e.code==='KeyQ')look(-.9);
  if(e.code==='KeyE')look(.9);
  if(e.code==='KeyV'&&scene?.cam.inside)feed.click();
  if(e.code==='KeyG')shopKey.click();
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();openStages();return}
  if(!dialog.open&&e.code==='KeyM')soundKey.click();
  if(!dialog.open&&e.code==='KeyC')viewKey.click();
  if(!dialog.open&&e.code==='KeyR')restartKey.click();
});
window.addEventListener('keyup',e=>{if(e.code==='KeyH')releaseHorn('key');if(['KeyQ','KeyE'].includes(e.code))look(0)});
function recover(){
  controls.cancel();box.classList.add('lite');
  const canvas=el('street'),fresh=canvas.cloneNode(false);
  fresh.style.removeProperty('transform');
  canvas.replaceWith(fresh);scene=new Plan(fresh);scene.tune(workshop.config);controls.inside=false;
  el('controls').append(el('hornSlot'));box.classList.remove('inside');cabin.canvas.hidden=true;
  viewKey.innerHTML=icon('above')+'俯视';viewKey.disabled=true;viewKey.setAttribute('aria-label','俯视模式');resize();
}
function firstPaint(dt){
  // The first WebGL submission is not the first composited browser frame.
  // Wait for the title scene to settle before enabling menu actions.
  const now=performance.now();
  if(!primedAt){
    primedAt=now;box.classList.add('priming');
    slowStart=!scene.isLite&&now-beganDrawing>125;
    for(const k of ['top','controls'])el(k).setAttribute('inert','');
  }
  stable=dt>0&&dt<.074?stable+1:0;
  const elapsed=now-primedAt;
  if(!scene.isLite&&elapsed<600){
    if(slowStart&&stable<2)return;
    if(scene.frames<3)return;
  }
  loaded=true;prepared=true;box.classList.remove('priming');
  for(const k of ['top','controls'])el(k).removeAttribute('inert');
  box.setAttribute('aria-busy','false');el('loading').hidden=true;last=performance.now();
  if(!scene.isLite&&!scene.reduce)opening=last;
  if(!scene.isLite)window.requestIdleCallback?.(()=>{
    if(atHome&&!shop.open&&!stages.open&&!background&&!scene.isLite)scene.layout(g.route,g.traffic);
  });
  if(window.location?.hash==='#race')openStages();
  if(window.location?.hash==='#garage')shopKey.click();
}
// Sleep on a composited frame until input, resize or a mode change. Do
// not throttle active driving, traffic, live cameras or the opening move.
function wake(){
  if(!scheduled&&!background&&scene){scheduled=true;requestAnimationFrame(frame)}
}
function frame(){
  scheduled=false;
  if(background||shown&&!sizePending)return;
  if(shop.open||atHome&&loaded){
    const now=performance.now();
    if(shop.open)workshop.spin.coast(now);
    if(opening&&(shop.open||stages.open)){opening=scene.cam.dolly=0;scene.force=true}
    if(opening&&!shop.open){
      const t=clip((now-opening)/920);
      scene.cam.dolly=.52*(1-t)**3;
      if(t===1)opening=0;
      scene.force=true;
    }
    // An idle title or garage should not run the driving render loop.
    if(sizePending||scene.force){
      submit(now,0);scene.force=false;
    }
    if(opening&&!shop.open)wake();
  }else if(paused||shown){
    if(sizePending)submit(performance.now(),0);
  }else{
    advance();
    const now=performance.now(),dt=lastDraw?(now-lastDraw)/1000:0;
    lastDraw=now;
    try{submit(now,dt)}catch(error){
      if(scene.isLite)throw error;
      console.warn('切换至俯视',error);recover();submit(now,0);
    }
    if(!atHome)renderDash();
    if(!loaded)firstPaint(dt);
    if(g.ended&&!shown)complete();
    if(!shown)wake();
  }
}
async function init(){
  art=await maps();
  beganDrawing=performance.now();
  try{
    scene=new Scene(el('street'),art);scene.tune(workshop.config);resize();
    scene.canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();recover()},{once:true});
  }catch(error){console.warn('WebGL 初始化失败',error);recover()}
  enterHome()
}
init().catch(error=>{
  console.warn('加载失败',error);
  const loading=el('loading');loading.textContent='加载失败';
  button('loading','reload','重新加载','重试','primary',()=>location.reload());
});

