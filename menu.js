import {el,button,icon} from './controls.js';
import {ROUTES,RACES,STAGES} from './levels.js';

// All four screens share one native dialog. Only an explicit start choice
// commits a mode or stage change. Escape backs out one screen at a time.
export function menus({g,controls,feedback,read,save,close,play,start,home,setMode}){
  const dialog=el('stages'),grid=el('stageGrid');
  let view='',racing=false,chapter=0,real=false,layout=read('layout',''),draft,vibrate,first=false,queued;
  const back=button('stageHead','backMenu','关闭',icon('close'),'ghost',backOut);
  button('pauseActions','browse','选择关卡',icon('levels')+'选关','secondary',()=>show('browse'));
  button('pauseActions','retry','重开本关',icon('reset')+'重开本关','secondary',()=>begin(g.index));
  button('pauseLinks','setup','操作设置',icon('seat')+'操作设置','secondary',()=>setup(false));
  button('pauseLinks','homeLink','返回主页',icon('home')+'返回主页','secondary',()=>{close();home()});
  const modes=['简易模式','真实模式'].map((label,i)=>button('modes',i?'real':'classic',label,label,'secondary',()=>{
    real=!!i;describe();
  }));
  const series=['日常泊车','抢车位'].map((title,k)=>button('series',k?'raceTab':'dailyTab',title,title,'secondary',()=>{
    racing=!!k;chapter=initial();list();
  }));
  const pad=i=>String(i).padStart(2,'0');
  const chapters=Array.from({length:Math.ceil(ROUTES.length/10)},(_,i)=>{
    const name=pad(i*10+1)+'–'+pad((i+1)*10);
    return button('chapters','chapter'+(i+1),name+' 关',name,'secondary',()=>{chapter=i;list()});
  });
  const entries=STAGES.map((r,i)=>button('stageGrid',(r.race?'race':'stage')+r.number,r.number+' '+r.name,
    '<span class="slot">'+r.number+'</span><span class="stageName">'+r.name+'</span><small></small><b></b>',
    'secondary',()=>begin(i),'stage'));
  const resume=button('menuBottom','resume','继续游戏','继续游戏','primary',()=>{
    if(view==='layout'){
      apply(draft,vibrate);save('layout',layout);save('vibrate',Number(vibrate));
      if(first){close();start(queued)}else show('pause');
    }else if(view==='pause'&&real!==controls.real)begin(g.index);
    else backOut();
  });
  const options=['方向盘','左右按钮'].map((label,i)=>button('layouts',i?'buttonsLayout':'wheelLayout',label,
    (i?'<span>'+icon('left')+icon('right')+'</span>':icon('seat'))+'<strong>'+label+'</strong>','secondary',()=>{
      draft=i?'buttons':'wheel';describe();feedback.pulse('tap');
    }));
  const buzz=button('tactile','vibration','震动反馈','','secondary',()=>{
    vibrate=!vibrate;describe();
    if(vibrate){feedback.enabled=true;feedback.pulse('shift');feedback.enabled=!!Number(read('vibrate','1'))}
    else feedback.stop();
  });
  function apply(value,enabled){
    layout=['buttons','wheel'].includes(value)?value:'';controls.buttons=layout==='buttons';
    el('game').classList.toggle('buttons',controls.buttons);controls.mark=null;
    controls.nodes.wheel.inert=controls.buttons;
    feedback.enabled=feedback.available&&enabled;
  }
  apply(layout,feedback.enabled);
  function setup(onboarding){
    first=onboarding;draft=layout||'wheel';vibrate=feedback.enabled;show('layout');
  }
  function begin(index){
    if(real!==controls.real)setMode(real);
    close();play(index);
  }
  function initial(){return !racing&&!g.contest?Math.floor(g.index/10):0}
  function active(buttons,index){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  function list(){
    active(series,+racing);active(chapters,chapter);
    const from=racing?ROUTES.length:chapter*10;
    let count=0;
    entries.forEach((b,i)=>{
      const r=STAGES[i],same=!!r.race===racing;
      b.classList.toggle('stage',same);
      b.hidden=!same||i<from||i>=from+10;
      if(!same)return;
      const best=read((real?'real':'classic')+'.best.'+i,null);
      if(best!==null)count++;
      if(b.hidden)return;
      const earned=best!==null?best+' 分':'';
      b.setAttribute('aria-current',String(g.index===i));
      const info=r.place.label+' · '+(r.race?(1+r.actors.filter(o=>o.rival).length)+' 车抢 '+r.bays.length+' 位':r.limit+' 秒');
      b.querySelector('small').textContent=info;
      b.querySelector('b').textContent=earned;
      b.setAttribute('aria-label',r.number+' '+r.name+' '+info+' '+earned);
    });
    grid.scrollTop=0;
    el('completed').textContent=count+' / '+(racing?RACES:ROUTES).length;
    el('chapters').hidden=racing;
    if(!racing&&dialog.open)chapters[chapter].scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  function describe(){
    let action='继续游戏';
    if(view==='layout'){
      active(options,+(draft==='buttons'));
      el('layoutTip').textContent=draft==='buttons'?'轻点微调，按住连续转向，松开回正。':'左右拖动转向，车内视角沿轮圈转动。';
      buzz.disabled=!feedback.available;
      buzz.setAttribute('aria-pressed',String(vibrate));
      buzz.textContent='震动反馈';
      const status=document.createElement('b');
      status.textContent=feedback.available?(vibrate?'开':'关'):'当前浏览器不支持';
      buzz.append(status);
      action=first?'开始驾驶':'保存设置';
    }else if(view==='pause'){
      active(modes,+real);
      const changed=real!==controls.real;
      el('modeTip').textContent=(real?'踩刹车换挡，停稳后挂 P 挡。':'按住前进或倒车，松开减速。')+(changed?'切换模式将重开本关。':'');
      if(changed)action='切换模式并重开';
      el('retry').hidden=changed;
      el('browse').hidden=changed;
    }
    resume.textContent=action;resume.setAttribute('aria-label',action);
    resume.dataset.variant=view==='browse'?'secondary':'primary';
  }
  function show(name){
    view=name;dialog.dataset.view=name;
    const browse=name==='browse',pause=name==='pause';
    el('pauseBody').hidden=!pause;el('layoutBody').hidden=name!=='layout';
    for(const id of ['series','stageGrid','chapters','progressCount'])el(id).hidden=!browse;
    el('menuTitle').textContent=pause?'游戏暂停':browse?'选择关卡':first?'选择转向方式':'操作设置';
    el('roundName').textContent=(g.contest?'抢位 ':'第 ')+g.route.number+' 关  ·  '+g.route.name;
    el('roundState').textContent=g.spec.name+'  ·  '+g.route.place.label+'  ·  剩余 '+Math.ceil(g.limit-g.seconds)+' 秒';
    back.setAttribute('aria-label',pause?'取消并继续':'返回');
    back.innerHTML=icon(pause||playFromHome?'close':'left');
    if(browse)list();
    resume.hidden=browse;
    describe();
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    const focus=browse?(entries[g.index].hidden?entries.find(b=>!b.hidden):entries[g.index]):pause?resume:options[+(draft==='buttons')];
    focus?.focus({preventScroll:true});
    if(browse){
      if(!racing)chapters[chapter].scrollIntoView?.({block:'nearest',inline:'nearest'});
      focus?.scrollIntoView?.({block:'nearest',inline:'nearest'});
    }
  }
  function backOut(){
    if(view==='pause'||playFromHome||view==='layout'&&first)close();
    else show('pause');
  }
  let playFromHome=false;
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!e.isComposing)backOut()});
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))backOut();
  });
  real=controls.real;list();
  return {
    backOut,
    needsSetup:()=>!layout&&(window.matchMedia?.('(pointer: coarse)').matches||window.navigator?.maxTouchPoints>0),
    welcome(index){queued=index;playFromHome=true;setup(true)},
    open(race,fromHome,browse){
      racing=race;playFromHome=fromHome;chapter=initial();real=controls.real;first=false;
      show(browse?'browse':'pause');
    }
  };
}
