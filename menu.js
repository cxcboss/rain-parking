import {vehicle} from './vehicles.js';
import {carCard} from './rewards.js';
import {groupSize,YARDS,series} from './freight.js';
import {say,level} from './language.js';
import {backButton,el,button,icon} from './controls.js';
import {touchDevice} from './display.js';
import {PASS_SCORE} from './lot.js';
import {STAGES,ROUTES,PLAYABLE} from './levels.js';

const kinds=[['all',say('全部','All')],['daily',say('今日','Daily')],['front',say('车头','Front')],['mall',say('商场','Mall')],['old',say('老地库','Garage')],['lift',say('机械','Lift')],['lot',say('室外','Lot')],['curb',say('路边','Street')]];
const matches=(r,series,site)=>!!r.race===series&&(site==='all'||(site==='front'?r.dir===1:r.site===site));
export function following(index,site){
  const r=STAGES[index];
  return STAGES.findIndex((next,i)=>i>index&&matches(next,!!r.race,site));
}
const active=(buttons,index)=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));

// One modal with a separate draft for settings, and a filter per playlist.
// Only starting a stage commits the playlist. Browsing never changes Next.
export function menus({drive,work,portrait,progress,controls,feedback,read,save,bestScore,close,play,home,camera,view,find,volume,muted,edit}){
  const dialog=el('stages'),grid=el('stageGrid');
  let g=drive(),screen='',racing=false,layout=read('layout',''),draft,vibrate;
  let fromHome=false,quickTrio=false,filter='all',returnFocus=null;
  if(!['wheel','buttons'].includes(layout))layout=touchDevice()?'buttons':'wheel';
  const playlist=series=>series?'raceSite':'dailySite';
  function savedFilter(series){
    const k=read(playlist(series),'all');
    return kinds.some(([id])=>id===k)&&STAGES.some(r=>matches(r,series,k))?k:'all';
  }
  function current(){
    if(g.trial)return 'daily';
    if(g.route.yard)return 'yard';
    const k=savedFilter(!!g.contest);
    return matches(g.route,!!g.contest,k)?k:'all';
  }
  function commitFilter(index){
    if(index!==undefined&&filter!=='daily'&&!PLAYABLE[index].yard)save(playlist(!!STAGES[index].race),filter);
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
  const briefing=document.createElement('div');
  briefing.id='briefing';grid.append(briefing);
  let section=0,pending;
  const jobs=[];
  function loadJobs(){
    if(pending)return;
    pending=import('./depots.js').then(pack=>{
      pack.install();
      if(screen==='browse'&&filter==='yard')list();
    }).catch(()=>{
      pending=null;
      if(filter==='yard')briefing.textContent=say('加载失败，请再点一次车型','Tap a vehicle to retry.');
    });
  }
  const tips=[
    say('单前轮转向，留意后斗的宽度','Allow for the wider rear axle.'),
    say('提前回正，留意车厢后角','Leave room for the box to swing.'),
    say('车头多走一点，防止后轮蹭角','Pull ahead to clear the rear wheels.'),
    say('反打起弯，跟着挂车回正','Countersteer, then follow the trailer.')
  ];
  const groups=series.map(([label],j)=>
    button('ranges','fleet'+j,label,label,'ghost',()=>{section=j;list()}));
  function job(j){
    const r=YARDS[j];
    return jobs[j]??=button('stageGrid','job'+r.number,r.name,'','secondary',()=>{
    const i=STAGES.length+j;
    if(!progress.freightLock(i)){close();play(i,true,false)}
    },'job');
  }
  const entries=ROUTES.map((r,i)=>button('stageGrid',(r.race?'race':'stage')+r.number,level(r.number),r.number,
    'secondary',()=>{if(filter==='daily'||progress.canPlay(i)){close();play(i,true,filter==='daily')}},'stage'));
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
  const labels=[say('方向盘','Wheel'),say('左右按钮','Arrows')];
  // Let touch players choose before entering the first level. Use the same
  // saved layout as the pause dialog, without changing its pending draft.
  const quick=touchDevice()?labels.map((label,i)=>button('homeTools',i?'quickArrows':'quickWheel',label,
    i?icon('left')+icon('right'):icon('seat'),'ghost',()=>{
      apply(i?'buttons':'wheel',feedback.enabled);
      save('layout',layout);feedback.press('wheel');
    },'quickLayout')):[];
  const options=labels.map((label,i)=>button('layouts',i?'buttonsLayout':'wheelLayout',label,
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
    active(quick,Number(controls.buttons));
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
    el('ranges').hidden=filter!=='all'&&filter!=='yard';
    const yard=filter==='yard',daily=filter==='daily',today=progress.daily();
    dialog.dataset.mode=yard?'jobs':'daily';
    el('sites').hidden=yard||quickTrio;
    dialog.classList.toggle('quickTrio',quickTrio);
    el('progressCount').querySelector('span').textContent=daily?say('今日集章','Stamps'):say('累计通关','Lifetime');
    el('depot').hidden=!yard;
    grid.classList.toggle('specialList',yard||daily);
    grid.classList.toggle('trio',daily);
    const noMatch=!yard&&!daily&&!ROUTES.some((r,i)=>matches(r,false,filter)&&progress.canPlay(i));
    briefing.hidden=!yard&&!daily&&!noMatch;
    if(noMatch)briefing.textContent=say('按关号依次通过，满 60 分开下一关','Pass levels in order. Score 60 to unlock the next.');
    groups.forEach(b=>b.hidden=!yard);ranges.forEach(b=>b.hidden=yard);
    active(groups,section);
    if(yard){
      el('depotName').textContent=series[section][1];
      el('depotTip').textContent=tips[section];
      if(!YARDS[0].start){briefing.textContent=say('正在打开场地…','Loading depot…');loadJobs()}
      else {briefing.hidden=true;portrait(YARDS[section*groupSize])}
    }
    if(daily){
      const {streak,prize,done}=today;
      const earned=done.length===3;
      briefing.textContent=(streak?say('连续 '+streak+' 天 · ',streak+say('','-day streak · ')):'')+
        say('60 分集章，85 分每站另奖 5 金币。','Score 60 for a stamp, 85 for 5 extra coins. ')+
        (earned?say('已集齐，奖励 +'+prize,say('','Set complete! +')+prize):say('集齐 +'+prize+'，连续挑战加奖。',say('','All three +')+prize+say('','. Streaks pay more.')));
    }
    group=0;active(ranges,0);
    filters.forEach((b,i)=>{
      const site=kinds[i][0];
      b.hidden=yard||site!=='daily'&&!STAGES.some(r=>matches(r,racing,site));
      b.setAttribute('aria-pressed',String(site===filter));
    });
    let count=0,total=0;
    jobs.forEach(b=>b.hidden=true);
    if(yard&&YARDS[0].start)for(let j=section*groupSize;j<(section+1)*groupSize;j++){
      const b=job(j),i=STAGES.length+j,r=PLAYABLE[i],lock=progress.freightLock(i);
      b.hidden=false;
      b.disabled=!!lock;
      const continuing=work()?.index===i&&!work().ended&&work().seconds>0;
      const best=progress.best(i);
      const label=r.mark+' · '+r.name;
      b.setAttribute('aria-current',String(continuing||g.index===i||(!work()&&Number(read('jobStage',0))===j)));
      b.textContent='';
      const mark=document.createElement('b'),name=document.createElement('span'),small=document.createElement('small');
      mark.textContent=r.mark;name.textContent=r.name;
      small.textContent=lock?'':continuing?say('继续','Resume'):best?say('最佳 ','Best ')+best:say(r.goal,r.dir>0?'Pull in':'Back in');
      b.append(mark,name,small);b.title=lock||label;
      b.setAttribute('aria-label',label+' '+(lock||small.textContent));
      total++;if(best)count++;
    }
    entries.forEach((b,i)=>{
      const r=STAGES[i];
      const hide=yard||(daily?!today.indices.includes(i):!matches(r,racing,filter));
      if(b.hidden!==hide)b.hidden=hide;
      if(b.hidden)return;
      const locked=!daily&&!progress.canPlay(i);
      const rule=locked?say('先依次通过前 '+i+' 关，及格线 60 分',say('','Clear levels 1–')+i+say('',' in order with 60+ points')):'';
      if(state[i]?.locked!==locked){
        b.disabled=locked;
        b.title=rule;
      }
      const score=bestScore(i);
      const best=score>=PASS_SCORE?score:null;
      total++;if(daily?today.done.includes(i):best!==null)count++;
      const currentBest=progress.best(i);
      const gold=currentBest>=90;
      b.classList.toggle('earned',currentBest>0&&!daily);
      b.classList.toggle('gold',gold&&!daily);
      if(daily){
        const slot=today.indices.indexOf(i),v=vehicle(today.models[slot]);
        const shot=document.createElement('span'),label=document.createElement('span'),info=document.createElement('small');
        shot.className='postcard';carCard(shot,v.id);
        label.textContent=r.name;
        info.textContent=v.name+' · '+(today.done.includes(i)?say('已集章 ✓','Stamped ✓'):say('试驾','Test drive'));
        label.append(info);b.replaceChildren(shot,label);b.style.order=String(slot+1);
      }else if(state[i]?.daily){b.textContent=r.number;b.style.order=''}
      const current=g.index===i&&daily===!!g.trial;
      if(state[i]?.current!==current)b.setAttribute('aria-current',String(current));
      if(state[i]?.locked!==locked||state[i]?.currentBest!==currentBest||state[i]?.best!==best||state[i]?.daily!==daily||daily){
        b.classList.toggle('passed',daily?today.done.includes(i):best!==null);
        b.setAttribute('aria-label',daily?r.name+' · '+b.querySelector('small').textContent:level(r.number)+say('，',', ')+r.place.label+say('，',', ')+r.name+(currentBest?say('，本期 '+currentBest+' 分',say('',', this season ')+currentBest):'')+(best!==null?say('，最佳 '+best+' 分',say('',', best ')+best+say('',' points')):'')+(rule?' · '+rule:''));
      }
      state[i]={current,best,daily,currentBest,locked};
    });
    el('menuTitle').textContent=yard?say('特殊关卡','Special'):daily?say('今日三停','Daily trio'):
      say('60 分开下一关','60+ to unlock');
    grid.scrollTop=0;
    el('completed').textContent=count+' / '+total;
    if(yard&&dialog.open){
      const active=jobs.find(b=>b&&!b.hidden&&!b.disabled&&b.getAttribute('aria-current')==='true');
      active?.scrollIntoView?.({block:'nearest'});
    }
  }
  function describe(){
    active(options,+(draft==='buttons'));
    el('layoutTip').textContent=draft==='buttons'?say('轻点微调，长按转向，松开回正','Tap to nudge, hold to steer, release to center.'):say('按住轮圈转动，松手自动回正','Turn the rim. Release to center.');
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
    el('roundName').textContent=(g.route.yard?g.route.mark:level(g.route.number))+'  ·  '+g.route.place.label;
    el('roundState').textContent=(g.trial?say('试驾 · ','Loan · '):'')+g.spec.name+'  ·  '+Math.max(0,Math.ceil(g.limit-g.seconds))+say(' 秒',' s');
    if(browse)list();else {el('depot').hidden=true;dialog.dataset.mode=''}
    if(pause&&!g.route.yard&&camera()>=0)el('roundState').textContent+=say(' · 驾驶位最高 +3 分',' · Driver up to +3');
    if(pause){active(cameras,camera());el('cameras').hidden=camera()<0;paintSound()}
    resume.hidden=browse;
    if(name==='layout')describe();
    const label=pause?say('继续游戏','Resume'):say('保存设置','Save');
    resume.textContent=label;resume.setAttribute('aria-label',label);
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    const choice=filter==='daily'?entries[g.trial?g.index:progress.daily().indices[0]]:filter==='yard'?jobs.find(b=>b&&!b.hidden&&b.getAttribute('aria-current')==='true'):entries[g.index];
    const focus=browse?(!choice||choice.hidden||choice.disabled?(filter==='yard'?jobs.find(b=>b&&!b.hidden&&!b.disabled)||groups[section]:entries.find(b=>!b.hidden&&!b.disabled)||el('site-all')):choice):pause?(returnFocus||resume):options[+(draft==='buttons')];
    if(browse&&filter==='all'&&entries.includes(focus))jump(Math.floor(entries.indexOf(focus)/span));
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
    paintSound,backOut,commitFilter,
    next(){
      g=drive();
      if(g.route.yard)return (g.index-STAGES.length)%groupSize===groupSize-1||!progress.canPlay(g.index+1)?-1:g.index+1;
      const site=current();
      if(site==='daily'){
        const {day,indices,done}=progress.daily();
        return day===g.trial.day?indices.find(i=>i!==g.index&&!done.includes(i))??-1:-1;
      }
      // A filtered playlist may point past the next locked stop. Offer
      // the adjoining campaign level instead of jumping over the gap.
      const match=following(g.index,site);
      if(progress.canPlay(match))return match;
      return ROUTES[g.index+1]&&progress.canPlay(g.index+1)?g.index+1:-1;
    },
    open(home,browse,list){
      g=drive();
      const saved=work()?.route||YARDS[Number(read('jobStage',0))];
      section=g.route.group??saved?.group??0;
      racing=false;fromHome=home;quickTrio=home&&list==='daily';filter=list||current();returnFocus=null;screen='';
      show(browse?'browse':'pause');
    }
  };
}
