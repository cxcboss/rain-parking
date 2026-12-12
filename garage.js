import {point} from './display.js';
import {clip} from './lot.js';
import {cars,vehicle,METRES} from './vehicles.js';
import {button,el,icon,input} from './controls.js';

const colors=['#f3891a','#faf8e9','#171d25','#e73435','#2365bc','#759d89','#d090ab','#9486b8','#e9ca3e','#81878a','#13969a','#466ba2','#6b373d','#5a5047','#cfb28b'];
const names=['落日橙','珍珠白','曜石黑','朱砂红','海湾蓝','松石绿','樱花粉','雾紫','柠檬黄','钛灰','海湾青','雾霾蓝','酒红','可可棕','香槟金'];
const panels=[
  ['paint','车漆',colors],['rim','轮毂',['切削十辐','熏黑五辐','古铜密辐','白色六辐']],
  ['sticker','贴纸',['无','赛道 07','城市俱乐部','临时停车']],['kit','套件',['原厂','前铲 · 尾翼']],
  ['finish','漆面',['金属漆','珍珠漆','缎面漆']],['plate','车牌',[]],
  ['trim','内饰',colors],['wheel','方向盘',colors],['charm','挂件',['无','福字结','招财猫','小橘灯','平安牌']],
  ['light','氛围灯',['关闭','冰蓝','暮紫','暖橙','薄荷绿','玫红']],['caliper','卡钳',colors]
];
const styles=[
  ['原厂',null],
  ['海盐汽水',[0x58b7bc,0,1,0,0,'#d5caba','#223035',2,1,'#f3891a']],
  ['夜跑',[0x25293c,1,2,2,1,'#654371','#171d25',0,2,'#9486b8']],
  ['赛道日',[0xda3434,3,0,1,1,'#69272f','#171d25',0,5,'#e9ca3e']],
  ['复古拉力',[0x295749,2,0,1,1,'#ac724a','#5a3726',4,3,'#d09037']],
  ['奶油橘',[0xf4d798,3,1,0,0,'#d98859','#84624e',3,3,'#f3891a']],
  ['春日限定',[0xdf91ae,0,1,0,0,'#dfbabd','#e5d8cc',2,4,'#d090ab']],
  ['买菜专用',[0x8d9b7f,1,2,3,0,'#948071','#171d25',1,0,'#171d25']]
];
const parts=['paint','rim','finish','sticker','kit','trim','wheel','charm','light','caliper'];
const plateValue=value=>String(value||'').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9\u3400-\u9fff]/g,'').slice(0,8);
const defaults={finish:0,plate:'沪AD52186',paint:0x13969a,rim:0,sticker:0,kit:0,trim:'#948071',wheel:'#171d25',charm:1,light:0,caliper:'#ef4419'};
const keyFor=id=>id==='gt'?'car':'car.'+id;
function load(read,spec){
  const config={...defaults,model:spec.id,paint:spec.paint,rim:spec.rim,plate:spec.drive==='ev'?defaults.plate:'沪A'+(18392+cars.indexOf(spec)*710)};
  try{
    const stored=JSON.parse(read(keyFor(spec.id),'{}'));
    for(const [key,,items] of panels){
      const value=stored[key];
      if(key==='plate'){if(plateValue(value))config.plate=plateValue(value);continue}
      if(items===colors?(key==='paint'?Number.isInteger(value)&&value>=0&&value<=0xffffff:/^#[a-f0-9]{6}$/i.test(value)):Number.isInteger(value)&&items[value])config[key]=value;
    }
  }catch{}
  return config;
}
export function garage(read,save,onPreview,close,audition){
  const config=load(read,vehicle(read('vehicle','gt')));
  let tab=-1,initial=config.model,active=false,real=false;
  const drafts=new Map();
  const shop=el('shop'),view={orbit:2.37,zoom:1,elevation:.203};
  const spin=inspection(el('orbit'),view,()=>onPreview(config,false,view,true));
  const groups=[['tabmodel','选车',-1],['looks','搭配',-2],['exterior','外观',0],['interior','内饰',6]].map(([id,title,i])=>
    button('tabs',id,title,title,'secondary',()=>select(i)));
  button('shopActions','cancelShop','取消','取消','secondary',()=>close(false));
  button('shopActions','finish','保存','保存','primary',()=>close(true));
  const tabs=panels.map(([key,title],i)=>button('subtabs','tab'+key,title,title,'secondary',()=>select(i)));
  button('angles','before','向左旋转',icon('left'),'ghost',()=>spin.step(-1));
  button('angles','after','向右旋转',icon('right'),'ghost',()=>spin.step(1));
  const undo=button('angles','undo','撤销本车改动',icon('undo'),'ghost',()=>{
    drafts.delete(config.model);
    Object.assign(config,load(read,vehicle(config.model)));
    select(tab);
  });
  let demoTimers=[];
  const listen=button('angles','listen','试听行车声、雷达和喇叭',icon('sound')+'试听','secondary',()=>{
    stopLabel();audition(config.model);
    listen.innerHTML=icon('sound')+'行车声';
    for(const [delay,label] of [[1310,'雷达'],[1970,'喇叭'],[2550,'试听']])
      demoTimers.push(setTimeout(()=>{listen.innerHTML=icon('sound')+label},delay));
  });
  function stopLabel(){
    if(!demoTimers.length)return;
    demoTimers.forEach(t=>clearTimeout(t));demoTimers=[];
    listen.innerHTML=icon('sound')+'试听';
  }
  const interior=i=>i>=0&&['trim','wheel','charm','light'].includes(panels[i][0]);
  const inside=()=>interior(tab);
  function preview(){
    stopLabel();
    const spec=vehicle(config.model),interior=inside();
    el('modelName').textContent=spec.name;
    el('bodyType').textContent=spec.style;
    el('carCount').textContent=String(cars.indexOf(spec)+1).padStart(2,'0')+' / '+cars.length;
    el('figures').textContent=spec.mm.slice(0,3).join('×')+'　轴距 '+spec.mm[3]+' mm';
    el('outputSpec').textContent='前轮转向　转弯半径 '+spec.radius.toFixed(2)+' m';
    const speed=document.createElement('span');
    speed.textContent='　限速 '+((real?spec.realForward:spec.forward)*3.6*METRES).toFixed(1)+' km/h';
    el('outputSpec').append(speed);
    el('swapNotice').hidden=!active||initial===config.model;
    const action=initial===config.model?'保存':active?'换车并重开':'使用这辆车';
    el('finish').textContent=action;el('finish').setAttribute('aria-label',action);
    undo.disabled=!drafts.has(config.model);
    listen.hidden=interior;
    el('before').hidden=el('after').hidden=interior;
    spin.enabled=!interior;
    onPreview(config,interior,view);
  }
  function select(i){
    spin.stop();tab=i;
    shop.dataset.page=i===-1?'cars':i===-2?'styles':inside()?'cabin':'body';
    groups.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===(i===-1?0:i===-2?1:inside()?3:2))));
    el('subtabs').hidden=i<0;
    tabs.forEach((b,j)=>{b.hidden=interior(j)!==inside();b.setAttribute('aria-pressed',String(i===j))});
    const row=el('choices');
    row.replaceChildren();row.scrollLeft=row.scrollTop=0;
    row.classList.toggle('fleet',i===-1);
    row.classList.toggle('palette',panels[i]?.[2]===colors);
    row.classList.toggle('styles',i===-2);
    row.classList.toggle('license',panels[i]?.[0]==='plate');
    if(i===-2){
      spin.reset();
      const factory=load(()=> '{}',vehicle(config.model));
      const choices=styles.map(([label,data])=>{
        const preset={...factory,plate:config.plate};
        if(data)parts.forEach((k,j)=>preset[k]=data[j]);
        return {label,preset};
      });
      const list=choices.map(({label,preset},n)=>{
        const b=button('choices','style'+n,label,'<span aria-hidden="true"><i></i><i></i><i></i></span>'+label,'secondary',()=>{
          Object.assign(config,preset);drafts.set(config.model,{...config});mark();preview();
        },'stylePick');
        const chips=b.querySelectorAll('i');
        ['#'+preset.paint.toString(16).padStart(6,'0'),preset.trim,preset.caliper].forEach((color,k)=>chips[k].style.backgroundColor=color);
        return b;
      });
      function mark(){
        list.forEach((b,n)=>b.setAttribute('aria-pressed',String(parts.every(k=>choices[n].preset[k]===config[k]))));
      }
      mark();preview();return;
    }
    if(i===-1){
      const buttons=cars.map(v=>button('choices','model-'+v.id,v.name+' '+v.style,
        profile(v,drafts.get(v.id)||load(read,v))+'<span><strong>'+v.name+'</strong><small>'+v.style+'</small></span>','secondary',()=>{
          if(v.id===config.model)return;
          Object.assign(config,drafts.get(v.id)||load(read,v));
          render();preview();
        },'model'));
      const render=()=>buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(cars[n].id===config.model)));
      render();preview();
      buttons.find((b,n)=>cars[n].id===config.model)?.scrollIntoView?.({block:'nearest',inline:'nearest'});
      return;
    }
    const [key,title,items]=panels[i];
    const values=items.map((item,n)=>items===colors?(key==='paint'?parseInt(item.slice(1),16):item):n);
    const update=()=>buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(values[n]===config[key])));
    function change(v){
      config[key]=v;drafts.set(config.model,{...config});update();preview();
    }
    const buttons=items.map((item,n)=>{
      const label=items===colors?names[n]:item;
      const b=button('choices','choice'+n,label,items===colors?'<i></i><small>'+label+'</small>':label,'secondary',()=>{
        change(values[n]);if(items===colors)el('customColor').value=item;
      },items===colors?'swatch':'');
      if(items===colors)b.style.setProperty('--swatch',item);
      return b;
    });
    if(key==='plate'){
      const plate=input(row,'customPlate','自定义车牌','text',config.plate);
      const tip=document.createElement('small');
      tip.id='plateTip';tip.textContent='最多 8 位汉字、字母或数字';
      row.append(tip);plate.setAttribute('aria-describedby',tip.id);
      plate.maxLength=12;plate.autocomplete='off';plate.spellcheck=false;
      function edit(){
        const value=plateValue(plate.value);
        if(value&&value!==config.plate)change(value);
      }
      plate.addEventListener('input',e=>{if(!e.isComposing)edit()});
      plate.addEventListener('compositionend',edit);
      plate.addEventListener('blur',()=>{edit();plate.value=config.plate});
      plate.addEventListener('keydown',e=>{if(!e.isComposing&&e.key==='Enter')plate.blur()});
      spin.reset(0);
    }
    if(items===colors){
      const value=key==='paint'?'#'+config.paint.toString(16).padStart(6,'0'):config[key];
      const custom=input(row,'customColor','自定义'+title,'color',value);
      custom.addEventListener('input',()=>change(key==='paint'?parseInt(custom.value.slice(1),16):custom.value));
    }
    if(key==='rim'||key==='caliper')spin.reset(1.35);
    else if(key==='sticker')spin.reset(-1.13);
    else if(key==='kit')spin.reset(-.62);
    else if(key==='paint'||key==='finish')spin.reset();
    update();preview();
    tabs[i].scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  let original;
  return {config,spin,
    open(inRound,realMode){
      real=realMode;active=inRound;initial=config.model;original={...config};drafts.clear();spin.reset();
      shop.showModal();select(-1);groups[0].focus({preventScroll:true});
    },
    resolve(commit){
      spin.stop();stopLabel();
      if(commit){
        save('vehicle',config.model);
        for(const [id,data] of drafts)save(keyFor(id),JSON.stringify(data));
      }else Object.assign(config,original);
      drafts.clear();
    }
  };
}

