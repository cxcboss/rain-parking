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
    reaction:.14+.21*random(),observe:0,aim:spec.z,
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
  if(o.observe<=0){
    o.observe+=o.reaction;
    o.aim=o.sz;o.holdLine=false;
    if(along<reach+o.anticipation&&along> -reach-.46&&separation<o.buffer){
      const side=across>=0?-1:1;
      const space=side<0?o.sz-g.route.place.front-o.b.hw-.16:1.18;
      const room=min(1.18,space);
      o.holdLine=separation+room<.23;
      if(!o.holdLine)o.aim+=side*min(o.buffer-separation,room);
    }
  }
  const goal=o.aim,deflection=goal-o.z;
  let target=o.speed;
  if(o.holdLine){
    // Remain straight when neither side fits. Leave room for a fresh
    // turn if the player only clears part of the lane.
    target=min(target,max(0,(along-reach-2.35)*1.45));
  }else target*=1-.26*min(1,abs(goal-o.sz));
  for(const other of g.traffic){
    if(other===o||other.sz!==o.sz||!other.cycle)continue;
    const ahead=(s*(other.x-o.x)+o.cycle)%o.cycle;
    const space=ahead-o.b.hl-other.b.hl;
    target=min(target,max(0,(space-.35)*4),
      max(0,other.pace+1.55*(space-.37-o.pace*o.headway*.42)));
  }
  if(target<.06)target=0;
  const pace=o.pace+clamp(target-o.pace,-5.2*dt,2.26*dt);
  const stride=pace*dt;
  // Follow the tangent of a shallow S, turning the whole collision hull.
  const bend=s*(o.a-o.startYaw);
  const desired=clamp(deflection*.44,-.23,.23);
  const turnRate=along<reach+2.1&&along>reach&&abs(deflection)>.36?.224:.157;
  const angle=bend+clamp(desired-bend,-turnRate*stride,turnRate*stride);
  let path=o.path+stride*cos(angle);
  const lap=path>=o.distance;
  if(lap)path-=o.cycle;
  // Lead the turn with the front axle. As the wheels straighten, let
  // the rear follow the bend instead of cutting back towards the player.
  const pivot=abs(angle)>abs(bend)?.66:0;
  const z=o.z+stride*sin(angle)+o.b.hl*pivot*(sin(angle)-sin(bend));
  return {x:o.sx+s*path,z,yaw:o.startYaw+s*angle,path,pace,lap};
}
