import {steeringWheel,workTrim} from './interiors.js';
import {YARDS} from './freight.js';
import {career} from './career.js';
import {vehicle} from './vehicles.js';
import {say,level,localizePage,latin,host} from './language.js';
import {centimetres,METRES} from './vehicles.js';
import {point,screenMode,touchDevice} from './display.js';
import {pads} from './pads.js';
import {Feedback} from './feedback.js';
import {resultCards} from './rewards.js';
import {menus} from './menu.js';
import {Bystanders} from './comments.js';
import {homeMenu} from './home.js';
import {records} from './records.js';
import {onDisplayCar} from './gestures.js';
import {garage} from './garage.js';
import {ROUTES,STAGES,PLAYABLE} from './levels.js';
import {Cabin} from './cabin.js';
import {Drive,PASS_SCORE,SETTLE,EDGE_HOLD,RAD,gap,abs,min,max,clip} from './lot.js';
import {backButton,el,Inputs,button,icon} from './controls.js';
import {Scene,maps} from './draw.js';
import {Sound} from './sound.js';
import {Plan} from './lite.js';
localizePage();
const goals={'驶入':'Pull in','倒入':'Back in','斜入':'Angle in','斜倒':'Back in at an angle','侧方':'Parallel park','调头倒入':'Turn, then back in','绕行':'Go around'};
const box=el('game'),dialog=el('results'),note=el('note'),clock=el('seconds'),locator=el('locator');
box.classList.toggle('touch',touchDevice());
const display=screenMode(resize);
const crowd=new Bystanders(),bubble=el('remark');
const storeKey=host?.storagePrefix||(host?'willitpark.cg.v1.':'citypark.v2.');
const read=(k,fallback)=>{try{return localStorage.getItem(storeKey+k)??fallback}catch{return fallback}};
const save=(k,v)=>{try{localStorage.setItem(storeKey+k,String(v))}catch{}};
const stages=el('stages'),cabin=new Cabin(el('cabin'));
// Older saves used indices 60–74 for the suspended competitive playlist.
const legacy=Number(read('stage','0'));
const saved=Number(read('dailyStage',legacy<60?legacy:0));
const progress=career(read,save,undefined,{dolphin:180,modely:400,pickup:720,mpv:840});
// Inspect the original save before conversion creates a career for a new player.
const fresh=host?.directStart&&!read('career.v1',null)&&!read('lesson.0',null);

const stats=records(progress);
const selected=progress.resume(saved);
// Keep both live drives while visiting the lobby. A depot visit must never
// change which daily car, pose or countdown the campaign button restores.
const dailyDrive=new Drive(selected,Math.random,progress.model);
let g=dailyDrive,jobDrive,jobView=0;
const sound=new Sound(read('mute','0')==='1');
let scene,art,shown=false,last=0,lastDraw=0,paused=false,prepared=false,loaded=false,beforeResult=null;
let primedAt=0,stable=0,beganDrawing=0,slowStart=false,sizePending=false;
let atHome=true,drivingView=0,opening=0,scheduled=false,arrival=0;
let background=false,resultSleep;
const {bestScore}=progress;
const converted=progress.convert(
  ['vehicle','car','dailyStage','stage'].some(key=>read(key,null)!==null));
const direct=fresh&&!converted;
function reportProgress(){
  if(!host?.progress)return;
  const done=progress.counts().clear+YARDS.filter((_,i)=>progress.best(STAGES.length+i)).length;
  host.progress(Math.floor(100*done/(ROUTES.length+YARDS.length)));
}
if(read('vehicle',null)&&progress.model!==read('vehicle'))save('vehicle',progress.model);
window.addEventListener('storage',e=>{
  if(e.key&&!e.key.startsWith(storeKey))return;
  progress.reload();
  if(atHome&&prepared)refreshHome();
});
const playSound=()=>sound.activate();
const feedback=new Feedback(read('vibrate','1')==='1');
const controls=new Inputs({
  touch:id=>feedback.press(id),drive:()=>g,
  wake:playSound,step:advance,interrupt:()=>{if(!g.ended)g.interrupt()},
  available:()=>prepared&&!atHome&&!g.ended&&!paused
});
const orientation=where=>button(where,where+'Rotate','Rotate',icon('rotate')+'<span></span>','secondary',display.flip,'rotate');
if(!host)display.connect(orientation('homeTools'),orientation('stageHead'));
const stageKey=button('routeSlot','levels',say('暂停与选关','Pause and select level'),icon('pause')+'<span class="slot" id="number"></span><span id="goal"></span><span id="place"></span>','secondary',openStages,'goal');
function stageLabel(){
  box.classList.toggle('special',!!g.route.yard);
  box.classList.toggle('trial',!!g.trial);
  if(scene)applyFinish(workTrim[g.spec.id]||g.trial?.config||workshop.config);
  setText(el('number'),g.route.yard?g.route.mark:g.route.number);setText(el('target'),g.route.mark);setText(el('goal'),say(g.route.goal,goals[g.route.goal]));setText(el('place'),(g.trial?say('试驾','Loan'):g.route.place.label)+' · '+g.route.name);
}
stageLabel();
const menu=menus({drive:()=>g,work:()=>jobDrive,portrait:r=>scene?.portrait?.(r,el('fleetArt')),progress,controls,feedback,read,save,bestScore,close:closeStages,
  edit:done=>pad.edit(done),camera:()=>scene.isLite?-1:scene.cam.mode,view:setView,find:()=>findKey.click(),
  volume:()=>soundKey.click(),muted:()=>sound.muted,
  play:(index,selected,trial=!!g.trial)=>{
    if(atHome)requestStart(index,trial);
    else {if(selected)menu.commitFilter(index);restart(index,false,trial)}
  },home:()=>{const key=g.trial?'today':g.route.yard?'special':'play';enterHome();home.focus(key)}});