// Pointer samples update the desired pose only. The game submits at most
// one frame per display refresh, including momentum after a quick swipe.
function inspection(surface,view,changed){
  const touches=new Map(),reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let velocity=0,last=0,width=1,height=1,tap=null;
  function stop(){velocity=0;touches.clear();tap=null}
  function reset(orbit=2.37){
    stop();view.orbit=orbit;view.zoom=1;view.elevation=.203;
  }
  function zoom(scale){view.zoom=clip(view.zoom*scale,.85,1.8);changed()}
  function distance(){
    const [a,b]=touches.values();
    return Math.max(8,Math.hypot(b.x-a.x,b.y-a.y));
  }
  surface.addEventListener('pointerdown',e=>{
    if(!controls.enabled||e.button!==0||touches.size>=2)return;
    const {clientX:x,clientY:y}=point(e);
    width=Math.max(200,surface.clientWidth);height=Math.max(160,surface.clientHeight);
    velocity=0;
    touches.set(e.pointerId,{x,y,t:e.timeStamp,d:0});
    if(touches.size===2)for(const finger of touches.values())finger.d=Infinity;
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
    const t=touches.get(e.pointerId);
    if(!t)return;
    const {clientX:x,clientY:y}=point(e),dx=x-t.x,dy=y-t.y;
    const old=touches.size===2?distance():0,ms=Math.max(4,e.timeStamp-t.t);
    t.x=x;t.y=y;t.t=e.timeStamp;t.d+=Math.hypot(dx,dy);
    if(old){zoom(distance()/old);return}
    const angle=dx*4.35/width;
    view.orbit+=angle;view.elevation=clip(view.elevation+dy*.78/height,.045,.64);
    const v=clip(angle*1000/ms,-7,7);
    velocity+=(v-velocity)*(1-Math.exp(-ms/26));
    changed();
  });
  function release(e){
    const t=touches.get(e.pointerId);
    if(!t)return;
    touches.delete(e.pointerId);
    if(e.type!=='pointerup'||touches.size||reduce?.matches||e.timeStamp-t.t>65||t.d<6)velocity=0;
    if(t.d<6&&e.type==='pointerup'){
      if(tap&&e.timeStamp-tap.t<310&&Math.hypot(t.x-tap.x,t.y-tap.y)<28){reset();changed();return}
      tap={x:t.x,y:t.y,t:e.timeStamp};
    }else tap=null;
    if(velocity){last=performance.now();changed()}
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,release);
  surface.addEventListener('wheel',e=>{
    if(!controls.enabled)return;
    e.preventDefault();velocity=0;
    zoom(Math.exp(-clip(e.deltaY*(e.deltaMode?16:1),-180,180)*.0017));
  },{passive:false});
  window.addEventListener('blur',stop);
  const controls={enabled:true,reset,stop,
    step(dir){if(controls.enabled){stop();view.orbit+=dir*Math.PI/4;changed()}},
    key(code){
      if(!controls.enabled)return false;
      if(code==='Digit0'){reset();changed()}
      else if(code==='Equal'||code==='Minus')zoom(code==='Equal'?1.13:1/1.13);
      else return false;
      return true;
    },
    coast(now){
      if(touches.size||!velocity)return;
      const decay=Math.exp(-Math.max(0,now-last)/128);
      last=now;view.orbit+=velocity*.128*(1-decay);velocity*=decay;
      if(Math.abs(velocity)<.025)velocity=0;
      changed();
    }
  };
  return controls;
}

