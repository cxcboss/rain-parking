import {manoeuvres} from './courses.mjs';
// [pedal, steering, hold in milliseconds], release the controls between moves.
// Positive steering turns the front wheels right. Use only real player inputs.
import {ROUTES} from '../levels.js';
const stop=[0,0,700];
const cut=(w,e,f)=>[[1,0,w],stop,[-1,1,e],[-1,0,f]];
const side=(a,b)=>[[-1,1,a],stop,[-1,-1,a],stop,[1,0,b]];
const shift=(a,b)=>[[-1,1,a],stop,[-1,-1,a],[-1,0,b]];
const arc=(a,b)=>[[-1,1,a],[-1,0,b]];
const bend=(a,b,c)=>[[1,1,a],stop,[-1,-1,b],[-1,0,c]];
const zig=(a,b,c,d,e)=>[[1,1,a],stop,[-1,-1,b],stop,[1,1,c],stop,[-1,-1,d],[-1,0,e]];
const mirror=moves=>moves.map(([d,s,t])=>[d,-s,t]);
const u=(d,e,f,h,k)=>[[1,0,k],stop,[1,-1,d],stop,[-1,1,e],stop,[1,-1,f],stop,[-1,0,h]];
const round=[
  u(2840,3050,3070,7600,2400),u(3000,2860,3060,7380,2300),u(3100,2760,3040,7400,2460),
  u(3090,2950,2910,7560,2360),u(3200,3050,2710,7240,2200),u(2750,3150,3080,7880,2550)
];
const sweep=arc(4750,1540),hook=arc(4210,1960),diagonal=arc(3100,1900),slant=arc(2860,2190);
const p=side(2490,655),q=side(2520,700),r=side(2450,590);
const slot=shift(2330,2410),pull=cut(1920,4750,2260),zag=zig(1850,2730,1210,1800,2210),snake=zig(2040,2620,1160,2040,2380);
export const paths=[
  [[1,0,3580]],
  [[-1,0,3960]],
  [[-1,1,2680],[-1,0,1580]],
  [[1,1,1960],[1,0,2540]],
  [[-1,-1,3200],[-1,0,1750]],
  [[-1,1,2460],[0,0,700],[-1,-1,2460]],
  [[-1,1,2120],[-1,0,2230]],
  [[1,-1,1680],[0,0,700],[1,1,1680],[1,0,2400]],
  [[-1,1,2490],[0,0,700],[-1,-1,2490],[0,0,700],[1,0,660]],
  [[1,0,1380],[0,0,700],[-1,-1,3790],[-1,0,2020]],
  round[0],
  [[1,0,2400],[0,0,700],[1,-1,1550],[0,0,700],[1,1,1550],[1,0,2100]],
  [[-1,1,1820],[0,0,700],[-1,-1,1820],[-1,0,2030]],
  [[-1,1,2680],[-1,0,1580]],
  [[-1,-1,4750],[-1,0,1480]],
  mirror(round[1]),
  [[-1,-1,2460],[0,0,700],[-1,1,2460],[0,0,700],[1,0,630]],
  [[1,0,1430],[0,0,700],[-1,1,3960],[-1,0,2000]],
  round[2],
  [[1,1,1630],[0,0,700],[-1,-1,2980],[0,0,750],[1,1,960],[0,0,800],[-1,-1,1630],[-1,0,2130]],
  sweep,p,shift(1990,2060),mirror(hook),diagonal,mirror(round[2]),mirror(sweep),mirror(q),bend(1530,3260,1800),cut(1560,4340,1900),
  mirror(shift(2150,2330)),mirror(slant),r,pull,slot,round[3],mirror(zig(1630,2980,960,1630,2130)),mirror(p),hook,mirror(bend(1850,3050,1700)),
  mirror(diagonal),q,bend(2020,3680,2070),mirror(cut(2010,3960,2130)),zag,mirror(round[4]),mirror(r),mirror(slot),sweep,slant,
  snake,r,mirror(pull),mirror(hook),round[5],mirror(zag),mirror(q),mirror(cut(1560,4340,1900)),mirror(snake),mirror(round[5]),
  hook,mirror(r),mirror(bend(2020,3680,2070)),slant,shift(2150,2330),mirror(round[3]),
  mirror(pull),q,mirror(sweep),diagonal,zig(1630,2980,960,1630,2130),round[4],
  cut(1560,4340,1900),mirror(p),snake,mirror(hook),slot,mirror(slant),zag,round[5]
];
// Additional moves needed to reach the turning point from the offset starts.
const turnIns={
  7:[-1,-1,2160],
  10:[1,1,1960],
  18:[1,-1,2160],
  24:[1,1,2160],
  25:[-1,1,1960],
  30:[-1,1,2160],
  31:[-1,-1,1960],
  32:[-1,1,1780],
  41:[-1,-1,2160],
  50:[-1,-1,2160],
  51:[-1,1,1960],
  56:[-1,-1,1960],
  58:[-1,-1,1960],
  61:[-1,1,2160],
  63:[-1,-1,2160],
  64:[1,1,1260],
  65:[1,-1,2160],
  66:[-1,-1,820],
  67:[-1,-1,2160],
  69:[1,1,1960],
  70:[1,1,2160],
  71:[-1,1,2160],
  72:[-1,1,690],
  73:[-1,1,1960],
  75:[-1,1,2160],
  76:[-1,-1,2160],
  77:[1,-1,2160],
  78:[1,1,1780],
  79:[-1,1,2160],
  80:[-1,1,1000]
};
const borrow={
  10:[-1,-1,1540],
  18:[-1,1,1750],
  20:[-1,1,1750],
  24:[-1,-1,1750],
  29:[1,-1,1750],
  34:[1,-1,1750],
  40:[1,-1,1750],
  43:[1,-1,1750],
  44:[-1,-1,1750],
  53:[1,-1,1750],
};
const approach={
  7:[1,1,1620],
  13:[1,-1,1620],
  14:[1,1,1620],
  23:[1,-1,1620],
  24:[1,1,1620],
  25:[1,-1,1420],
  29:[-1,1,1620],
  30:[-1,-1,900],
  31:[1,-1,1620],
  32:[1,1,1620],
  34:[-1,1,1420],
  35:[1,-1,1620],
  37:[-1,-1,1270],
  40:[-1,-1,1620],
  41:[1,1,1620],
  43:[-1,1,1620],
  45:[-1,1,1620],
  48:[1,1,1620],
  50:[1,1,1620],
  53:[-1,-1,1620],
};
export const needsHorn=i=>[1,3,17,19,43].includes(i)||ROUTES[i].street||['出库','倒出','接力','横穿','散场','看手机','顶车'].includes(ROUTES[i].scene);
// Timed stops separate the approach arcs so these work on buttons too.
const arrivals={
15:[[1,1,2080],[1,0,3200]],
23:[[1,-1,2150],[1,1,2150],[1,0,2580]],
31:[[-1,1,1810],[1,-1,1830],[1,0,2770]],
35:[[1,0,3080],[1,1,1840],[-1,-1,1890],[1,1,1640],[1,0,3020]],
44:[[-1,0,2030],[-1,1,1420],[1,-1,1920],[-1,1,1370],[1,-1,1850],[1,0,3150]],
48:[[1,1,2430],[-1,-1,1670],[1,1,2000],[1,0,2940]],
58:[[1,0,3070],[1,-1,1580],[-1,-1,1650],[1,1,2190],[1,0,2960]],
65:[[1,0,2600],[1,-1,2250],[-1,1,1760],[1,-1,1790],[1,0,3100]],
71:[[-1,0,2500],[-1,1,1780],[1,-1,1490],[-1,1,1390],[1,-1,1680],[1,0,2860]],
77:[[-1,0,1720],[-1,-1,2390],[1,1,2250],[-1,-1,1960],[1,1,1480],[1,0,2820]]
};
const detours={
  39:[[1,-1,2350],[-1,1,1170]],
  49:[[-1,-1,1850],[1,1,2070]],
  54:[[1,-1,2450],[-1,1,1470]],
  61:[[1,-1,2250],[-1,1,1070]],
  64:[[-1,-1,2350],[1,1,1470]],
  70:[[-1,-1,2170]],
  78:[[-1,1,1970]]
};
export function sequence(index){
  if(ROUTES[index].course)return manoeuvres(index);
  if(arrivals[index+1]){
    const moves=[];
    for(const [drive,steer,ms] of arrivals[index+1]){
      if(steer){
        if(moves.length)moves.push([0,0,820]);
        moves.push([0,steer,540]);
      }
      moves.push([drive,steer,ms]);
    }
    return [...moves,[0,0,2450]];
  }
  const lead=approach[index+1];
  const list=lead?[lead,[0,0,820],...paths[index]]:[...paths[index]],moves=[];
  const delay=({'出库':6800,'倒出':6800,'接力':10300,'横穿':5800,'散场':6700,'看手机':3700,'顶车':2300})[ROUTES[index].scene];
  if(ROUTES[index].street){
    const gap=Math.round(36100/ROUTES[index].actors.find(o=>o.cycle).speed);
    const d=ROUTES[index].approachMetres;
    if(d){
      const run=Math.round(d*1000/1.86)+300;
      moves.push([1,0,run],[0,0,gap-run,true]);
    }else moves.push([0,0,4900],[0,0,gap-4900,true]);
  }
  if(detours[index+1]){
    const opening=detours[index+1].flatMap(([d,s,t])=>[[0,s,540],[d,s,t],[0,0,820]]);
    const wait=delay+(index===77?400:index===69?1300:index===48?3100:0)-opening.reduce((sum,row)=>sum+row[2],0);
    if(wait>0)moves.push([0,0,wait]);
    moves.push(...opening);
  }else if(delay)moves.push([0,0,delay]);
  if(index===3)moves.push([0,0,4100]);
  if(index===1)moves.push([0,0,1800]);
  if(turnIns[index+1]){
    const [d,s,ms]=turnIns[index+1];
    moves.push([0,s,540],[d,s,ms],[0,0,820,[17,29,57,72].includes(index)]);
  }
  if(borrow[index+1]){
    const [d,s,ms]=borrow[index+1];
    moves.push([0,s,540],[d,s,ms],[0,0,820,index===17||index===19]);
  }
  const firstMove=moves.length;
  for(const [drive,steer,ms] of list){
    if(steer&&(!moves.length||!moves.at(-1)[0]))moves.push([0,steer,540]);
    if([59,65,79].includes(index)&&moves.length===firstMove+1)moves.push([0,0,820,true]);
    if(index===43&&drive<0&&steer)moves.push([0,0,20,true]);
    if(index===11&&steer===-1)moves.push([0,steer,25,true]);
    if(index===29&&drive>0)moves.push([drive,steer,ms,true]);
    else if(!drive||ms<4000||index!==14)moves.push([drive,steer,ms]);
    else moves.push([drive,steer,4000],[drive,steer,ms-4000,true]);
  }
  return [...moves,[0,0,2450]];
}
