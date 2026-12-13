import {backButton,el,button,icon} from './controls.js';
import {touchDevice} from './display.js';
import {PASS_SCORE} from './lot.js';
import {STAGES,ROUTES} from './levels.js';

const kinds=[['all','全部'],['mall','商场'],['old','老地库'],['lift','机械'],['lot','室外'],['curb','路边']];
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
  const audio=button('stageHead','pauseSound','声音',icon('sound'),'ghost',()=>{volume();paintSound()});
  function paintSound(){
    audio.innerHTML=icon(muted()?'mute':'sound');
    audio.setAttribute('aria-label',muted()?'打开声音':'静音');
  }
  backButton('stageHead','backMenu',backOut);
  const cameras=['跟车','驾驶位','俯视'].map((name,i)=>button('cameras','view'+i,name,
    icon(['camera','seat','above'][i])+name,'secondary',()=>{view(i);close()}));
  if(touchDevice())action('editPad','自定义按键','settings',()=>{
    dialog.close();edit(()=>{show('pause');el('editPad').focus()});
  });
  else action('locateNow','找车位','locate',()=>{close();find()});
  action('retry','重开本关','reset',()=>{close();play(g.index)});
  action('browse','选择关卡','levels',()=>{racing=!!g.contest;filter=current();show('browse')});
  action('setup','操作设置','settings',setup);
  action('homeLink','返回主页','home',()=>{close();home()});
  const filters=kinds.map(([key,label])=>button('sites','site-'+key,label,label,'secondary',()=>{
    if(key===filter)return;
    filter=key;list();
  }));
  const entries=ROUTES.map((r,i)=>button('stageGrid',(r.race?'race':'stage')+r.number,'第 '+r.number+' 关',r.number,
    'secondary',()=>{close();play(i,true)},'stage'));
  // Keep the grid natively scrollable, with quick jumps to each block.
  const span=20,anchors=entries.filter((_,i)=>i%span===0);
  const ranges=anchors.map((b,i)=>{
    const last=entries[Math.min(entries.length-1,(i+1)*span-1)];
    const label=b.textContent+'–'+last.textContent;
    return button('ranges','jump'+b.textContent,'第 '+label+' 关',label,'ghost',()=>jump(i));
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
  const resume=button('menuBottom','resume','继续游戏','继续游戏','primary',()=>{
    if(screen!=='layout'){backOut();return}
    apply(draft,vibrate);save('layout',layout);
    if(feedback.available)save('vibrate',Number(vibrate));
    show('pause');
  });
  const options=['方向盘','左右按钮'].map((label,i)=>button('layouts',i?'buttonsLayout':'wheelLayout',label,
    (i?'<span>'+icon('left')+icon('right')+'</span>':icon('seat'))+'<strong>'+label+'</strong>','secondary',()=>{
      draft=i?'buttons':'wheel';describe();feedback.pulse('steer');
    }));
  const buzz=button('tactile','vibration','震动反馈','','secondary',()=>{
    vibrate=!vibrate;describe();
    if(vibrate){
      const saved=feedback.enabled;
      feedback.enabled=true;feedback.pulse('shift');feedback.enabled=saved;
    }else feedback.stop();
  });
  const trial=button('tactile','testBuzz','测试震动','试震','secondary',()=>{
    trial.textContent=feedback.test()?'已请求':'被拦截';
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
        b.setAttribute('aria-label','第 '+r.number+' 关，'+r.place.label+'，'+r.name+(best!==null?'，最佳 '+best+' 分':''));
      }
      state[i]={current,best};
    });
    grid.scrollTop=0;
    el('completed').textContent=count+' / '+total;
  }
  function describe(){
    active(options,+(draft==='buttons'));
    el('layoutTip').textContent=draft==='buttons'?'轻点微调，长按转向，松开回正':'左右拖动，车内沿轮圈转动';
    buzz.disabled=!feedback.available;
    trial.hidden=!feedback.available;
    trial.textContent='试震';
    buzz.setAttribute('aria-pressed',String(vibrate));
    buzz.textContent='震动反馈';
    const status=document.createElement('b');
    status.textContent=feedback.available?(vibrate?'开':'关'):'浏览器不支持';
    buzz.append(status);
  }
  function show(name){
    // Touch in WebKit does not necessarily focus the button that was tapped.
    if(screen==='pause'&&name!=='pause')returnFocus=el(name==='layout'?'setup':'browse');
    screen=name;dialog.dataset.view=name;
    const browse=name==='browse',pause=name==='pause';
    el('pauseBody').hidden=audio.hidden=!pause;el('layoutBody').hidden=name!=='layout';
    for(const id of ['stageGrid','sites','progressCount'])el(id).hidden=!browse;
    el('menuTitle').textContent=pause?'游戏暂停':browse?'选择关卡':'操作设置';
    el('roundName').textContent=(g.contest?'抢位 ':'第 ')+g.route.number+' 关  ·  '+g.route.place.label;
    el('roundState').textContent=g.spec.name+'  ·  '+Math.max(0,Math.ceil(g.limit-g.seconds))+' 秒';
    if(browse)list();
    if(pause){active(cameras,camera());el('cameras').hidden=camera()<0;paintSound()}
    resume.hidden=browse;
    if(name==='layout')describe();
    const label=pause?'继续游戏':'保存设置';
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
    backOut,commitFilter,next:()=>following(g.index,current()),
    open(home,browse){
      racing=false;fromHome=home;filter=savedFilter(false);returnFocus=null;screen='';
      show(browse?'browse':'pause');
    }
  };
}
