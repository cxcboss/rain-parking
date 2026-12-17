import {say} from './language.js';
import {METRES,vehicle} from './vehicles.js';

// Body centres, degrees. The approach lane, opposing row and pockets are
// authored together. A one-way row always has a clear exit for reversing out.
const plans={
  15:[say('海滨斜列','Oceanfront'), 'Santa Monica','PIER PARKING','quay','day',
    [-2.5239,-6.0185,113.74],1.6,155,1,0,[-9,-5,0,5,8],
    [['rail',-5.9,-2,5,.18],['cart',5.3,-5.8,.62,.84]]],
  23:[say('绕过取餐岛','Drive-Thru'), 'Phoenix','SUNSET DINER','stall','dusk',
    [-4.3776,-8.6662,179.2861],-1.9,180,1,0,[-8.8,-.4,3,6,9],
    [['rail',-6.1,-8.4,.22,6],['pole',-1.45,-7.1],['rail',1.81,-1.9,4,.2]]],
  31:[say('出口借位','Exit Pocket'), 'Seattle','FERRY TERMINAL','bus','day',
    [-.0931,-4.949,-91.616],-1,204,-1,1,[-9,-6,-2.9,0,3.2,6.2],
    [['island',-5,-4,3.65,3.4],['rail',6.5,-3.3,4,.18],['pole',2.7,-1.35]]],
  35:[say('购物车回收站','Cart Return'), 'Austin','LONE STAR MART','cart','day',
    [-4.0112,-5.4809,84.289],1.45,180,1,2,[-9,-6.1,-3,0,3.1,6.3,9],
    [['island',-3.2,-2.03,5.1,2.4],['cart',-.22,-2.72,.64,.87],['rail',6.93,-3,2.45,.19]]],
  44:[say('汽车旅馆窄口','Motel Turn'), 'Flagstaff','MOTEL 66','lobby','night',
    [-7.7258,-5.4351,-101.0553],1.3,145,-1,3,[-9.3,-6.4,-3.4,0,3.1,6.1,9],
    [['rail',-8,-3.4,3.25,.22],['pole',-1.14,-4.66],['rail',3.85,-3.3,5,.18]]],
  48:[say('还车区折返','Rental Return'), 'Denver','RENTAL RETURN','cargo','dusk',
    [.9326,-6.8391,82.8011],0,198,1,2,[-9,-6,-3,4,7,9.6],
    [['rail',-2.6,-4.95,4.4,.2],['post',6.42,-2.63,.54,.54],['cart',-.23,-3,.64,.84]]],
  58:[say('球场单行道','Stadium Loop'), 'San Diego','BALLPARK • EAST','garden','night',
    [-6.6615,-7.8182,113.7238],2.3,156,1,2,[-2.9,.3,3.3,6.3,9.3],
    [['rail',-5.92,-4.12,4.17,.2,19],['island',5.8,-4.4,4.6,2.8],['pole',2.31,-3.11]]],
  65:[say('雪具架外绕行','Ski Rack Detour'),null,null,null,'day',
    [4.8235,-5.3595,-72.8079],-.6,180,1,2,[-9,-6,-3,0,3,6,9],
    [['island',3.7,-2.17,4.5,2.64],['rail',-6.78,-3.48,3.62,.18],['pole',.74,-3.12]]],
  71:[say('卸货口让道','Delivery Lane'),null,null,null,'dusk',
    [-1.0326,-9.0787,-43.4599],-1.5,210,-1,3,[-9,-6,3.7,6.5,9],
    [['rail',-3.9,-8.65,.18,5],['island',7.49,-3.67,3.94,3.78],['cart',-2.41,-4,.62,.84]]],
  77:[say('绕行观测台','Telescope Bypass'),null,null,null,'dusk',
    [3.4508,-9.6473,35.3303],1,180,-1,3,[-9,-6,-3,7.42,9.68],
    [['rail',.57,-10.28,.2,3.65],['island',-5,-3,5,3.6],['post',5.66,-2.18,.5,.5],['pole',2.48,-1.1]]]
};
const rad=Math.PI/180;
export function pullIn(number){
  const [name,city,title,prop,light,start,x,angle,firstGear,shifts,row,obstacles]=plans[number];
  const a=angle*rad,z=2.35,cars=[];
  for(const s of [-1,1])for(let j=1;j<=4;j++){
    const cx=x+s*j*(number<30?2.75:2.54)/-Math.cos(a);
    if(Math.abs(cx)>9.43)break;
    cars.push([cx,z,angle,['sedan','suv','van','trail'][(j+number+s)%4]]);
  }
  for(const [j,cx] of row.entries())cars.push([cx,-10.51,0,['suv','sedan','van','mini'][j%4]]);
  return {name,city,title,prop,site:'lot',scene:'车头驶入',goal:angle===180?'驶入':'斜入',light,dir:1,firstGear,
    setup:true,pullIn:true,freeShifts:shifts,limit:50+shifts*4,start,number:String(number),cars,obstacles,bay:[x,z,angle]};
}
export function approachLayout(r,place){
  const {city,title,prop,number,obstacles}=r;
  if(city)Object.assign(place,{label:city,title,line:'HEAD IN ONLY',prop,key:'us',accent:0x145477});
  const [sx,sz,heading]=r.start,[x,z,angle]=r.bay;
  const fixtures=obstacles.map(([kind,x,z,width=.29,length=.29,degrees=0])=>
    ({kind,x,z,width,length,a:degrees*rad,feature:kind==='island'?place.prop:undefined}));
  const parked=r.cars.map(([x,z,degrees,type],i)=>{
    const {width,length,base}=vehicle(type);
    return {x,z,a:degrees*rad,type,width,length,wheelbase:base,plate:i+1,wear:.1,
      color:[0x455364,0xa2a8ac,0x9d3535,0xeac280,0xecf0ee,0x275962][(i+Number(number))%6]};
  });
  const side=number==='58'||number==='71'?-1:1;
  const actors=[{x:side*9.15,z:-6.18,a:Math.PI,toX:side*9.15,toZ:-1.32,speed:1.16,delay:.4,roam:true}];
  return {...r,mark:'C1'+number,place,parked,fixtures,posts:[],cones:[],actors,paint:1,
    start:{x:sx,z:sz,a:heading*rad},bay:{x,z,a:angle*rad,half:(number<30?2.29:number<50?2.25:2.21)/(2*METRES),halfL:2.56}};
}
