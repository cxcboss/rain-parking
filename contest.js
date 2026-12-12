// Entrance X, open stalls, approach speeds from the two cross aisles,
// departing car, third (straight-through) contender, pinch point.
const heats=[
  ['最后一格','mall','plaza','day',0,[0],1.32,1.30],
  ['夜市双入口','lot','market','night',-3.24,[-1,1],1.47,1.66],
  ['错峰入场','old','flats','day',1.30,[0,1],1.66,1.68],
  ['刚好有人走','mall','fresh','day',0,[-1,0],1.78,1.62,-1],
  ['码头截弯','lot','quay','night',1.51,[-1,1],1.72,1.78,null,null,0],
  ['赶场看电影','mall','cinema','night',1.35,[-1,0,1],1.94,1.78,null,-1],
  ['等位还是换位','old','repair','day',-.76,[-1,0,1],1.96,1.92,1,-1,null],
  ['露天三岔口','lot','garden','day',1.21,[-1,0,1],1.93,2.01,null,-1,null],
  ['地下末班场','mall','tower','night',-2.18,[-1,0,1],2.03,2.14,1,0],
  ['全场只剩俩','lot','market','night',2.08,[0,1],2.26,2.16,null,0,null],
  ['北门回家','lot','estate','day',0,[0,1],1.57,1.72],
  ['放学高峰','lot','campus','day',0,[-1,0],1.82,1.68],
  ['快递穿梭','lot','parcel','day',0,[0,1],1.89,1.88,1],
  ['喜宴散场','lot','hotel','night',0,[-1,0,1],2.03,1.99,null,-1],
  ['终场哨响','lot','games','night',0,[-1,0,1],2.09,2.18,1,-1]
];

