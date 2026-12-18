// Rebuild the result thumbnails from the local renderer when layouts change.
// npm start must be running. Each slot is captured without HUD or driving aids.
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome'});
try{
  const p=await browser.newPage({viewport:{width:640,height:360},locale:'en-US'});
  p.on('pageerror',console.error);
  await p.route('**/postcards.html',r=>r.fulfill({contentType:'text/html',body:'<canvas id="world"></canvas>'}));
  await p.goto('http://127.0.0.1:8719/postcards.html');
  const image=await p.evaluate(async()=>{
    const {Scene,maps}=await import('./draw.js'),{Drive,rnd}=await import('./lot.js');
    const {install}=await import('./depots.js'),{STAGES,ROUTES}=await import('./levels.js');
    const {cars}=await import('./vehicles.js'),{YARDS}=await import('./freight.js');
    install();
    const world=document.querySelector('#world'),sc=new Scene(world,await maps());
    const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
    const w=160,h=90;
    sheet.width=10*w;sheet.height=20*h;
    ctx.imageSmoothingQuality='high';
    const capture=(index,g)=>{
      sc.cam.initial=true;sc.draw(g,.02,1.4);
      if(sc.gl.getError())throw Error('Frame '+index);
      ctx.drawImage(world,(index%10)*w,Math.floor(index/10)*h,w,h);
    };
    const stock=v=>({model:v.id,paint:v.paint,kit:0,rim:v.rim,sticker:0,wheel:'#171d25',trim:'#948071',charm:1});
    sc.tune(stock(cars.find(c=>c.id==='sedan')));sc.size(640,360);
    for(let i=0;i<ROUTES.length+YARDS.length;i++){
      const g=new Drive(i<100?i:i-100+STAGES.length,rnd(100+i),'sedan');
      g.update(.54);sc.cam.arrival=.35;
      capture(i,g);
    }
    sc.cam.workshop=true;sc.cam.preview=true;sc.cam.elevation=.22;sc.cam.orbit=2.31;sc.cam.zoom=1.03;
    for(const [i,v] of cars.entries()){
      const config=stock(v);sc.requestModel(config,()=>{});
      if(v.id==='gt')await sc.loadingGT;
      sc.tune(config);
      capture(180+i,new Drive(0,rnd(900),v.id));
    }
    return sheet.toDataURL('image/webp',.60);
  });
  if(!image.startsWith('data:image/webp;'))throw Error('WebP encoding failed');
  writeFileSync('stops.webp',Buffer.from(image.split(',')[1],'base64'));
}finally{await browser.close()}
