import {say} from './language.js';

// The four fleet illustrations share the plate atlas. Registration, print
// scratches and dirt are baked once, so there are no extra texture binds.
export function fleetPrint(c,tile,route){
  const paper='#fff6d9',ink='#142d3e',yellow='#ffbf34',jade='#006958';
  let seed=934;
  function paint(n,base,art,dirt=0){
    c.save();c.translate(n%4*512,Math.floor(n/4)*128);
    c.beginPath();c.rect(0,0,512,128);c.clip();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=base;c.fillRect(0,0,512,128);
    art();
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<dirt;i++){
      const x=rnd()*512,y=128-86*rnd()**4;
      c.fillStyle=i%2?'#54341d66':'#ffefc482';c.fillRect(x,y,1+rnd()*4,1+rnd()*5);
      if(i%13===0)c.fillRect(x,8+rnd()*110,rnd()*27+4,1.4);
    }
    if(dirt){
      // Slivers of exposed glue along a peeled lower corner.
      poly('#a3947d',[[423,128],[451,112],[455,115],[469,99],[483,101],[507,75],[512,80],[512,128]]);
      poly('#d2d4c9',[[430,128],[463,114],[483,106],[506,79],[512,85],[512,128]]);
    }
    c.restore();
  }
  function poly(fill,points){
    c.fillStyle=fill;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fill();
  }
  function oval(fill,x,y,w,h,rot=0){
    c.beginPath();c.ellipse(x,y,w,h,rot,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  function text(value,x,y,size,color,width,font='900'){
    c.fillStyle=color;c.font=font+' '+size+'px Arial, "PingFang SC", sans-serif';c.fillText(value,x,y,width);
  }
  paint(112,'#163553',()=>{
    poly('#146879',[[0,0],[221,0],[71,128],[0,128]]);
    poly('#21939a',[[0,0],[134,0],[15,128],[0,128]]);
    oval(yellow,79,53,38,38);
    poly(paper,[[12,62],[113,62],[147,45],[117,85],[39,85]]);
    for(let j=0;j<3;j++)for(let k=0;k<=j;k++){
      c.fillStyle=k===1?'#fd6340':ink;c.fillRect(45+k*24,28+11*j,22,9);
    }
    for(let i=0;i<4;i++)oval(i%2?'#0e6574':'#61d7c6',31+i*46,95+4*(i%2),49,8,-.08);
    text(say('云港联运','TIDELINE'),320,53,66,paper,287);
    text('B A Y   /   I N T E R M O D A L',320,99,17,yellow,287);
    for(let j=0;j<3;j++)poly(j===2?yellow:'#2ba7b1',[[447+j*18,0],[458+j*18,0],[407+j*18,128],[396+j*18,128]].map(([x,y])=>[x+55,y]));
  },95);
  paint(113,'#ffb924',()=>{
    poly(jade,[[0,0],[375,0],[313,128],[0,128]]);
    for(const [x,y,r] of [[391,66,58],[461,88,42],[346,111,39]]){
      oval(paper,x,y,r,r);oval('#f78618',x,y,r-6,r-6);
      for(let i=0;i<9;i++){
        const a=i*.698;
        poly('#fff3ba',[[x,y],[x+(r-9)*Math.cos(a),y+(r-9)*Math.sin(a)],[x+(r-7)*Math.cos(a+.062),y+(r-7)*Math.sin(a+.062)]]);
      }
    }
    oval('#337441',439,15,41,12,-.39);oval('#89af42',362,23,32,14,.63);
    text(say('朝橙鲜送','SUNRISE'),162,54,68,paper,268);
    text(say('果园直采    当日到家','FARM TO DOOR'),162,101,23,'#c7ef91',257);
  },182);
  paint(114,'#168c98',()=>{
    oval('#9fdfc9',97,135,137,59,-.17);oval('#007386',50,131,135,43,.12);
    for(let j=0;j<24;j++)oval('#d5efe0',j*31%511,7+(j*19)%113,2+j%5,2+j%5);
    oval(yellow,413,67,65,65);
    c.save();c.translate(409,71);c.rotate(.24);
    poly('#f0f5d2',[[-10,-70],[10,-70],[13,-32],[27,-17],[25,60],[-25,60],[-27,-17],[-13,-32]]);
    c.fillStyle='#e05339';c.fillRect(-26,-13,52,43);c.fillRect(-14,-67,28,9);
    text('POP',0,10,21,paper,47);c.restore();
    text(say('海风汽水','SEA POP'),181,57,72,ink,274);
    text(say('海风汽水','SEA POP'),178,53,72,paper,274);
    text(say('冰镇柠檬味','LEMON SODA'),210,101,24,paper,216);
  },120);
  paint(115,'#125846',()=>{
    oval(paper,72,64,45,45);oval('#77a334',63,57,12,28,-.7);oval(jade,82,63,10,27,.67);
    text(say('青禾菜行','GREEN LEAF'),293,70,74,paper,305);
  },159);
  tile(116,say('注意内轮差','WIDE TURNS'),yellow,ink,77);
  paint(117,'#0c1b22',()=>{
    text(say('26  江滨公园','26  RIVERSIDE'),254,68,79,'#ffb324',451);
    c.fillStyle='#0a121a82';
    for(let x=0;x<512;x+=6)c.fillRect(x,0,1.1,128);
    for(let y=0;y<128;y+=6)c.fillRect(0,y,512,1.3);
  });
  tile(118,say('江A·86205','YG 86205'),'#f4be46','#2c2415',90);
  tile(119,say('保持车距','KEEP BACK'),'#a4382c',paper,83);
  paint(120,'#d8ded8',()=>{
    text('YG  /  052',256,68,85,'#354e5a',414);
    for(let j=0;j<2;j++)for(let k=0;k<6;k++){
      c.fillStyle='#566673';c.fillRect(30+j*416+6*k,12,2,104);
    }
  },68);
  tile(121,say('冷藏运输','CHILLED'),jade,paper,86);
  tile(122,say('请从后门下车','EXIT ONLY'),ink,paper,68);
  tile(123,route.mark||'P',route.yard&&route.group===0?jade:'#164865',paper,103);
}