function requestStart(index,trial=false){
  if(trial){display.enter();launch(drivingView);restart(index,false,true);return}
  if(!progress.canPlay(index??g.index))index=progress.resume(-1);
  display.enter();
  menu.commitFilter(index);
  const job=PLAYABLE[index]?.yard;
  if(job){
    const resume=jobDrive?.index===index&&!jobDrive.ended&&jobDrive.seconds>0;
    g=jobDrive??=new Drive(index);
    launch(jobView);
    if(resume){sound.reset();crowd.reset();feedback.reset();return}
  }else launch(drivingView);
  if(index!==undefined)restart(index);else introduce();
}
function openStages(list){
  if(!prepared||dialog.open||stages.open||shop.open||g.ended)return;
  dismiss();visibility(true);
  if(g.ended){visibility(background);return}
  menu.open(atHome,atHome,typeof list==='string'?list:null);
}
function closeStages(){
  stages.close();pad.sync();visibility(background);
  if(dialog.open)choose.focus({preventScroll:true});
  else if(atHome)home.focus(stages.dataset.mode==='jobs'?'special':el('stageGrid').classList.contains('trio')?'today':'pick');
  else stageKey.focus({preventScroll:true});
}
const shop=el('shop');
let returnMode=0;
function preview(config,inside,view,dragging=false){
  if(!scene)return;
  scene.cam.home=false;
  const sameView=scene.cam.workshop&&scene.cam.inside===inside&&
    Object.keys(view).every(k=>scene.cam[k]===view[k]);
  Object.assign(scene.cam,view);
  if(dragging){scene.force=true;wake();return}
  sound.endDemo();
  if(sameView&&scene.custom&&Object.keys(config).every(k=>scene.custom[k]===config[k]))return;
  scene.requestModel?.(config,wake);scene.tune(config);applyFinish(config);
  if(!scene.isLite){
    setView(inside?1:0);scene.cam.workshop=true;scene.cam.preview=!inside;
  }
  resize();
}
function applyFinish(config){
  controls.rim.innerHTML=steeringWheel(config);
  box.style.setProperty('--leather',config.wheel);
  box.style.setProperty('--inlay',config.trim);
}
function closeShop(commit=false){
  if(!workshop.resolve(commit))return;scene.tune(workshop.config);applyFinish(workshop.config);
  sound.endDemo();
  const swapped=!g.route.yard&&workshop.config.model!==g.spec.id;
  if(swapped)restart(g.index);
  shop.close();box.classList.remove('shopping');scene.cam.workshop=false;scene.cam.preview=false;
  if(!scene.isLite)setView(returnMode);
  resize();
  if(atHome){enterHome();home.focus('customize')}else shopKey.focus({preventScroll:true});
  visibility(background);
}
const workshop=garage(read,save,preview,closeShop,id=>{
  sound.demo(id);
},progress);
applyFinish(workshop.config);
const shopKey=button('tools','garage',say('我的车库','Garage'),icon('paint'),'ghost',()=>{
  if(!prepared||g.ended||g.trial||g.route.yard&&!atHome)return;
  dismiss();visibility(true);if(g.ended){visibility(background);return}
  returnMode=scene.cam.mode;box.classList.add('shopping');workshop.open(!atHome||g.seconds>0);
});
shop.addEventListener('cancel',e=>{e.preventDefault();if(!e.isComposing)closeShop()});
const horn=button('hornSlot','horn',say('鸣笛','Horn'),icon('horn'),'secondary');
const honking=new Set();
function pressHorn(key){
  if(!controls.available()||honking.has(key))return;
  playSound();advance();
  if(g.ended)return;
  dismiss();honking.add(key);horn.classList.add('held');g.honk();sound.horn(false,g.spec);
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
const soundKey=button('tools','volume',say('静音','Mute'),icon(sound.muted?'mute':'sound'),'ghost',()=>{
  sound.setMute(!sound.muted);save('mute',Number(sound.muted));if(!sound.muted)playSound();paintSound()
});
function paintSound(){
  soundKey.innerHTML=icon(sound.muted?'mute':'sound');
  soundKey.setAttribute('aria-label',sound.muted?say('打开声音','Unmute'):say('静音','Mute'));
}
paintSound();
const viewKey=button('views','camera',say('驾驶位','Driver'),icon('seat')+say('驾驶位','Driver'),'secondary',()=>{
  if(!prepared||!scene||scene.isLite)return;
  playSound();advance();
  setView((scene.cam.mode+1)%3);
});
const beacon=el('beacon');
const findKey=button('views','locate',say('找车位','Find spot'),icon('locate')+say('找车位','Find spot'),'secondary',()=>{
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
  const cam=scene.cam;cam.mode=mode;cam.aim=cam.look=0;cam.feed='auto';feed.textContent=say('自动','Auto');
  cam.initial=true;scene.force=true;
  el(cam.inside&&!touchDevice()?'steer':'controls').append(el('hornSlot'));
  box.classList.toggle('inside',cam.inside);cabin.canvas.hidden=!cam.inside;
  const nextView=cam.mode;
  viewKey.innerHTML=icon(['seat','above','camera'][nextView])+[say('驾驶位','Driver'),say('俯视','Top'),say('跟车','Chase')][nextView];
  viewKey.setAttribute('aria-label',[say('驾驶位','Driver'),say('俯视','Top'),say('跟车','Chase')][nextView]);
}
let drag=null;
function look(value){
  if(!scene?.cam.inside||scene.views?.fixed||!controls.available())return;
  scene.cam.aim=clip(value,-1,1);
}
for(const s of [-1,1]){
  button('look',s<0?'lookL':'lookR',s<0?say('左侧后视镜','Left mirror'):say('右侧后视镜','Right mirror'),icon(s<0?'left':'right'),'ghost',()=>look(scene.cam.look*s>.5?0:s*.85));
}
const feed=button('look','feed',say('切换前后影像','Switch parking camera'),say('自动','Auto'),'secondary',()=>{
  const cam=scene.cam;if(scene.views?.legacy)return;cam.feed=cam.feed==='auto'?'back':cam.feed==='back'?'front':'auto';
  feed.textContent=({auto:say('自动','Auto'),back:say('后视','Rear'),front:say('前视','Front')})[cam.feed];
});
const home=homeMenu({
  launch:()=>requestStart(),levels:()=>openStages('all'),special:()=>openStages('yard'),daily:()=>openStages('daily'),garage:()=>shopKey.click(),
  volume:()=>{soundKey.click();refreshHome()},
  onCar:(x,y)=>atHome&&prepared&&!scene.isLite&&!shop.open&&!stages.open&&
    onDisplayCar({scene,g,turn:scene.cam.turn||0},x,y),
  rotate:delta=>{
    if(!atHome||!prepared||shop.open||stages.open)return;
    scene.cam.turn=((scene.cam.turn||0)+delta)%(Math.PI*2);scene.force=true;wake();
  }
});
if(host){
  // A portal mute overrides both saved preferences and the garage audition.
  // Restore the player's preference when the host releases the audio.
  host.onMute=muted=>{
    if(muted)sound.endDemo();
    sound.setMute(muted||read('mute','0')==='1');
    for(const key of ['volume','music','pauseSound','listen'])el(key).disabled=muted;
    paintSound();menu.paintSound();
    if(prepared&&atHome)refreshHome();
    if(!muted&&prepared&&!atHome&&!paused&&!shown)playSound();
  };
  host.onMute(host.muted);
}
function refreshHome(){
  const count=ROUTES.filter((r,i)=>bestScore(i)>=PASS_SCORE).length;
  const jobs=YARDS.filter((r,i)=>progress.best(STAGES.length+i)).length;
  const {done,streak}=progress.daily();
  el('todayCount').textContent=(streak?say('连停 '+streak+' 天 · ',streak+'d · '):'')+done.length+' / 3';
  el('homeModel').textContent=vehicle(workshop.config.model).name;
  setText(el('wallet'),String(progress.coins));
  home.show(g.route,count,workshop.config.plate,sound.muted,g.seconds>0,ROUTES.length,jobs+' / '+YARDS.length);
}
function enterHome(){
  dismiss();
  if(g.route.yard||g.trial){
    if(g.route.yard)jobView=scene.cam.mode;
    if(g.trial)scene.tune(workshop.config);
    g=dailyDrive;
    feedback.reset();crowd.reset();sound.reset();stageLabel();
  }else if(!atHome)drivingView=scene.cam.mode;
  atHome=true;controls.clear();releaseHorn();sound.stopEngines();sound.suspend(true);
  box.classList.add('atHome');
  if(!scene.isLite){
    setView(0);scene.cam.home=true;scene.cam.preview=true;
    scene.cam.dolly=!prepared&&!scene.reduce?.52:0;
  }
  scene.force=true;refreshHome();wake();
}
const handoff=el('handoff');
let hideAt=0;
function dismiss(){
  handoff.hidden=true;hideAt=0;
  box.removeAttribute('data-lesson');
}
handoff.addEventListener('click',dismiss);
function introduce(){
  dismiss();
  const i=g.index;
  if(atHome||g.aided||i>1||g.seconds||read('lesson.'+i,'')||shop.open)return;
  save('lesson.'+i,1);
  setText(el('line'),i?say('先按喇叭。等人走了再倒，别把爸送走！','Honk, wait, then reverse. I’m still here!'):
    say('开进去，再倒一把。没蹭？车归你！','Drive in, then back in. No dents? It’s yours!'));
  box.dataset.lesson=String(i);
  handoff.hidden=false;hideAt=performance.now()+2200;
}
function arrive(){
  arrival=scene.isLite||scene.reduce||scene.cam.inside||atHome?0:performance.now();
}
function launch(mode){
  if(!atHome||!prepared)return;
  atHome=false;opening=scene.cam.dolly=0;box.classList.remove('atHome');
  scene.cam.home=scene.cam.preview=false;
  if(!scene.isLite)setView(mode);
  controls.clear();last=lastDraw=performance.now();arrive();
  sound.suspend(false);playSound();stageLabel();renderDash();wake();
}
const street=el('street');
street.addEventListener('pointerdown',e=>{
  if(!controls.available())return;
  if(g.route.yard&&!scene.isLite&&scene.cam.mode===0&&e.button===0){
    drag={id:e.pointerId,x:point(e).clientX,yaw:scene.cam.jobOrbit||0};
    street.setPointerCapture(e.pointerId);return;
  }
  if(!scene?.cam.inside||scene.views?.fixed)return;
  drag={id:e.pointerId,x:point(e).clientX,look:scene.cam.look};
  street.setPointerCapture(e.pointerId);
});
street.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  if(drag.yaw!==undefined){
    scene.cam.jobOrbit=drag.yaw+(drag.x-point(e).clientX)*Math.PI*2/box.clientWidth;
    scene.force=true;wake();return;
  }
  look(drag.look+(drag.x-point(e).clientX)/(box.clientWidth*.34));
});
street.addEventListener('lostpointercapture',e=>{
  if(e.pointerId===drag?.id&&drag.yaw===undefined&&e.pointerType==='touch')look(0);
  drag=null;
});
const restartKey=button('tools','restart',say('重来','Retry'),icon('reset'),'ghost',()=>restart());
const repeat=button('actions','repeat',say('重来','Retry'),icon('reset')+say('重来','Retry'),'primary',()=>restart());
const choose=button('actions','choose',say('选关','Levels'),say('选关','Levels'),'secondary',()=>menu.open(false,true));
const intermission=host?.bindResults?.({panel:dialog,button,icon,say});
function advanceLevel(id){
  const index=menu.next();
  if(index<0)return;
  const proceed=()=>{
    if(id){
      if(!workshop.equip(id))return;
      scene.requestModel?.(workshop.config,wake);scene.tune(workshop.config);
    }
    restart(index);
  };
  if(intermission)intermission.advance(proceed);else proceed();
}
const cards=resultCards(progress,advanceLevel,()=>restart(g.index,false,!!g.trial,true));
function resultHome(){
  if(g.trial){restart(g.index,true);enterHome();home.focus('today');return}
  const job=g.route.yard;
  const following=g.state==='won'?menu.next():-1;
  restart(following>=0?following:g.index,true);enterHome();home.focus(job?'special':'play');
}
backButton('resultHead','backResult',resultHome,say('返回主页','Home'));
const next=button('actions','next',say('下一关','Next'),say('下一关','Next')+icon('next'),'secondary',()=>advanceLevel());
dialog.addEventListener('cancel',ev=>{
  ev.preventDefault();
  if(!ev.isComposing&&!host?.busy)resultHome();
});
function restart(index=g.index,goingHome=false,trial=!!g.trial,aided=false){
  if(!prepared||!trial&&!progress.canPlay(index))return;
  const today=trial?progress.daily():null;
  // A retry after local midnight starts today's first loan.
  if(trial&&!today.indices.includes(index)){index=today.indices[0];aided=false}
  const switching=!!g.route.yard!==!!PLAYABLE[index].yard;
  if(shown&&sound.ctx){
    clearTimeout(resultSleep);
    if(!paused&&!atHome)sound.suspend(false);
  }
  playSound();releaseHorn();controls.clear();
  box.removeAttribute('inert');
  box.classList.remove('done');
  if(dialog.hasAttribute('open')){
    if(dialog.close)dialog.close();else dialog.removeAttribute('open');
    if(beforeResult?.isConnected)beforeResult.focus({preventScroll:true});
  }
  feedback.stop();feedback.reset();crowd.reset();bubble.hidden=true;
  if(trial){
    // Borrowed cars have their own drive, never replacing the player's
    // paint, campaign save, pose or remaining time.
    if(dailyDrive.ended)dailyDrive.reset(progress.resume(-1),workshop.config.model);
    const config=workshop.loan(today.models[today.indices.indexOf(index)]);
    g=new Drive(index,Math.random,config.model);
    g.trial={day:today.day,config};scene.tune(config);
  }else{
    if(g.trial){g=dailyDrive;scene.tune(workshop.config)}
    g.reset(index,workshop.config.model);
    if(g.route.yard)save('jobStage',index-STAGES.length);
    else save('dailyStage',index);
    if(index<60)save('stage',index);
  }
  g.aided=aided;
  scene.cam.jobOrbit=scene.cam.aim=scene.cam.look=0;scene.cam.feed='auto';feed.textContent=say('自动','Auto');sound.reset();
  shown=false;scene.cam.initial=true;scene.force=true;last=performance.now();
  if(switching&&!scene.isLite)setView(g.route.yard?0:scene.cam.mode);
  arrive();stageLabel();renderDash();if(!goingHome)introduce();wake();
}
function advance(){
  const now=performance.now(),dt=last?(now-last)/1000:0;
  last=now;
  if(!prepared||atHome||paused||g.ended)return;
  // A stalled foreground tab cannot safely replay stale controls. Release
  // the pedals before catching up the clock; a new touch can resume.
  if(dt>.55&&(g.speed||controls.current.drive)){controls.clear();g.interrupt()}
  if(hideAt&&(now>=hideAt||controls.current.drive||controls.current.steer||controls.current.brake))dismiss();
  controls.current.driver=!!scene.cam.inside;
  g.update(min(dt,g.limit),controls.current);
  if(honking.size&&g.seconds-g.honkTime>.48)g.honk();
  controls.tick();feedback.sync(g);crowd.see(g);sound.sync(g);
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
  const edge=Math.min(w*.5,Math.max(74,text.length*(latin?4:7)+18));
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
  if(!show&&(visible||!g.route.yard&&g.route.lane&&g.car.z< -17)){locator.hidden=true;return}
  const dx=(x-w*.5)*Math.sign(d),dy=(y-h*.45)*Math.sign(d),pad=32;
  const k=min((w*.5-pad)/max(.1,abs(dx)),(h*.45-(dy<0?96:84))/max(.1,abs(dy)));
  let px=clip(w*.5+dx*k,pad,w-pad);
  const py=clip(h*.45+dy*k,Math.min(136,h*.48),h*.67);
  if(py<h*.24)px=dx<0?pad:w-pad;
  locator.hidden=false;locator.style.transform='translate('+Math.round(px-16)+'px,'+Math.round(py-16)+'px)';
  locator.querySelector('svg').style.transform='rotate('+Math.atan2(dx,-dy)+'rad)';
}
const crossingAlert={
  runner:say('留意跑步者','Runner crossing'),chair:say('请让轮椅先行','Yield to wheelchair'),
  scooter:say('注意摩托车','Motorcycle crossing'),cargo:say('注意三轮车','Trike crossing')
};
function proximity(){
  const {side,edge}=g.sensor,{trailer,d}=g.near;
  const place=side?(edge<0?say('左侧','Left'):say('右侧','Right')):
    (edge<0?say('前方','Front'):say('后方','Rear'));
  return (trailer?say('挂车','Trailer '):'')+place+' '+centimetres(max(0,d))+' cm';
}
function renderDash(){
  if(g.contest){
    setText(el('goal'),say('抢车位 · 余 ','Spots left · ')+g.contest.left);
    setText(el('target'),g.route.mark);
  }
  targetArrow();
  // Once the basics are familiar, leave both pedals neutral until the
  // player chooses a gear. The parking direction still belongs to the bay.
  const learning=!g.aided&&!g.route.yard&&!g.contest&&g.index<29;
  const setup=learning&&!g.gear&&g.route.firstGear===1;
  controls.render(g.steer/(g.route.turnLock||g.spec.maxSteer),learning&&!g.route.squeeze&&!setup&&g.route.dir<0&&g.gear<=0&&g.fit.dz>1.3&&g.fit.angle>.16?Math.sign(Math.sin(g.car.a-g.route.bay.a)):0);
  const active=g.gear||(learning?g.route.firstGear:0);
  for(const key of ['forward','reverse']){
    const style=active===(key==='forward'?1:-1)?'primary':'secondary';
    if(controls.nodes[key].dataset.variant!==style)controls.nodes[key].dataset.variant=style;
  }
  setText(clock,String(Math.ceil(g.limit-g.seconds)));
  clock.parentNode.classList.toggle('urgent',g.limit-g.seconds<=10);
  setText(el('gear'),g.gear===-1?'R':g.gear===1?'D':'P');
  setText(el('speed'),String(Math.round(abs(g.speed)*3.6*METRES)));
  let info='',tone='good';
  const d=g.near.d,fit=g.fit;
  if(g.ended)return;
  const crossing=g.traffic.find(o=>o.walking&&crossingAlert[o.role]&&Math.min(gap(g.car,o.b),g.car.trailer?gap(g.car.trailer,o.b):Infinity)<(o.role==='scooter'?3:2.2));
  const waiting=g.traffic.find(o=>o.wait&&o.response==='phone'&&gap(g.car,o.b)<6);
  // A driver queuing in the aisle no longer blocks the final alignment.
  const aligning=fit.dx<.95&&fit.dz<1.12;
  const blocking=!aligning&&g.traffic.some(o=>o.push&&!o.retreat&&gap(g.car,o.b)<2.9&&
    (o.response==='push'||o.yielding));
  horn.classList.toggle('needed',!!waiting||blocking);
  if(g.flash){
    const kind=g.hit.type==='coupe'?say('跑车','sports car'):({wall:say('护墙','wall'),post:say('立柱','pillar'),car:say('邻车','car'),stop:say('挡轮器','wheel stop'),pole:say('路桩','bollard'),cart:say('购物车','cart'),cone:say('锥桶','cone'),curb:say('花台','planter'),island:say('安全岛','island'),pipe:say('管线','pipe'),hydrant:say('消防栓','hydrant'),rail:say('护栏','rail'),scooter:say('摩托车','motorcycle'),cargo:say('三轮车','trike')})[g.hit.kind];
    info=say(kind+(g.heavy?'重碰':'轻擦'),(g.heavy?say('','Hit '):say('','Scraped '))+kind)+' −'+g.loss;tone='bad';
  }else if(g.ball?.hitAt!=null&&g.seconds-g.ball.hitAt<1.4){info=say('撞到篮球 −5','Hit the ball −5');tone='warn'}
  else if(g.ball&&Math.hypot(g.ball.vx,g.ball.vz)>.35&&Math.hypot(g.car.x-g.ball.x,g.car.z-g.ball.z)<5.7){
    info=say('当心篮球','Watch for the ball');tone='warn';
  }else if(g.aided&&!g.hold){
    if(g.foldStop){info=say('折角过大','Hitch limit');tone='bad'}
    else if(crossing||waiting){info=crossingAlert[crossing?.role]||say('注意行人','Watch for pedestrians');tone='warn'}
    else if(d<1.55){info=proximity();tone=d<.34?'bad':d<.8?'warn':'good'}
    else if(fit.inside&&fit.wrong){info=say('车头朝向相反','Facing the wrong way');tone='warn'}
    else info=say('车距辅助已开启','Clearance aid on');
  }else if(g.route.yard&&!g.hold){
    if(g.foldStop){info=say('折角过大 · 回正前进','Straighten and pull forward');tone='bad'}
    else if(crossing&&d<1.72){info=crossingAlert[crossing.role];tone='warn'}
    else if(fit.fold>38*RAD){info=say('折角 ','Fold ')+Math.round(fit.fold/RAD)+say('° · 前进拉直','° · Pull forward');tone='warn'}
    else if(fit.inside&&!g.entered)info=g.route.dir>0?say('前进至车位内','Pull in'):say('倒入车位','Back in');
    else if(fit.inside)info=say('松开踏板停稳','Release to stop');
    else if(d<.55){info=proximity();tone='warn'}
    else if(fit.dx<1.55&&fit.dz<1.9){
      if(fit.fold>6*RAD||fit.angle>6*RAD)info=say('回正 · 偏转 ','Straighten · ')+Math.round(max(fit.angle,fit.fold||0)/RAD)+'°';
      else info=say('越界 ','Over ')+centimetres(fit.over)+' cm';
    }else if(crossing){info=crossingAlert[crossing.role];tone='warn'}
    else if(g.seconds<4)info=g.route.tip;
    else if(g.car.trailer)info=say('牵引折角 ','Hitch ')+Math.round(fit.fold/RAD)+'°';
  }else if(g.touchStop>0)info=say('已抵住挡轮器','At wheel stop');
  else if(g.index===1&&waiting&&!g.hint){info=touchDevice()?say('点右侧喇叭提醒行人','Tap the horn'):say('按 H 提醒行人','Press H to honk');tone='warn'}
  else if(g.index<2&&!g.entered&&!g.hint&&g.seconds-g.honkTime>.85&&g.seconds<14){
    const mobile=touchDevice(),reverse=g.index===1;
    if(reverse&&g.traffic[0].x<1.36)info=say('等行人走开','Wait for them to pass');
    else if(g.fit.dz<1.55)info=say('松开踏板，等车停稳','Release to stop');
    else if(!g.speed)info=reverse?(mobile?say('按住 R 倒车','Hold R to reverse'):say('按住 S 倒车','Hold S to reverse')):(mobile?say('按住 D 前进','Hold D to drive'):say('按住 W 前进','Hold W to drive'));
    else info=reverse?say('倒入标记车位','Back into the spot'):say('沿箭头开进车位','Follow the arrow');
  }
  else if(waiting){info=say('行人挡路 · 鸣笛','Honk to warn them');tone='warn'}
  else if(blocking){info=say('邻车挡路 · 鸣笛','Honk for space');tone='warn'}
  else if(learning&&g.route.lane&&g.car.z< -17&&d>.86&&g.seconds<2.2)info=say('沿箭头找车位','Follow the arrows');
  else if(g.contest&&g.seconds-g.contest.switched<1.15)info=say('对手改抢 ','Rival heading to ')+g.contest.changed;
  else if(g.seconds-g.honkTime<.83)info=say('已鸣笛','Beep!');
  else if(g.contest&&g.seconds<1.7)info=say('抢任意空位，停稳获胜','Park in any open spot');
  else if(!aligning&&g.seconds-g.beepTime<1.22){info=g.complaint?.end>g.seconds?g.complaint.text:say('邻车催促','Traffic behind you');tone='warn'}
  else if(g.state==='ready'&&g.route.headingsRequired&&fit.inside&&fit.wrong){
    info=say('车头朝向相反','Facing the wrong way');tone='warn';
  }
  else if(crossing&&!g.hold){info=crossingAlert[crossing.role];tone='warn'}
  else if(!g.hold&&g.traffic.some(o=>o.walking&&!o.type&&gap(g.car,o.b)<1.9)){info=say('注意行人','Watch for pedestrians');tone='warn'}
  else if(g.traffic.some(o=>o.type&&o.walking&&gap(g.car,o.b)<1.28)){
    info=g.contest?say('注意抢位车辆','Watch your rivals'):g.route.street?say('注意来车','Oncoming traffic'):g.traffic.some(o=>o.walking&&o.reversing&&gap(g.car,o.b)<1.28)?say('邻车倒车','Car backing up'):say('邻车出库','Car pulling out');tone='warn';
  }
  else if(g.hold>0&&!fit.inside){info=say((g.route.paint?'压线':'越界')+centimetres(fit.over)+' cm · 可调整',centimetres(fit.over)+say('',' cm over · Adjust now'));tone='warn'}
  else if(g.hold>0)info=say('停稳中','Hold still');
  else if(learning&&g.route.squeeze&&!g.distance&&g.seconds<3&&!g.hint)info=say('轻点踏板，小幅挪车','Tap the pedal to creep');
  else if(g.route.headingsRequired&&fit.wrong&&aligning){info=fit.inside?say('车头朝向相反','Facing the wrong way'):g.route.dir>0?say('请车头驶入','Pull in nose first'):say('请车尾倒入','Back in');tone='warn'}
  else if(aligning&&fit.angle>(g.route.bay.maxAngle??8)*RAD){
    info=say('偏转 ','Off by ')+Math.round(fit.angle/RAD)+'° · '+say('需 ≤','Max ')+(g.route.bay.maxAngle??8)+'°';tone='warn';
  }
  else if(fit.inside&&fit.wrong){info=say('车头反向 −40','Wrong way −40');tone='warn'}
  else if(fit.inside&&g.entered)info=say('刹车','Brake');
  else if(fit.inside)info=g.route.dir>0?say('车头驶入','Pull in'):say('倒车入位','Back in');
  else if(aligning){
    const side=fit.edgeX<fit.edgeZ?(fit.left<fit.right?say('左侧','Left'):say('右侧','Right')):(fit.front<fit.rear?say('车头','Front'):say('车尾','Rear'));
    const cm=centimetres(-min(fit.edgeX,fit.edgeZ));
    info=side+say((g.route.paint?'压线':'越界')+' '+cm+' cm',say('',' over by ')+cm+' cm');
    tone='warn';
  }else if(learning&&g.route.uturn&&fit.wrong&&fit.dz<4.2)info=say('调头后倒入','Turn around and back in');
  else if(d<.78){info=proximity();tone=d<.34?'bad':'warn'}
  else if(g.near.obj.type==='coupe'&&d<2.46){info=say('跑车 ×2','Sports car · 2× penalty');tone='warn'}
  else if(g.gear===-1&&fit.dx<.83&&fit.angle<(g.route.bay.maxAngle??8)*RAD&&abs(g.steer)>.16)info=say('回正','Straighten wheels');
  else if(learning&&g.route.pullIn&&g.seconds<3)info=g.route.firstGear===-1?say('先倒出空间，再车头驶入','Back up, then pull in'):say('先摆正，车头朝内','Line up, then pull in');
  else if(g.route.lane&&g.car.z< -17)info='';
  else if(g.contest){
    const marked=g.contest.rivals.filter(o=>o.target?.bay===g.route.bay&&!o.parked).length;
    info=g.route.mark+(marked?' · '+marked+say(' 车争抢',' competing'):say(' · 暂无对手',' · Clear'));
    if(marked)tone='warn';
  }
  else if(g.damage){info=say('损伤 ','Damage ')+g.damage+'/60';tone='warn'}
  note.hidden=!info;
  if(g.hold)note.style.setProperty('--parked',String(clip(g.hold/(fit.inside?SETTLE:EDGE_HOLD))));
  else if(note.style.getPropertyValue('--parked'))note.style.removeProperty('--parked');
  if(info){setText(note,info);if(note.dataset.tone!==tone)note.dataset.tone=tone}
}
function complete(){
  beforeResult=document.activeElement;
  shown=true;host?.playing(false);releaseHorn();controls.clear();box.classList.add('done');
  // Let the victory chime or impact finish before putting the mixer to sleep.
  if(sound.ctx)resultSleep=setTimeout(()=>{if(shown)sound.suspend(true)},1500);
  const pass=g.state==='won';
  const best=g.trial?0:bestScore(g.index),extra=pass?g.viewBonus:0,score=g.points+extra;
  const award=pass?(g.trial?progress.trial(g.index,score,g.trial.day):progress.record(g.index,score,extra,g.strikes===0)):null;
  const detail=[];
  if(pass&&g.trial){
    const today=progress.daily();
    if(!award)detail.push(say('今日三停已换新','A new trio is ready'));
    else {
      detail.push(say('今日集章 ','Stamps ')+today.done.length+' / 3');
      if(extra)detail.push(say('驾驶位 +','Driver +')+extra);
      if(award.earned)detail.push(say('金币 +','Coins +')+award.earned);
      if(!award.prize&&score<85)detail.push(say('85 分另奖 5 金币','85+ earns 5 extra coins'));
    }
  }else if(award){
    if(award.key)detail.push(say('爸：车归你，油费也是！获得钥匙挂件','Dad: Gas is on you! Key charm earned'));
    else if(award.first&&g.index===0&&!g.strikes&&!progress.key)detail.push(say('爸：行啊！再倒一个。','Dad: Nice! Now reverse.'));
    if(extra)detail.push(say('驾驶位 +','Driver +')+extra);
    if(award.gold)detail.push(say('金牌','Gold'));
    detail.push(award.earned?say('金币 +','Coins +')+award.earned:say('本关奖励已领','Reward claimed'));
    if(award.bonus)detail.push(say('含今日 +5','incl. daily +5'));
    if(award.unlocked.length)detail.push(say('解锁 ','Unlocked ')+award.unlocked.join(' / '));
  }
  if(award?.prize){
    const days=progress.daily().streak;
    detail.push(say('连续 '+days+' 天，含集齐奖励 +',days+say('','-day streak, incl. set +'))+award.prize);
  }
  el('reward').hidden=!pass;setText(el('reward'),detail.join(' · '));
  const scored=pass||g.state==='short';
  dialog.dataset.result=pass?'won':'fail';
  const title=pass?(g.points===100?say('满分入库','Perfect park!'):score>best&&best?say('刷新纪录','New best!'):say('顺利过关','Nicely parked!')):
    g.state==='short'?say('还差 '+(PASS_SCORE-score)+' 分通关',(PASS_SCORE-score)+(PASS_SCORE-score===1?say('',' point short'):say('',' points short'))):
    g.state==='expired'?say('超时了','Time’s up'):g.state==='pedestrian'?(g.hit?.role==='chair'?say('碰到轮椅','Hit a wheelchair'):say('碰到行人','Hit a pedestrian')):g.state==='lost'?say('车位被抢','Spot taken'):say('车损超限','Too much damage');
  setText(el('roundTitle'),(g.route.yard?g.route.mark:level(g.route.number))+' · '+g.route.name);
  setText(el('headline'),title);
  el('score').hidden=!scored;
  setText(el('points'),scored?String(score):'');
  const losses=el('losses');
  losses.replaceChildren();
  // Only a completed parking manoeuvre has a score to explain.
  const items=scored?g.deductions.sort((a,b)=>b[1]-a[1]):[];
  for(const [item,value] of items){
    const row=document.createElement('div'),cost=document.createElement('b');
    row.setAttribute('role','listitem');
    row.textContent=item;cost.textContent='−'+value;row.append(cost);losses.append(row);
  }
  losses.hidden=!items.length;
  losses.scrollTop=0;
  const following=pass?menu.next():-1,end=following<0;
  cards(g,award,following);
  if(award?.first)reportProgress();
  intermission?.prepare(g,award,following);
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
    feed.style.left=Math.round(sx+sw*.5-28)+'px';feed.style.top=Math.round(sy+sh+1)+'px';
  }
}
function visibility(hidden){
  if(hidden===paused){wake();return}
  if(hidden){releaseHorn();controls.cancel();feedback.stop()}paused=hidden;wake();sound.suspend(hidden||atHome||shown);last=lastDraw=performance.now();
}
function tabChanged(hidden){
  hidden=hidden||!!host?.hidden;
  if(hidden&&host?.pauseOnHide&&!atHome&&!paused&&!shown&&!pad.open)openStages();
  if(hidden)sound.endDemo();
  background=hidden;
  visibility(hidden||stages.open||shop.open||pad.open);
}
if(host)host.onVisibility=hidden=>tabChanged(hidden||document.hidden);
window.addEventListener('blur',()=>tabChanged(true));
window.addEventListener('focus',()=>tabChanged(document.hidden));
document.addEventListener('visibilitychange',()=>tabChanged(document.hidden));
window.addEventListener('pagehide',()=>tabChanged(true));
window.addEventListener('pageshow',()=>tabChanged(document.hidden));
window.addEventListener('resize',resize);
window.addEventListener('keydown',e=>{
  if(host?.busy){e.preventDefault();return}
  if(e.repeat||e.isComposing||e.metaKey||e.altKey||e.ctrlKey)return;
  const modal=stats.open?stats:el('returning').open?el('returning'):pad.open?el('padEditor'):shop.open?shop:stages.open?stages:dialog.open?dialog:null;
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
  canvas.replaceWith(fresh);scene=new Plan(fresh);scene.tune(g.trial?.config||workshop.config);
  el('controls').append(el('hornSlot'));box.classList.remove('inside');cabin.canvas.hidden=true;
  viewKey.innerHTML=icon('above')+say('俯视','Top');viewKey.disabled=true;viewKey.setAttribute('aria-label',say('俯视模式','Top view'));resize();
}
const welcome=el('returning');
function welcomeBack(){
  const {count,coins}=converted;
  const history=count===1?say('','Best score from 1 level'):count?say('','Best scores from ')+count+say('',' levels'):say('','No previous clears');
  el('rebate').textContent=say('按 '+count+' 关历史最高分补发 '+coins+' 金币',history+' · '+coins+say('',' coins'));
  const done=()=>{welcome.close();openLink()};
  button('returning','takeKeys',say('收下钥匙','Take the keys'),say('行吧，先开这辆！','I’ll take the keys!'),'primary',done);
  welcome.addEventListener('cancel',e=>{e.preventDefault();done()});
  welcome.showModal();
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
  box.setAttribute('aria-busy','false');last=performance.now();
  const splash=el('loading');
  if(scene.reduce||!splash.animate)splash.hidden=true;
  else splash.animate([{opacity:1},{opacity:0,transform:'scale(1.045)'}],{duration:320,easing:'ease-out'}).onfinish=()=>splash.hidden=true;
  if(atHome&&!scene.isLite&&!scene.reduce)opening=last;
  if(atHome&&!scene.isLite)window.requestIdleCallback?.(()=>{
    if(atHome&&!shop.open&&!stages.open&&!background&&!scene.isLite)scene.layout(g.route,g.traffic);
  });
  host?.ready?.();
  reportProgress();
  if(direct){
    // The first submitted scene was already the playable parking lot.
    // Keep the driving hint visible and wait for a gesture to start audio.
    save('dailyStage',g.index);save('lesson.0',1);
    host.playing(true);
  }else if(converted)welcomeBack();else openLink();
}
function openLink(){
  const list={'#race':'all','#freight':'yard','#front':'front','#challenge':'daily'}[window.location?.hash];
  if(list)openStages(list);
  if(window.location?.hash==='#garage')shopKey.click();
}
// Sleep on a composited frame until input, resize or a mode change. Do
// not throttle active driving, traffic, live cameras or the opening move.
function wake(){
  // Closing a dialog can return to the lobby in the same task. Only
  // announce a start after a playable frame has actually been rendered.
  // CrazyGames handles passive focus changes. Only signal actual game breaks.
  if(host&&(atHome||shown||g.ended||(paused&&(!background||!host.directStart))))host.playing(false);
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
    if(!atHome){
      renderDash();
      if(prepared&&!g.ended)host?.playing(true);
    }
    if(!loaded)firstPaint(dt);
    if(g.ended&&!shown)complete();
    if(!shown)wake();
  }
}
async function init(){
  art=await maps(workshop.config.model);
  beganDrawing=performance.now();
  try{
    scene=new Scene(el('street'),art);scene.tune(workshop.config);resize();
    scene.canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();recover()},{once:true});
  }catch(error){console.warn('WebGL 初始化失败',error);recover()}
  if(direct){
    atHome=false;
    box.classList.remove('atHome');
    if(!scene.isLite)setView(0);
    stageLabel();wake();
  }else enterHome();
}
init().catch(error=>{
  host?.ready?.();
  console.warn(say('加载失败','Couldn’t load game'),error);
  const loading=el('loading');loading.textContent=say('加载失败','Couldn’t load game');
  button('loading','reload',say('重新加载','Reload game'),say('重试','Retry'),'primary',()=>location.reload());
});

