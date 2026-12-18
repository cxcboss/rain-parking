import {say,level,host} from './language.js';
import {point} from './display.js';
import {button,icon,el} from './controls.js';

// The title screen shares the running car, save slots and settings. Only
// explicit navigation changes the active level. Visiting the garage is safe.
export function homeMenu({launch,levels,special,garage,daily,volume,rotate}){
  const mode=say('小车闯关','Campaign'),jobs=say('特殊关卡','Special');
  const play=button('mainMenu','play',mode,icon('play')+mode+'<small id="playLabel"></small>','primary',launch);
  const work=button('mainMenu','special',jobs,icon('truck')+jobs+'<small id="jobCount"></small>','secondary',special);
  const pick=button('mainMenu','pick',say('小车选关','Levels'),icon('levels')+say('小车选关','Levels'),'secondary',levels);
  const car=button('mainMenu','customize',say('我的车库','Garage'),icon('shop')+say('我的车库','Garage'),'secondary',garage);
  const today=button('mainMenu','today',say('今日三停','Daily trio'),icon('clock')+say('今日三停','Daily trio')+'<small id="todayCount"></small>','secondary',daily);
  const audio=button('homeTools','music',say('静音','Mute'),icon('sound'),'ghost',volume);
  const screen=host?null:button('homeTools','expand',say('全屏','Fullscreen'),icon('expand'),'ghost',async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{screen.hidden=true}
  });
  if(screen)screen.hidden=!document.fullscreenEnabled;
  if(screen)document.addEventListener('fullscreenchange',()=>{
    screen.innerHTML=icon(document.fullscreenElement?'shrink':'expand');
    screen.setAttribute('aria-label',document.fullscreenElement?say('退出全屏','Exit fullscreen'):say('全屏','Fullscreen'));
  });
  let drag;
  const canvas=el('street');
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!el('game').classList.contains('atHome'))return;
    drag={id:e.pointerId,x:point(e).clientX};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    rotate((drag.x-point(e).clientX)*Math.PI*2/Math.max(320,canvas.clientWidth));
    drag.x=point(e).clientX;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null});
  const menu=[play,work,pick,car,today];
  return {
    show(route,count,plate,muted,started,total,completed){
      const label=started?say('继续游戏','Resume'):count?say('继续挑战','Continue'):say('开始游戏','Play');
      el('playLabel').textContent=label;play.setAttribute('aria-label',mode+' · '+label);
      el('jobCount').textContent=completed;
      work.setAttribute('aria-label',jobs+' · '+completed);
      el('wins').textContent=count;el('total').textContent='/ '+total;
      el('homeNumber').textContent=level(route.number);
      el('homePlace').textContent=route.place.label;
      el('homePlate').textContent=plate.length>2?plate.slice(0,2)+'·'+plate.slice(2):plate;
      audio.innerHTML=icon(muted?'mute':'sound');
      audio.setAttribute('aria-label',muted?say('打开声音','Unmute'):say('静音','Mute'));
    },
    focus(id='play'){el(id).focus({preventScroll:true})},
    key(e){
      if(e.code==='ArrowUp'||e.code==='ArrowDown'){
        const i=menu.indexOf(document.activeElement);
        menu[i<0?0:(i+(e.code==='ArrowUp'?menu.length-1:1))%menu.length].focus();
      }else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
        rotate(e.code==='ArrowLeft'?.18:-.18);
      }else if(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space'){
        if(document.activeElement?.matches?.('#home button'))return;
        play.click();
      }else{
        const key={KeyJ:work,KeyL:pick,KeyG:car,KeyM:audio,KeyF:screen}[e.code];
        if(!key||key.hidden)return;
        key.click();
      }
      e.preventDefault();
    }
  };
}