// Distinct roof lines also identify a vehicle without relying on paint colour.
const roofs={
  modely:'L15 14 Q28 3 40 4 Q58 4 73 15',pseven:'L21 14 Q34 5 43 6 Q54 6 72 16',
  dolphin:'L14 14 Q24 3 31 4 H56 L68 16',
  gt:'Q14 13 25 8 Q37 3 51 8 L71 16',mini:'L15 13 Q19 3 24 3 H50 Q57 3 59 16',
  coupe:'Q23 14 31 9 Q44 4 53 10 L69 16',sedan:'L17 15 28 7 H48 L61 14 72 16',
  taxi:'L18 14 27 7 H33 V4 H42 V7 H49 L62 15 74 16',rally:'L16 13 25 6 H60 L65 4 63 8 68 16',
  wagon:'L19 14 30 6 H60 Q66 6 72 16',suv:'L18 12 27 4 H64 L73 16',
  trail:'L16 12 22 2 H65 V10 H73 V16',pickup:'L20 12 28 3 H50 V13 H76 V16',
  mpv:'L12 13 Q20 2 27 2 H65 Q73 2 74 16',van:'L8 12 17 1 H70 Q74 1 74 16'
};
function profile(v,c){
  const end=v.id==='mini'?60:v.id==='rally'||v.id==='dolphin'?69:74,axle=end-12;
  const paint='#'+c.paint.toString(16).padStart(6,'0');
  const wheel=x=>'<circle cx="'+x+'" cy="23" r="6" fill="#13181d"/><circle cx="'+x+'" cy="23" r="3" fill="#acb6bd"/>';
  const glass=v.id==='van'?'M12 13 19 4H27V13Z':'M21 14 30 8H36V14ZM39 8H48L54 14H39Z';
  return '<svg class="profile" viewBox="0 0 80 32" aria-hidden="true"><path d="M3 17 '+roofs[v.id]+' L'+end+' 24H3Z" fill="'+paint+'" stroke="#c3c9ca" stroke-width=".6"/><path d="'+glass+'" fill="#17232e"/><path d="M3 19H9" stroke="#fff5cc"/>'+wheel(16)+wheel(axle)+'</svg>';
}
