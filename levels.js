import {localTraffic} from './crossings.js';
import {courses,fitCourse} from './courses.js';
import {YARDS} from './freight.js';
import {pullIn,approachLayout} from './approaches.js';
import {say} from './language.js';
import {contests} from './contest.js';
import {arrange} from './places.js';
import {vehicle,METRES} from './vehicles.js';
// Positions in scene units, authored headings in degrees. Starts are body centres.
export const fleet=Object.fromEntries(['sedan','suv','van','mini','mpv','taxi','trail','coupe'].map(type=>{
  const {width,length,base}=vehicle(type);
  return [type,{width,length,wheelbase:base}];
}));
const blue=0x285999,silver=0xa3aeb6,wine=0x95443d,pearl=0xe4e2dc,red=0xc73335;
export const sites={
  mall:{label:'商场地库',zone:'B1',accent:0x018575,indoor:true},
  old:{label:'老旧地库',zone:say('负一层','B1'),accent:0x397492,indoor:true},
  lift:{label:'机械车库',zone:'M2',accent:0xf3a92f,indoor:true},
  lot:{label:'露天停车场',zone:say('南区','South'),accent:0x24714b},
  curb:{label:'路边泊位',zone:say('沿江路','River Rd'),accent:0x205498}
};
const mint=0x82c4ad,ink=0x202935,cream=0xffdf9f;
const far=[[-6.23,-9.88,181,wine,'mini'],[-3.15,-9.91,179,pearl,'van'],
  [3.2,-9.94,180,silver,'trail'],[9.33,-9.84,181,cream,'taxi']];
const sides=(x=2.5,left='sedan',right='suv')=>[
  [-x,2.54,0,blue,left],[x,2.52,0,silver,right],
  [-9.5,2.52,1,mint,'mini'],[6.36,2.52,0,wine,'sedan'],[-6.36,2.52,180,ink,'mpv']
];
// Waypoints use body centres. A distracted pedestrian waits for a nearby horn.
const walk=(x,z,toX,toZ,wait=false,speed=1.32,delay=0)=>({x,z,toX,toZ,wait,speed,delay});
const motor=(type,color,x,z,a,toX,toZ,speed,delay=0,push=false)=>({type,color,x,z,a,toX,toZ,speed,delay,push});
const classic=[[-4.96,-.13],[4.96,-.13],[-5.04,.48],[5.04,.48]];
const sideRow=(x,z)=>[[-x,z,90,blue,'suv'],[x+.62,z+.42,90,silver,'sedan']];
// All starts below are body centres measured from the target. The opposite aisle
// stays open when the current occupant has to leave the stall.
function deadEnd(name,site,n,side=1,light='day',paint=1){
  const [sx,sz,yaw]=[
    [-.819,-9.582,179.889],[-1.335,-9.342,179.808],[-1.616,-9.846,179.792],
    [-1.096,-10.153,180.125],[-.89,-9.878,179.889],[-.557,-10.102,179.906]
  ][n];
  const offset=[-.57,-.53,-.51,-.82,-1.15,-.62][n],cars=[];
  // Two packed rows of perpendicular parking, then the last row against the wall.
  const types=['van','sedan','trail','mpv','taxi','suv','mini','coupe'];
  const paints=[ink,blue,wine,mint,cream,silver,red,pearl];
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const i=(j+n+(s===1?4:0))%8,type=types[i];
      cars.push([s*(4.98-.055*n+fleet[type].length/2),-11.28+j*2.94,90*s*(j%3?1:-1),paints[i],type]);
    }
    for(let j=1;j<=3;j++)cars.push([offset*side+s*(2.5*j+.04),2.61,j===2?180:0,paints[(n+j+(s>0?4:0))%8],types[(n+j)%8]]);
  }
  const actors=n===0?[walk(4.2,-.75,-4.2,-.75)]:
    [walk(side*3.94,-.82,-side*4.14,-.82,false,1.5,.3),walk(4.21,-8.3,4.21,-4.7)];
  return {name,site,light,paint,scene:'尽头车位',uturn:true,goal:'调头倒入',limit:82-3*n,setup:true,dir:-1,far:false,cars,actors,
    start:[side*(sx+offset),sz+.32,side*yaw],bay:[offset*side,2.62,0,n<4?2.40:2.35,5.39-n*.068]};
}
// Kerbside platoons have unequal headways and a long gap between groups.
// The second stream travels in the opposite direction. Distances use scene units.
// Distance before the usual lining-up point. The bay can start ahead
// on either side, level with the driver, or already behind the car.
const runUp={9:7.44,22:11.16,28:4.65,33:8.37,38:10.23,42:6.51,47:11.16,52:3.72,57:9.3,6:3.72,17:2.79,62:12.09,68:8.37,74:12.555};
// One-way through aisles. The sign selects the entrance, the magnitude
// sets the lane centre between parked noses and the opposite pillars.
const crossings={
  1:-4.8,2:4.6,5:-4.7,13:-3.3,24:3.2,25:4.16,
  39:-4.78,50:-4.32,
  63:3.24,64:-5.18,67:4.81,70:4.4,75:-3.25,78:-4.45,79:-3.15,
  7:4.95,10:-4.9,14:2.68,21:4.9,27:-4.9,29:-3.95,34:4.8,37:3.12,
  40:3.18,43:-4.55,45:-3.12,49:4.92,51:-3.12,53:-4.8,56:3.17,59:4.45};