// Each row describes the gate and the centres of the gaps between the
// landscaped islands. Cross traffic uses the streets between those blocks.
const drives=[
  [[0,-58,2.8],[3.9,-39,3.65],[-3.5,-23,3.7]],
  [[-2,-67,2.6],[-4.7,-50,3.15],[4.2,-33,3.35],[1.5,-20,3.1]],
  [[4,-74,2.8],[4,-56,3.05],[-4.7,-39,3.1],[3.6,-22,3.35]],
  [[-3,-76,2.6],[3.7,-58,3.25],[-4,-43,2.95],[4.2,-26,3.05]],
  [[1,-85,2.55],[-4,-68,2.9],[4.2,-52,3.05],[-4,-36,2.88],[2.7,-21,2.95]]
];
function neighbourhood(r,j,fleet){
  const lane=drives[j],first=lane[0];
  r.lane=lane;r.place.front=first[1]-4.3;r.start={x:first[0],z:first[1],a:pi};
  r.limit=54+j*5;
  for(const o of r.actors)if(o.rival||o.leaving)o.local=true;
  for(const [i,[x,z,half]] of lane.entries()){
    const gate=i===0,cz=gate?z+5:z,depth=gate?3.35:i%2?5.3:4.25;
    for(const side of [-1,1]){
      const edge=x+side*half,end=side*11.36;
      r.fixtures.push({kind:'island',x:(edge+end)*.5,z:cz,width:Math.abs(end-edge),length:depth,a:0,
        edge,side,gate,garden:!gate});
    }
    const next=lane[i+1];
    if(!next)continue;
    const crossing=(cz+next[1])*.5;
    if(i===1||j===4&&i===3){
      const d=j%2?-1:1,type=j===2?'van':j===4?'taxi':'sedan';
      r.actors.push({type,...fleet[type],x:-d*8.4,z:crossing,a:d*pi/2,toX:d*8.43,toZ:crossing,
        speed:2.6+j*.19,color:j===2?0xf1e8db:0x4b82aa,plate:14+i,delay:i===3?8.5:2.25+j*.24});
    }else{
      const d=(i+j)%2?1:-1;
      r.actors.push({x:-d*5.5,z:crossing,a:d*pi/2,toX:d*7.9,toZ:crossing,
        speed:1.36+.11*j,delay:i?6.3+j*.37:0,crossing:true});
    }
    const type=['mini','coupe','mpv','trail','suv'][(i+j)%5],side=i%2?-1:1;
    const model=fleet[type];
    r.parked.push({x:side*8.78,z:crossing+(i?2.56:1.94),a:side*pi/2,type,...model,
      plate:19+i,color:[0xca8141,0xae3642,0x425963,0xe8decf][i],wear:.25,roadside:true});
  }
}
const pitch=3.24,pi=Math.PI;
export function contests(fleet,sites,arrange){
  return heats.map(([name,site,venue,light,x,slots,left,right,exit,third,pinch],i)=>{
    const number=String(i+1).padStart(2,'0');
    const bays=slots.map(k=>({x:k*pitch,z:2.59,a:pi,half:1.25-.01*Math.min(9,i),halfL:2.65-.015*Math.min(9,i),mark:'P0'+(k+2)}));
    const bay=bays.reduce((a,b)=>Math.abs(a.x-x)<=Math.abs(b.x-x)?a:b);
    const parked=[],actors=[],fixtures=[],cones=[];
    for(let k=-3;k<=3;k++){
      if(slots.includes(k))continue;
      const type=['trail','mini','sedan','suv','mpv','coupe','van'][(k+3+i)%7];
      parked.push({x:k*pitch,z:2.67,a:(i+k)%2?pi:0,type,...fleet[type],plate:k+5,color:0x4d778e,wear:.12});
    }
    for(const d of [-1,1]){
      const type=(d<0?['taxi','sedan','mini','coupe','suv']:['mini','suv','taxi','sedan','coupe'])[i%5];
      const speed=d<0?left:right;
      actors.push({type,...fleet[type],x:d*8.91,z:d<0?-5.57:-5.96,a:-d*pi/2,toX:0,toZ:2.59,
        speed,color:d<0?0xffa72c:0x4468da,plate:d<0?10:11,delay:d<0?.52:.83,rival:true,side:-d});
    }
    if(third!=null){
      actors.push({type:'mini',...fleet.mini,x:third*pitch,z:-10.53,a:pi,toX:third*pitch,toZ:2.59,
        speed:1.77+i*.044,color:0xc33148,plate:12,delay:5.12,rival:true,side:0});
    }
    if(exit!=null){
      actors.push({type:'sedan',...fleet.sedan,x:exit*pitch,z:2.59,a:pi,toX:exit*pitch,toZ:-10.15,
        speed:1.93,color:0xe8e7da,plate:13,delay:.38,leaving:true});
    }
    // The cashier islands frame the entrance but leave the cross aisle free.
    for(const d of [-1,1]){
      fixtures.push({kind:'rail',x:d*5.75,z:-10.91,width:.22,length:3.1,a:0});
      cones.push([d*5.75,-8.97]);
    }
    if(pinch!=null)cones.push([pitch*pinch,-1.96],[pitch*pinch,-1.37]);
    if(i===2||i===5||i===8)actors.push({x:6.72,z:-1.15,a:-pi/2,toX:4.63,toZ:-1.15,speed:1.32,delay:.12});
    const race={venue,name},place=arrange(i,{site,race},parked,fixtures,sites[site]);
    // Service areas take real parking bays, keeping the cross aisles clear.
    const service=[[-2],[2,-3],[-2],[2],[-3,3],[-2],[2,-3],[-2,2],[3],[-1,-2,3]][i]||[i%2?-2:2];
    for(const k of service){
      const idx=parked.findIndex(o=>o.x===k*pitch);
      if(idx<0)continue;
      const [car]=parked.splice(idx,1);
      fixtures.push({kind:'island',feature:place.prop,x:car.x,z:3.02,width:2.35,length:4.32,a:pi});
    }
    if(i===7)fixtures.push({kind:'pole',x:1.62,z:1.18,width:.28,length:.28,a:0});
    if(i===9){
      fixtures.push({kind:'rail',x:1.62,z:2.16,width:.17,length:2.54,a:0});
      // A van starts to leave the far row but pulls back into the stall.
      const idx=parked.findIndex(o=>o.x===pitch*2);
      const [van]=parked.splice(idx,1);
      actors.push({...van,type:'van',...fleet.van,a:0,toX:van.x,toZ:.94,
        speed:1.07,delay:1.18,feint:true});
    }
    const route={race,site,name,number,light,mark:bay.mark,place,paint:1,dir:1,goal:'抢车位',
      limit:32-i,street:false,start:{x,z:-10.29,a:pi},bay,bays,posts:[[-11.12,-.46],[11.12,-.46]],
      parked,actors,fixtures,cones};
    if(i>=10)neighbourhood(route,i-10,fleet);
    return route;
  });
}

