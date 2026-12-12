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
export function garage(read,save,onPreview,close){
  const config={...defaults};
  try{
    const stored=JSON.parse(read('car','{}'));
    for(const [key,,items] of panels){
      const value=stored[key];
      if(key==='plate'){if(plateValue(value))config.plate=plateValue(value);continue}
      if(items===colors?(key==='paint'?Number.isInteger(value)&&value>=0&&value<=0xffffff:/^#[a-f0-9]{6}$/i.test(value)):Number.isInteger(value)&&items[value])config[key]=value;
    }
  }catch{}
  let tab=0,orbit=2.37,drag=null;
  const shop=el('shop');
  button('shopHead','finish','完成','完成','primary',close);
  const tabs=panels.map(([key,title],i)=>button('tabs','tab'+key,title,title,'secondary',()=>select(i)));
  button('angles','before','向左旋转',icon('left'),'ghost',()=>{orbit-=Math.PI/4;preview()});
  button('angles','after','向右旋转',icon('right'),'ghost',()=>{orbit+=Math.PI/4;preview()});
  const inside=()=>['trim','wheel','charm'].includes(panels[tab][0]);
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
    const dismiss=!drag.moved&&outside(e);drag=null;
    if(dismiss)close();
  });
  shop.addEventListener('lostpointercapture',()=>{drag=null});
  function preview(){
    const interior=inside();
    el('angles').hidden=interior;
    onPreview(config,interior,orbit);
  }
  function select(i){
    tab=i;
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    const [key,title,items]=panels[i],row=el('choices');
    row.replaceChildren();
    const values=items.map((item,n)=>items===colors?(key==='paint'?parseInt(item.slice(1),16):item):n);
    const update=()=>buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(values[n]===config[key])));
    function change(v){
      config[key]=v;save('car',JSON.stringify(config));update();preview();
    }
    const buttons=items.map((item,n)=>{
      const label=items===colors?names[n]:item;
      const b=button('choices','choice'+n,label,items===colors?'<i></i>':label,'secondary',()=>{
        change(values[n]);if(items===colors)el('customColor').value=item;
      },items===colors?'swatch':'');
      if(items===colors)b.style.setProperty('--swatch',item);
      return b;
    });
    if(key==='plate'){
      const plate=input(row,'customPlate','自定义车牌','text',config.plate);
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
  }
  return {config,open(){shop.showModal();select(tab);tabs[tab].focus()}};
}