function throughLane(lane,i){
  const d=Math.sign(lane),z=-Math.abs(lane);
  return [15.9,23.5,34,42,51.5,60.5].map((dist,j)=>({
    ...motor(['sedan','suv','mini','taxi'][(i+j)%4],silver,-d*dist,z,d*90,d*27,z,2.75+(i%4)*.17),
    cycle:72,aisle:true
  }));
}
function streetFlow(i,s){
  const speed=3.1+(i%5)*.27,period=57+(i%3)*3;
  const lane=(side,z,v,cycle,offset,j)=>{
    const type=['sedan','suv','taxi','mini','trail','mpv','van'][j%7];
    return {...motor(type,[blue,pearl,cream,wine,ink,mint,silver][j%7],side*offset,z,side*90,side*(cycle*.5),z,v),cycle};
  };
  return [
    ...[-4,-14.97,-21.42,-27.88].map((x,j)=>lane(s,-.566,speed,period,x,j+i%3)),
    ...[8,0,-8.67,-18,-26.8].map((x,j)=>lane(-s,-3.92,4.35+(i%3)*.38,48+i%4,x,j+3))
  ];
}
function rush(name,light,s,variant,paint,offset=0){
  const [x,z]=[[5.608,1.828],[5.601,1.765],[5.615,1.912]][variant];
  const h=4.25,scene=['下班车流','公交站旁','沿街临停'][variant];
  const cars=[[-s*5.39+offset,h,90*s,wine,'suv'],[s*(variant===2?5.51:5.42)+offset,h+.42,90*s,pearl,'sedan'],
    [-s*9.53+offset,h,90*s,ink,'mini'],[s*9.59+offset,h+.22,90*s,mint,'mini']];
  return {name,site:'curb',light,scene,goal:'侧方',dir:-1,limit:43-variant*2,paint,start:[s*x+offset,z,s*90],
    bay:[offset,h,s*90,[2.35,2.30,2.28][variant],5.18-.07*variant],cars,
    fixtures:[['rail',offset,5.61,6.4,.16,0],['hydrant',offset+s*1.8,5.43,.46,.19,0]]};
}
const starts={
  drift:[-1.547,-5.72,-.714],weave:[-1.834,-6.51,-.714],slot:[-2.182,-7.043,-.714],
  sweep:[5.516,-3.073,89.95],hook:[4.687,-3.871,78.965],diagonal:[.415,-4.309,33.386,-23],slant:[4.918,-2.333,75.503,24],
  cut:[2.571,-3.414,81.61],pull:[2.503,-4.151,89.95],blind:[1.24,-3.267,73.88],
  pivot:[-1.24,-2.235,-86.313],swing:[-.444,-1.632,-90.113],fold:[-.772,-2.952,-107.217],
  zig:[-2.181,-2.383,-121.023],zag:[-1.313,-1.989,-131.431],snake:[-1.072,-2.748,-137.493]
};
// Local layouts share aisle dimensions but vary the active obstruction, parked
// overhangs, target angle, entrance guards and visibility independently.
function challenge(name,site,path,s,light,event,paint=1,narrow=0){
  const [x,z,yaw,a=0]=starts[path],lift=site==='lift',offset=a?3.22:lift?2.68:2.6;
  const slide=['drift','weave','slot'].includes(path);
  const setup=!slide&&!a&&!['sweep','hook'].includes(path);
  const cars=[],actors=[],fixtures=[],cones=[];
  const out=event==='出库'||event==='倒出'||event==='接力';
  // Regular perpendicular stalls are 2.40 m. Later tight spots are deliberate exceptions.
  const width=[2.40,2.40,2.35,2.30][narrow],length=5.22-.07*narrow;
  const hasPost=!lift&&!a&&narrow>=2&&event!=='压线';
  const neighbour=slide||event==='并排';
  const push=event==='催促'||event==='顶车';
  for(const d of [-1,1]){
    const m=d*s;
    if(!neighbour||d!==1)cars.push([(hasPost&&d===1?2.86:offset)*m,2.52-(event==='压线'&&d===1?.42:0),s*a+(event==='压线'&&d===1?-8*s:0),d>0?red:pearl,d>0?'coupe':path==='zag'?'mini':'van']);
    cars.push([m*offset*2,2.58,d>0?180:0,d>0?ink:mint,d>0?'mpv':'suv']);
    cars.push([m*9.59,2.61,d>0?0:180,d>0?blue:silver,d>0?'mini':'taxi']);
  }
  // Keep the opposing row occupied around the route through the aisle.
  // In offset approaches the approach channel replaces two of these stalls.
  for(const d of [-1,1]){
    cars.push([s*d*9.38,-9.98,d*180,d>0?mint:wine,d>0?'taxi':'suv']);
    cars.push([s*d*6.26,-10.02,d>0?180:0,d>0?pearl:blue,d>0?'trail':'sedan']);
    if((d<0&&!slide)||(d>0&&!['突出','对倒','短距','压线'].includes(event))){
      cars.push([s*d*3.17,-10.15,d>0?0:180,d>0?silver:cream,d>0?'mpv':'mini']);
    }
  }
  if(out){
    actors.push(motor(event==='倒出'?'suv':'sedan',event==='接力'?mint:blue,0,2.3,event==='出库'?0:180,0,-9.83,1.57,.52));
    if(event==='接力')actors.push(walk(-s*4,-1.5,s*3.6,-1.5,false,1.52,5.1));
  }
  if(neighbour)actors.push(motor('suv',wine,(hasPost?3.03:1.86)*s,hasPost?-4.94:-5.16,0,(hasPost?3.1:offset)*s,2.43,1.19,.4));
  if(event==='横穿'||event==='散场'){
    actors.push(event==='散场'?walk(-s*3.6,-1.38,-s*1.95,-5.68,false,1.4):walk(-s*3.6,-1.38,s*4.6,-1.38,false,1.4));
    if(event==='散场')actors.push(walk(-s*4.54,-1.45,-s*3.15,-5.3,false,1.32,.3));
  }
  if(event==='看手机'||event==='顶车')actors.push(walk(0,.01,(a?3.7:-2)*s,a?-1.4:-.77,true));
  if(push)actors.push(motor('taxi',cream,-s*7.12,-3.5,90*s,-s*1.96,-3.5,1.08,1.35,true));
  if(event==='突出'||event==='压线'||event==='短距'){
    const carZ=path==='sweep'?-7.91:path==='pivot'?-8.06:-8.84;
    cars.push([s*3.65,carZ,180,silver,'mpv']);
  }
  if(event==='对倒')actors.push(motor('trail',mint,3.38*s,-9.7,0,3.38*s,-8.46,1.02,1.2));
  if(slide){
    fixtures.push(['rail',-s*(path==='slot'?4.47:path==='weave'?4.16:3.88),-8.18,.18,6.58,0],['post',.29*s,-7.4,.5,.64,0]);
    if(event==='消防')fixtures.push(['hydrant',.29*s,-6.92,.47,.32,0]);
  }
  if(lift)for(const d of [-1,1])fixtures.push(['rail',d*1.3,2.85,.15,4.3,0]);
  if(hasPost){
    fixtures.push(['post',s*1.62,.32,.46,.5,0],['hydrant',s*1.62,-.08,.42,.3,0]);
  }
  if(!a&&!slide&&!out&&!['突出','对倒','短距','压线'].includes(event)){
    fixtures.push(['rail',0,-6.74,14,.15,0]);
  }
  if(a)cones.push([s*7.65,-2.42],[-s*5.71,-1.88]);
  return {name,site,light,scene:event,goal:a?'斜倒':'倒入',dir:-1,limit:54-narrow*4+(event==='接力'?7:0),paint,
    start:[x*s,z,yaw*s],bay:[0,2.3,s*a,width,length],cars,actors,fixtures,cones,setup,open:slide||out,
    far:false,corridor:slide};
}
// Offset approaches put the driver on the wrong side of the first steering arc.
const pockets={
  10:[-4.1196,-3.0905,-94.3677,-1],
  18:[4.5312,-2.8635,102.0896,-1],
  20:[-4.4908,-2.2634,-92.8134,-1],
  24:[-3.8101,-1.6111,-136.1175,-1],
  29:[-0.6155,-2.0027,-28.5259,1],
  34:[1.5501,-4.3641,143.6686,1],
  40:[-0.1635,-1.3765,96.7699,1],
  43:[-0.1058,-2.9578,-49.4299,1],
  44:[-3.4952,-2.7595,-102.0896,-1],
  53:[-1.8958,-4.4072,-83.2931,1],
};
// Straight neighbours hugging the line, measured from the bay centre
// to their inner flank. Keep space for fixed rails and fire equipment.
const flanks={11:[-1,1.23],15:[1,1.18],16:[1,1.23],18:[1,1.21],
  19:[-1,1.21],21:[-1,1.18],23:[-1,1.17],24:[1,1.2],26:[1,1.16],27:[1,1.14],
  29:[-1,1.22],34:[-1,1.14],35:[-1,1.14],36:[-1,1.18],
  39:[-1,1.12],40:[1,1.18],44:[1,1.14],45:[-1,1.23],46:[1,1.16],48:[1,1.13],
  49:[-1,1.14],53:[1,1.13],54:[1,1.13],55:[1,1.22],58:[1,1.13],60:[1,1.22]};
