// Metres in a right-handed space. The pose is the rear axle centre.
// Heading zero points towards -Z; a right turn has positive front-wheel angle.
export const PI=Math.PI, TAU=PI*2, RAD=PI/180, {sin,cos,tan,abs,min,max,hypot}=Math;
export const clip=(x,a=0,b=1)=>max(a,min(x,b));
export const mix=(a,b,t)=>a+(b-a)*t;
export const wrap=a=>Math.atan2(sin(a),cos(a));
export const stepTo=(a,b,d)=>a+clip(b-a,-d,d);
export const rnd=(seed=1331)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
export const CAR={half:0.943,halfL:2.201,arm:1.292,base:2.64,maxSteer:32*RAD};
export const BAY={x:0,z:2.28,half:1.59,halfL:2.90};
export const LIMIT=60, SETTLE=.6;
export const ROUTES=[
  {name:'东侧',angle:48,entry:1.09},
  {name:'西侧',angle:-57,entry:.94},
  {name:'横停',angle:77,entry:1.15,setup:1.17},
];
export const LOT={x:11.5,rear:5.82,front:-12.85};
export const parked=[
  [-3.21,2.54, .008, 0x456785,0], [3.18,2.52,-.016,0xbfc6cd,1],
  [-9.50,2.52, .03,0x688089,1],[6.36,2.53, .007,0x4a555b,0],
  [-6.23,-9.88,PI+.03,0x9e493f,0], [-3.15,-9.91,PI-.018,0xbac5cb,1],
  [3.20,-9.94,PI+.005,0x4a5b63,1], [9.33,-9.84,PI+.02,0x6f788b,0],
];
export const posts=[[-8.01,-7.27],[0,-7.27],[8.01,-7.27],[-10.75,-.53],[10.75,-.53]];
export const cones=[[-4.96,-.13],[4.96,-.13],[-5.57,.36],[5.57,.36],[-.86,-7.36],[.86,-7.36]];
export const planters=[[-10.85,-4.1],[10.85,-4.1]];
export const box=(x,z,w,h,a=0,kind='wall')=>({x,z,hw:w*.5,hl:h*.5,c:cos(a),s:sin(a),kind});
export const obstacles=[
  box(0,LOT.rear+.24,25,.48),box(0,LOT.front-.24,25,.48),
  ...[-1,1].map(d=>box(d*(LOT.x+.23),-3.55,.46,20)),
  ...parked.map(([x,z,a])=>box(x,z,1.916,4.404,a,'car')),
  ...posts.map(([x,z])=>box(x,z,.586,.74,0,'post')),
  ...cones.map(([x,z])=>box(x,z,.40,.40,0,'cone')),
  ...planters.map(([x,z])=>box(x,z,1.25,3.9,0,'curb')),
  ...Array.from({length:7},(_,i)=>[-1,1].map(s=>box((i-3)*3.18+s*.71,5.69,.787,.212,0,'curb'))).flat()
];
export function centre(p){
  return {x:p.x+sin(p.a)*CAR.arm,z:p.z-cos(p.a)*CAR.arm,a:p.a};
}
export function at(q,x,z){
  return [q.x+x*cos(q.a)-z*sin(q.a),q.z+x*sin(q.a)+z*cos(q.a)];
}
// Constant curvature over the rear axle's signed arclength. The sinc form
// approaches a straight line continuously, including around centre steering.
export function arc(p,ds,steer){
  const h=ds*tan(steer)*.5/CAR.base, d=ds*(abs(h)<1e-5?1-h*h/6:sin(h)/h);
  return {x:p.x+d*sin(p.a+h),z:p.z-d*cos(p.a+h),a:wrap(p.a+2*h)};
}
export function startPose(index){
  const {angle,entry,setup=0}=ROUTES[index], a=angle*RAD, r=CAR.base/tan(CAR.maxSteer);
  return {x:Math.sign(a)*(r*(1-cos(a))+.058)-setup*sin(a),z:entry-r*sin(abs(a))+setup*cos(a),a};
}
// OBB SAT. For disjoint boxes, the largest separating gap is a conservative
// lower bound on distance, used only for the approach alarm.
export function gap(q,b,hw=CAR.half,hl=CAR.halfL){
  const x=b.x-q.x,z=b.z-q.z,c=cos(q.a),s=sin(q.a);
  const co=abs(c*b.c+s*b.s),si=abs(s*b.c-c*b.s);
  return max(
    abs(x*c+z*s)-hw-b.hw*co-b.hl*si,
    abs(z*c-x*s)-hl-b.hl*co-b.hw*si,
    abs(x*b.c+z*b.s)-b.hw-hw*co-hl*si,
    abs(z*b.c-x*b.s)-b.hl-hl*co-hw*si
  );
}
// Convex outline enclosing both render LODs. Bare rectangular collision boxes
// leave a visible air gap at opposed bumper corners; refine the close pairs.
const sideOutline=[[.705,-2.201],[.773,-2.182],[.818,-2.111],[.879,-1.98],[.923,-1.743],[.943,-.66],[.943,1.29],[.922,1.744],[.898,1.945],[.854,2.092],[.779,2.179],[.707,2.201]];
export const coachOutline=[...sideOutline,...sideOutline.slice().reverse().map(([x,z])=>[-x,z])];
function worldShape(x,z,c,s,hw=0,hl=0){
  const loop=hw?[[-hw,-hl],[hw,-hl],[hw,hl],[-hw,hl]]:coachOutline;
  return loop.map(([u,v])=>[x+u*c-v*s,z+u*s+v*c]);
}
const obstacleShapes=new Map(obstacles.map(b=>[b,worldShape(b.x,b.z,b.c,b.s,b.kind==='car'?0:b.hw,b.hl)]));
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
function tyreEnvelope(q,turn){
  const c=cos(turn),s=abs(sin(turn)), hw=.791+.129*c+.347*s;
  if(hw<=CAR.half)return null;
  return {x:q.x+1.348*sin(q.a),z:q.z-1.348*cos(q.a),a:q.a,hw,hl:.347*c+.129*s};
}
export function clearance(q,turn=0){
  let d=99, obj=null, hull=null,wheels=null;
  const tyre=tyreEnvelope(q,turn);
  for(const b of obstacles){
    const main=gap(q,b);
    let g=tyre&&main<.95?min(main,gap(tyre,b,tyre.hw,tyre.hl)):main;
    if(g<.55){
      hull??=worldShape(q.x,q.z,cos(q.a),sin(q.a));
      const other=obstacleShapes.get(b);
      g=polygonGap(hull,other);
      if(tyre){
        wheels??=worldShape(tyre.x,tyre.z,cos(q.a),sin(q.a),tyre.hw,tyre.hl);
        g=min(g,polygonGap(wheels,other));
      }
    }
    if(g<d){d=g;obj=b}
  }
  return {d,obj};
}
function contact(q,turn,obstacle){
  const b=obstacleShapes.get(obstacle),shape=worldShape(q.x,q.z,cos(q.a),sin(q.a));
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
  const tyre=tyreEnvelope(q,turn);
  if(tyre){
    const poly=worldShape(tyre.x,tyre.z,cos(q.a),sin(q.a),tyre.hw,tyre.hl);
    closest(poly,b);closest(b,poly);
  }
  return point;
}
export function inspect(q,turn=0){
  const dx=abs(q.x-BAY.x), dz=abs(q.z-BAY.z), angle=abs(wrap(q.a));
  const c=abs(cos(q.a)), s=abs(sin(q.a));
  const tyre=tyreEnvelope(q,turn);
  const edgeX=BAY.half-.042-max(dx+CAR.half*c+CAR.halfL*s,tyre?abs(tyre.x-BAY.x)+tyre.hw*c+tyre.hl*s:0);
  const edgeZ=BAY.halfL-.042-max(dz+CAR.halfL*c+CAR.half*s,tyre?abs(tyre.z-BAY.z)+tyre.hl*c+tyre.hw*s:0);
  return {dx,dz,angle,edgeX,edgeZ,inside:edgeX>=0&&edgeZ>=0&&angle<=8*RAD};
}
const stopInput={drive:0,steer:0,brake:false};
export class Drive {
  constructor(index=0){ this.reset(index) }
  reset(index=this.index){
    this.index=index; this.pose=startPose(index);this.contact=null;
    this.seconds=0; this.speed=0; this.steer=0; this.gear=0; this.travel=0;
    this.shifts=0; this.hold=0; this.state='ready'; this.hit=null; this.brake=false;this.cancelled=false;
    this.refresh();
  }
  refresh(){
    this.car=centre(this.pose); this.near=clearance(this.car,this.steer); this.fit=inspect(this.car,this.steer);
  }
  get ended(){return this.state==='won'||this.state==='impact'||this.state==='expired'}
  get points(){
    if(this.state!=='won') return 0;
    const {dx,dz,angle}=this.fit;
    const extra=max(0,this.shifts-Number(!!ROUTES[this.index].setup));
    return max(1,Math.round(100-32*dx-18*dz-1.45*angle/RAD-2.4*extra-.42*max(0,this.seconds-10)));
  }
  interrupt(){
    if(this.state==='driving'&&this.speed)this.cancelled=true;
    this.speed=0;this.steer=0;this.brake=true;this.hold=0;this.refresh();
  }
  update(duration,input=stopInput){
    if(this.ended) return;
    if(input.drive||input.brake)this.cancelled=false;
    if(this.state==='ready'&&input.drive&&!input.brake)this.state='driving';
    // Never leap over an obstacle after a delayed compositor frame.
    for(let left=duration;left>1e-7&&!this.ended;left-=1/120){
      const dt=min(left,1/120);
      const target=clip(input.steer,-1,1)*CAR.maxSteer;
      const turn=stepTo(this.steer,target,dt*(target===0?1.65:1.16));
      if(turn!==this.steer){
        const near=clearance(this.car,turn);
        if(near.d>0){this.steer=turn;this.near=near;this.fit=inspect(this.car,turn)}
      }
      if(this.state==='ready')continue;
      this.seconds+=dt;
      if(this.seconds>=LIMIT){this.state='expired';this.speed=0;this.seconds=LIMIT;break}
      const dir=Math.sign(input.drive), opposite=dir*this.speed<0;
      if(dir&&!opposite&&!input.brake&&dir!==this.gear){
        if(this.gear)this.shifts++;
        this.gear=dir;
      }
      this.brake=!!input.brake||opposite||!dir;
      const goal=this.brake?0:input.drive*(dir<0?1.50:1.86);
      const accel=input.brake?6.7:opposite?4.15:!dir?3.1:abs(goal)<abs(this.speed)?2.2:1.55;
      const newV=stepTo(this.speed,goal,accel*dt), ds=(this.speed+newV)*dt*.5;
      this.speed=newV;
      if(ds!==0){
        const dest=arc(this.pose,ds,this.steer), nearest=clearance(centre(dest),this.steer);
        if(nearest.d<=0){
          // Bracket first contact to <0.1 mm. Keep the last separated pose.
          let lo=0,hi=1;
          for(let i=0;i<9;i++){
            const m=(lo+hi)*.5;
            if(clearance(centre(arc(this.pose,ds*m,this.steer)),this.steer).d>0)lo=m;else hi=m;
          }
          this.pose=arc(this.pose,ds*lo,this.steer); this.travel+=ds*lo;
          this.hit=nearest.obj; this.state='impact'; this.speed=0;this.brake=true;
          this.refresh();this.contact=contact(this.car,this.steer,this.hit);break;
        }
        this.pose=dest;this.travel+=ds;
        this.car=centre(this.pose);this.near=nearest;this.fit=inspect(this.car,this.steer);
      }
      this.hold=!this.cancelled&&this.fit.inside&&this.speed===0&&this.gear===-1&&(!dir||input.brake)?this.hold+dt:0;
      if(this.hold>=SETTLE){this.state='won';this.hold=SETTLE}
    }
  }
}

