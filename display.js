import {say,host} from './language.js';
// Web views without native rotation keep the simulation and open modal alive.
// Pointer events arrive in physical viewport coordinates even after a CSS turn.
let turn=0;
export const touchDevice=()=>host?.device?['mobile','tablet'].includes(host.device):!!(window.matchMedia?.('(pointer: coarse)').matches||window.navigator?.maxTouchPoints);
export function point(e){
  if(!turn)return e;
  return turn>0?{clientX:e.clientY,clientY:document.documentElement.clientWidth-e.clientX}:
    {clientX:document.documentElement.clientHeight-e.clientY,clientY:e.clientX};
}
export function rect(node){
  const r=node.getBoundingClientRect();
  if(!turn)return r;
  const x=turn>0?r.top:document.documentElement.clientHeight-r.bottom;
  const y=turn>0?document.documentElement.clientWidth-r.right:r.left;
  return {x,y,left:x,top:y,right:x+r.height,bottom:y+r.width,width:r.height,height:r.width};
}
export function screenMode(resize){
  const root=document.documentElement;
  let wanted='',attempted=false,buttons=[];
  const device=()=>root.clientWidth>root.clientHeight?'landscape':'portrait';
  function sync(){
    const native=device(),next=wanted&&wanted!==native?(native==='portrait'?1:-1):0;
    const turned=turn!==next;
    turn=next;
    root.classList.toggle('cw',turn===1);
    root.classList.toggle('ccw',turn===-1);
    const label=(wanted||native)==='portrait'?say('横屏','Landscape'):say('竖屏','Portrait');
    for(const b of buttons){
      b.setAttribute('aria-label',say('切换到','Switch to ')+label);
      b.querySelector('span').textContent=label;
    }
    if(turned)resize();
  }
  const full=()=>document.fullscreenElement||document.webkitFullscreenElement;
  const supported=()=>!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
  async function enter(force=false){
    if(host||!touchDevice()||full()||attempted&&!force||!supported())return;
    attempted=true;
    try{
      if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
      else await root.webkitRequestFullscreen();
    }catch{attempted=false}
  }
  async function flip(){
    wanted=(wanted||device())==='portrait'?'landscape':'portrait';
    if(wanted===device()){
      wanted='';
      try{window.screen.orientation.unlock()}catch{}
    }
    sync();
    await enter(true);
    try{if(full()&&wanted)await window.screen.orientation.lock(wanted)}catch{} // CSS fallback above
    sync();
  }
  window.addEventListener('resize',sync);
  document.addEventListener('fullscreenchange',sync);
  return {enter,flip,connect(...items){
    buttons=items;
    for(const b of buttons)b.hidden=!!host||!touchDevice();
    sync();
  }};
}
