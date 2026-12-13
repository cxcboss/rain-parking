import {say,level} from './language.js';
import {backButton,el,button,icon} from './controls.js';
import {touchDevice} from './display.js';
import {PASS_SCORE} from './lot.js';
import {STAGES,ROUTES} from './levels.js';

const kinds=[['all',say('全部','All')],['mall',say('商场','Mall')],['old',say('老地库','Garage')],['lift',say('机械','Lift')],['lot',say('室外','Lot')],['curb',say('路边','Street')]];
const matches=(r,series,site)=>!!r.race===series&&(site==='all'||r.site===site);
export function following(index,site){
  const r=STAGES[index];
  return STAGES.findIndex((next,i)=>i>index&&matches(next,!!r.race,site));
}
const active=(buttons,index)=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));

// One modal with a separate draft for settings, and a filter per playlist.
// Only starting a stage commits the playlist. Browsing never changes Next.
export function menus({g,controls,feedback,read,save,bestScore,close,play,home,camera,view,find,volume,muted,edit}){
  const dialog=el('stages'),grid=el('stageGrid');
  let screen='',racing=false,layout=read('layout',''),draft,vibrate;
  let fromHome=false,filter='all',returnFocus=null;
  if(!['wheel','buttons'].includes(layout))layout=touchDevice()?'buttons':'wheel';
  const playlist=series=>series?'raceSite':'dailySite';
  function savedFilter(series){
    const k=read(playlist(series),'all');
    return kinds.some(([id])=>id===k)&&STAGES.some(r=>matches(r,series,k))?k:'all';
  }
  function current(){
    const k=savedFilter(!!g.contest);
    return matches(g.route,!!g.contest,k)?k:'all';
  }
  function commitFilter(index){
    if(index!==undefined)save(playlist(!!STAGES[index].race),filter);
  }
  function action(id,text,image,fn){
    return button('pauseActions',id,text,icon(image)+text,'secondary',fn);
  }
  const audio=button('stageHead','pauseSound',say('声音','Sound'),icon('sound'),'ghost',()=>{volume();paintSound()});
  function paintSound(){
    audio.innerHTML=icon(muted()?'mute':'sound');
    audio.setAttribute('aria-label',muted()?say('打开声音','Unmute'):say('静音','Mute'));
  }
  backButton('stageHead','backMenu',backOut);
  const cameras=[say('跟车','Chase'),say('驾驶位','Driver'),say('俯视','Top')].map((name,i)=>button('cameras','view'+i,name,
    icon(['camera','seat','above'][i])+name,'secondary',()=>{view(i);close()}));
  if(touchDevice())action('editPad',say('自定义按键','Edit layout'),'settings',()=>{
    dialog.close();edit(()=>{show('pause');el('editPad').focus()});
  });
  else action('locateNow',say('找车位','Find spot'),'locate',()=>{close();find()});
  action('retry',say('重开本关','Restart'),'reset',()=>{close();play(g.index)});
  action('browse',say('选择关卡','Levels'),'levels',()=>{racing=!!g.contest;filter=current();show('browse')});
  action('setup',say('操作设置','Controls'),'settings',setup);
  action('homeLink',say('返回主页','Home'),'home',()=>{close();home()});
  const filters=kinds.map(([key,label])=>button('sites','site-'+key,label,label,'secondary',()=>{
    if(key===filter)return;
    filter=key;list();
  }));
  const entries=ROUTES.map((r,i)=>button('stageGrid',(r.race?'race':'stage')+r.number,level(r.number),r.number,
    'secondary',()=>{close();play(i,true)},'stage'));
  // Keep the grid natively scrollable, with quick jumps to each block.
  const span=20,anchors=entries.filter((_,i)=>i%span===0);
  const ranges=anchors.map((b,i)=>{
    const last=entries[Math.min(entries.length-1,(i+1)*span-1)];
    const label=b.textContent+'–'+last.textContent;
    return button('ranges','jump'+b.textContent,level(label),label,'ghost',()=>jump(i));
  });
  let group=-1;
  function jump(i){
    grid.scrollTop=anchors[i].offsetTop;
    group=i;active(ranges,i);
  }
  grid.addEventListener('scroll',()=>{
    if(screen!=='browse'||filter!=='all'||!dialog.open)return;
    const middle=grid.scrollTop+grid.clientHeight/2;
    let i=0;
    while(i+1<anchors.length&&anchors[i+1].offsetTop<=middle)i++;
    if(i!==group){group=i;active(ranges,i)}
  },{passive:true});
  const resume=button('menuBottom','resume',say('继续游戏','Resume'),say('继续游戏','Resume'),'primary',()=>{
    if(screen!=='layout'){backOut();return}
    apply(draft,vibrate);save('layout',layout);
    if(feedback.available)save('vibrate',Number(vibrate));
    show('pause');
  });
  const options=[say('方向盘','Wheel'),say('左右按钮','Arrows')].map((label,i)=>button('layouts',i?'buttonsLayout':'wheelLayout',label,
    (i?'<span>'+icon('left')+icon('right')+'</span>':icon('seat'))+'<strong>'+label+'</strong>','secondary',()=>{
      draft=i?'buttons':'wheel';describe();feedback.pulse('steer');
    }));
  const buzz=button('tactile','vibration',say('震动反馈','Vibration'),'','secondary',()=>{
    vibrate=!vibrate;describe();
    if(vibrate){
      const saved=feedback.enabled;
      feedback.enabled=true;feedback.pulse('shift');feedback.enabled=saved;
    }else feedback.stop();
  });
  const trial=button('tactile','testBuzz',say('测试震动','Test vibration'),say('试震','Test'),'secondary',()=>{
    trial.textContent=feedback.test()?say('已请求','Sent'):say('被拦截','Blocked');
  });
  function apply(value,enabled){
    layout=value;controls.buttons=value==='buttons';
    el('game').classList.toggle('buttons',controls.buttons);controls.mark=null;
    controls.nodes.wheel.inert=controls.buttons;
    feedback.enabled=feedback.available&&enabled;
  }
  apply(layout,feedback.enabled);
  function setup(){
    draft=layout;vibrate=feedback.enabled;show('layout');
  }
  const state=[];
  function list(){
    el('ranges').hidden=filter!=='all';
    group=0;active(ranges,0);
    filters.forEach((b,i)=>{
      const site=kinds[i][0];
      b.hidden=!STAGES.some(r=>matches(r,racing,site));
      b.setAttribute('aria-pressed',String(site===filter));
    });
    let count=0,total=0;
    entries.forEach((b,i)=>{
      const r=STAGES[i];
      const hide=!matches(r,racing,filter);
      if(b.hidden!==hide)b.hidden=hide;
      if(b.hidden)return;
      const score=bestScore(i);
      const best=score>=PASS_SCORE?score:null;
      total++;if(best!==null)count++;
      const current=g.index===i;
      if(state[i]?.current!==current)b.setAttribute('aria-current',String(current));
      if(state[i]?.best!==best){
        b.classList.toggle('passed',best!==null);
        b.setAttribute('aria-label',level(r.number)+say('，',', ')+r.place.label+say('，',', ')+r.name+(best!==null?say('，最佳 '+best+' 分',', best '+best+' points'):''));
      }
      state[i]={current,best};
    });
    grid.scrollTop=0;
    el('completed').textContent=count+' / '+total;
  }
  function describe(){
    active(options,+(draft==='buttons'));
    el('layoutTip').textContent=draft==='buttons'?say('轻点微调，长按转向，松开回正','Tap to nudge, hold to steer, release to center.'):say('左右拖动，车内沿轮圈转动','Swipe to steer. In driver view, turn the wheel.');
    buzz.disabled=!feedback.available;
    trial.hidden=!feedback.available;
    trial.textContent=say('试震','Test');
    buzz.setAttribute('aria-pressed',String(vibrate));
    buzz.textContent=say('震动反馈','Vibration');
    const status=document.createElement('b');
    status.textContent=feedback.available?(vibrate?say('开','On'):say('关','Off')):say('浏览器不支持','Unavailable');
    buzz.append(status);
  }
  function show(name){
    // Touch in WebKit does not necessarily focus the button that was tapped.
    if(screen==='pause'&&name!=='pause')returnFocus=el(name==='layout'?'setup':'browse');
    screen=name;dialog.dataset.view=name;
    const browse=name==='browse',pause=name==='pause';
    el('pauseBody').hidden=audio.hidden=!pause;el('layoutBody').hidden=name!=='layout';
    for(const id of ['stageGrid','sites','progressCount'])el(id).hidden=!browse;
    el('menuTitle').textContent=pause?say('游戏暂停','Paused'):browse?say('选择关卡','Levels'):say('操作设置','Controls');
    el('roundName').textContent=level(g.route.number)+'  ·  '+g.route.place.label;
    el('roundState').textContent=g.spec.name+'  ·  '+Math.max(0,Math.ceil(g.limit-g.seconds))+say(' 秒',' s');
    if(browse)list();
    if(pause){active(cameras,camera());el('cameras').hidden=camera()<0;paintSound()}
    resume.hidden=browse;
    if(name==='layout')describe();
    const label=pause?say('继续游戏','Resume'):say('保存设置','Save');
    resume.textContent=label;resume.setAttribute('aria-label',label);
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    const choice=entries[g.index];
    const focus=browse?(choice.hidden?entries.find(b=>!b.hidden):choice):pause?(returnFocus||resume):options[+(draft==='buttons')];
    if(browse&&filter==='all')jump(Math.floor(entries.indexOf(focus)/span));
    if(pause)returnFocus=null;
    focus?.focus({preventScroll:true});
    if(browse)focus?.scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  function backOut(){
    if(screen==='pause'||fromHome||el('results').open)close();
    else show('pause');
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!e.isComposing)backOut()});
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))backOut();
  });
  return {
    paintSound,backOut,commitFilter,next:()=>following(g.index,current()),
    open(home,browse){
      racing=false;fromHome=home;filter=savedFilter(false);returnFocus=null;screen='';
      show(browse?'browse':'pause');
    }
  };
}