// Body centre and first gear for the additional approach around the end of a row.
const turnIns={
  7:[0.2381,-4.2968,-6.9928,-1],
  10:[-0.9743,-3.4202,-131.8869,1],
  18:[1.1406,-3.8366,144.6536,1],
  24:[-1.5447,-4.3149,-178.6815,1],
  25:[1.9932,-2.5065,89.7654,-1],
  30:[6.2632,-3.148,107.4147,-1],
  31:[1.8323,-6.6072,-2.8245,-1],
  32:[-4.7751,-2.2055,-75.6261,-1],
  41:[-2.0123,-1.8631,-98.8788,-1],
  50:[3.121,-4.636,10.0102,-1],
  51:[-3.591,-2.0064,-105.0116,-1],
  56:[3.8962,-1.5176,98.9496,-1],
  58:[-4.9935,-2.4007,-114.0914,-1],
  61:[7.3922,-2.7669,115.5149,-1],
  63:[3.5804,-3.7583,70.6671,-1],
  64:[3.0967,-2.0537,55.6409,1],
  65:[-2.0315,-2.9881,41.85,1],
  66:[2.1738,-9.0707,-189.1622,-1],
  67:[-4.9483,-2.5517,-126.4999,-1],
  69:[-2.3546,-3.1594,-127.4692,1],
  70:[-1.32,-1.2377,-9.178,1],
  71:[-5.1007,-2.4958,-84.4731,-1],
  72:[-2.2142,-9.0137,186.4375,-1],
  73:[4.9935,-2.4007,114.0914,-1],
  75:[-3.9039,-2.0284,-100.9431,-1],
  76:[-7.3922,-2.7669,-115.5149,-1],
  77:[-2.3795,-3.5211,41.85,1],
  78:[-2.1843,-1.6051,-108.4818,1],
  79:[-4.205,-1.5725,-94.8811,-1],
  80:[-1.5735,-8.6853,192.8589,-1]
};
const entries={
  7:[0.4256,-1.381,29.5571,1],
  13:[-1.1401,-2.7825,28.2289,1],
  14:[0.4083,-1.3101,19.0571,1],
  23:[-1.4201,-3.1945,28.2289,1],
  24:[-2.2251,-3.2937,-107.9079,1],
  25:[-0.6316,-2.4319,57.284,1],
  29:[-3.0522,-3.3261,-60.7479,-1],
  30:[3.4294,-3.8599,70.8648,-1],
  31:[1.8979,-3.9821,29.6569,1],
  32:[-2.4954,-1.608,-104.4459,1],
  34:[4.144,-3.3839,111.4466,-1],
  35:[-2.0551,-4.5175,28.2289,1],
  37:[3.7487,-2.1718,102.5777,-1],
  40:[2.3246,-2.6006,64.5479,-1],
  41:[0.8958,-2.1465,-62.3289,1],
  43:[-2.8543,-3.3247,-81.6519,-1],
  45:[-3.365,-1.4749,-105.8659,-1],
  48:[2.0551,-4.5175,-28.2289,1],
  50:[2.4476,-1.7928,46.5601,1],
  53:[-4.3825,-3.1803,-115.5151,-1],
};
// Each row covers five levels. Leave clearance for the intended swing of
// the bumper, but take away the spare space on the other side of the turn.
const hazards=[
  ['cart',-1.68,-0.75],['pole',-1.53,-0.36],['cone',1.82,-0.3],['rail',-1.51,-0.68],['cart',-1.64,1.03],
  ['pole',2.78,5.19],['pole',1.92,-0.5],['cone',.43,-1.64],['pole',2.54,5.24],['pole',-1.5,-0.28],
  ['pole',-4.65,-3.77],['pole',1.41,0.55],['rail',-1.38,0.41,90],['rail',2,-0.32,90],['pole',-1.53,0.33],
  ['pole',-2.9,0.03],['pole',-2.58,5.24],['cart',4.28,-6.51],['pole',-4.55,-3.48],['pole',-1.41,-0.11],
  ['cart',2.38,-0.54],['pole',2.54,5.24],['cone',-1.85,-0.39],['rail',-1.39,0.3,90],['pole',-2.4,0.22],
  ['pole',-4.68,-2.62],['pole',-1.75,-0.19],['pole',-2.42,5.19],['pole',-1.65,-0.32],['pole',1.58,-0.36],
  ['rail',1.4,-0.31,90],['pole',-4.78,0.25],['pole',2.54,5.3],['rail',1.55,-0.56,90],['pole',-1.44,-0.34],
  ['pole',-4.68,-3.77],['pole',1.52,-0.39],['pole',-2.66,5.24],['pole',1.63,-0.51],['pole',2.45,-0.27],
  ['rail',2.41,0.47,90],['pole',2.62,5.19],['cone',-1.58,-0.44],['cone',-1.63,-0.61],['pole',-1.38,0.3],
  ['pole',-4.94,-3.24],['pole',-2.5,5.3],['cone',1.47,-0.47],['pole',2.03,-0.61],['pole',2.61,0.23],
  ['rail',1.36,-0.1,90],['pole',2.62,5.3],['cone',-1.57,-0.68],['cone',-1.39,0.93],['rail',-4.54,-4.45],
  ['rail',6.3,0.04],['pole',-2.66,5.08],['cart',-2.22,-0.88],['rail',5.49,-0.19],['rail',-4.74,-3.21],
];
// Extra guards at the mouth and, in later districts, on the outside
// of the approach bend. Long rails here run along local Z.
const guards=[
  [['pole',1.29,-0.17]],[['pole',-1.17,-0.17]],[['cone',-1.238,0.33]],[['rail',1.788,-0.707,150]],
  [['rail',-1.51,-0.27]],[['pole',2.964,4.828]],[['rail',1.003,0.267,22]],[['rail',-0.022,-0.57,180]],
  [['cone',3.172,4.573]],[['rail',1.17,-0.17]],[['pole',0.6,0.17]],[['rail',1.646,-0.25,180]],
  [['rail',-1.646,0.29]],[['rail',-1.238,-0.58]],[['cone',1.238,-0.09]],[['pole',1.7,0.17]],
  [['rail',-3.276,4.664]],[['rail',-1.17,0.85]],[['pole',0.66,0.17]],[['rail',1.578,-0.12]],
  [['cone',1.51,-0.05]],[['rail',-2.912,4.876,180]],[['rail',-1.374,-0.45]],[['cone',1.238,-0.15]],
  [['rail',0.315,0.048,-23]],[['pole',-0.66,0.17]],[['pole',1.17,0.45]],[['pole',-2.74,4.634]],
  [['pole',1.17,0.05]],[['cone',1.238,0.25]],[['pole',1.17,0.45]],[['rail',-2.025,0.629,-24]],
  [['pole',2.81,4.876]],[['rail',1.17,-0.15]],[['pole',-1.17,0.05]],[['cone',-2.058,0.17]],
  [['rail',1.17,0.05]],[['rail',2.822,3.624]],[['cone',-1.49,0.08]],[['pole',-1.17,0.15]],
  [['rail',1.956,0.686,23]],[['pole',2.836,4.775]],[['pole',1.17,-0.35]],[['rail',-1.17,0.05]],
  [['cone',-1.374,-0.25]],[['pole',-0.02,0.17]],[['rail',2.9,3.422]],[['rail',-1.17,-0.15]],
  [['pole',-1.17,0.45]],[['rail',2.025,0.629,24]],[['cone',-1.238,-0.45]],[['pole',2.95,4.876]],
  [['rail',-1.17,-0.15]],[['cone',1.238,-0.15]],[['pole',0.55,0.17]],[['rail',1.306,-0.05]],
  [['pole',-2.92,4.634]],[['rail',-1.17,0.35]],[['rail',1.17,-0.35]],[['cone',-0.618,0.17]],
  [['pole',-1.17,-0.25],['cone',3.99,-6.25]],[['rail',3.09,3.422]],[['rail',1.35,-0.15],['cone',2.91,-6.04]],[['rail',2.025,0.629,24]],
  [['rail',-1.17,-0.25],['rail',-3.72,-3.94,90]],[['cone',2.058,0.17],['rail',3.46,-6.46,90]],[['rail',-1.17,-0.15],['pole',-5.61,-6.25]],[['rail',2.702,4.876,180]],
  [['cone',1.238,0.45]],[['rail',0.315,0.048,-23],['pole',2.37,-6.04]],[['rail',1.17,0.35],['rail',-2.91,-4.78,90]],[['cone',0.088,0.17],['cone',-3.25,-6.46]],
  [['rail',1.306,-0.05],['rail',2.37,-5.62,90]],[['rail',2.742,3.624]],[['cone',-1.238,-0.45],['pole',-2.37,-6.04]],[['pole',1.17,-0.25],['cone',-3.99,-6.25]],
  [['rail',1.17,-0.15],['rail',-3.99,-4.15,90]],[['rail',-2.025,0.629,-24]],[['rail',-1.306,-0.05],['rail',-2.91,-5.2,90]],[['pole',0.55,0.17],['rail',-2.72,-6.25,90]],
];
const sizes={pole:[.28,.28],rail:[1.02,.17],cart:[.62,.84]};
// Later districts mix kerbside, garage and dead-end plans. Assign the venue
// here, so inserting a new route never silently shifts the surrounding scenery.
function district(venue,...stops){
  return stops.map(r=>({...r,venue}));
}
// Leave room for the 2.119 m pickup. The two tight angled gates need
// a little more clearance as the rear corner sweeps past the post.
function bayWidth(number,original){
  if(number<=2)return number===1?2.36:2.33;
  if(number<=10)return original-.04;
  if(number===45||number===63)return 2.26;
  if(number>60)return 2.22-.01*Math.floor((number-61)/5);
  const reduction=number<=20?.11:number<=40?.14:.16;
  return Math.max(2.19,original-reduction);
}
export const ROUTES=[
  {name:say('接过车钥匙','First Set of Keys'),site:'mall',actors:[walk(1.85,-1.06,7.8,-1.06),walk(-7,-2.4,-3,-2.4)],scene:'周六午后',goal:'驶入',limit:75,dir:1,start:[0,-3.82,180],bay:[0,2.28,180,2.50,5.94],
    cars:sides(2.50,'trail','mpv'),cones:[],fixtures:[['post',-4.82,.22,.6,.68,0],['hydrant',-4.82,-.24,.55,.24,0],['post',4.92,.22,.6,.68,0]]},
  {name:say('爸爸还没走','Dad’s Still There!'),site:'mall',actors:[walk(0,.12,1.78,-.54,true),walk(-7.4,-3,-3.6,-3)],scene:'饭点',goal:'倒入',limit:70,dir:-1,start:[0,-3.30,0],bay:[0,2.28,0,2.45,5.84],
    cars:sides(2.45,'suv','van'),cones:[[-1.98,-1.7],[1.98,-1.7],...classic]},
  {name:say('隔壁先走','After You'),site:'lot',actors:[motor('sedan',blue,-2.48,2.54,0,-2.48,-9.7,1.73,.18)],scene:'午后',goal:'倒入',limit:60,dir:-1,start:[2.35,-2.93,48],bay:[0,2.28,0,2.40,5.34],
    cars:sides(2.48).slice(1),cones:classic},
  {name:say('码头斑马线','Pier Crossing'),site:'lot',light:'day',actors:[walk(2.53,-2.29,-3.82,-2.29,false,1.29)],scene:'午后',goal:'斜入',limit:58,dir:1,start:[-2.04,-4.77,112],bay:[2,2,150,2.40,5.31],
    cars:[[-1.72,2,150,blue,'suv'],[5.68,2,150,pearl,'mpv'],[-6,2,0,mint,'mini']],
    cones:[[3.18,-1.66],[-3.15,-1.06]],fixtures:[['rail',-5.3,-3,.18,2.9,30]]},
  {name:say('跑车压线','Over the Line'),site:'mall',light:'night',actors:[walk(6,-1.9,2.35,-1.9)],scene:'散场',goal:'倒入',limit:53,dir:-1,start:[-3.12,-3.46,-58.4],bay:[0,2.28,0,2.40,5.32],
    cars:[[-3.15,2.58,0,pearl,'van'],[2.275,1.48,-20,red,'coupe'],[6.36,2.52,0,blue,'suv'],[-6.36,2.52,0,blue,'sedan']],
    cones:[[-5.1,-.46],[4.76,-1.08]]},
  {name:say('临停车队','Taxi Queue'),site:'curb',actors:[motor('taxi',cream,-5.36,1.65,90,-.5,1.65,1.6,.6,true)],scene:'下班高峰',goal:'侧方',limit:62,dir:-1,start:[6.04,1.64,90],bay:[0,4,90,2.40,5.86],
    cars:[...sideRow(5.82,4),[9.94,1.64,90,mint,'mini']],cones:[[-3.65,2.87]],
    fixtures:[['rail',0,5.55,6.6,.16,0]]},
  {name:say('车间挪车','Workshop Shuffle'),site:'old',light:'night',scene:'灯管老化',goal:'斜倒',limit:72,dir:-1,start:[2.63,-2.62,58.5],bay:[-1,2.1,22,2.40,5.24],paint:.65,
    cars:[[-4.35,2.1,22,blue,'sedan'],[2.45,2.1,22,silver,'suv'],[7,2,0,wine,'sedan']],
    cones:[[-2.74,-1.36],[4.7,.05]],fixtures:[['rail',-5.4,-2.7,2.8,.18,0],['rail',-1.44,-6.94,.18,1.46,0],['rail',2.19,-6.94,.18,1.46,0]]},
  {name:say('飞来的篮球','Loose Ball'),site:'old',scene:'窄通道',goal:'驶入',limit:62,ball:{x:1.84,z:-3.22,vx:-2.78,vz:.32},dir:1,start:[-2.97,-7.05,179.3],bay:[-1.6,2.28,180,2.40,5.26],
    cars:[[-5.45,2.43,0,silver,'van'],[2.45,2.49,0,blue,'suv'],[6.36,2.52,0,wine,'sedan']],
    omitFar:1,cones:[[-4.27,-3.94],[.91,-3.6]],fixtures:[['rail',-.29,1.46,.16,4.4,0],
      ['pipe',-3.17,2.51,.26,4.82,0],['post',-3.56,.84,.52,.68,0],['hydrant',-2.98,.84,.38,.46,0]]},
  {name:say('夜市最后一格','Last Spot at the Market'),site:'curb',light:'night',scene:'深夜',goal:'侧方',limit:66,dir:-1,start:[5.60,1.83,90],bay:[0,4.25,90,2.35,5.36],paint:.42,
    cars:sideRow(5.17,4.25),cones:[[-4.8,2.67]],
    fixtures:[['pipe',0,5.64,6.15,.24,0],['hydrant',-1.56,5.46,.52,.38,0]]},
  {name:say('钢架夹缝','Between the Rails'),site:'lift',light:'night',scene:'末班车',goal:'倒入',limit:78,dir:-1,start:[-2.14,-3.33,-70.43],bay:[0,2.28,0,2.35,5.08],setup:true,
    cars:[[-2.53,2.64,0,pearl,'van'],[2.67,2.15,-13,red,'coupe'],[6.36,2.52,1,silver,'sedan']],
    cones:[[-7,-3.15],[-5.31,-1.54],[3.42,-1.37]],fixtures:[['rail',-1.24,2.85,.16,3.99,0],
      ['rail',1.24,2.85,.16,3.99,0],['pipe',0,5.46,4.5,.24,0],['hydrant',.81,5.14,.47,.42,0]]},
  deadEnd(say('断头路调头','Dead End'),'lot',0),
  {name:say('穿堂窄路','Thread the Needle'),site:'old',scene:'会车死角',goal:'绕行',limit:52,dir:1,omitFar:1,start:[-1.166,-10.065,179.286],bay:[0,2.2,180,2.40,5.14],paint:.48,
    cars:sides(2.89,'van','mini'),fixtures:[['pipe',-2.52,-8,.34,7.66,0],['hydrant',-2.31,-6.51,.27,.56,0],['rail',.21,-9.57,.22,4.14,0],['post',2.24,-3.8,.61,.65,0],['rail',-1.29,.49,.16,3.4,0]],
    actors:[walk(0,-1.75,-4.2,-1.75,true)]},
  {name:say('并排倒库','Side by Side'),site:'mall',scene:'同时入库',goal:'倒入',limit:56,dir:-1,start:[-1.267,-5.308,-.714],bay:[0,2.24,0,2.40,5.15],
    cars:[[-2.72,2.4,0,ink,'trail'],[-5.5,2.4,0,pearl,'mini'],[5.48,2.4,0,silver,'mpv'],[8.36,2.4,0,wine,'sedan']],
    actors:[motor('suv',mint,1.91,-4.5,0,2.51,2.3,.96,.57),walk(-8,-2,-3.7,-2)]},
  {name:say('短前距','No Room Up Front'),site:'lift',scene:say('短前距','No Room Up Front'),goal:'倒入',limit:58,dir:-1,start:[2.35,-2.93,48],bay:[0,2.27,0,2.35,5.06],
    cars:[[-2.76,2.52,0,blue,'sedan'],[2.89,2.69,0,ink,'suv'],[5.64,2.62,0,wine,'mini']],
    fixtures:[['rail',2.5,-5.35,7.5,.22,0],['rail',-1.33,2.53,.16,4.9,0],['rail',1.33,2.53,.16,4.9,0]]},
  pullIn(15),
  deadEnd(say('老楼深处','The Last Row'),'old',1,-1,'night',.5),
  {name:say('逆侧挤缝','Wrong Side of the Street'),site:'curb',light:'night',scene:'夜市开摊',goal:'侧方',limit:39,dir:-1,paint:.32,start:[-5.58,1.921,-90],bay:[0,4.28,-90,2.30,5.05],
    cars:[[-5.79,4.625,-90,ink,'trail'],[5.15,4.28,-90,pearl,'suv'],[9.46,4.26,-90,mint,'mini']],
    fixtures:[['rail',0,5.56,6.23,.15,0]],actors:[motor('taxi',cream,7.36,1.7,-90,1.07,1.7,1.37,.34,true)]},
  {name:say('柱边回摆','Around the Pillar'),site:'mall',light:'night',scene:'午夜场',goal:'倒入',limit:38,dir:-1,setup:true,start:[2.276,-3.371,73.88],bay:[0,2.3,0,2.30,5.01],
    cars:[[-2.45,2.38,6,red,'coupe'],[2.67,2.52,0,pearl,'mpv'],[5.78,2.53,0,mint,'mini'],[-5.72,2.5,0,silver,'van']],
    fixtures:[['post',1.77,-.4,.59,.54,0],['hydrant',1.37,-.4,.18,.5,0],['rail',5,-5.89,5,.17,0]],
    actors:[walk(0,.02,-2.76,-.61,true),motor('sedan',blue,-6.8,-3.57,90,-1.82,-3.57,1.12,1,true)]},
  deadEnd(say('尽头回摆','Back to the Wall'),'lot',2,1,'night',.5),
  {name:say('极限托盘','A Tight Fit'),site:'lift',light:'night',scene:'最后一格',goal:'倒入',limit:42,dir:-1,setup:true,
    start:[-2.181,-2.353,-121.023],bay:[0,2.33,0,2.32,4.96],
    cars:[[-2.78,2.68,0,pearl,'sedan'],[2.64,2.47,0,red,'coupe'],[5.71,2.48,0,ink,'mpv'],[-5.67,2.64,0,blue,'mini']],
    fixtures:[['rail',-1.23,2.63,.16,4.44,0],['rail',1.23,2.63,.16,4.44,0],['pipe',-3.7,-5.52,7.26,.26,0],['post',-7.44,-2.58,.57,.59,0]],
    actors:[motor('taxi',cream,6.3,-2.9,-90,1.7,-2.9,1.03,1.22,true)]},
  challenge(say('空位交接','One Out, One In'),'mall','sweep',1,'day','出库'),
  rush(say('沿江车阵','River Rush'),'day',1,0,.83),
  pullIn(23),
  challenge(say('尾门探头','Watch the Tailgate'),'lot','hook',-1,'day','对倒',1,1),
  challenge(say('旧库斜位','Old Paint'),'old','diagonal',1,'night','横穿',.46,1),
  deadEnd(say('尽头夜市','Market at the End'),'lot',2,-1,'night',.64),
  challenge(say('小区换班','Shift Change'),'old','sweep',-1,'night','倒出',.39,1),
  rush(say('晚高峰插空','Rush Hour Gap'),'night',-1,1,.71,.12),
  challenge(say('前排越界','Nose Over the Line'),'mall','pivot',1,'day','突出',1,1),
  challenge(say('先让半个车身','Give Them Room'),'lift','cut',1,'day','顶车',1,1),
  pullIn(31),
  challenge(say('散场人潮','After the Show'),'mall','slant',-1,'night','散场',1,1),
  rush(say('便利店门口','Quick Stop'),'night',1,2,.52,-.05),
  challenge(say('右前方来车','From the Right'),'old','pull',1,'day','对倒',.46,1),
  pullIn(35),
  deadEnd(say('地下街尽头','End of the Aisle'),'mall',3,1,'night',.79),
  challenge(say('先退后进','Back Up First'),'lift','zig',-1,'day','短距',1,2),
  rush(say('双黄线边','Double Yellow'),'day',-1,0,.35,-.09),
  challenge(say('熄灯前五分','Five to Closing'),'mall','hook',1,'night','接力',.65,2),
  challenge(say('老街错车','Old Town Squeeze'),'old','swing',-1,'night','压线',.43,2),
  challenge(say('斜列盲区','Blind Spot'),'lot','diagonal',-1,'day','看手机',.45,2),
  rush(say('无缝车流','Bumper to Bumper'),'night',1,1,0,.08),
  challenge(say('钢轨前的弯','Bend Before the Rails'),'lift','fold',1,'night','短距',.84,2),
  pullIn(44),
  challenge(say('借位入库','Borrow a Spot'),'old','zag',1,'day','突出',.22,2),
  deadEnd(say('商场死胡同','Mall Dead End'),'mall',4,-1,'day',.5),
  rush(say('急客下车处','Quick Drop-off'),'night',-1,2,.26,.04),
  pullIn(48),
  challenge(say('地库抢时间','Beat the Clock'),'mall','sweep',1,'night','接力',.37,3),
  challenge(say('夜市斜位','Night Market Slant'),'lot','slant',1,'night','散场',.32,3),
  challenge(say('托盘上回摆','On the Platform'),'lift','snake',1,'day','短距',.75,3),
  rush(say('深夜出租潮','Taxi Rush'),'night',1,2,0,.09),
  challenge(say('尾灯交会','Passing Taillights'),'old','pull',-1,'night','对倒',.26,3),
  challenge(say('等车也等人','Cars First, Then Feet'),'mall','hook',-1,'night','接力',.59,3),
  deadEnd(say('老楼最后一排','Last Space Left'),'old',5,1,'night',.21),
  challenge(say('单臂回旋','Tight Turn'),'lift','zag',-1,'night','压线',.58,3),
  rush(say('夜宵一条街','Midnight Snacks'),'night',-1,1,0,-.06),
  pullIn(58),
  challenge(say('暗处回摆','Turn in the Dark'),'old','snake',-1,'night','突出',.16,3),
  deadEnd(say('终点在身后','Look Behind You'),'old',5,-1,'night',0),
  ...district('runway',
    challenge(say('到达层换客','Arrivals'),'mall','hook',1,'day','接力',.9,2),
    rush(say('航站楼接驳','Shuttle Lane'),'dusk',-1,2,.82,.23),
    challenge(say('行李车旁','Baggage Carts'),'lot','fold',-1,'dusk','短距',.76,2)),
  ...district('alpine',
    challenge(say('雪道交叉口','Ski Crossing'),'lot','slant',1,'day','横穿',.77,2),
    pullIn(65),
    deadEnd(say('缆车末班','Last Lift'),'lot',3,-1,'dusk',.52)),
  ...district('wind',
    challenge(say('叶片装运区','Oversize Load'),'lot','pull',-1,'day','对倒',.45,2),
    rush(say('防波堤会车','On the Breakwater'),'day',1,1,.29,-.21),
    challenge(say('检修车出库','Service Truck'),'old','sweep',-1,'night','出库',.39,3)),
  ...district('tea',
    challenge(say('茶棚盲弯','Blind Bend'),'lot','diagonal',1,'day','散场',.34,3),
    pullIn(71),
    deadEnd(say('尽头的茶坊','Tea House Turn'),'lot',4,1,'dusk',.25)),
  ...district('circuit',
    challenge(say('进站窄门','Pit Entry'),'lift','cut',1,'day','顶车',.88,3),
    rush(say('看台散场','After the Race'),'dusk',-1,0,.41,-.17),
    challenge(say('轮胎墙回旋','Tire Wall'),'lot','snake',1,'dusk','突出',.62,3),
    challenge(say('夜赛交班','Night Shift'),'mall','hook',-1,'night','倒出',.43,3)),
  ...district('summit',
    pullIn(77),
    challenge(say('望远镜下','Under the Telescope'),'lot','slant',-1,'night','看手机',.31,3),
    challenge(say('升降台暗弯','Unlit Ramp'),'lift','zag',1,'night','短距',.28,3),
    deadEnd(say('星空下的终点','Under the Stars'),'lot',5,1,'night',0))
].map((r,i)=>{
  if(r.pullIn)return approachLayout(r,arrange(i,r,[],[],sites[r.site]));
  const rad=Math.PI/180,[x,z,angle,w,l]=r.bay;
  const [sx,sz,heading,entryGear]=turnIns[i+1]||pockets[i+1]||entries[i+1]||r.start;
  const width=bayWidth(i+1,w);
  const bay={x,z,a:angle*rad,half:width/(2*METRES),halfL:(i<2?l:Math.max(4.87,l-.09))/2};
  const street=r.site==='curb';
  if(street){
    r.actors=[...(r.actors||[]),...streetFlow(i,Math.sign(angle))];
    r.far=false;
  }
  const parked=[...r.cars,...(r.far===false?[]:far).filter((_,j)=>j!==r.omitFar)].map(([x,z,a,color,type],j)=>({
    x,z,a:a*rad,color,type,...fleet[type],wear:(j+i)%4===0?.86:(j+i)%3===0?.46:.03,plate:(i*7+j)%24+1
  }));
  const flank=flanks[i+1];
  if(flank){
    const [side,space]=flank;
    const o=parked.find(o=>Math.abs(o.z-z)<1&&Math.abs(Math.sin(o.a))<.001&&side*(o.x-x)>0&&side*(o.x-x)<3.2);
    if(o)o.x=x+side*(space/METRES+o.width/2);
  }
  const fixtures=(r.fixtures||[]).map(([kind,x,z,width,length,a])=>({kind,x,z,width,length,a:a*rad}));
  // Some sites rely on paint alone. A flush rubber chock meets the tyres
  // inside the stall, whereas a raised kerb can meet the bumper.
  const stopStyle=street||i===9||['出库','倒出','接力'].includes(r.scene)?'none':['high','low','none','low','high','none','low'][i%7];
  if(stopStyle!=='none'){
    const low=stopStyle==='low';
    for(const side of [-1,1]){
      const u=side*.615,v=-r.dir*(low?1.86:l/2+.15);
      fixtures.push({kind:'stop',height:low?.088:.27,low,x:x+Math.cos(bay.a)*u-Math.sin(bay.a)*v,
        z:z+Math.sin(bay.a)*u+Math.cos(bay.a)*v,width:.616,length:.19,a:bay.a});
    }
  }
  const site=sites[r.site],open=r.uturn||r.open||street||i===11||i===12;
  const posts=street||r.uturn?[]:[[-10.75,-.53],[10.75,-.53]];
  if(!r.uturn&&!street)posts.push([-8.01,-7.27],[8.01,-7.27]);
  if(!open)posts.push([0,-7.27]);
  const people=[...(r.actors||[])];
  if(i===24||i===63){
    // Cross ahead of the angled approach and keep the entry pocket open.
    people[0]=i===63?walk(-3.61,-5.51,7.6,-6.5,false,1.53):walk(-3.61,-5.51,5.22,-5.51,false,1.49);
  }
  if(i===77)people[0]=walk(0,.1,3.43,-.92,true,1.47);
  // After the exiting car, cross towards the west lifts. At the tea house
  // the pair leave together along the outer edge of the blind bend.
  if(i===48)people[1]=walk(-1.75,-1.4,-8.62,-1.42,false,1.54,4.3);
  if(i===69){
    people[0]=walk(-.62,-1.16,7.2,-1.64,false,1.33);
    people[1]=walk(-1.44,-1.32,6.43,-.85,false,1.51,.42);
  }
  if(i===60)people[1]=walk(4.1,-1.36,-4.8,-1.36,false,1.53,5.12);
  if(i===59||i===79||i===65){
    // The last neighbour noses out into the turning space. The driver will
    // reverse back into the original stall when warned from within earshot.
    const [o]=parked.splice(i===65?11:4,1);
    people.push({...motor(o.type,o.color,o.x,o.z,0,o.x,-1.18,1.27,.45,true),plate:o.plate});
  }
  // Secondary activity, timed to cross the aisle outside the training rounds.
  if([4,6,7,9,13,19].includes(i))people.push(walk(8.96,-2.08,4.54,-2.08,false,1.24,.55));
  if(i===2)parked.splice(r.cars.length+1,1);
  if(i===13){
    people.push(motor('suv',wine,-3.15,-9.88,0,-3.15,-6.27,1.11,.65));
    parked.splice(r.cars.length+1,1);
  }
  if(i===25||i===59||i===79)people.push(walk(-3.78,-7.7,-3.78,-10.87,false,1.05,.3));
  if(!street&&!r.uturn){
    const s=(i%2?1:-1)*([68,66,33,49,52,63].includes(i)?-1:1);
    people.push({...walk(s*9.29,-6.34,s*9.29,-2.72,false,1.02+(i%4)*.11),roam:true});
  }
  // A second wave of passengers follows the first across the reversing line.
  // Leave an empty interval after the group; no one spawns under the car.
  if([11,16,19,26,36,46,55,60,66,72,80].includes(i+1)){
    const first=people[0],s=Math.sign(first.x);
    people.push(walk(first.x+s*.89,first.z,-s*3.8,first.z,false,1.54,.42));
  }
  if(!street&&!r.uturn){
    const side=-Math.sign(people.find(o=>o.roam).x);
    const z=i===60||i===75?-6.14:-1.19;
    people.push({...walk(side*9.75,z,side*7.48,z,false,1.31),roam:true,verge:true});
    if(i>=20)people.push({...walk(-side*7.7,-1.17,-side*9.84,-1.17,false,1.26),roam:true,verge:true});
  }
  // Stagger the group leaving the building until the backing driver can
  // see them across the first row of parked cars.
  if(r.venue&&r.uturn){
    const delay={66:1.64,72:1.51,80:1.82}[i+1];
    for(const o of people)o.delay+=delay;
  }
  const lane=crossings[i+1],approachMetres=runUp[i+1]||0;
  if(lane)people.push(...throughLane(lane,i).map(o=>({...o,delay:['出库','倒出','接力'].includes(r.scene)?3.5:0})));
  const actors=people.map((o,j)=>({...o,...fleet[o.type],plate:o.plate??1+((i*7+r.cars.length+(r.far===false?0:far.length)+j)%24),a:o.type?o.a*rad:Math.atan2(o.toX-o.x,o.z-o.toZ)}));
  if(i===3)actors[0].crosswalk=true;
  const place=arrange(i,r,parked,fixtures,site);
  if(street){
    // Keep strolling shoppers on the two raised pavements, clear of the
    // roadside furniture. Both ends of the walk are beyond the playable road.
    for(const z of [6.56,place.front-.73]){
      for(const x of [0,-7,7])actors.push({...walk(x,z,26*Math.sign(z),z),a:Math.sign(z)*Math.PI/2,roam:true,footway:true});
    }
  }
  const [kind,hx,hz,ha=0]=hazards[i]||[];
  const cones=[...(r.cones||[]),...(open?[]:[[-.86,-7.36],[.86,-7.36]])];
  if(kind==='cone')cones.push([hx,hz]);
  else if(kind){
    const [width,length]=sizes[kind];
    fixtures.push({kind,x:hx,z:hz,width,length,a:ha*rad});
  }
  for(const [kind,x,z,degrees=0] of guards[i]){
    if(kind==='cone')cones.push([x,z]);
    else{
      const [length,width]=sizes[kind];
      fixtures.push({kind,x,z,width,length,a:degrees*rad});
    }
  }
  const mark=({mall:'B',old:'A',lot:'C',curb:'L',lift:'M'})[r.site]+String(i+101);
  const firstGear=entryGear||(approachMetres||r.setup?1:r.dir);
  return {...r,firstGear,pocket:!!pockets[i+1],extraTurn:!!turnIns[i+1]&&!!entries[i+1],approach:turnIns[i+1]?.[3]||entries[i+1]?.[3]||0,street,posts,actors,mark,place,light:r.light||'day',number:String(i+1).padStart(2,'0'),paint:r.paint??1,parked,fixtures,bay,
    start:{x:sx-Math.sign(angle)*approachMetres,z:sz,a:heading*rad},cones,approachMetres,through:lane&&-Math.abs(lane)};
});

