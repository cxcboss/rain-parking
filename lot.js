import {looseBall,rollBall} from './ball.js';
import {rightOfWay} from './crossings.js';
import {say} from './language.js';
// Scene units in a right-handed space. The pose is the rear axle centre.
// Heading zero points towards -Z; a right turn has positive front-wheel angle.
export const PI=Math.PI, TAU=PI*2, RAD=PI/180, {sin,cos,tan,abs,min,max,hypot}=Math;
export const clip=(x,a=0,b=1)=>max(a,min(x,b));
export const mix=(a,b,t)=>a+(b-a)*t;
export const wrap=a=>Math.atan2(sin(a),cos(a));
export const stepTo=(a,b,d)=>a+clip(b-a,-d,d);
export const rnd=(seed=1331)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
import {vehicle,METRES,centimetres} from './vehicles.js';
export const CAR=vehicle('gt');
import {newContest,pursue,selectBay,signal} from './contest.js';
import {tractor,boxVan,foldLimit} from './freight.js';
import {PLAYABLE,parkingSpace} from './levels.js';
import {driver,pass} from './traffic.js';
import {planWalk,watchRoad} from './footpaths.js';
export const SETTLE=.6;
export const PASS_SCORE=60;
export const EDGE_HOLD=1.65;
export const LINE_WIDTH=.09/METRES;
export const LOT={x:11.5,rear:5.82,front:-12.85};

