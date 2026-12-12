// World positions in metres, authored headings in degrees. Starts are body centres.
export const fleet={
  sedan:{width:1.886,length:4.402},
  suv:{width:1.96,length:4.60},
  van:{width:2.02,length:4.96},
  mini:{width:1.68,length:3.54},
  mpv:{width:1.99,length:5.04},
  taxi:{width:1.84,length:4.59},
  trail:{width:2.02,length:4.71},
  coupe:{width:2.00,length:4.52}
};
const blue=0x285999,silver=0xa3aeb6,wine=0x95443d,pearl=0xe4e2dc,red=0xc73335;
export const sites={
  mall:{label:'商场地库',zone:'B1',accent:0x018575,indoor:true},
  old:{label:'老旧地库',zone:'负一层',accent:0x397492,indoor:true},
  lift:{label:'机械车库',zone:'M2',accent:0xf3a92f,indoor:true},
  lot:{label:'露天停车场',zone:'南区',accent:0x24714b},
  curb:{label:'路边泊位',zone:'沿江路',accent:0x205498}
};
const mint=0x82c4ad,ink=0x202935,cream=0xffdf9f;
const far=[[-6.23,-9.88,181,wine,'mini'],[-3.15,-9.91,179,pearl,'van'],
  [3.2,-9.94,180,silver,'trail'],[9.33,-9.84,181,cream,'taxi']];