// The simulation owns claims; the immutable level data contains no driver state.
export function newContest(g){
  const rivals=g.traffic.filter(o=>o.rival);
  for(const o of rivals){
    o.rating=g.random()*.34;
    o.speed*=.98+.04*g.random();
    o.pace=0;o.think=0;o.path=0;
  }
  const bays=g.route.bays.map(bay=>({bay,owner:null}));
  for(const o of rivals)if(!o.side){
    o.target=bays.find(slot=>slot.bay.x===o.x);
    o.committed=true;o.tangent=o.radius=o.arcEnd=0;
    o.finish=o.target.bay.z-o.sz;
  }
  return {rivals,bays,left:bays.length,arrival:g.route.lane?null:0};
}
const {abs,min,max,sin,cos,hypot}=Math;
function choose(g,o){
  const {rivals,bays}=g.contest;
  let target=null,least=Infinity;
  for(const slot of bays){
    if(slot.owner)continue;
    const b=slot.bay;
    if(!o.side&&abs(b.x-o.x)>.1)continue;
    if(o.side&&o.side*(b.x-o.sx)+o.wheelbase*.4894-3.95<o.path-.001)continue;
    const queue=rivals.filter(c=>c!==o&&c.target===slot);
    if(queue.some(c=>c.committed))continue;
    // Do not cross an entire oncoming aisle for its only space.
    if(o.side&&bays.length>1&&o.side*b.x>2.5&&rivals.some(c=>c.side===-o.side&&!c.parked&&!c.committed))continue;
    const leaving=g.traffic.find(c=>c.leaving&&c.z> -2.2&&abs(c.x-b.x)<1);
    const me=g.car;
    const closing=abs(me.x-b.x)<1.45&&me.z> -8.1&&me.z<2.85;
    const pressure=closing?(me.z> -4.3?9:3.7):0;
    // A short bluff only works while an alternative can still be reached.
    const bluff=o.warned===slot&&g.seconds<o.reconsider;
    const cost=abs(o.x-b.x)+(leaving?6:0)+pressure+(bluff?13:0)
      +queue.reduce((v,c)=>v+(c.committed?15:3.9+o.rating),0)-(o.target===slot?1.28:0);
    if(cost<least){least=cost;target=slot}
  }
  if(target&&o.target&&target!==o.target){
    g.contest.switched=g.seconds;
    g.contest.changed=target.bay.mark;
  }
  o.target=target;
  if(!target)return;
  // Replan only on the straight approach. Once the steering is wound on
  // the driver is committed to the same arc, even if a better gap opens.
  const arm=o.wheelbase*.4894;
  o.radius=o.side?min(3.95,o.side*(target.bay.x-o.sx)+arm):0;
  o.tangent=o.side?o.side*(target.bay.x-o.sx)+arm-o.radius:0;
  o.arcEnd=o.tangent+o.radius*Math.PI*.5;
  o.finish=o.arcEnd+target.bay.z-o.sz-o.radius-(o.side?arm:0);
}
function pose(o,t){
  const d=o.side,arm=o.wheelbase*.4894;
  if(t<o.tangent)return {x:o.sx+d*t,z:o.sz,yaw:o.startYaw};
  if(t>=o.arcEnd)return {x:o.target.bay.x,z:o.target.bay.z+t-o.finish,yaw:d<0?-Math.PI:Math.PI};
  const u=(t-o.tangent)/o.radius;
  return {x:o.target.bay.x+d*(arm*cos(u)+o.radius*(sin(u)-1)),
    z:o.sz+o.radius*(1-cos(u))+arm*sin(u),yaw:d*(Math.PI*.5+u)};
}
// A horn can make a driver who has not started a turn reconsider once.
// Repeated taps do not keep opponents frozen at the entry.
export function signal(g){
  for(const o of g.contest.rivals){
    if(o.committed||o.warned||!o.target||hypot(o.x-g.car.x,o.z-g.car.z)>7.8)continue;
    o.warned=o.target;o.reconsider=g.seconds+2.4;o.think=0;
  }
}
function approach(o,dt){
  // The losing driver coasts towards the give-way line. Never reset the car
  // to an earlier path coordinate when the target changes.
  const left=2.32-o.path;
  if(!o.side||left<.002){o.pace=0;return null}
  const pace=min(o.pace+1.4*dt,1.35,Math.sqrt(left*3.2));
  const path=o.path+min(left,pace*dt);
  return {x:o.sx+o.side*path,z:o.sz,yaw:o.startYaw,path,pace,steer:0};
}
export function pursue(g,o,dt){
  if(o.parked)return null;
  if(!o.committed&&((o.think-=dt)<=0||o.target?.owner)){
    choose(g,o);
    o.think=.29+o.rating;
  }
  if(!o.target||o.target.owner)return approach(o,dt);
  if(!o.committed&&g.contest.rivals.some(c=>c!==o&&c.committed&&c.target===o.target)){
    o.target=null;o.think=.12;return approach(o,dt);
  }
  // Yield at the aisle, not inside the swept path of a departing driver.
  if(g.traffic.some(c=>c.leaving&&c.z> -8.7&&(o.side?o.side*(c.x-o.sx)>0&&o.side*(c.x-o.target.bay.x)<2.36:abs(c.x-o.x)<2.4)))return null;
  if(o.side&&g.contest.rivals.some(c=>c!==o&&c.side&&c.target&&c.side===-o.side&&
     (c.target===o.target&&c.delay<o.delay||o.side*(o.target.bay.x-c.target.bay.x)>0)))return approach(o,dt);
  if(o.path>=o.finish-1e-5){
    o.parked=true;o.pace=0;o.target.owner=o;g.contest.left--;
    if(!g.contest.left)g.state='lost';
    return null;
  }
  if(o.path>=o.tangent-.04)o.committed=true;
  if(!o.side&&g.contest.rivals.some(c=>c.side&&!c.parked&&abs(c.x-o.x)<3.7&&c.z< -3.45))return null;
  const corner=o.path>=o.tangent-.38&&o.path<o.arcEnd;
  let speed=min(o.speed*(corner?.88:1),Math.sqrt(3.64*(o.finish-o.path)));
  // Look along the actual curve when approaching the player's flank.
  const ahead=pose(o,min(o.path+max(.24,o.pace*.46),o.finish));
  if(hypot(ahead.x-g.car.x,ahead.z-g.car.z)<3.26)speed=min(speed,.62);
  const pace=max(o.pace-3.8*dt,min(speed,o.pace+1.56*dt));
  const path=min(o.finish,o.path+pace*dt);
  const steer=corner&&o.radius?o.side*Math.atan(o.wheelbase/o.radius):0;
  return {...pose(o,path),path,pace,steer,lap:false};
}
export function selectBay(g,next=false){
  const open=g.contest.bays.filter(b=>!b.owner);
  if(!open.length)return;
  const i=open.findIndex(b=>b.bay===g.route.bay);
  const cost=({bay})=>hypot(g.car.x-bay.x,g.car.z-bay.z);
  let best=open.reduce((a,b)=>cost(a)<cost(b)?a:b);
  if(next)best=open[(i+1)%open.length];
  else if(i>=0&&((g.hint>0&&g.car.z< -1.25)||cost(open[i])<cost(best)+.14))return;
  if(best.bay!==g.route.bay){
    g.route.bay=best.bay;g.route.mark=best.bay.mark;
    g.entered=false;g.hold=0;
  }
}
