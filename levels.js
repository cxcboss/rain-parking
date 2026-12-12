// World positions in metres, authored headings in degrees. Starts are body centres.
export const fleet={
  sedan:{width:1.886,length:4.402},
  suv:{width:1.96,length:4.60},
  van:{width:2.02,length:4.96},
  coupe:{width:2.00,length:4.52}
};
const blue=0x426883,silver=0x899ca6,wine=0x95443d,pearl=0xadb5b1,red=0xc73335;
const far=[[-6.23,-9.88,181,wine,'sedan'],[-3.15,-9.91,179,pearl,'van'],
  [3.2,-9.94,180,silver,'suv'],[9.33,-9.84,181,blue,'sedan']];
const sides=(x=3.18,left='sedan',right='suv')=>[
  [-x,2.54,0,blue,left],[x,2.52,0,silver,right],
  [-9.5,2.52,1,silver,'suv'],[6.36,2.52,0,wine,'sedan']
];
const classic=[[-4.96,-.13],[4.96,-.13],[-5.04,.48],[5.04,.48]];
const sideRow=(x,z)=>[[-x,z,90,blue,'suv'],[x+.62,z+.42,90,silver,'sedan'],[-9,-1.5,0,pearl,'van']];
export const ROUTES=[
  {name:'迎雨',goal:'驶入',limit:75,dir:1,start:[0,-3.82,180],bay:[0,2.28,180,3.36,5.94],
    cars:sides(3.36),cones:[[-2.1,-.73],[2.1,-.73]]},
  {name:'双灯',goal:'倒入',limit:70,dir:-1,start:[0,-3.30,0],bay:[0,2.28,0,3.20,5.84],
    cars:sides(3.18,'suv','van'),cones:[[-1.98,-1.7],[1.98,-1.7],...classic]},
  {name:'东侧回弯',goal:'倒入',limit:60,dir:-1,start:[2.35,-2.93,48],bay:[0,2.28,0,3.18,5.80],
    cars:sides(),cones:classic},
  {name:'斜街',goal:'斜入',limit:58,dir:1,start:[-2.04,-4.77,112],bay:[2,2,150,3,5.62],
    cars:[[-1.72,2,150,blue,'suv'],[5.68,2,150,pearl,'van'],[-6,2,0,wine,'sedan']],
    cones:[[3.18,-1.66],[-3.15,-1.06]],fixtures:[['rail',-5.3,-3,.18,2.9,30]]},
  {name:'红色盲区',goal:'倒入',limit:53,dir:-1,start:[-3.12,-3.46,-58.4],bay:[0,2.28,0,2.87,5.52],
    cars:[[-3.15,2.58,0,pearl,'van'],[2.73,1.48,-20,red,'coupe'],[6.36,2.52,0,blue,'suv'],[-6.36,2.52,0,blue,'sedan']],
    cones:[[-5.1,-.46],[4.76,-1.08]]},
  {name:'沿墙侧方',goal:'侧方',limit:62,dir:-1,start:[6.04,1.64,90],bay:[0,4,90,2.80,6.78],
    cars:sideRow(5.82,4),cones:[[-3.65,2.43],[7.65,-.29]],
    fixtures:[['rail',0,5.55,6.6,.16,0]]},
  {name:'褪色灯影',goal:'斜倒',limit:47,dir:-1,start:[2.63,-2.62,58.5],bay:[-1,2.1,22,2.65,5.38],paint:.23,
    cars:[[-4.35,2.1,22,blue,'sedan'],[2.45,2.1,22,silver,'suv'],[7,2,0,wine,'sedan']],
    cones:[[-2.74,-1.36],[4.7,.05]],fixtures:[['rail',-5.4,-2.7,2.8,.18,0]]},
  {name:'消防通道',goal:'驶入',limit:41,dir:1,start:[-2.97,-7.05,179.3],bay:[-1.6,2.28,180,2.53,5.26],
    cars:[[-5.45,2.43,0,silver,'van'],[2.45,2.49,0,blue,'suv'],[6.36,2.52,0,wine,'sedan']],
    omitFar:1,cones:[[-4.27,-3.94],[.91,-3.6]],fixtures:[['rail',-.29,1.46,.16,4.4,0],
      ['pipe',-3.17,2.51,.26,4.82,0],['hydrant',-2.98,.84,.38,.46,0]]},
  {name:'暗巷',goal:'侧方',limit:37,dir:-1,start:[5.60,1.83,90],bay:[0,4.25,90,2.43,5.18],paint:0,
    cars:sideRow(5.17,4.25),cones:[[-4.8,2.67],[1,-.83]],
    fixtures:[['pipe',0,5.64,6.15,.24,0],['hydrant',-1.56,5.46,.52,.38,0],['rail',3,-.96,3,.18,0]]},
  {name:'末班雨棚',goal:'倒入',limit:32,dir:-1,start:[-2.14,-3.33,-70.43],bay:[0,2.28,0,2.35,5.08],setup:true,
    cars:[[-2.53,2.64,0,pearl,'van'],[2.67,2.15,-13,red,'coupe'],[6.36,2.52,1,silver,'sedan']],
    cones:[[-7,-3.15],[-5.31,-1.54],[3.42,-1.37]],fixtures:[['rail',-1.24,2.85,.16,3.99,0],
      ['rail',1.24,2.85,.16,3.99,0],['pipe',0,5.46,4.5,.24,0],['hydrant',.81,5.14,.47,.42,0]]}
].map((r,i)=>{
  const rad=Math.PI/180,[x,z,angle,w,l]=r.bay,[sx,sz,heading]=r.start;
  const bay={x,z,a:angle*rad,half:w/2,halfL:l/2};
  const parked=[...r.cars,...far.filter((_,j)=>j!==r.omitFar)].map(([x,z,a,color,type])=>({x,z,a:a*rad,color,type,...fleet[type]}));
  const fixtures=(r.fixtures||[]).map(([kind,x,z,width,length,a])=>({kind,x,z,width,length,a:a*rad}));
  if(r.goal!=='侧方'&&i!==9){
    for(const side of [-1,1]){
      const u=side*.70,v=-r.dir*(l/2+.15);
      fixtures.push({kind:'stop',x:x+Math.cos(bay.a)*u-Math.sin(bay.a)*v,
        z:z+Math.sin(bay.a)*u+Math.cos(bay.a)*v,width:.72,length:.19,a:bay.a});
    }
  }
  return {...r,number:String(i+1).padStart(2,'0'),paint:r.paint??1,parked,fixtures,bay,
    start:{x:sx,z:sz,a:heading*rad},cones:[...r.cones,[-.86,-7.36],[.86,-7.36]]};
});