const sides=(x=3.18,left='sedan',right='suv')=>[
  [-x,2.54,0,blue,left],[x,2.52,0,silver,right],
  [-9.5,2.52,1,mint,'mini'],[6.36,2.52,0,wine,'sedan'],[-6.36,2.52,180,ink,'mpv']
];
// Waypoints use body centres. A distracted pedestrian waits for a nearby horn.
const walk=(x,z,toX,toZ,wait=false,speed=1.32,delay=0)=>({x,z,toX,toZ,wait,speed,delay});
const motor=(type,color,x,z,a,toX,toZ,speed,delay=0,push=false)=>({type,color,x,z,a,toX,toZ,speed,delay,push});
const classic=[[-4.96,-.13],[4.96,-.13],[-5.04,.48],[5.04,.48]];
const sideRow=(x,z)=>[[-x,z,90,blue,'suv'],[x+.62,z+.42,90,silver,'sedan'],[-9,-1.5,0,pearl,'van']];
export const ROUTES=[
  {name:'周末逛街',site:'mall',actors:[walk(1.85,-1.06,7.8,-1.06),walk(-7,-2.4,-3,-2.4)],scene:'周六午后',goal:'驶入',limit:75,dir:1,start:[0,-3.82,180],bay:[0,2.28,180,3.36,5.94],
    cars:sides(3.36,'trail','mpv'),cones:[],fixtures:[['post',-4.82,.22,.6,.68,0],['hydrant',-4.82,-.24,.55,.24,0],['post',4.92,.22,.6,.68,0]]},
  {name:'低头一族',site:'mall',actors:[walk(0,.12,1.63,.12,true),walk(-7.4,-3,-3.6,-3)],scene:'饭点',goal:'倒入',limit:70,dir:-1,start:[0,-3.30,0],bay:[0,2.28,0,3.20,5.84],
    cars:sides(3.18,'suv','van'),cones:[[-1.98,-1.7],[1.98,-1.7],...classic]},
  {name:'抢个空位',site:'lot',actors:[motor('taxi',cream,-7.5,-3.4,90,-2.5,-3.4,1.41,.6,true)],scene:'午后',goal:'倒入',limit:60,dir:-1,start:[2.35,-2.93,48],bay:[0,2.28,0,2.64,5.34],
    cars:sides(2.66),cones:classic},
  {name:'斜列车位',site:'lot',light:'dusk',actors:[walk(2.53,-2.29,-3.82,-2.29,false,1.29)],scene:'黄昏',goal:'斜入',limit:58,dir:1,start:[-2.04,-4.77,112],bay:[2,2,150,2.61,5.31],
    cars:[[-1.72,2,150,blue,'suv'],[5.68,2,150,pearl,'mpv'],[-6,2,0,mint,'mini']],
    cones:[[3.18,-1.66],[-3.15,-1.06]],fixtures:[['rail',-5.3,-3,.18,2.9,30]]},
  {name:'跑车压线',site:'mall',light:'night',actors:[walk(6,-1.9,2.35,-1.9)],scene:'散场',goal:'倒入',limit:53,dir:-1,start:[-3.12,-3.46,-58.4],bay:[0,2.28,0,2.76,5.32],
    cars:[[-3.15,2.58,0,pearl,'van'],[2.73,1.48,-20,red,'coupe'],[6.36,2.52,0,blue,'suv'],[-6.36,2.52,0,blue,'sedan']],
    cones:[[-5.1,-.46],[4.76,-1.08]]},
  {name:'后车催促',site:'curb',actors:[motor('taxi',cream,-5.36,1.08,90,-.5,1.08,1.6,.6,true)],scene:'下班高峰',goal:'侧方',limit:62,dir:-1,start:[6.04,1.64,90],bay:[0,4,90,2.63,5.86],
    cars:sideRow(5.82,4),cones:[[-3.65,2.43],[7.65,-.29]],
    fixtures:[['rail',0,5.55,6.6,.16,0]]},
  {name:'掉漆斜位',site:'old',light:'dusk',scene:'灯管老化',goal:'斜倒',limit:47,dir:-1,start:[2.63,-2.62,58.5],bay:[-1,2.1,22,2.53,5.24],paint:.23,
    cars:[[-4.35,2.1,22,blue,'sedan'],[2.45,2.1,22,silver,'suv'],[7,2,0,wine,'sedan']],
    cones:[[-2.74,-1.36],[4.7,.05]],fixtures:[['rail',-5.4,-2.7,2.8,.18,0]]},
  {name:'消防箱',site:'old',scene:'窄通道',goal:'驶入',limit:41,dir:1,start:[-2.97,-7.05,179.3],bay:[-1.6,2.28,180,2.53,5.26],
    cars:[[-5.45,2.43,0,silver,'van'],[2.45,2.49,0,blue,'suv'],[6.36,2.52,0,wine,'sedan']],
    omitFar:1,cones:[[-4.27,-3.94],[.91,-3.6]],fixtures:[['rail',-.29,1.46,.16,4.4,0],
      ['pipe',-3.17,2.51,.26,4.82,0],['post',-3.56,.84,.52,.68,0],['hydrant',-2.98,.84,.38,.46,0]]},
  {name:'无标线路段',site:'curb',light:'night',scene:'深夜',goal:'侧方',limit:37,dir:-1,start:[5.60,1.83,90],bay:[0,4.25,90,2.43,5.18],paint:0,
    cars:sideRow(5.17,4.25),cones:[[-4.8,2.67],[1,-.83]],
    fixtures:[['pipe',0,5.64,6.15,.24,0],['hydrant',-1.56,5.46,.52,.38,0],['rail',3,-.96,3,.18,0]]},
  {name:'钢架夹缝',site:'lift',light:'night',scene:'末班车',goal:'倒入',limit:32,dir:-1,start:[-2.14,-3.33,-70.43],bay:[0,2.28,0,2.35,5.08],setup:true,
    cars:[[-2.53,2.64,0,pearl,'van'],[2.67,2.15,-13,red,'coupe'],[6.36,2.52,1,silver,'sedan']],
    cones:[[-7,-3.15],[-5.31,-1.54],[3.42,-1.37]],fixtures:[['rail',-1.24,2.85,.16,3.99,0],
      ['rail',1.24,2.85,.16,3.99,0],['pipe',0,5.46,4.5,.24,0],['hydrant',.81,5.14,.47,.42,0]]},
  {name:'掉头找位',site:'lot',scene:'单向绕行',uturn:true,goal:'掉头',limit:58,dir:1,start:[-4.22,-4,0],bay:[4.22,2.23,180,2.51,5.16],
    far:false,cars:[[7.33,2.4,0,mint,'mini'],[1.04,2.44,0,ink,'mpv'],[-4.2,2.5,0,silver,'trail'],[-7.4,2.5,0,wine,'sedan']],
    fixtures:[['island',0,-2.3,2.6,4.2,0]],actors:[walk(9,-3.1,6.68,-3.1)]},
  {name:'穿堂窄路',site:'old',scene:'会车死角',goal:'绕行',limit:52,dir:1,omitFar:1,start:[-1.166,-10.065,179.286],bay:[0,2.2,180,2.48,5.14],paint:.48,
    cars:sides(2.89,'van','mini'),fixtures:[['pipe',-2.52,-8,.34,7.66,0],['hydrant',-2.31,-6.51,.27,.56,0],['rail',.21,-9.57,.22,4.14,0],['post',2.24,-3.8,.61,.65,0],['rail',-1.29,.49,.16,3.4,0]],
    actors:[walk(0,-1.75,-4.2,-1.75,true)]},
  {name:'并排倒库',site:'mall',scene:'同时入库',goal:'倒入',limit:56,dir:-1,start:[-1.267,-5.308,-.714],bay:[0,2.24,0,2.45,5.15],
    cars:[[-2.72,2.4,0,ink,'trail'],[-5.5,2.4,0,pearl,'mini'],[5.48,2.4,0,silver,'mpv'],[8.36,2.4,0,wine,'sedan']],
    actors:[motor('suv',mint,1.91,-4.5,0,2.51,2.3,.96,.57),walk(-8,-2,-3.7,-2)]},
  {name:'短前距',site:'lift',scene:'短前距',goal:'倒入',limit:58,dir:-1,start:[2.35,-2.93,48],bay:[0,2.27,0,2.37,5.06],
    cars:[[-2.76,2.52,0,blue,'sedan'],[2.89,2.69,0,ink,'suv'],[5.64,2.62,0,wine,'mini']],
    fixtures:[['rail',2.5,-5.35,7.5,.22,0],['rail',-1.33,2.53,.16,4.9,0],['rail',1.33,2.53,.16,4.9,0]]},
  {name:'横穿巷口',site:'lot',light:'dusk',scene:'晚市',goal:'倒入',limit:65,dir:-1,start:[-5.5,-3,-90],bay:[0,2.26,0,2.42,5.18],paint:.61,
    cars:sides(2.94,'mini','trail'),actors:[walk(-1,-.74,4.4,-.74,false,1.1,1.3),motor('taxi',cream,6.7,-3.22,-90,1.6,-3.22,1.53,1.4,true)]},
  {name:'夜归绕柱',site:'old',light:'night',scene:'灯下盲区',uturn:true,goal:'掉头',limit:74,dir:1,start:[-4.22,-4,0],bay:[4.22,2.23,180,2.45,5.13],paint:.33,
    far:false,cars:[[6.96,2.4,0,blue,'suv'],[1.42,2.45,0,ink,'mpv'],[-3.5,2.5,0,mint,'mini'],[-6.45,2.5,0,silver,'van']],
    fixtures:[['post',0,-4.08,.74,.74,0],['post',3,-.31,.36,.59,0],['hydrant',.50,-4.08,.24,.62,0],['rail',0,-2.1,.22,3.22,0],['pipe',0,-9.36,7,.24,0]],
    actors:[walk(4.25,.04,6.77,.38,true)]},
  {name:'逆侧挤缝',site:'curb',light:'dusk',scene:'夜市开摊',goal:'侧方',limit:39,dir:-1,paint:.32,start:[-5.58,1.921,-90],bay:[0,4.28,-90,2.34,5.05],
    cars:[[-5.79,4.625,-90,ink,'trail'],[5.15,4.28,-90,pearl,'suv'],[9.46,4.26,-90,mint,'mini']],
    fixtures:[['rail',0,5.56,6.23,.15,0],['post',1,-.76,.5,.5,0]],actors:[motor('taxi',cream,7.36,1.2,-90,1.07,1.2,1.37,.34,true)]},
  {name:'柱边回摆',site:'mall',light:'night',scene:'午夜场',goal:'倒入',limit:38,dir:-1,setup:true,start:[2.276,-3.371,73.88],bay:[0,2.3,0,2.34,5.01],
    cars:[[-2.45,2.38,6,red,'coupe'],[2.67,2.52,0,pearl,'mpv'],[5.78,2.53,0,mint,'mini'],[-5.72,2.5,0,silver,'van']],
    fixtures:[['post',1.77,-.4,.59,.54,0],['hydrant',1.37,-.4,.18,.5,0],['rail',5,-5.89,5,.17,0]],
    actors:[walk(0,.02,-2.76,-.61,true),motor('sedan',blue,-6.8,-3.57,90,-1.82,-3.57,1.12,1,true)]},
  {name:'回头再倒',site:'lot',light:'night',scene:'夜市收摊',goal:'掉头',limit:52,dir:-1,setup:true,uturn:true,far:false,
    start:[-4.234,-4.026,.006],bay:[4.22,-9.9,180,2.4,5.08],paint:.51,
    cars:[[1.42,-10.96,180,ink,'mini'],[6.93,-9.92,180,wine,'suv'],[.25,2.5,0,pearl,'mpv'],[8.6,2.55,0,blue,'sedan']],
    fixtures:[['island',0,-2.5,2.41,4.42,0],['rail',4.24,2.19,5.24,.16,0],['rail',5.56,-8.89,.16,4.84,0]],
    actors:[walk(8,-2.9,6.57,-2.9)]},
  {name:'极限托盘',site:'lift',light:'night',scene:'最后一格',goal:'倒入',limit:42,dir:-1,setup:true,
    start:[-2.181,-2.353,-121.023],bay:[0,2.33,0,2.34,4.96],
    cars:[[-2.78,2.68,0,pearl,'sedan'],[2.64,2.47,0,red,'coupe'],[5.71,2.48,0,ink,'mpv'],[-5.67,2.64,0,blue,'mini']],
    fixtures:[['rail',-1.23,2.63,.16,4.44,0],['rail',1.23,2.63,.16,4.44,0],['pipe',-3.7,-5.52,7.26,.26,0],['post',-7.44,-2.58,.57,.59,0]],
    actors:[motor('taxi',cream,6.3,-2.9,-90,1.7,-2.9,1.03,1.22,true)]}
].map((r,i)=>{
  const rad=Math.PI/180,[x,z,angle,w,l]=r.bay,[sx,sz,heading]=r.start;
  const bay={x,z,a:angle*rad,half:w/2,halfL:l/2};
  const parked=[...r.cars,...(r.far===false?[]:far).filter((_,j)=>j!==r.omitFar)].map(([x,z,a,color,type],j)=>({
    x,z,a:a*rad,color,type,...fleet[type],wear:(j+i)%4===0?.86:(j+i)%3===0?.46:.03,plate:(i*7+j)%22+1
  }));
  const fixtures=(r.fixtures||[]).map(([kind,x,z,width,length,a])=>({kind,x,z,width,length,a:a*rad}));
  if(r.goal!=='侧方'&&i!==9){
    for(const side of [-1,1]){
      const u=side*.70,v=-r.dir*(l/2+.15);
      fixtures.push({kind:'stop',x:x+Math.cos(bay.a)*u-Math.sin(bay.a)*v,
        z:z+Math.sin(bay.a)*u+Math.cos(bay.a)*v,width:.72,length:.19,a:bay.a});
    }
  }
  const site=sites[r.site],open=r.uturn||i===11||i===12;
  const posts=[[-10.75,-.53],[10.75,-.53]];
  if(!r.uturn)posts.push([-8.01,-7.27],[8.01,-7.27]);
  if(!open)posts.push([0,-7.27]);
  const actors=(r.actors||[]).map((o,j)=>({...o,...fleet[o.type],plate:23+j,a:o.type?o.a*rad:Math.atan2(o.toX-o.x,o.z-o.toZ)}));
  const mark=({mall:'B',old:'A',lot:'C',curb:'L',lift:'M'})[r.site]+String(i+101);
  return {...r,posts,actors,mark,place:site,light:r.light||'day',number:String(i+1).padStart(2,'0'),paint:r.paint??1,parked,fixtures,bay,
    start:{x:sx,z:sz,a:heading*rad},cones:[...(r.cones||[]),...(open?[]:[[-.86,-7.36],[.86,-7.36]])]};
});
