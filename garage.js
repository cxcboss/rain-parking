import {button,el,icon} from './controls.js';

const colors=['#f3891a','#faf8e9','#171d25','#e73435','#2365bc','#759d89','#d090ab','#9486b8','#e9ca3e','#81878a'];
const names=['落日橙','珍珠白','曜石黑','朱砂红','海湾蓝','松石绿','樱花粉','雾紫','柠檬黄','钛灰'];
const panels=[
  ['paint','车漆',colors],['rim','轮毂',['切削十辐','熏黑五辐','古铜密辐','白色六辐']],
  ['sticker','贴纸',['无','赛道 07','城市俱乐部','临时停车']],['kit','套件',['原厂','前铲 · 尾翼']],
  ['trim','内饰',colors],['wheel','方向盘',colors],['charm','挂件',['无','福字结','招财猫']]
];
const defaults={paint:0xf3891a,rim:0,sticker:1,kit:0,trim:'#948071',wheel:'#171d25',charm:1};
export function garage(read,save,onPreview,close){
  const config={...defaults};
  try{
    const stored=JSON.parse(read('car','{}'));
    for(const [key,,items] of panels){
      const value=stored[key];
      if(items===colors?(key==='paint'?Number.isInteger(value)&&value>=0&&value<=0xffffff:/^#[a-f0-9]{6}$/i.test(value)):Number.isInteger(value)&&items[value])config[key]=value;
    }
  }catch{}
  let tab=0,orbit=-.7;
  const shop=el('shop');
  button('shopHead','finish','完成','完成','primary',close);
  const tabs=panels.map(([key,title],i)=>button('tabs','tab'+key,title,title,'secondary',()=>select(i)));
  button('angles','before','向左旋转',icon('left'),'ghost',()=>{orbit-=Math.PI/4;preview()});
  button('angles','after','向右旋转',icon('right'),'ghost',()=>{orbit+=Math.PI/4;preview()});
  function preview(){
    const interior=tab>=4;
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
    if(items===colors){
      const custom=document.createElement('input');
      custom.id='customColor';custom.type='color';custom.setAttribute('aria-label','自定义'+title);
      custom.value=key==='paint'?'#'+config.paint.toString(16).padStart(6,'0'):config[key];
      custom.addEventListener('input',()=>change(key==='paint'?parseInt(custom.value.slice(1),16):custom.value));
      row.append(custom);
    }
    if(i===1)orbit=1.35;else if(i===2)orbit=-1.13;else if(i===3)orbit=-.62;
    update();preview();
  }
  return {config,open(){shop.showModal();select(tab);tabs[tab].focus()}};
}
