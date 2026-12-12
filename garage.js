import {cars,vehicle} from './vehicles.js';
import {button,el,icon,input} from './controls.js';

const colors=['#f3891a','#faf8e9','#171d25','#e73435','#2365bc','#759d89','#d090ab','#9486b8','#e9ca3e','#81878a','#13969a'];
const names=['落日橙','珍珠白','曜石黑','朱砂红','海湾蓝','松石绿','樱花粉','雾紫','柠檬黄','钛灰','海湾青'];
const panels=[
  ['paint','车漆',colors],['rim','轮毂',['切削十辐','熏黑五辐','古铜密辐','白色六辐']],
  ['sticker','贴纸',['无','赛道 07','城市俱乐部','临时停车']],['kit','套件',['原厂','前铲 · 尾翼']],
  ['finish','漆面',['金属漆','珍珠漆','缎面漆']],['plate','车牌',[]],
  ['trim','内饰',colors],['wheel','方向盘',colors],['charm','挂件',['无','福字结','招财猫']]
];
const plateValue=value=>String(value||'').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9\u3400-\u9fff]/g,'').slice(0,8);
const defaults={finish:0,plate:'沪AD52186',paint:0x13969a,rim:0,sticker:0,kit:0,trim:'#948071',wheel:'#171d25',charm:1};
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
  let tab=-1,orbit=2.37,drag=null,initial=config.model,active=false,real=false;
  const drafts=new Map();
  const shop=el('shop');
  const groups=[['tabmodel','选车',-1],['exterior','外观',0],['interior','内饰',6]].map(([id,title,i])=>
    button('tabs',id,title,title,'secondary',()=>select(i)));
  button('shopActions','cancelShop','取消','取消','secondary',()=>close(false));
  button('shopActions','finish','保存','保存','primary',()=>close(true));
  const tabs=panels.map(([key,title],i)=>button('subtabs','tab'+key,title,title,'secondary',()=>select(i)));
  button('angles','before','向左旋转',icon('left'),'ghost',()=>{orbit-=Math.PI/4;preview()});
  button('angles','after','向右旋转',icon('right'),'ghost',()=>{orbit+=Math.PI/4;preview()});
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
  const inside=()=>tab>=0&&['trim','wheel','charm'].includes(panels[tab][0]);
  const outside=e=>{
    const r=shop.getBoundingClientRect();
    return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
  };
  shop.addEventListener('pointerdown',e=>{
    if(e.target!==shop||!outside(e)||e.button!==0||drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:orbit,moved:false};
    shop.setPointerCapture(e.pointerId);
  });
  shop.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    const dx=e.clientX-drag.x;
    if(Math.hypot(dx,e.clientY-drag.y)>5)drag.moved=true;
    if(!drag.moved||inside())return;
    orbit=drag.angle-dx*2*Math.PI/Math.max(240,el('game').clientWidth);
    onPreview(config,false,orbit,true);
  });
  shop.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id)return;
    drag=null;
  });
  shop.addEventListener('lostpointercapture',()=>{drag=null});
  function preview(){
    stopLabel();
    const spec=vehicle(config.model),interior=inside();
    el('modelName').textContent=spec.name;
    el('bodyType').textContent=spec.style;
    el('carCount').textContent=String(cars.indexOf(spec)+1).padStart(2,'0')+' / '+cars.length;
    el('figures').textContent='车长 '+spec.length.toFixed(2)+' m　转弯半径 '+spec.radius.toFixed(2)+' m';
    el('outputSpec').textContent='加速度 '+(real?spec.realAccel:spec.accel).toFixed(2)+' m/s²　前进上限 '+((real?spec.realForward:spec.forward)*3.6).toFixed(1)+' km/h';
    el('swapNotice').hidden=!active||initial===config.model;
    const action=initial===config.model?'保存':active?'换车并重开':'使用这辆车';
    el('finish').textContent=action;el('finish').setAttribute('aria-label',action);
    el('angles').hidden=interior;
    onPreview(config,interior,orbit);
  }
  function select(i){
    tab=i;
    groups.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===(i===-1?0:inside()?2:1))));
    el('subtabs').hidden=i===-1;
    tabs.forEach((b,j)=>{b.hidden=(j>=6)!==inside();b.setAttribute('aria-pressed',String(i===j))});
    const row=el('choices');
    row.replaceChildren();row.scrollLeft=row.scrollTop=0;
    row.classList.toggle('fleet',i===-1);
    row.classList.toggle('palette',panels[i]?.[2]===colors);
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
      tip.id='plateTip';tip.textContent='最多 8 位，可输入汉字、字母和数字。';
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
      orbit=0;
    }
    if(items===colors){
      const value=key==='paint'?'#'+config.paint.toString(16).padStart(6,'0'):config[key];
      const custom=input(row,'customColor','自定义'+title,'color',value);
      custom.addEventListener('input',()=>change(key==='paint'?parseInt(custom.value.slice(1),16):custom.value));
    }
    if(i===1)orbit=1.35;else if(i===2)orbit=-1.13;else if(i===3)orbit=-.62;
    update();preview();
    tabs[i].scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  let original;
  return {config,
    open(inRound,realMode){
      real=realMode;active=inRound;initial=config.model;original={...config};drafts.clear();orbit=2.37;
      shop.showModal();select(-1);groups[0].focus({preventScroll:true});
    },
    resolve(commit){
      drag=null;stopLabel();
      if(commit){
        save('vehicle',config.model);
        for(const [id,data] of drafts)save(keyFor(id),JSON.stringify(data));
      }else Object.assign(config,original);
      drafts.clear();
    }
  };
}

// Distinct roof lines also identify a vehicle without relying on paint colour.
const roofs={
  gt:'Q14 13 25 8 Q37 3 51 8 L71 16',mini:'L15 13 Q19 3 24 3 H50 Q57 3 59 16',
  coupe:'Q23 14 31 9 Q44 4 53 10 L69 16',sedan:'L17 15 28 7 H48 L61 14 72 16',
  taxi:'L18 14 27 7 H33 V4 H42 V7 H49 L62 15 74 16',rally:'L16 13 25 6 H60 L65 4 63 8 68 16',
  wagon:'L19 14 30 6 H60 Q66 6 72 16',suv:'L18 12 27 4 H64 L73 16',
  trail:'L16 12 22 2 H65 V10 H73 V16',pickup:'L20 12 28 3 H50 V13 H76 V16',
  mpv:'L12 13 Q20 2 27 2 H65 Q73 2 74 16',van:'L8 12 17 1 H70 Q74 1 74 16'
};
function profile(v,c){
  const end=v.id==='mini'?60:v.id==='rally'?69:74,axle=end-12;
  const paint='#'+c.paint.toString(16).padStart(6,'0');
  const wheel=x=>'<circle cx="'+x+'" cy="23" r="6" fill="#13181d"/><circle cx="'+x+'" cy="23" r="3" fill="#acb6bd"/>';
  const glass=v.id==='van'?'M12 13 19 4H27V13Z':'M21 14 30 8H36V14ZM39 8H48L54 14H39Z';
  return '<svg class="profile" viewBox="0 0 80 32" aria-hidden="true"><path d="M3 17 '+roofs[v.id]+' L'+end+' 24H3Z" fill="'+paint+'" stroke="#c3c9ca" stroke-width=".6"/><path d="'+glass+'" fill="#17232e"/><path d="M3 19H9" stroke="#fff5cc"/>'+wheel(16)+wheel(axle)+'</svg>';
}
