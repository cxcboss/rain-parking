// Kerbside traffic travels in both directions along X. A lane is a loop
// beyond the camera, so headway must include the seam between laps.
import {fleet} from './levels.js';
const {abs,cos,sin,min,max,sign}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const paints=[0x355578,0x8b2834,0xdadcd8,0x262e39,0x608482,0xb6b5b2,0x756153,0x676c80];
const models=Object.keys(fleet);

export function driver(spec,random){
  const near=spec.z>-2;
  const type=random()<.44?spec.type:models[Math.floor(random()*models.length)];
  const color=type==='taxi'?(random()<.5?0xffcc50:0x49ada1):paints[Math.floor(random()*paints.length)];
  const lead=near&&abs(spec.x)<6;
  const offset=lead?sign(spec.toX)*(-.86+random()*7.28):
    (random()-.5)*(near?.8:abs(spec.x)>7&&abs(spec.x)<9?.52:1.62);
  const speed=spec.speed*(1+(random()-.5)*(near?.074:.29));
  return {...spec,...fleet[type],type,color,speed,pace:speed,cruise:spec.speed,
    x:spec.x+offset,direction:sign(spec.toX-spec.x),
    reaction:.14+.21*random(),watched:0,observe:0,aim:spec.z,closeWait:0,backTo:null,shiftDelay:0,
    buffer:.34+random()*.22,anticipation:5.6+random()*2.6,headway:.46+random()*.44};
}

export function pass(g,o,dt,halfX,halfZ){
  const q=g.car,s=o.direction;
  const reach=o.b.hl+halfX,along=s*(q.x-o.x),across=q.z-o.sz;
  const separation=abs(across)-halfZ-o.b.hw;
  // Start bending out before the nose reaches the obstruction. Hold the
  // offset until the rear clears it. Keep a corridor for oncoming traffic.
  // Sample intent on each driver's reaction clock. A late turn beside
  // them can still cause a collision. The hard clearance check runs every tick.
  o.observe-=dt;
  if(along<reach+o.anticipation&&along> -reach-.46)o.watched+=dt;else o.watched=0;
  if(o.observe<=0){
    o.observe+=o.reaction;
    o.aim=o.sz;o.holdLine=false;
    // A driver pulling up alongside a parked car leaves a little more
    // space when its front wheels have already turned for a reversing arc.
    const swing=o.watched>1.25&&across>0&&o.sz>-2&&g.gear<=0&&Math.abs(g.steer)>.16?
      Math.min(.39,Math.abs(g.steer)*.78):0;
    if(along<reach+o.anticipation&&along> -reach-.46&&separation<o.buffer+swing){
      const side=across>=0?-1:1;
      const space=side<0?o.sz-g.route.place.front-o.b.hw-.16:1.18;
      const room=min(1.18,space);
      o.holdLine=separation+room<.23;
      if(!o.holdLine)o.aim+=side*min(o.buffer+swing-separation+max(0,o.length-4.5)*.105,room);
    }
  }
  // In a single-width garage there is no opposing lane to borrow.
  // Brake early so a reversing car can swing its nose through the gap.
  if(o.aisle){
    o.aim=o.sz;
    o.holdLine=along>0&&separation<.46;
  }
  const goal=o.aim,deflection=goal-o.z;
  let target=o.speed;
  if(o.holdLine){
    // Remain straight when neither side fits. Leave room for a fresh
    // turn if the player only clears part of the lane.
    target=min(target,max(0,(along-reach-(o.aisle?3.55:2.35))*1.45));
  }else target*=1-.26*min(1,abs(goal-o.sz));
  let rear=Infinity;
  for(const other of g.traffic){
    if(other===o||other.sz!==o.sz||!other.cycle)continue;
    const ahead=(s*(other.x-o.x)+o.cycle)%o.cycle;
    rear=min(rear,o.cycle-ahead-o.b.hl-other.b.hl-max(0,other.pace)*.65);
    // Leave space for a driver who stopped too close to swing out.
    const reserve=other.backTo==null?0:max(0,other.path-other.backTo);
    const space=ahead-o.b.hl-other.b.hl-reserve;
    target=min(target,max(0,(space-.35)*4),
      max(0,other.pace+1.55*(space-.37-o.pace*o.headway*.42)));
  }
  // Late obstruction. Back up in the same lane only if there is room,
  // then take a fresh approach with the normal steering controller.
  const roomNeeded=reach+2.6-along;
  if(o.closeWait>.48&&o.backTo==null&&!o.holdLine&&along>reach-.4&&
     roomNeeded>.15&&rear>roomNeeded+.85&&abs(deflection)>.1){
    o.backTo=o.path-roomNeeded;
    o.closeWait=0;
  }
  if(o.backTo!=null){
    const room=min(o.path-o.backTo,rear-.56);
    if(room<.01||o.holdLine||along>reach+3||abs(deflection)<.06){
      o.backTo=null;o.shiftDelay=.32;
    }else target=-min(1.38,Math.sqrt(4.6*room));
  }
  if(o.shiftDelay>0){o.shiftDelay-=dt;target=0}
  if(abs(target)<.06)target=0;
  const pace=o.pace+clamp(target-o.pace,-5.2*dt,2.26*dt);
  const stride=pace*dt;
  // Integrate a bicycle at the rear axle. Both axles follow the same arc,
  // even during counter-steer. No translation perpendicular to the wheels.
  const bend=s*(o.a-o.startYaw),arm=o.arm;
  const tight=along<reach+2.8&&along>reach&&abs(deflection)>.34;
  const desired=clamp(deflection*(goal===o.sz?.62:.49),-.235,.235);
  const k=clamp(pace<0?bend*1.43:(desired-bend)*1.43,-.205,.205);
  const want=s*Math.atan(o.wheelbase*k);
  const steer=tight&&o.path===0?want:o.steering+clamp(want-o.steering,-dt*(tight?3.9:2.12),dt*(tight?3.9:2.12));
  const angle=bend+s*stride*Math.tan(steer)/o.wheelbase;
  const mid=(angle+bend)*.5;
  let path=o.path+stride*cos(mid)+arm*(cos(angle)-cos(bend));
  const lap=path>=o.distance;
  if(lap)path-=o.cycle;
  const z=o.z+stride*sin(mid)+arm*(sin(angle)-sin(bend));
  return {x:o.sx+s*path,z,yaw:o.startYaw+s*angle,path,pace,lap,steer};
}
