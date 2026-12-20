import {say} from './language.js';
import {point,rect} from './display.js';
import {clip} from './lot.js';
import {grip,rotateGrip,HAND_LOCK} from './gestures.js';
export const el=id=>document.getElementById(id);
const shortcuts={play:'Enter',special:'J',rush:'B',pick:'L',customize:'G',music:'M',expand:'F',levels:'Esc',camera:'C',locate:'F',garage:'G',volume:'M',restart:'R',horn:'H',lookL:'Q',lookR:'E',
  feed:'V',wheel:'A D',forward:'W',reverse:'S',brake:'Space',
  listen:'H',repeat:'R',left:'A',right:'D',cancelShop:'Esc',backMenu:'Esc',before:'←',after:'→'};
const icons={
  truck:'<path d="M2 6h12v11H8m-4 0H2V6zM14 9h4l4 5v3h-2m-4 0h-2"/><circle cx="6" cy="17" r="2.3"/><circle cx="18" cy="17" r="2.3"/><path d="M15 13h6"/>',
  rotate:'<rect x="7" y="3" width="10" height="18" rx="2" transform="rotate(-38 12 12)"/><path d="M13 2h2a7 7 0 0 1 7 7m-3-2 3 2 1-3M11 22H9a7 7 0 0 1-7-7m3 2-3-2-1 3"/>',
  settings:'<path d="M4 7h3m4 0h9M4 17h9m4 0h3"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
  undo:'<path d="M4 5v6h6M4 11l3-3c4-4 13-2 13 5 0 4-3 7-8 7"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  race:'<path d="M4 21V4m0 1c5-5 10 4 16-1v10c-6 5-11-4-16 1"/><path fill="currentColor" stroke="none" d="M4 5q2-2 4-.9v5Q6 8 4 10zm4 4 4 1.6v5L8 14zm4-3.4 4 1v5l-4-1zm4 6q2 .2 4-1.6v5q-2 1.8-4 1.6z"/>',
  play:'<path fill="currentColor" stroke="none" d="M5 4a1.5 1.5 0 0 1 2.28-1.28l13 8a1.5 1.5 0 0 1 0 2.56l-13 8A1.5 1.5 0 0 1 5 20Z"/>',
  shop:'<path d="M2 20V8l10-5 10 5v12M6 20V10h12v10M6 13h12M6 16h12"/>',
  home:'<path d="M3 10l9-7 9 7v10h-6v-7H9v7H3z"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  shrink:'<path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6"/>',
  locate:'<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0ZM11 13V7h2a2 2 0 0 1 0 4h-2"/>',
  horn:'<path d="M4 9h5l7-5v16l-7-5H4zM4 9v6m5 0 1 5H7l-2-5m14-6a5 5 0 010 6m2-9a9 9 0 010 12"/>',
  paint:'<path d="M3 14v-3l3-6h12l3 6v7h-3v-2H6v2H3zm1-4h16M6 13h2m8 0h2"/>',
  left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',

  levels:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  seat:'<circle cx="12" cy="12" r="9"/><path d="M3 11h18m-9 10v-7m-9-3 9 4 9-4"/><circle cx="12" cy="12" r="2"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zm12.7-.3a5 5 0 0 1 0 6.6M19 5.7a9 9 0 0 1 0 12.6"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5"/>',
  camera:'<path d="M2 9a2 2 0 0 1 2-2h3l1.8-3h6.4L17 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  above:'<path d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4"/><rect x="8.3" y="6" width="7.4" height="12" rx="2"/>',
  reset:'<path d="M4.25 8a8.5 8.5 0 1 1 .11 8M3 3v6h6"/>',
  up:'<path d="m5 11 7-7 7 7M12 5v15"/>',
  down:'<path d="m5 13 7 7 7-7M12 19V4"/>',
  brake:'<circle cx="12" cy="12" r="7"/><path d="M12 8.5v4m0 3v.1M4 5a10 10 0 0 0 0 14M20 5a10 10 0 0 1 0 14"/>',
  next:'<path d="M4 12h15m-6-6 6 6-6 6"/>'
};
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
export function button(parent,id,name,content,variant='ghost',onClick=null,css='',size='lg'){
  const b=document.createElement('button');
  b.type='button';b.id=id;b.className='control '+css;b.dataset.variant=variant;b.dataset.size=size;
  b.setAttribute('aria-label',name);b.innerHTML=content;
  if(shortcuts[id]){
    b.dataset.key=shortcuts[id];
    b.setAttribute('aria-keyshortcuts',({levels:'Escape',cancelShop:'Escape',backMenu:'Escape',before:'ArrowLeft',after:'ArrowRight'})[id]||shortcuts[id]);
  }
  if(onClick){
    // A held accelerator may be covered by the result dialog mid-press.
    // Accept a pointer click only if it also began on this exact button.
    let pressed=null,valid=false;
    b.addEventListener('pointerdown',e=>{pressed=e.pointerId;valid=false});
    b.addEventListener('pointercancel',()=>{pressed=null;valid=false});
    b.addEventListener('pointerup',e=>{valid=pressed===e.pointerId;pressed=null});
    b.addEventListener('click',e=>{
      e.stopPropagation();
      if((e.detail>0||e.pointerType)&&!valid)return;
      valid=false;onClick();
    });
  }
  el(parent).append(b);return b;
}
// One exit affordance and focus order across all top-layer panels.
export function backButton(parent,id,action,label=say('返回','Back')){
  const back=button(parent,id,label,icon('left')+label,'secondary',action,'back');
  back.setAttribute('aria-keyshortcuts','Escape');
  el(parent).prepend(back);
  return back;
}
export function input(parent,id,name,type,value){
  const field=document.createElement('input');
  field.type=type;field.id=id;field.value=value;field.setAttribute('aria-label',name);
  parent.append(field);return field;
}
const steering=`<svg viewBox="0 0 180 180" aria-hidden="true">
  <g class="rim"></g>
  <g class="wheelGauge">
    <path d="M50 140h80" stroke="#111c" stroke-width="10"/>
    <path d="M50 140h80m-40-5v10" stroke="#fffc" stroke-width="2"/>
    <circle class="tyreAngle" cx="90" cy="140" r="5" stroke="#12212d" fill="var(--gold)"/>
  </g>
  <path class="point left" d="m42 77-11 12 11 12"/>
  <path class="point right" d="m138 77 11 12-11 12"/>
</svg>`;
const foot=(k,svg)=>'<i class="stria"></i>'+k+icon(svg)+'<i class="stria"></i>';
const keys={ArrowUp:'forward',KeyW:'forward',ArrowDown:'reverse',KeyS:'reverse',Space:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
const isPedal=id=>id==='forward'||id==='reverse';
export class Inputs{
  constructor({wake,step,interrupt,available,touch,drive}){
    this.wake=wake;this.step=step;this.interrupt=interrupt;this.available=available;
    this.touch=touch;this.drive=drive;this.buttons=false;this.nudge=null;
    this.nodes={
      left:button('arrows','left',say('向左打方向','Steer left'),icon('left'),'secondary'),
      right:button('arrows','right',say('向右打方向','Steer right'),icon('right'),'secondary'),
      wheel:button('steer','wheel',say('方向盘','Wheel'),steering,'ghost',null,'wheel'),
      forward:button('pedals','forward',say('前进','Drive'),foot('D','up'),'secondary',null,'pedal'),
      reverse:button('pedals','reverse',say('倒车','Reverse'),foot('R','down'),'primary',null,'pedal'),
      brake:button('brakeSlot','brake',say('刹车','Brake'),icon('brake')+'<span>'+ say('刹车','Brake')+'</span>','secondary',null,'brake')
    };
    this.rim=this.nodes.wheel.querySelector('.rim');
    this.tyreAngle=this.nodes.wheel.querySelector('.tyreAngle');
    this.fingers=new Map();this.down=new Set();this.locked=false;
    this.current={drive:0,steer:0,brake:false};
    for(const [id,b] of Object.entries(this.nodes)){
      b.addEventListener('pointerdown',e=>this.begin(e,id));
      b.addEventListener('pointermove',e=>this.move(e));
      b.addEventListener('pointerup',e=>this.end(e));
      for(const type of ['pointercancel','lostpointercapture'])b.addEventListener(type,e=>{
        if(!this.fingers.has(e.pointerId))return;
        // Losing one captured pointer must not drop another hand's grip.
        this.step();this.fingers.delete(e.pointerId);this.refresh();
        if(!this.fingers.size&&!this.down.size)this.interrupt();
      });
    }
    window.addEventListener('keydown',e=>{
      if(e.isComposing||e.metaKey||e.altKey||e.ctrlKey||!keys[e.code]||!this.available())return;
      if(e.code==='Space'&&document.activeElement?.matches('#top button:focus-visible')&&!this.down.size)return;
      e.preventDefault();
      if(e.repeat||this.down.has(e.code))return;
      if(document.activeElement?.matches('#top button'))document.activeElement.blur();
      this.wake();this.step();this.down.add(e.code);

      this.refresh()
    });
    window.addEventListener('keyup',e=>{
      if(!this.down.has(e.code))return;
      this.step();this.down.delete(e.code);this.refresh()
    })
  }
  begin(e,id){
    if(e.button!==0||!this.available()||this.fingers.has(e.pointerId))return;
    if(id==='wheel'&&(this.buttons||this.current.direct))return;
    e.preventDefault();this.wake();this.step();
    if(!this.available())return;
    const b=this.nodes[id],p=point(e);
    const f={id,b,x:p.clientX,y:p.clientY,gas:1};
    if(id==='wheel'){
      const r=rect(b);
      f.hit={x:r.x,y:r.y,w:r.width,h:r.height};
      grip(f,this.drive());
    }
    try{b.setPointerCapture(e.pointerId)}catch{return}
    if(id==='left'||id==='right'){
      this.nudge=null;f.at=performance.now();
    }
    this.touch?.(id);
    this.fingers.set(e.pointerId,f);this.refresh();
  }
  updateFinger(f,event){
    const e=point(event);
    if(f.id==='wheel'){
      rotateGrip(f,e.clientX,e.clientY);
      return;
    }
    if(!isPedal(f.id))return;
    // Pedals own their pointer until release. Only the brake can take over.
    const r=rect(this.nodes.brake.style.translate?this.nodes.brake:this.nodes.brake.parentElement);
    f.braking=e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;
    if(f.braking)f.disarmed=true;
    const inward=(e.clientY-f.y)*(f.id==='reverse'?-1:1);
    f.gas=1-clip((inward-17)/50)*.747;
  }
  move(e){
    const f=this.fingers.get(e.pointerId);if(!f)return;
    e.preventDefault();this.step();
    if(f.id==='wheel'){
      // A browser may deliver a whole arc in one pointermove.
      const samples=e.getCoalescedEvents?.();
      if(samples)for(const sample of samples)this.updateFinger(f,sample);
    }
    this.updateFinger(f,e);this.refresh();
  }
  end(e){
    const f=this.fingers.get(e.pointerId);if(!f)return;
    e.preventDefault();this.step();
    this.fingers.delete(e.pointerId);
    // Keep a short tap perceptible even when down/up land in the same frame.
    if(f.at!==undefined&&performance.now()-f.at<92&&!this.turning())this.nudge={id:f.id,until:f.at+92};
    this.refresh();
  }
  turning(){
    for(const f of this.fingers.values())if(f.at!==undefined)return true;
    return false;
  }
  tick(){
    if(this.nudge&&performance.now()>=this.nudge.until){this.nudge=null;this.refresh()}
  }
  clear(){
    this.nudge=null;
    const hits=[...this.fingers];this.fingers.clear();this.down.clear();
    for(const [id,f] of hits)try{if(f.b.hasPointerCapture(id))f.b.releasePointerCapture(id)}catch{}
    this.locked=false;this.refresh();
  }
  cancel(){this.step();this.clear();this.interrupt()}
  refresh(){
    const flags=new Set([...this.down].map(k=>keys[k]));
    let wheel,power=1;
    for(const f of this.fingers.values()){
      if(f.disarmed){if(f.braking)flags.add('brake');continue}
      flags.add(f.id);
      if(f.id==='wheel')wheel=f.axis;
      if(isPedal(f.id))power=f.gas;
    }
    if(this.nudge&&!flags.has('left')&&!flags.has('right'))flags.add(this.nudge.id);
    for(const [id,b] of Object.entries(this.nodes))b.classList.toggle('held',flags.has(id));
    const d=flags.has('forward'),r=flags.has('reverse');
    if(d&&r)this.locked=true;
    if(!d&&!r)this.locked=false;
    this.current.brake=flags.has('brake')||this.locked;
    this.current.drive=this.current.brake?0:(Number(d)-Number(r))*power;
    this.current.direct=wheel!==undefined;
    this.current.steer=wheel??(Number(flags.has('right'))-Number(flags.has('left')));
  }
  render(turn,hint){
    const axis=this.current.direct?this.current.steer:turn;
    const mark=Math.round(axis*HAND_LOCK*1800/Math.PI)/10;
    if(this.mark!==mark){this.rim.style.transform='rotate('+mark+'deg)';this.mark=mark;if(this.buttons)el('direction').style.transform='translateX('+Math.round(turn*450)+'%)'}
    // A full turn looks identical to centre. Keep a fixed readout of the
    // actual tyres, including when an obstacle prevents further steering.
    const offset=Math.round(turn*400)/10;
    if(!this.buttons&&offset!==this.offset){
      this.tyreAngle.style.transform='translateX('+offset+'px)';
      this.offset=offset;
    }
    const state=hint>0?'right':hint<0?'left':'none';
    if(this.state!==state){this.nodes.wheel.dataset.direction=state;this.state=state}
  }
}