export const planters=[[-10.85,-4.1],[10.85,-4.1]];
export const box=(x,z,w,h,a=0,kind='wall')=>({x,z,hw:w*.5,hl:h*.5,c:cos(a),s:sin(a),kind});
function layout(route){
  const obstacles=[
    box(0,LOT.rear+.24,25,.48),box(0,(route.place.front??LOT.front)-.24,25,.48),
    ...[-1,1].map(d=>route.lane?box(d*(LOT.x+.23),(LOT.rear+route.place.front)/2,.46,LOT.rear-route.place.front)
      :box(d*(LOT.x+.23),-3.55,.46,20)),
    ...route.parked.map(({x,z,a,width,length,type,work})=>({...box(x,z,width,length,a,'car'),type,work})),
    ...route.posts.map(([x,z])=>box(x,z,.58,.66,0,'post')),
    ...route.cones.map(([x,z])=>box(x,z,.392,.392,0,'cone')),
    ...(route.street||route.through||route.uturn||route.race?[]:planters).map(([x,z])=>box(x,z,1.24,3.9,0,'curb')),
    ...route.fixtures.map(({x,z,a,width,length,kind,low})=>({...box(x,z,width,length,a,kind),low}))
  ];
  for(const b of obstacles){
    b.outline=worldShape(b.x,b.z,b.c,b.s,b.hw,b.hl,b.kind==='car'&&!b.work);
  }
  return obstacles;
}
export function centre(p,spec=CAR){
  const q={x:p.x+sin(p.a)*spec.arm,z:p.z-cos(p.a)*spec.arm,a:p.a,spec};
  if(spec===tractor)q.trailer={x:p.x-sin(p.trailer)*boxVan.hitch,z:p.z+cos(p.trailer)*boxVan.hitch,a:p.trailer,spec:boxVan};
  return q;
}
export function at(q,x,z){
  return [q.x+x*cos(q.a)-z*sin(q.a),q.z+x*sin(q.a)+z*cos(q.a)];
}
// Fixed corner brackets describe the current footprint only. No trajectory.
export function clearanceCorners(car,line){
  for(const side of [-1,1])for(const end of [-1,1]){
    const x=side*(car.spec.half+.17),z=end*(car.spec.halfL+.17);
    const corner=at(car,x,z);
    line(corner,at(car,x-side*.39,z));line(corner,at(car,x,z-end*.46));
  }
  if(car.trailer)clearanceCorners(car.trailer,line);
}
// Constant curvature over the rear axle's signed arclength. The sinc form
// approaches a straight line continuously, including around centre steering.
export function arc(p,ds,steer,spec=CAR){
  const h=ds*tan(steer)*.5/spec.base, d=ds*(abs(h)<1e-5?1-h*h/6:sin(h)/h);
  const dest={x:p.x+d*sin(p.a+h),z:p.z-d*cos(p.a+h),a:wrap(p.a+2*h)};
  if(spec===tractor){
    // No side slip at the trailer bogie. Midpoint integration also works
    // in reverse, where a small articulation grows instead of decaying.
    const delta=p.a-p.trailer,rate=ds/boxVan.base;
    dest.trailer=wrap(p.trailer+rate*sin(delta+h-.5*rate*sin(delta)));
  }
  return dest;
}
export function startPose(index,spec=CAR){
  const {x,z,a,trailer}=parkingSpace(PLAYABLE[index],spec).start;
  if(spec===tractor)return {x:x-sin(a)*spec.arm,z:z+cos(a)*spec.arm,a,trailer};
  return {x:x-sin(a)*spec.arm,z:z+cos(a)*spec.arm,a};
}
// OBB SAT. For disjoint boxes, the largest separating gap is a conservative
// lower bound on distance, used only for the approach alarm.
export function gap(q,b,hw=q.spec?.half??CAR.half,hl=q.spec?.halfL??CAR.halfL){
  const x=b.x-q.x,z=b.z-q.z,c=cos(q.a),s=sin(q.a);
  const co=abs(c*b.c+s*b.s),si=abs(s*b.c-c*b.s);
  return max(
    abs(x*c+z*s)-hw-b.hw*co-b.hl*si,
    abs(z*c-x*s)-hl-b.hl*co-b.hw*si,
    abs(x*b.c+z*b.s)-b.hw-hw*co-hl*si,
    abs(z*b.c-x*b.s)-b.hl-hl*co-hw*si
  );
}
// Convex outline enclosing the body. Bare rectangular collision boxes
// leave a visible air gap at opposed bumper corners; refine the close pairs.
const sideOutline=[[.705,-2.201],[.773,-2.182],[.818,-2.111],[.879,-1.98],[.923,-1.743],[.943,-.66],[.943,1.29],[.922,1.744],[.898,1.945],[.854,2.092],[.779,2.179],[.707,2.201]];
// Constrain taller greenhouse corners to the same rounded footprint.
export function bodyWidth(z){
  for(let i=1;i<sideOutline.length;i++){
    const [w,u]=sideOutline[i-1],[v,end]=sideOutline[i];
    if(z<=end)return mix(w,v,clip((z-u)/(end-u)));
  }
  return sideOutline.at(-1)[0];
}
export const coachOutline=[...sideOutline,...sideOutline.slice().reverse().map(([x,z])=>[-x,z])];
function worldShape(x,z,c,s,hw=CAR.half,hl=CAR.halfL,car=true){
  const loop=car?coachOutline:[[-1,-1],[1,-1],[1,1],[-1,1]];
  const sx=car?hw/.943:hw,sz=car?hl/2.201:hl;
  return loop.map(([u,v])=>[x+u*sx*c-v*sz*s,z+u*sx*s+v*sz*c]);
}
const lots=new WeakMap();
function sideGap(a,b){
  let best=-1e6;
  for(let j=0,k=a.length-1;j<a.length;k=j++){
    const x=a[j][1]-a[k][1],z=a[k][0]-a[j][0];
    let low=Infinity;
    for(let i=0;i<b.length;i++)low=min(low,x*b[i][0]+z*b[i][1]);
    best=max(best,(low-x*a[j][0]-z*a[j][1])/Math.sqrt(x*x+z*z));
  }
  return best;
}
export const polygonGap=(a,b)=>max(sideGap(a,b),sideGap(b,a));
// The front tyres pivot separately, avoiding an invisible solid bar at full lock.
export function wheelAngle(turn,side,spec){
  const slope=tan(turn);
  return Math.atan(slope/(1-side*spec.track*slope/spec.base));
}
function tyres(q,turn){
  const spec=q.spec||CAR;
  if(abs(turn)<.009)return [];
  return [-1,1].map(side=>{
    const [x,z]=at(q,side*spec.track,-spec.front),a=q.a+wheelAngle(turn,side,spec);
    return worldShape(x,z,cos(a),sin(a),.114*spec.tyreWidth,.342*spec.wheelScale,false);
  });
}
export function clearance(q,turn,obstacles){
  const spec=q.spec||CAR;
  let d=99,obj=null,hull,wheels,chocks;
  for(const b of obstacles){
    // Reject distant pairs by the circumradii before doing oriented SAT.
    const r=b.hw+b.hl+max(3.5,spec.halfL+spec.half)+max(0,d);
    if(abs(q.x-b.x)>r||abs(q.z-b.z)>r)continue;
    let g=gap(q,b);
    if(b.low&&g<.62){
      // Only the lower slice of a tyre reaches an 88 mm rubber stop.
      if(!chocks){
        chocks=[];
        for(const z of [-spec.front,spec.arm])for(const side of [-1,1]){
          const [x,y]=at(q,side*(z<0?spec.track:spec.rearTrack),z),a=q.a+(z<0?wheelAngle(turn,side,spec):0);
          chocks.push(worldShape(x,y,cos(a),sin(a),.11*spec.tyreWidth,.23*spec.wheelScale,false));
        }
      }
      g=Infinity;
      for(const poly of chocks)g=min(g,polygonGap(poly,b.outline));
    }else if(g<.62){
      hull??=worldShape(q.x,q.z,cos(q.a),sin(q.a),q.spec?.half,q.spec?.halfL,!spec.square);
      wheels??=spec===boxVan?[]:tyres(q,turn);
      g=polygonGap(hull,b.outline);
      for(const poly of wheels)g=min(g,polygonGap(poly,b.outline));
    }
    if(g<d){d=g;obj=b}
  }
  if(q.trailer){
    const back=clearance(q.trailer,0,obstacles);
    if(back.d<d)return {...back,trailer:true};
  }
  return {d,obj};
}
function contact(q,turn,obstacle){
  const b=obstacle.outline,shape=worldShape(q.x,q.z,cos(q.a),sin(q.a),q.spec?.half,q.spec?.halfL,!q.spec?.square);
  let distance=Infinity,point=null;
  function closest(a,b){
    for(const p of a)for(let i=0,j=b.length-1;i<b.length;j=i++){
      const [x,z]=b[j],dx=b[i][0]-x,dz=b[i][1]-z;
      const t=clip(((p[0]-x)*dx+(p[1]-z)*dz)/(dx*dx+dz*dz));
      const d=hypot(p[0]-x-t*dx,p[1]-z-t*dz);
      if(d<distance){distance=d;point=[p[0],p[1]]}
    }
  }
  closest(shape,b);closest(b,shape);
  for(const poly of tyres(q,turn)){closest(poly,b);closest(b,poly)}
  return point;
}
function dockFit(q,turn,bay){
  const t=q.trailer;
  let left=Infinity,right=Infinity,front=Infinity,rear=Infinity;
  function include(x,z){
    const dx=x-bay.x,dz=z-bay.z,w=bay.half-LINE_WIDTH/2,l=bay.halfL-LINE_WIDTH/2;
    left=min(left,w+dx);right=min(right,w-dx);front=min(front,l+dz);rear=min(rear,l-dz);
  }
  for(const body of [q,t])for(const s of [-1,1])for(const d of [-1,1])
    include(...at(body,s*body.spec.half,d*body.spec.halfL));
  for(const poly of tyres(q,turn))for(const v of poly)include(...v);
  const edgeX=min(left,right),edgeZ=min(front,rear);
  const angle=max(abs(wrap(q.a)),abs(wrap(t.a))),fold=abs(wrap(q.a-t.a));
  const inside=edgeX>=0&&edgeZ>=0&&angle<=6*RAD&&fold<=6*RAD;
  return {dx:abs(left-right)/2,dz:abs(front-rear)/2,angle,fold,wrong:angle>PI/2,
    left,right,front,rear,edgeX,edgeZ,over:max(0,-edgeX,-edgeZ),inside,parked:inside};
}
export function inspect(q,turn,bay){
  if(q.trailer)return dockFit(q,turn,bay);
  const x=q.x-bay.x,z=q.z-bay.z,cs=cos(bay.a),sn=sin(bay.a);
  const u=x*cs+z*sn,v=z*cs-x*sn,da=wrap(q.a-bay.a);
  const heading=abs(da),wrong=heading>PI/2,angle=wrong?PI-heading:heading;
  const c=cos(da),s=sin(da),w=bay.half-LINE_WIDTH/2,l=bay.halfL-LINE_WIDTH/2;
  // Project the collision outline, including the steered front tyres, onto
  // both stall axes. The empty corners of a bounding box cannot touch paint.
  let left=Infinity,right=Infinity,front=Infinity,rear=Infinity;
  function include(px,pz){
    left=min(left,w+px);right=min(right,w-px);
    front=min(front,l+pz);rear=min(rear,l-pz);
  }
  const spec=q.spec||CAR;
  if(spec.square){
    for(const i of [-1,1])for(const j of [-1,1])include(u+i*spec.half*c-j*spec.halfL*s,v+i*spec.half*s+j*spec.halfL*c);
  }else for(const [x,z] of coachOutline){
    const px=x*spec.sx,pz=z*spec.sz;
    include(u+px*c-pz*s,v+px*s+pz*c);
  }
  for(const poly of tyres(q,turn))for(const [px,pz] of poly){
    include((px-bay.x)*cs+(pz-bay.z)*sn,(pz-bay.z)*cs-(px-bay.x)*sn);
  }
  if(wrong){[left,right]=[right,left];[front,rear]=[rear,front]}
  // A bumper flush with the inner edge can be a few ulps outside
  // after a rotated projection. Never grade it as a 0 cm overlap.
  const edgeX=min(left,right),edgeZ=min(front,rear);
  const over=min(edgeX,edgeZ)<-1e-9?-min(edgeX,edgeZ):0;
  return {dx:abs(u),dz:abs(v),angle,wrong,left,right,front,rear,edgeX,edgeZ,over,
    parked:over*METRES<=(bay.maxOver??.24)+1e-9&&angle<=(bay.maxAngle??8)*RAD,inside:!over&&angle<=(bay.maxAngle??8)*RAD};
}
function actor(spec,random){
  if(spec.cycle)spec=driver(spec,random);
  if(spec.footway){
    const dir=Math.sign(spec.toX);
    spec={...spec,x:spec.x?spec.x+Math.sign(spec.x)*random()*3:random()*11-5.5,toX:26*dir,a:dir*PI/2};
  }
  // A person's footprint follows the feet. Turning the head or shoulders
  // in a tight space must not wedge two neighbours together.
  const b=box(spec.x,spec.z,spec.width||.46,spec.length||.46,spec.type||spec.role&&!['foot','runner'].includes(spec.role)?spec.a:0,spec.type?'car':spec.role==='cargo'||spec.role==='scooter'?spec.role:'person');
  const o={...spec,b,sx:spec.x,sz:spec.z,distance:hypot(spec.toX-spec.x,spec.toZ-spec.z),
    path:0,walking:false,retreat:false,nextBeep:1.25,startYaw:spec.a};
  if(o.role){
    // Cross the aisle on a predictable heading. Acceleration, approach
    // distance and response to a horn differ for riders and pedestrians.
    o.variant=o.role==='runner'?4:Math.floor(random()*7);
    o.speed*=.93+.14*random();o.pace=0;o.yieldUntil=0;b.role=o.role;
  }
  // Roll once per encounter. The same person never changes their mind
  // just because the display refreshes more often.
  if(o.wait||o.push){
    const roll=random();
    o.response=o.wait?(roll<.82?'step':'phone'):roll<.38?'back':roll<.69?'stop':'push';
    o.notice=(o.wait?2.75:2.9)+random()*1.36;
    o.reaction=(o.wait?.09:.24)+random()*(o.wait?.14:.22);
  }
  if(o.type){
    o.roll=o.steering=0;
    if(!o.cycle)o.pace=0;
    const chassis=vehicle(o.type);
    o.wheelbase=chassis.base;o.wheelRadius=.345*chassis.wheelScale;o.arm=chassis.arm;
  }
  if(o.type&&!o.cycle&&!o.rival){
    o.speed*=.924+random()*.152;
    o.delay*=.78+random()*.44;
    o.nextBeep=1+random()*1.04;
  }
  if(!o.type&&!o.role){
    o.variant=Math.floor(random()*7);
    o.stride=1.04+random()*.59;
    o.speed*=o.roam?.77+random()*.5:.943+random()*.171;
    if(!o.wait)o.delay*=.93+random()*.14;
  }
  if(!o.type){
    o.onFoot=!o.role||o.role==='foot'||o.role==='runner';
    o.steps=0;
    if(o.onFoot){
      o.goal={x:o.toX,z:o.toZ};o.waypoints=[o.goal];o.pause=o.blockedFor=0;
      // Derive individual gait and attention without disturbing seeded traffic.
      const style=abs(sin(31.33*o.x+17.54*o.z+o.variant));
      o.phase=style;o.lag=.36+.39*style;o.scan=style*.09;o.risk=0;
      if(o.role)o.stride=o.speed;
    }
    if(!o.wait&&!o.local&&o.delay<=.3){
      o.delay=0;o.walking=true;
      if(o.role)o.pace=o.speed;
    }
  }
  b.type=o.type;
  b.outline=worldShape(b.x,b.z,b.c,b.s,b.hw,b.hl,!!o.type);
  return o;
}
function giveWay(o,now,automatic){
  if(o.wait){
    o.wait=false;
    o.delay=now+(automatic?o.reaction:.28+o.reaction*.39);
    if(automatic)o.speed=max(o.speed,1.79);
  }
  if(o.push){
    o.retreat=true;
    o.delay=automatic?now+o.reaction:now;
  }
}
function react(g,o){
  if(o.retreat||o.yielding||!(o.wait||o.push)||o.response==='phone'||o.response==='push')return;
  const q=g.car;
  const closing=((o.x-q.x)*sin(q.a)-(o.z-q.z)*cos(q.a))*g.speed;
  if(closing<=.08||gap(q,o.b)>o.notice)return;
  if(o.response==='stop')o.yielding=true;
  else giveWay(o,g.seconds,true);
}
// Only the first blocked driver escalates. A queue waiting for another
// car, a crossing pedestrian, or its scheduled departure has no grievance.
function complain(g,who,loud){
  const lines=loud?[say('你倒是挪啊！','Move it!'),say('驾照抽奖送的？','Did you win your license in a raffle?'),say('停个车要过年啊？','Any time this year!'),say('这条道你家开的？','Save some road for us!')]:
    [say('借过一下！','Can I squeeze by?'),say('师傅，后面排队呢！','There’s a line back here!'),say('往边上让让吧！','Give us a little room!'),say('等你半天啦！','Still waiting!')];
  g.complaint={who,text:lines[Math.floor(g.random()*lines.length)],end:g.seconds+2.35};
}
function impatient(g,o,dt){
  if(g.seconds===0||o.retreat||o.rival)return;
  if(!o.temper){
    const roll=g.random();
    o.temper=roll<.28?'hot':roll<.71?'brisk':'calm';
    o.patience=o.push?1+g.random()*.48:(o.temper==='hot'?1.65:o.temper==='brisk'?3:5)+g.random()*1.3;
  }
  if(g.seconds-o.lastBlocked>.45||!o.lastBlocked){o.delayHorn=o.patience;o.held=0}
  o.lastBlocked=g.seconds;o.held+=dt;
  if(o.held<o.delayHorn||g.seconds-g.beepTime<.64||g.outside)return;
  const hot=o.temper==='hot';
  if(hot&&o.held>6.2&&g.seconds>=g.doorTime&&abs(g.speed)<.18&&abs(o.pace)<.05){
    g.doorTime=g.seconds+2;
    const [x,z]=at(o,-o.b.hw-.44,-.43);
    const [tx,tz]=at(o,-o.b.hw-.73,-1.48);
    // Check the entire strip beside the door, not just the end point.
    const strip=box((x+tx)/2,(z+tz)/2,.98,1.8,o.a);
    if(gap(g.car,strip)>.33&&!g.obstacles.some(b=>b!==o.b&&gap({x:strip.x,z:strip.z,a:o.a},b,strip.hw,strip.hl)<.12)){
      const p=actor({x,z,toX:tx,toZ:tz,a:o.a,speed:1.34,delay:0},g.random);
      p.variant=1;p.driver=o;p.phase='out';p.age=0;
      g.traffic.push(p);g.obstacles.push(p.b);g.outside=p;g.doorTime=g.seconds+21;
      return;
    }
  }
  g.beeper=o.type;g.beepCount++;g.beepTime=g.seconds;
  if(o.held<o.patience+.1||hot&&g.seconds>=(g.complaint?.end??0)+1)complain(g,o,hot);
  o.delayHorn=o.held+(hot?.92:o.temper==='brisk'?2.8:5.3)+g.random()*(hot?.53:1.95);
}
// The driver has a normal pedestrian collision footprint while outside.
// The car remains stopped until the driver gets back to the door.
function gesture(g,p,dt){
  const o=p.driver;
  p.age+=dt;p.walking=false;
  if(p.phase!=='back'&&(gap(g.car,o.b)>4.5||o.retreat||p.age>3.35)){
    p.phase='back';p.gesture=null;
  }
  if(p.phase==='point'){
    p.a=Math.atan2(g.car.x-p.x,p.z-g.car.z);
    p.gesture=12+Math.floor(p.age*14)%12;
    return;
  }
  const returning=p.phase==='back',dx=(returning?p.sx:p.toX)-p.x,dz=(returning?p.sz:p.toZ)-p.z;
  const dist=hypot(dx,dz);
  if(dist<.012){
    if(!returning){p.phase='point';p.age=0;complain(g,p,true);return}
    g.traffic.splice(g.traffic.indexOf(p),1);g.obstacles.splice(g.obstacles.indexOf(p.b),1);
    g.outside=null;g.complaint=null;
    o.held=0;o.delayHorn=o.patience;
    if(!o.retreat&&gap(g.car,o.b)<4.5){g.beeper=o.type;g.beepCount++;g.beepTime=g.seconds}
    return;
  }
  const turn=wrap(Math.atan2(dx,-dz)-p.a);
  p.a=wrap(p.a+clip(turn,-dt*7,dt*7));
  const step=min(dist,dt*1.3*max(0,cos(turn))),x=p.x+dx*step/dist,z=p.z+dz*step/dist;
  const probe={x,z,a:0};
  if(gap(g.car,{...p.b,x,z})<.08||g.obstacles.some(b=>b!==p.b&&gap(probe,b,.23,.23)<.045))return;
  p.x=p.b.x=x;p.z=p.b.z=z;p.path+=step;p.walking=step>0;
  p.b.outline=worldShape(x,z,1,0,.23,.23,false);
}
function moveTraffic(g,dt,idle=false){
  let moved=false;
  const c=abs(cos(g.car.a)),s=abs(sin(g.car.a));
  const halfX=c*g.spec.half+s*g.spec.halfL,halfZ=s*g.spec.half+c*g.spec.halfL;
  const clearanceToPlayer=b=>g.car.trailer?min(gap(g.car,b),gap(g.car.trailer,b)):gap(g.car,b);
  if(g.route.lane&&g.contest?.arrival===null){
    // Rivals are entering from the side streets. They reach the final aisle
    // when the player is one bend away, or earlier if the player lingers.
    if(g.car.z>=-19||g.seconds>=g.limit*.61)g.contest.arrival=g.seconds;
  }
  if(g.outside){gesture(g,g.outside,dt);moved=true}
  for(const o of g.traffic){
    if(o.driver)continue;
    o.walking=false;
    if(g.outside?.driver===o){moved=true;continue}
    if(o.local&&(g.contest.arrival===null||g.seconds<g.contest.arrival+o.delay+(o.rival?3.4:0)))continue;
    if(!idle&&o.response)react(g,o);
    const clock=o.role||o.onFoot&&!o.response?g.ambient:g.seconds;
    if(o.wait||o.yielding||clock<o.delay||idle&&o.type&&!o.cycle||idle&&o.response&&!o.roam)continue;
    const {b}=o;
    if(o.response==='push'&&!o.retreat&&gap(g.car,b)<4.5&&o.path===o.distance)impatient(g,o,dt);
    if(o.feint&&!o.retreat&&o.path===o.distance){
      o.retreat=true;o.pace=0;o.delay=g.seconds+.58;continue;
    }
    const goal=o.retreat?0:o.distance;
    if(o.type&&goal===o.path&&!o.cycle&&!o.rival)continue;
    let path,x,z,yaw,stream;
    if(o.role&&!o.patrol&&(o.path>=o.distance||!o.path&&o.blockers.some(p=>p.path<p.distance)))continue;
    if(o.role&&!o.onFoot){
      const pace=o.role==='chair'?1.25:o.role==='runner'?4.8:2.85;
      const stop=clearanceToPlayer(b)<.48+o.pace*.16&&
        clearanceToPlayer({...b,x:o.x+b.s*.35,z:o.z-b.c*.35})<clearanceToPlayer(b);
      const target=stop||g.seconds<o.yieldUntil?0:min(o.speed,Math.sqrt(2*pace*(o.distance-o.path)));
      o.pace=stepTo(o.pace,target,dt*(o.pace>target?pace*2:pace));
      if(o.pace<=0)continue;
      path=min(o.distance,o.path+dt*o.pace);
      x=mix(o.sx,o.toX,path/o.distance);z=mix(o.sz,o.toZ,path/o.distance);yaw=o.startYaw;
    }else if(o.footway){
      const stride=dt*o.speed;
      x=o.x+Math.sign(o.toX)*stride;z=o.z;yaw=o.a;path=o.path+stride;
      if(abs(x)>26){x-=Math.sign(x)*52;o.speed=(o.runs?2.41:1)+g.random()*.69}
    }else if(!o.type){
      if(o.pause>0){o.pause-=dt;continue}
      if(!o.waypoints.length){
        if(o.patrol){
          if(hypot(o.goal.x-o.x,o.goal.z-o.z)<.17){
            o.returning=!o.returning;
            o.goal=o.returning?{x:o.sx,z:o.sz}:{x:o.toX,z:o.toZ};
            o.pause=.43+o.phase*.84;
          }
          o.waypoints=[o.goal];
        }else if(o.role)o.waypoints=[o.goal];
        else planWalk(g,o,false);
      }
      if(o.pause>0||!o.waypoints.length)continue;
      watchRoad(g,o,dt);
      if(!o.waypoints.length)continue;
      const next=o.waypoints[0],dx=next.x-o.x,dz=next.z-o.z,d=hypot(dx,dz);
      if(d<.012){
        o.waypoints.shift();
        if(o.role&&next===o.goal&&!o.patrol){o.path=o.distance;o.pace=0}
        continue;
      }
      const angle=Math.atan2(dx,-dz),turn=wrap(angle-o.a);
      const accel=o.role==='runner'?4.8:2.85;
      if(o.role){
        const pace=g.seconds<o.yieldUntil?0:min(o.speed,Math.sqrt(2*accel*d));
        o.pace=stepTo(o.pace,pace,dt*(o.pace>pace?accel*2:accel));
      }
      const step=min(d,dt*(o.pace??o.speed)*max(.045,cos(turn)));
      if(step<=0)continue;
      x=o.x+step*dx/d;z=o.z+step*dz/d;
      path=o.role&&!o.patrol?min(o.distance-.00001,o.path+step):o.path+step;
      yaw=wrap(o.a+clip(turn,-dt*5,dt*5));
    }else if(o.rival){
      stream=pursue(g,o,dt);
      if(!stream)continue;
      ({path,x,z,yaw}=stream);
    }else if(o.cycle){
      stream=pass(g,o,dt,halfX,halfZ);
      ({path,x,z,yaw}=stream);
      if(stream.pace===0){
        o.pace=0;o.steering=stream.steer;
        if(o.holdLine&&gap(g.car,b)<4.1)impatient(g,o,dt);
        continue;
      }
    }else{
      // Acceleration, braking and a full stop before a retreat.
      const target=Math.sign(goal-o.path)*min(o.speed,Math.sqrt(5.8*abs(goal-o.path)));
      o.slowing=abs(o.pace)>abs(target)||target*o.pace<0;
      o.pace=stepTo(o.pace,target,dt*(o.slowing?3.26:2.74));
      path=clip(o.path+o.pace*dt,0,o.distance);
      const t=path/o.distance;
      const turning=o.type&&o.sx!==o.toX&&o.sz!==o.toZ;
      x=mix(o.sx,o.toX,turning?t*t*(3-2*t):t);z=mix(o.sz,o.toZ,t);
      yaw=turning?-Math.atan2((o.toX-o.sx)*6*t*(1-t),o.toZ-o.sz):o.startYaw;
      if(turning){
        // The spline locates the rear axle when backing into an adjacent stall.
        // Reconstruct the body centre so the front swings out naturally.
        const arm=o.arm;
        x+=arm*sin(yaw);z+=arm*(1-cos(yaw));
      }
    }
    // Leave a margin for a stopped driver. Cars also yield to crossing people.
    const facing=o.type||o.role&&!o.onFoot?yaw:0;
    const next={...b,x,z,c:cos(facing),s:sin(facing)};
    const margin=clearanceToPlayer(next);
    if(margin<(o.type?.17:o.onFoot?.136:.065)&&margin<clearanceToPlayer(b)){
      if(o.onFoot)o.blockedFor+=dt;
      if(o.type||o.role)o.pace=0;
      if(o.cycle)o.closeWait+=dt;
      if(o.type)impatient(g,o,dt);
      continue;
    }
    const probe={x,z,a:facing};
    if(g.obstacles.some(p=>{
      if(p===b||(o.cycle||o.footway)&&p.kind==='wall'||abs(x-p.x)>p.hw+p.hl+b.hw+b.hl+.4||abs(z-p.z)>p.hw+p.hl+b.hw+b.hl+.4)return false;
      const d=gap(probe,p,b.hw,b.hl);
      if(o.type)return d<(o.cycle?.078:.015);
      return d<(p.kind==='person'?.155:o.onFoot?.084:.042)&&d<gap({x:o.x,z:o.z,a:facing},p,b.hw,b.hl)-1e-9;
    })){
      if(o.onFoot)o.blockedFor+=dt;
      if(o.type||o.role)o.pace=0;
      continue;
    }
    if(stream){
      if(o.cycle)o.closeWait=0;
      o.slowing=abs(stream.pace)<abs(o.pace)-.001;
      o.pace=stream.pace;
      if(stream.lap)o.speed=o.cruise*(.83+g.random()*.34);
    }
    if(!o.type){o.blockedFor=0;o.steps+=o.footway?dt*o.speed:hypot(x-o.x,z-o.z)}
    if(o.type){
      const da=wrap(yaw-o.a),mid=o.a+da*.5;
      const ds=stream?(o.rival?path-o.path:stream.pace*dt):(x-o.x)*sin(mid)-(z-o.z)*cos(mid);
      o.reversing=ds<0;
      o.roll=wrap(o.roll-ds/o.wheelRadius);
      const angle=stream?.steer??(abs(ds)>1e-7?Math.atan(o.wheelbase*da/ds):0);
      o.steering=o.cycle?angle:stepTo(o.steering,clip(angle,-.61,.61),dt*2.45);
    }
    o.a=yaw;b.c=next.c;b.s=next.s;o.path=path;o.x=b.x=x;o.z=b.z=z;o.walking=moved=true;
    b.outline=worldShape(x,z,b.c,b.s,b.hw,b.hl,!!o.type);
  }
  if(moved){g.near=g.clear(g.car,g.steer);g.revision++}
}
const stopInput={drive:0,steer:0,brake:false};
export class Drive {
  constructor(index=0,random=Math.random,id){this.random=random;this.spec=vehicle(id);this.reset(index)}
  reset(index=this.index,id=this.spec.id){
    this.aided=false;
    this.spec=PLAYABLE[index].spec||vehicle(id);
    const route=parkingSpace(PLAYABLE[index],this.spec);
    this.foldStop=false;this.ball=route.ball?looseBall(route.ball):null;
    this.route=route.race?{...route}:route;
    this.traffic=route.actors.map(o=>actor(o,this.random));
    rightOfWay(this.traffic);this.contest=this.route.race?newContest(this):null;
    this.outside=this.complaint=null;this.doorTime=0;
    this.touchStop=0;this.hint=0;this.revision=0;this.beepCount=0;this.beepTime=-10;this.honkTime=-10;
    if(!lots.has(route))lots.set(route,layout(route));
    this.obstacles=lots.get(route).concat(this.traffic.map(o=>o.b));this.limit=this.route.limit;
    this.damage=0;this.strikes=0;this.loss=0;this.flash=0;this.blocked=null;this.entered=false;
    this.index=index; this.pose=startPose(index,this.spec);this.contact=null;
    this.seconds=this.ambient=0; this.speed=0; this.steer=0; this.gear=0; this.travel=0;this.distance=this.driverDistance=0;this.trailerTravel=0;
    this.shifts=0; this.hold=0; this.state='ready'; this.hit=null; this.brake=false;this.cancelled=false;
    this.refresh();
  }
  clear(q,turn){return clearance(q,turn,this.obstacles)}
  refresh(){
    this.car=centre(this.pose,this.spec); this.near=this.clear(this.car,this.steer); this.fit=inspect(this.car,this.steer,this.route.bay);
  }
  // One closest point drives both the distance readout and bumper light.
  // A new clearance object invalidates the cache, including on wheel turn.
  get sensor(){
    if(this.near===this.reading?.near)return this.reading;
    const {trailer,obj,d}=this.near;
    if(!obj||d>(this.aided?1.55:.8))return null;
    const q=trailer?this.car.trailer:this.car;
    const [px,pz]=contact(q,trailer?0:this.steer,obj);
    const dx=px-q.x,dz=pz-q.z,c=cos(q.a),s=sin(q.a);
    const x=dx*c+dz*s,z=dz*c-dx*s;
    const {half,halfL}=q.spec;
    const side=abs(x)/half>abs(z)/halfL;
    const offset=side?clip(z,-halfL+.38,halfL-.38):clip(x,-half+.38,half-.38);
    const edge=side?Math.sign(x)*(half+.066):Math.sign(z)*(halfL+.066);
    const line=t=>side?at(q,edge,offset+t):at(q,offset+t,edge);
    return this.reading={near:this.near,side,edge,from:line(-.362),to:line(.362)};
  }
  get ended(){return this.state==='short'||this.state==='lost'||this.state==='won'||this.state==='impact'||this.state==='expired'||this.state==='pedestrian'}
  locate(){
    if(this.ended)return;
    if(this.contest&&this.hint>0){selectBay(this,true);this.refresh()}
    this.hint=3.2;
  }
  honk(){
    if(this.ended||this.seconds-this.honkTime<.4)return false;
    this.honkTime=this.seconds;
    if(this.contest)signal(this);
    if(this.state==='ready')this.state='driving';
    for(const o of this.traffic){
      if(gap(this.car,o.b)>6)continue;
      if(o.role&&o.role!=='chair'&&o.path<o.distance*.35)o.yieldUntil=this.seconds+1.5;
      if(o.wait||o.push&&!o.retreat){o.yielding=false;giveWay(o,this.seconds,false)}
    }
    return true;
  }
  get deductions(){
    const {dx,dz,angle,wrong}=this.fit;
    const extra=this.route.freeShifts!==undefined?max(0,this.shifts-this.route.freeShifts):max(0,this.shifts-Number(!!this.route.extraTurn)-Number(!!this.route.approach)-Number(!!this.route.pocket)-Number(!!this.route.approachMetres)-(this.route.uturn?3:Number(!!this.route.setup||this.route.goal==='侧方')));
    const items=[[say('碰擦','Scrapes & hits'),this.damage]];
    if(this.ball?.hitAt!=null)items.push([say('撞到篮球','Hit the ball'),5]);
    if(this.state==='won'||this.state==='short'){
      const {over,edgeX,edgeZ}=this.fit;
      if(over>0){
        const cm=centimetres(over);
        const two=edgeX<0&&edgeZ<0;
        items.push([say((two?'两边':'')+(this.route.paint?'压线':'越界')+' '+cm+' cm',(two?say('','Both sides'):say('','Over edge'))+' · '+cm+' cm'),4+Math.round(145*over*METRES)+(two?6:0)]);
      }
      // The tyre stop is itself a valid longitudinal parking reference.
      const depthLoss=this.blocked?.low?0:Math.round(18*dz);
      items.push([say('车头反向','Wrong way'),wrong?40:0],[say('横向偏移','Off center'),Math.round(32*dx)],[say('前后偏移','Too far in or out'),depthLoss],
        [say('车身偏斜','At an angle'),Math.round(1.45*angle/RAD)],[say('多次换挡','Extra shifts'),Math.round(2.4*extra)],
        [say('耗时','Time penalty'),Math.round(.42*max(0,this.seconds-max(10,this.limit*(this.route.course?.53:.21))))]);
    }else items.push([this.state==='lost'?say('车位被抢','Spot taken'):this.state==='pedestrian'?say('未避让行人','Hit a pedestrian'):this.state==='impact'?say('损伤超限','Too much damage'):say('超时','Time’s up'),100]);
    let remaining=100;
    return items.map(([name,cost])=>{
      const loss=min(remaining,cost);remaining-=loss;return [name,loss];
    }).filter(([,n])=>n);
  }
  get viewBonus(){
    if(this.state!=='won'||!this.distance||this.route.yard)return 0;
    const share=this.driverDistance/this.distance;
    return share>=.9?3:share>=.6?2:share>=.3?1:0;
  }
  get points(){
    if(this.state!=='won'&&this.state!=='short')return 0;
    return this.deductions.reduce((score,[,loss])=>score-loss,100);
  }
  interrupt(){
    if(this.state==='driving'&&this.speed)this.cancelled=true;
    this.speed=0;this.steer=0;this.brake=true;this.hold=0;this.refresh();
  }
  update(duration,input=stopInput){
    if(this.ended) return;
    const spec=this.spec;
    this.hint=max(0,this.hint-duration);
    if(input.drive||input.brake)this.cancelled=false;
    if(this.contest&&this.state==='ready')this.state='driving';
    if(this.state==='ready'&&(input.brake||input.drive))this.state='driving';
    // Never leap over an obstacle after a delayed compositor frame.
    for(let left=duration;left>1e-7&&!this.ended;left-=1/120){
      const dt=min(left,1/120);
      const target=clip(input.steer||0,-1,1)*(this.route.turnLock||spec.maxSteer);
      const turn=stepTo(this.steer,target,dt*(input.direct?6:target===0?1.65:1.16));
      if(turn!==this.steer){
        const near=this.clear(this.car,turn);
        if(near.d>0){this.steer=turn;this.near=near;this.fit=inspect(this.car,turn,this.route.bay)}
      }
      this.ambient+=dt;
      if(this.state==='ready'){moveTraffic(this,dt,true);continue}
      this.seconds+=dt;
      this.touchStop=max(0,this.touchStop-dt);this.flash=max(0,this.flash-dt);
      if(!this.flash)this.contact=null;
      if(this.seconds>=this.limit){this.state='expired';this.speed=0;this.seconds=this.limit;break}
      if(this.traffic.length)moveTraffic(this,dt);
      if(this.ball)rollBall(this,dt);
      if(this.contest){
        if(this.ended)break;
        const before=this.route.bay;
        selectBay(this);
        if(before!==this.route.bay)this.refresh();
      }
      const dir=Math.sign(input.drive||0),opposite=dir*this.speed<0;
      if(dir&&!opposite&&!input.brake&&dir!==this.gear){
        if(this.gear)this.shifts++;
        this.gear=dir;
      }
      this.brake=!!input.brake||opposite||!dir;
      // The long approaches have a rolling acceleration range. The last few
      // metres blend back to the same precise parking control as a daily stage.
      const approach=this.contest&&dir>0?clip((-this.car.z-1.7)/13):0;
      // In tight aisles, feed in less torque at high lock. A short press
      // moves a few centimetres. Straightening restores normal approach speed.
      const crawl=this.route.course?.8-.38*clip((abs(this.steer)/spec.maxSteer-.32)/.28):1;
      const top=crawl*(dir<0?spec.reverse:spec.forward*(1+2.92*approach));
      const goal=this.brake?0:input.drive*top;
      const accel=input.brake?6.7*spec.braking:opposite?4.15*spec.braking:!dir?3.1*spec.braking:abs(goal)<abs(this.speed)?2.2:spec.accel*crawl;
      const slow=this.contest&&this.speed>goal&&this.speed>spec.forward?Math.max(accel,4.1*spec.braking):accel;
      const newV=stepTo(this.speed,goal,slow*dt), ds=(this.speed+newV)*dt*.5;
      this.speed=newV;
      if(ds!==0){
        const dest=arc(this.pose,ds,this.steer,spec);
        if(spec===tractor){
          this.foldStop=abs(wrap(dest.a-dest.trailer))>foldLimit;
          if(this.foldStop){this.speed=0;this.brake=true;continue}
        }
        const nearest=this.clear(centre(dest,this.spec),this.steer);
        if(nearest.d<=0){
          // Bracket first contact to <0.1 mm. Keep the last separated pose.
          let lo=0,hi=1;
          for(let i=0;i<9;i++){
            const m=(lo+hi)*.5;
            if(this.clear(centre(arc(this.pose,ds*m,this.steer,spec),spec),this.steer).d>0)lo=m;else hi=m;
          }
          this.distance+=abs(ds*lo);if(input.driver)this.driverDistance+=abs(ds*lo);
          if(spec===tractor)this.trailerTravel+=ds*lo*cos(this.fit.fold);
          this.pose=arc(this.pose,ds*lo,this.steer,spec); this.travel+=ds*lo;
          const impact=abs(this.speed);
          this.speed=0;this.brake=true;this.hold=0;this.refresh();
          if(nearest.obj.low){
            this.blocked=nearest.obj;
            this.touchStop=.85;
            continue;
          }
          if(this.blocked!==nearest.obj){
            this.hit=this.blocked=nearest.obj;
            this.heavy=impact>=1.08;
            if(this.hit.kind==='person'){
              this.loss=0;this.state='pedestrian';this.strikes++;break;
            }
            this.loss=(this.heavy?18:6)*(this.hit.type==='coupe'?2:1);
            this.damage+=this.loss;this.strikes++;this.flash=1.26;
            this.contact=nearest.trailer?contact(this.car.trailer,0,this.hit):contact(this.car,this.steer,this.hit);
            if(this.damage>=60)this.state='impact';
          }
          continue;
        }
        this.distance+=abs(ds);if(input.driver)this.driverDistance+=abs(ds);
        if(spec===tractor)this.trailerTravel+=ds*cos(this.fit.fold);
        this.pose=dest;this.travel+=ds;
        if(this.blocked&&(nearest.d>.055||nearest.obj!==this.blocked&&
          clearance(centre(dest,this.spec),this.steer,[this.blocked]).d>.055))this.blocked=null;
        this.car=centre(this.pose,this.spec);this.near=nearest;this.fit=inspect(this.car,this.steer,this.route.bay);
      }
      // Remember the approach through the mouth even when a parallel park
      // ends with a short correction in the opposite gear.
      if(this.fit.edgeX<-.52||this.fit.edgeZ<-.66||this.fit.angle>24*RAD)this.entered=false;
      else if(this.route.yard){
        if(this.fit.wrong)this.entered=false;
        else if(ds*this.route.dir>0&&this.fit.inside)this.entered=true;
      }
      else if(this.route.headingsRequired&&this.fit.wrong)this.entered=false;
      else if(this.route.course){if(ds*this.route.dir>0)this.entered=true}
      else if(this.route.uturn){
        if(this.fit.wrong)this.entered=false;
        else if(ds<0)this.entered=true;
      }else if(ds!==0)this.entered=true;
      this.hold=!this.cancelled&&(this.contest||this.route.yard?this.fit.inside:this.fit.parked)&&this.entered&&this.speed===0&&(!dir||input.brake)?this.hold+dt:0;
      // When a tyre or bumper rests on a stripe, allow one more correction.
      if(this.hold>=(this.fit.inside?SETTLE:EDGE_HOLD)){
        this.state='won';
        if(this.points<PASS_SCORE)this.state='short';
      }
    }
  }
}

