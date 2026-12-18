import {say} from './language.js';
import {vehicle} from './vehicles.js';

// Short box semi in scene units. The fifth wheel sits on the tractor's
// rear axle. Positive local Z points toward the back doors.
export const tractor={
  ...vehicle('pickup'),id:'tractor',name:say('港区短挂','Port tractor'),square:true,
  width:2.16,length:4.7,half:1.08,halfL:2.35,front:1.56,arm:1.48,base:3.04,
  seat:[-.46,-1.54],eye:2.025,height:3.13,
  track:.87,rearTrack:.88,maxSteer:.65,tyreWidth:1.25,wheelScale:1.23,
  sx:2.16/1.886,sz:4.7/4.402,accel:.94,forward:2.24,reverse:1.19,braking:.87
};
export const boxVan={square:true,width:2.22,length:9.2,half:1.11,halfL:4.6,base:6.64,hitch:3.66};
const nose=tractor.arm+tractor.halfL,tail=boxVan.hitch+boxVan.halfL;
export const midHitch=(tail-nose)/2;
export const rigLength=nose+tail;
export const foldLimit=58*Math.PI/180;

function special(id,name,width,length,base,arm,lock,forward,reverse,accel,scale){
  return {...vehicle('pickup'),id,name,square:true,width,length,half:width/2,halfL:length/2,
    seat:({trike:[0,-.706],boxtruck:[-.392,-1.89],bus:[-.557,-3.69]})[id],
    eye:({trike:1.231,boxtruck:1.724,bus:1.843})[id],height:({trike:1.61,boxtruck:2.86,bus:2.75})[id],
    sx:width/1.886,sz:length/4.402,base,arm,front:base-arm,track:id==='trike'?0:width/2-.21,
    rearTrack:width/2-.2,maxSteer:lock,forward,reverse,accel,braking:.96,wheelScale:scale,tyreWidth:scale};
}
export const workFleet=[
  special('trike',say('货运三轮','Cargo trike'),1.23,2.96,1.98,.78,.76,1.69,1.15,1.22,.76),
  special('boxtruck',say('厢式货车','Box truck'),1.97,5.26,2.94,1.14,.61,1.88,1.27,1.07,1.06),
  special('bus',say('城市巴士','City bus'),2.24,9.24,5.06,1.98,.68,2.04,1.24,.96,1.23)
];


export const groupSize=20;
// The old numbers remain stable for replays and saves. Players see a local
// number and a bay prefix within each independent series instead.
export const series=[
  [say('三轮','Trike'),say('货运三轮','Cargo trike'),'T',workFleet[0]],
  [say('货车','Truck'),say('厢式货车','Box truck'),'V',workFleet[1]],
  [say('巴士','Bus'),say('城市巴士','City bus'),'B',workFleet[2]],
  [say('半挂','Semi'),say('港区短挂','Port tractor'),'D',tractor]
];
export const YARDS=series.map(row=>row[3]).flatMap((spec,g)=>Array.from({length:groupSize},(_,n)=>({
  yard:true,spec,group:g,mark:series[g][2]+String(n+1).padStart(2,'0'),number:String(81+g*groupSize+n)
})));
