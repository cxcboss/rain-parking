import {say} from './language.js';
import {point,rect,touchDevice} from './display.js';
import {backButton,button,input,el,icon} from './controls.js';
import {clip} from './lot.js';

// Edit a live, paused layout. The top-layer dialog receives all gestures,
// and its transparent handles follow the real buttons underneath it.
export function pads(read,save){
  if(!touchDevice())return {sync(){}};
  const root=el('game'),dialog=el('padEditor'),bar=el('padBar'),value=el('padValue');
  const handles=el('padTargets'),items=new Map(),buttons=[...el('controls').querySelectorAll('button')];
  let key='',W,H,draft,selected,drag,done;
  const slider=input(bar,'padScale',say('按键大小','Button size'),'range','100');
  slider.step='5';slider.max='220';slider.min='75';
  button('padBar','padReset',say('恢复默认','Reset layout'),icon('reset'),'secondary',()=>{draft={};render()});
  backButton('padBar','padCancel',()=>finish(false));
  const apply=button('padBar','padSave',say('保存按键','Save layout'),say('保存','Save'),'primary',()=>finish(true));
  const percent=n=>Math.round(n*100);
  function set(item,x,y,k){
    const {node,cx,cy,w,h,handle}=item;
    k=clip(k,Math.max(.75,44/w,44/h),Math.min(2.2,(W-12)/w,(H-78)/h));
    const a=w*k/2,b=h*k/2;
    x=clip(x,a+4,W-a-4);y=clip(y,b+66,H-b-4);
    Object.assign(item,{x,y,k,a,b});
    node.style.translate=(x-cx)+'px '+(y-cy)+'px';node.style.scale=k;
    if(handle)Object.assign(handle.style,{left:x-a+'px',top:y-b+'px',width:2*a+'px',height:2*b+'px'});
  }
  function render(){
    let conflict=false;
    for(const item of items.values()){
      const {node,cx,cy,handle}=item,d=draft[node.id];
      if(Array.isArray(d)&&d.length===3&&d.every(Number.isFinite))set(item,d[0]*W,d[1]*H,d[2]);
      else set(item,cx,cy,1);
      if(handle)handle.setAttribute('aria-pressed',String(selected===item));
    }
    if(!dialog.open)return;
    for(const item of items.values()){
      const clash=[...items.values()].some(o=>o!==item&&
        Math.abs(o.x-item.x)<(o.a+item.a)*.92&&Math.abs(o.y-item.y)<(o.b+item.b)*.92);
      item.handle.classList.toggle('clash',clash);conflict||=clash;
    }
    apply.disabled=conflict;
    slider.min=Math.ceil(Math.max(75,4400/selected.w,4400/selected.h));
    slider.max=Math.floor(Math.min(220,(W-12)*100/selected.w,(H-78)*100/selected.h));
    slider.value=percent(selected.k);
    value.textContent=conflict?say('按键重叠','Buttons overlap'):selected.node.getAttribute('aria-label')+' '+percent(selected.k)+'%';
  }
  function adjust(x,y,k){
    set(selected,x,y,k);
    draft[selected.node.id]=[selected.x/W,selected.y/H,selected.k];render();
  }
  slider.addEventListener('input',()=>adjust(selected.x,selected.y,Number(slider.value)/100));
  function target(item){
    const b=button('padTargets','move-'+item.node.id,say('移动','Move ')+item.node.getAttribute('aria-label'),'','ghost');
    item.handle=b;
    b.addEventListener('pointerdown',e=>{
      if(drag)return;
      e.preventDefault();b.setPointerCapture(e.pointerId);
      const p=point(e);selected=item;
      drag={id:e.pointerId,x:p.clientX-item.x,y:p.clientY-item.y};
      render();
    });
    b.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const p=point(e);adjust(p.clientX-drag.x,p.clientY-drag.y,item.k);
    });
    b.addEventListener('lostpointercapture',()=>{drag=null});
    b.addEventListener('keydown',e=>{
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();selected=item;
      adjust(item.x+8*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),
        item.y+8*((e.key==='ArrowDown')-(e.key==='ArrowUp')),item.k);
    });
    b.addEventListener('focus',()=>{selected=item;render()});
  }
  function sync(force=false){
    if(root.matches('.shopping,.atHome')){key='';return}
    const w=root.clientWidth,h=root.clientHeight;
    // Keep the former mode slot at 0 to reuse saved control positions.
    const id='pad.'+[w>h?'wide':'tall',+root.classList.contains('buttons'),0,+root.classList.contains('inside')].join('.');
    if(!force&&id===key&&w===W&&h===H)return;
    if(dialog.open&&key&&id!==key){finish(false);return}
    if(id!==key||!dialog.open){
      try{draft=JSON.parse(read(id,'{}'))}catch{draft={}}
      if(!draft||typeof draft!=='object'||Array.isArray(draft))draft={};
    }
    key=id;W=w;H=h;
    drag=null;items.clear();handles.replaceChildren();
    for(const node of buttons){node.style.translate='';node.style.scale=''}
    const base=rect(el('controls'));
    const right=rect(el('pedals'));
    const left=rect(el(root.classList.contains('buttons')?'arrows':'wheel'));
    const wide=W>H&&root.classList.contains('inside');
    const small=wide&&H<370;
    root.style.setProperty('--horn-y',Math.round(base.bottom-right.top+(small?4:8))+'px');
    root.style.setProperty('--horn-in',small&&right.top<146?'16cqw':'0px');
    root.style.setProperty('--pin-y',Math.round(base.bottom-left.top+(small?4:8))+'px');
    for(const node of buttons){
      if(!node.getClientRects().length||node.id==='wheel'&&root.classList.contains('buttons'))continue;
      const {x,y,width:w,height:h}=rect(node);
      const item={node,w,h,cx:x+w/2,cy:y+h/2};
      items.set(node.id,item);
      if(dialog.open)target(item);
    }
    selected=items.get('horn');render();
  }
  function finish(commit){
    if(commit)save(key,JSON.stringify(draft));
    dialog.close();sync(true);done();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
  return {sync,get open(){return dialog.open},edit(callback){
    done=callback;dialog.showModal();sync(true);slider.focus({preventScroll:true});
  }};
}