courses(ROUTES);
localTraffic(ROUTES);

// Later districts demand a straighter finish. The angled challenges
// require facing the arrow even in the first district.
for(const [i,route] of ROUTES.entries()){
  route.bay.maxAngle=i<10?8:i<30?7:i<60?6:5;
  route.bay.maxOver=i<10?.24:i<30?.20:i<64?.18:.14;
  route.headingsRequired=route.uturn||route.pullIn||i>=20;
}

export const RACES=contests(fleet,sites,arrange);
export const STAGES=[...ROUTES,...RACES];
// Reserve the old race indices and their saves. Freight uses its own playlist.
export const PLAYABLE=[...STAGES,...YARDS];

// A compact car is assigned a smaller marked stall, never a scaled world.
// Keep the same centre, column grid and approach. Cache each variant so a
// retry can reuse its pavement, static geometry and reflection probe.
const variants=new WeakMap();
export function parkingSpace(route,spec){
  if(route.race||route.yard||Number(route.number)<=10)return route;
  if(!variants.has(route))variants.set(route,new Map());
  const cache=variants.get(route);
  if(cache.has(spec.id))return cache.get(spec.id);
  if(route.course)route=fitCourse(route,spec);
  const b=route.bay;
  const width=Math.max(0,1.94-spec.width*METRES);
  const length=Math.max(0,4.97-spec.length*METRES);
  if(!width&&!length){cache.set(spec.id,route);return route}
  const half=Math.max(2.04/(2*METRES),b.half-width*.35/METRES);
  const halfL=Math.max((route.street?4.85:4.48)/(2*METRES),b.halfL-length*(route.street?.32:.37)/METRES);
  const bay={...b,half,halfL};
  // Wheel stops belong to the bay. Keep low ones just beyond the axle,
  // high ones outside the paint. The entry side stays unobstructed.
  const fixtures=route.fixtures.map(o=>{
    if(o.kind!=='stop')return o;
    const shift=o.low?Math.min(b.halfL-halfL,1.86-(route.dir>0?spec.front:spec.arm)-.49):b.halfL-halfL;
    return {...o,x:o.x-route.dir*Math.sin(b.a)*shift,z:o.z+route.dir*Math.cos(b.a)*shift};
  });
  const result={...route,bay,fixtures};
  cache.set(spec.id,result);
  return result;
}
