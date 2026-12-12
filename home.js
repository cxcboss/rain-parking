import {point} from './display.js';
import {button,icon,el} from './controls.js';

// The title screen shares the running car, save slots and settings. Only
// explicit navigation changes the active level. Visiting the garage is safe.
export function homeMenu({launch,levels,garage,volume,mode,rotate}){
  const play=button('mainMenu','play','开始游戏',icon('play')+'<span id="playLabel"></span>','primary',launch);
  const rush=button('mainMenu','rush','抢车位',icon('race')+'抢车位','secondary',()=>levels(true));
  const pick=button('mainMenu','pick','选择关卡',icon('levels')+'选择关卡','secondary',()=>levels(false));
  const car=button('mainMenu','customize','我的车库',icon('shop')+'我的车库','secondary',garage);
  const toggle=button('homeTools','mode','切换驾驶模式',icon('seat')+'<span id="modeLabel"></span>'+icon('switch'),'secondary',mode);
  const audio=button('homeTools','music','静音',icon('sound'),'ghost',volume);
  const screen=button('homeTools','expand','全屏',icon('expand'),'ghost',async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{screen.hidden=true}
  });
  screen.hidden=!document.fullscreenEnabled;
  document.addEventListener('fullscreenchange',()=>{
    screen.innerHTML=icon(document.fullscreenElement?'shrink':'expand');
    screen.setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏');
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
  const menu=[play,rush,pick,car];
  return {
    show(route,count,real,plate,muted,started,total){
      const label=started?'继续游戏':count?'继续挑战':'开始游戏';
      el('playLabel').textContent=label;play.setAttribute('aria-label',label);
      el('wins').textContent=count;el('total').textContent='/ '+total;
      el('homeNumber').textContent=(route.race?'抢车位 ':'第 ')+route.number+' 关';
      el('homePlace').textContent=route.place.label;
      el('homePlate').textContent=plate.length>2?plate.slice(0,2)+'·'+plate.slice(2):plate;
      el('modeLabel').textContent=real?'真实模式':'简易模式';
      toggle.setAttribute('aria-label',el('modeLabel').textContent+'，切换驾驶模式');
      audio.innerHTML=icon(muted?'mute':'sound');
      audio.setAttribute('aria-label',muted?'打开声音':'静音');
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
        const key={KeyB:rush,KeyL:pick,KeyG:car,KeyM:audio,KeyT:toggle,KeyF:screen}[e.code];
        if(!key||key.hidden)return;
        key.click();
      }
      e.preventDefault();
    }
  };
}
