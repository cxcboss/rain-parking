import {ballRadius} from './ball.js';
import {vehicle} from './vehicles.js';
import {sculpt,hood,roofHeight} from './bodywork.js';
import {bodyWidth,PI,TAU,abs,sin,cos,hypot,clip,mix} from './lot.js';
export const M={MAT:0,PAINT:1,GLASS:2,CHROME:3,RUBBER:4,LIT:5,HEAD:6,REV:7,STOP:8,CITY:9,CONCRETE:10,PRISM:11,TRIM:12,WATER:13,SKY:14,BODY:15};
export const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const norm=a=>mul(a,1/(hypot(...a)||1));
export const rgb=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
const U=[0,1,0],V=[1,0,0],D=[0,0,1];
const signNormal=(n,ref)=>ref&&dot(n,ref)<0?mul(n,-1):n;
export class Mesh{
  constructor(){this.data=[];this.index=[]}
  v(p,n,c,m,u=0,v=0){
    const i=this.data.length/12;
    this.data.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m,u,v);return i;
  }
  quad(a,b,c,d,color,mat=0,ref=null,uv=[0,0,1,1]){
    const n=signNormal(norm(cross(sub(b,a),sub(d,a))),ref),col=rgb(color);
    const k=this.v(a,n,col,mat,uv[0],uv[1]);
    this.v(b,n,col,mat,uv[2],uv[1]); this.v(c,n,col,mat,uv[2],uv[3]); this.v(d,n,col,mat,uv[0],uv[3]);
    this.index.push(k,k+1,k+2,k,k+2,k+3);
  }
  // Parametric surface with shared, interpolated normals. Ref is an outward
  // direction, or a function for a curved surface crossing multiple quadrants.
  surf(nx,ny,point,col,mat,ref){
    const base=this.data.length/12, w=nx+1,pts=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)pts.push(point(i/nx,j/ny,i,j));
    const color=rgb(col);
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const k=i+j*w,p=pts[k],dx=sub(pts[i<nx?k+1:k],pts[i?k-1:k]),dy=sub(pts[j<ny?k+w:k],pts[j?k-w:k]);
      const n=signNormal(norm(cross(dx,dy)),typeof ref==='function'?ref(i/nx,j/ny,p):ref);
      this.v(p,n,color,mat,i/nx,j/ny);
      if(i&&j){const a=base+k-w-1;this.index.push(a,a+1,a+w+1,a,a+w+1,a+w)}
    }
  }
  block(x,y,z,w,h,l,col,mat=0,a=0){
    const c=cos(a),s=sin(a);
    const t=(i,j,k)=>[x+(i*w*c-k*l*s)*.5,y+j*h*.5,z+(i*w*s+k*l*c)*.5];
    for(const d of [-1,1]){
      this.quad(t(-1,-1,d),t(1,-1,d),t(1,1,d),t(-1,1,d),col,mat,[-s*d,0,c*d]);
      this.quad(t(d,-1,-1),t(d,-1,1),t(d,1,1),t(d,1,-1),col,mat,[c*d,0,s*d]);
      this.quad(t(-1,d,-1),t(1,d,-1),t(1,d,1),t(-1,d,1),col,mat,[0,d,0]);
    }
  }
  tube(from,to,r,col,mat=0,n=8,r1=r,cap=true){
    const dir=norm(sub(to,from)),x=norm(cross(dir,abs(dir[1])>.85?D:U)),y=cross(dir,x);
    const radial=t=>plus(mul(x,cos(t*TAU)),mul(y,sin(t*TAU)));
    const p=(t,b)=>plus(b?to:from,mul(radial(t),b?r1:r));
    this.surf(n,1,p,col,mat,radial);
    if(cap)for(const b of [0,1]){
      const c=rgb(col),normal=mul(dir,b?1:-1),base=this.v(b?to:from,normal,c,mat);
      for(let i=0;i<=n;i++){
        this.v(p(i/n,b),normal,c,mat);
        if(i)this.index.push(base,base+i,base+i+1)
      }
    }
  }
  join(mesh,x=0,y=0,z=0,a=0){
    const c=cos(a),s=sin(a),o=this.data.length/12,d=mesh.data;
    for(let i=0;i<d.length;i+=12){
      this.data.push(x+c*d[i]-s*d[i+2],y+d[i+1],z+s*d[i]+c*d[i+2],c*d[i+3]-s*d[i+5],d[i+4],s*d[i+3]+c*d[i+5],d[i+6],d[i+7],d[i+8],d[i+9],d[i+10],d[i+11]);
    }
    for(const i of mesh.index)this.index.push(i+o);
  }
}
const black=0x0e1720,chrome=0xc7d0d9;
export function basketball(){
  const m=new Mesh(),r=ballRadius;
  const radial=(u,v)=>[cos(v)*sin(u),sin(v),cos(v)*cos(u)];
  // Contrast panels, two raised seams and curved side channels make
  // the direction of roll visible even in the bumper cameras.
  for(let i=0;i<4;i++){
    const panel=(u,v)=>radial((i+u)*PI/2,(v-.5)*PI);
    m.surf(8,14,(u,v)=>mul(panel(u,v),r),i%2?0xf35d14:0xff9b22,M.MAT,panel);
  }
  const seam=f=>m.surf(36,1,(u,v)=>mul(f(u*TAU,(v-.5)*.073),r+.0013),
    0x341f1b,M.MAT,(u,v,p)=>p);
  seam((u,v)=>radial(u,v));
  seam((u,v)=>[sin(v),sin(u)*cos(v),cos(u)*cos(v)]);
  for(const side of [-1,1])seam((u,v)=>radial(u,side*(.67+.27*cos(2*u))+v));
  return m;
}
export function coach(paint=0x13969a){
  return player({paint});
}
export function tyre(side,hero=true,style=0){
  const m=new Mesh(), n=hero?52:20;
  const point=(x,r,t)=>[side*x,r*cos(t*TAU),r*sin(t*TAU)];
  const section=hero?[[-.106,.27],[-.105,.312],[-.082,.340],[-.032,.345],[.04,.345],[.083,.34],[.103,.318],[.112,.286],[.108,.244]]:[[-.10,.286],[-.07,.345],[.078,.345],[.109,.295],[.105,.224]];
  m.surf(n,section.length-1,(u,v,i,j)=>point(...section[j],u),0x171b20,M.RUBBER,(u,v)=>[side*(v-.47)*2,cos(u*TAU),sin(u*TAU)]);
  m.tube([side*.052,0,0],[side*.085,0,0],.25,black,M.RUBBER,n,.25,true);
  const face=[side,0,0],spokes=[10,5,16,6][style],metal=[0xd3dbe2,0x242932,0xae7d48,0xf1efdd][style];
  m.surf(n,1,(u,v)=>point(.112,.223+v*.025,u),0x292e33,M.TRIM,face);
  m.surf(n,1,(u,v)=>point(.115,.238+v*.008,u),metal,style?M.MAT:M.CHROME,face);
  if(hero){
    for(let k=0;k<5;k++){
      const t=.11+.2*k;
      m.surf(8,1,(u,v)=>point(.11,.288+v*.015,t+u*.049),0x3e4449,M.RUBBER,face);
      for(let i=0;i<4;i++){
        const a=t+.054+i*.006;
        m.surf(1,1,(u,v)=>point(.11,.288+v*.015,a+.003*u),0x43474a,M.RUBBER,face);
      }
    }
    m.tube(point(.109,.228,.116),point(.133,.223,.116),.006,chrome,M.CHROME,7);
    m.tube(point(.133,.223,.116),point(.14,.222,.116),.008,black,M.TRIM,7);
    m.surf(n,1,(u,v)=>point(.113,.265+.003*v,u),0x292932,M.RUBBER,face);
    for(let j=0;j<24;j++)for(let k=0;k<2;k++){
      const t=(j+k*.5)/24,r=.158+k*.023;
      m.quad(point(.09,r,t),point(.09,r+.008,t),point(.09,r+.008,t+.008),point(.09,r,t+.008),black,M.RUBBER,face);
    }
  }
  for(let k=0;k<spokes;k++){
    const ang=k/spokes,t=[.015,.041,.01,.034][style];
    const sweep=style===0?(k%2===0?.036:-.036):.025;
    const start=ang+sweep,end=ang-.008;
    // Machined face and the two dark bevels on either side of the spoke.
    const blade=(r,q,h)=>point(h,r,mix(start,end,(r-.056)/.184)+q*t*.169/r);
    if(hero)for(const s of [-1,1]){
      m.quad(blade(.057,s,.114),blade(.239,s,.122),blade(.222,s*1.48,.096),blade(.067,s*1.45,.092),0x313b47,M.TRIM,face);
    }
    if(hero&&style!==2){
      const lip=(r,q)=>blade(r,q,.124);
      m.quad(lip(.097,-.91),lip(.224,-.93),lip(.223,-.59),lip(.098,-.39),0xa3acb3,M.CHROME,face);
    }
    m.quad(blade(.054,-1,.114),blade(.239,-1,.122),blade(.239,1,.122),blade(.054,1,.114),metal,style?M.MAT:M.CHROME,face);
  }
  if(!hero){
    m.tube([side*.091,0,0],[side*.124,0,0],.061,0x414d55,M.CHROME,12);
    m.surf(n,1,(u,v)=>point(.088,.108+v*.091,u),0x4a5057,M.MAT,face);
    m.surf(n,1,(u,v)=>point(.117,.231+v*.011,u),chrome,M.CHROME,face);
    m.tube([side*.124,0,0],[side*.128,0,0],.032,black,M.TRIM,8);
  }
  if(hero){
    m.tube([side*.105,0,0],[side*.121,0,0],.071,0x596267,M.CHROME,12,.062,true);
    for(let i=0;i<5;i++){
      const t=i*TAU/5;
      m.tube([side*.118,.044*cos(t),.044*sin(t)],[side*.125,.044*cos(t),.044*sin(t)],.009,black,M.MAT,6);
    }
    m.surf(n,1,(u,v)=>point(.087,.125+v*.073,u),0x595f65,M.MAT,[side,0,0]);
    m.tube([side*.122,0,0],[side*.128,0,0],.031,0x202630,M.TRIM,16);
    for(const k of [-1,1])m.quad(point(.129,.008,.5),point(.129,.023,k*.157),point(.129,.02,k*.199),point(.129,.016,.5),chrome,M.CHROME,face);
    for(const r of [.279,.315])m.surf(n,1,(u,v)=>point(.112-(r-.279)*.22,r+.003*v,u),0x313239,M.RUBBER,face);
    for(let i=0;i<42;i++)for(const k of [-1,1]){
      const u=i/42;
      m.quad(point(k*.026,.346,u),point(k*.085,.342,u+.006),point(k*.085,.342,u+.009),point(k*.026,.346,u+.003),0x080c11,M.RUBBER);
    }
    for(const x of [-.04,0,.04])m.surf(18,1,(u,v)=>point(x+v*.007,.347,u),0x090d13,M.RUBBER,(u,v)=>[0,cos(u*TAU),sin(u*TAU)]);
  }
  return m;
}

// Callipers steer with the hub but stay still as the rim rotates.
export function caliper(side,color=0xef4419){
  const m=new Mesh();
  m.surf(8,3,(u,v)=>[side*.099,.051+.171*(u-.5),.13+.071*v-.021*(u-.5)**2],color,M.PAINT,[side,0,0]);
  m.block(side*.094,.057,.154,.012,.149,.067,color);
  for(const y of [.01,.093])m.block(side*.103,y,.154,.006,.011,.049,0xfdcaa6);
  return m;
}
// The steering solver and the side cameras both assume this same outline.
// Compress the last few millimetres instead of flattening all fascia,
// trim and lamp surfaces onto an identical plane at the collision limit.
function edgeFit(value,limit){
  const depth=.027,over=abs(value)-(limit-depth);
  if(over<=0)return value;
  return Math.sign(value)*(limit-depth*depth/(depth+over));
}
// Retarget the two arches as well as the bumpers. A uniform length
// stretch would leave the wheels off-centre on short overhangs.
export function fitBody(m,spec,roof=roofHeight(spec.id)){
  const {sx,sz,front,arm,halfL,base}=spec,sy=spec.height/roof;
  const nose=(halfL-front)/.853,tail=(halfL-arm)/.909,middle=base/2.64;
  const d=m.data;
  for(let i=0;i<d.length;i+=12){
    const z=edgeFit(d[i+2],2.201),s=z< -1.348?nose:z>1.292?tail:middle;
    const p=z>1.292?arm+(z-1.292)*s:(z+1.348)*s-front;
    d[i]=edgeFit(d[i],bodyWidth(p/sz))*sx;
    d[i+1]*=sy;d[i+2]=p;
    const x=d[i+3]/sx,y=d[i+4]/sy,n=d[i+5]/s,l=hypot(x,y,n)||1;
    d[i+3]=x/l;d[i+4]=y/l;d[i+5]=n/l;
  }
  return m;
}
export function fitWheel(mesh,spec){
  const d=mesh.data;
  for(let i=0;i<d.length;i+=12){
    // The cap and valve must stay within the tyre collision section.
    d[i]=edgeFit(d[i],.114)*spec.tyreWidth;
    d[i+1]*=spec.wheelScale;d[i+2]*=spec.wheelScale;
    const x=d[i+3]*spec.wheelScale/spec.tyreWidth,l=hypot(x,d[i+4],d[i+5])||1;
    d[i+3]=x/l;d[i+4]/=l;d[i+5]/=l;
  }
  return mesh;
}
export function fixedCar(o){
  const spec=vehicle(o.type),m=fitBody(sculpt(new Mesh(),M,o),spec);
  for(const s of [-1,1]){
    const wheel=fitWheel(tyre(s,false,o.type==='taxi'||o.type==='van'?0:o.type==='trail'?1:((o.plate||0)+o.type.length)%4),spec);
    for(const z of [-spec.front,spec.arm]){
      const start=m.data.length;
      m.join(wheel,s*(z<0?spec.track:spec.rearTrack),.347*spec.wheelScale,z);
      // A moving car keeps four wheel joints in a single draw.
      if(o.speed)for(let j=start+10;j<m.data.length;j+=12)m.data[j]=s*(z<0?4:5);
    }
  }
  return m;
}
export function bonnet(color,sticker){
  return hood(new Mesh(),M,color,sticker);
}
export function player({paint,sticker,kit}){
  return fitBody(sculpt(new Mesh(),M,{color:paint,sticker,kit}),vehicle('gt'));
}

// One cycle covers two steps. During stance the foot travels back by
// exactly the distance covered by the hips. Swing lifts the toe first,
// with heel strike before the opposite leg leaves the ground.
export const gaitLength=running=>running?1.82:1.19;
export function footPose(t,running=false){
  const stance=running?.373:.592,span=gaitLength(running)*stance;
  if(t<stance)return [span*(t/stance-.5),0];
  const u=(t-stance)/(1-stance),lift=sin(PI*u);
  return [.5*span*cos(PI*u)+(running?.105:.022)*sin(TAU*u),
    lift*(running?.257:.102)*(1+.32*cos(PI*u))];
}
export function walker(frame,variant,running=false){
  const m=new Mesh(),phase=TAU*frame/12,point=frame>=12,moving=frame>0&&!point;
  const step=moving?cos(phase-(running?.373:.592)*PI+PI/2):0;
  const coat=[0xda6637,0x237b7d,0xefa418,0xeae0cf,0x495583,0x992c39,0x6d8350][variant%7];
  const pants=[0x293044,0x786e5c,0x272f39,0x466188][variant%4];
  const skin=[0xe7ae81,0xd79b6c,0xf3c79e][variant%3],hair=variant===6?0x938f87:0x292325;
  const phone=frame<0,rider=variant===2,worker=variant===4,shopper=variant===0||variant===5;
  const y=moving?(running?.863-.041*cos(2*phase-2.08):.877-.019*cos(2*phase-.63)):.902;
  const tilt=phone?.059:running?.038:0;
  function ball(x,y,z,w,h,l,col){
    m.surf(10,7,(u,v)=>[x+w*cos(TAU*u)*sin(PI*v),y+h*cos(PI*v),z+l*sin(TAU*u)*sin(PI*v)],col,M.MAT,
      (u,v)=>[cos(TAU*u)*sin(PI*v),cos(PI*v),sin(TAU*u)*sin(PI*v)]);
  }
  // Tailored torso with a waist, seam, collar, pockets and a moving hem.
  const torso=(t,v,padding=0)=>{
    const w=.178+.028*cos(1.9*PI*v)+padding;
    return [w*cos(t*TAU),y-.086+.486*v,.725*w*sin(t*TAU)-.03*v];
  };
  const out=t=>[cos(t*TAU),0,sin(t*TAU)];
  m.surf(14,7,(t,v)=>torso(t,v),coat,M.MAT,out);
  if(!shopper)m.surf(14,1,(t,v)=>torso(t,.018+.047*v,.003),pants,M.MAT,out);
  if(variant===2||variant===4){
    for(const h of [.347,.698])m.surf(14,1,(t,v)=>torso(t,h+.096*v,.01),variant===2?0xfded7f:0xd0e0ee,M.MAT,out);
  }
  m.surf(1,7,(t,v)=>torso(.744+.013*t,v,.009),pants,M.MAT,[0,0,-1]);
  ball(0,y+.391,-.026,.227,.112,.161,coat);
  m.tube([0,y+.39,-.039],[0,y+.572,-.065],.078,skin);
  ball(0,y+.607,-.074-tilt,.119,.157,.124,skin);
  ball(0,y+.687,-.044-tilt,.131,.106,.142,hair);
  ball(0,y+.605,.032-tilt,.115,.106,.082,hair);
  if(variant%2)ball(0,y+.55,.098,.072,.151,.085,hair);
  if(variant===0||variant===5){
    ball(0,y+.777,-.013-tilt,.079,.069,.083,hair);
    m.tube([0,y+.717,-.016-tilt],[0,y+.741,-.016-tilt],.071,0xe2a350,M.MAT,9);
  }
  if(shopper){
    // Flared coat, cloth belt and a scarf.
    m.surf(16,5,(u,v)=>{
      const r=.166+.093*(1-v)+.009*sin(8*TAU*u)*(1-v);
      return [r*cos(u*TAU),y-.233+.34*v,r*(.93-.187*v)*sin(u*TAU)-.02];
    },variant===5?0x712839:0xd5622f,M.MAT,out);
    m.surf(16,1,(u,v)=>torso(u,.334+.067*v,.009),0x663b2b,M.TRIM,out);
    ball(0,y+.456,-.069,.145,.055,.143,variant===5?0xf0cab5:0xf5b63c);
    m.tube([-.086,y+.446,-.179],[-.099,y+.252,-.188],.034,0xf0cf9e,M.MAT,6);
  }else if(variant===3){
    for(const d of [-1,1])m.tube([d*.095,y+.419,-.139],[0,y+.28,-.187],.023,0x324567,M.MAT,6);
    m.block(0,y+.213,-.176,.073,.102,.017,0x355274);
    m.block(0,y+.214,-.187,.061,.064,.003,0xf7f3d9);
  }else if(variant===6){
    for(const d of [-1,1])m.block(d*.093,y+.188,-.145,.09,.103,.024,0x435242);
    m.tube([0,y+.575,-.151-tilt],[0,y+.537,-.169-tilt],.032,0x98928b,M.MAT);
  }
  if(variant===3||variant===6){
    for(const s of [-1,1])m.block(s*.054,y+.625,-.187-tilt,.087,.046,.014,0x2b3035,M.GLASS);
    m.block(0,y+.63,-.186-tilt,.037,.009,.016,hair);
  }
  for(const s of [-1,1]){
    ball(s*.049,y+.615-tilt*.34,-.186-tilt,.012,.009,.009,hair);
    m.tube([s*.034,y+.646-tilt*.32,-.19-tilt],[s*.072,y+.647-tilt*.32,-.174-tilt],.006,hair,M.MAT,5);
    ball(s*.097,y+.641,-.117-tilt,.024,.056,.032,hair);
    ball(s*.114,y+.591,-.051-tilt,.023,.04,.032,skin);
    const swing=s*step;
    const [reach,lift]=moving?footPose((frame/12+(s<0?.5:0))%1,running):[0,0];
    const hip=[s*.098,y-.06,0],ankle=[s*.104,.092+lift,reach];
    const dy=hip[1]-ankle[1],r=hypot(dy,reach);
    // Two-link solve in the sagittal plane. Select the forward knee.
    const bend=Math.sqrt(Math.max(0,.401**2-r*r*.25))/r;
    const knee=[s*.106,(hip[1]+ankle[1])*.5-reach*bend,reach*.5-dy*bend];
    m.tube(hip,knee,.105,pants,0,8,.08);m.tube(knee,ankle,.079,pants,0,8,.058);
    ball(...knee,.08,.081,.08,pants);
    ball(ankle[0],ankle[1]-.024,ankle[2]-.06,.079,.067,.14,0xf1e8de);
    ball(ankle[0],ankle[1]-.063,ankle[2]-.067,.083,.029,.143,0x343737);
    m.tube([ankle[0]-.055,ankle[1]+.013,ankle[2]-.109],[ankle[0]+.055,ankle[1]+.013,ankle[2]-.109],.012,coat,M.MAT,5);
    const arm=moving?-reach/.35:0;
    const elbow=[(shopper?.246:.226)*s,y+.153,phone?-.107:.114*arm],hand=[(phone?.069:shopper?.264:.21)*s,y+(phone?.338:-.078+.041*arm*arm),phone?-.317:.21*arm-.067];
    if(running){
      elbow[2]=.184*arm;hand[1]=y+.184-.104*arm;hand[2]=elbow[2]-.226;
    }
    if(point){
      const lift=(1+sin(phase))*.5;
      if(s>0){
        elbow.splice(0,3,.22,y+.32+.22*lift,-.29);
        hand.splice(0,3,.156+.094*cos(phase),y+.35+.43*lift,-.595+.085*lift);
        m.tube(hand,[hand[0]-.024,hand[1]+.02+.069*lift,hand[2]-.14],.022,skin,M.MAT,7,.014);
      }else{
        elbow.splice(0,3,-.41,y+.31-.09*lift,.03);
        hand.splice(0,3,-.61+.24*lift,y+.42-.33*lift,-.15);
      }
    }
    m.tube([.155*s,y+.394,-.031],elbow,.083,coat,0,8,.063);m.tube(elbow,hand,.067,coat,0,8,.048);
    ball(...elbow,.067,.069,.069,coat);
    ball(...hand,.048,.067,.056,skin);
    if(worker||rider)m.tube([.2*s,y+.309,.037*swing],[.21*s,y+.276,.056*swing],.085,0xf2eebf,M.MAT,8);
    if(s>0&&!phone&&(variant===0||variant===3||variant===6)){
      m.block(.245,hand[1]-.22,hand[2],.15,.278,.245,0xe1bd85);
      m.block(.322,hand[1]-.226,hand[2],.006,.086,.126,variant===0?0xbc4230:0x406864);
      for(const u of [-1,1])m.tube(hand,[.236,hand[1]-.094,hand[2]+u*.09],.011,0x643f24);
    }
  }
  ball(0,y+.58-tilt*.19,-.196-tilt,.019,.023,.019,skin);
  ball(0,y+.537-tilt*.15,-.18-tilt,.027,.006,.008,0x9a6047);
  if(rider){
    ball(0,y+.722,-.056-tilt,.155,.113,.165,0xf6b01c);
    ball(0,y+.699,-.162-tilt,.146,.016,.118,0x252c33);
    m.block(0,y+.196,.247,.377,.406,.253,0xe89212);
    m.block(0,y+.346,.247,.389,.043,.27,0x302e28);
    m.block(0,y+.179,.377,.314,.106,.014,0x3b3531);
    for(const s of [-1,1]){
      m.block(s*.147,y+.138,.38,.012,.256,.017,0x423a31);
      m.block(s*.151,y+.185,.391,.031,.045,.016,0xb0b49d,M.CHROME);
      m.block(s*.188,y+.207,.233,.01,.066,.136,0xfff1c7);
    }
    for(let j=0;j<3;j++)m.block(-.038+j*.048,y+.185,.391,.026,.073,.008,0xffbb41,M.LIT,.3);
    for(const s of [-1,1])m.tube([s*.124,y+.431,.125],[s*.121,y+.202,-.178],.029,black,M.MAT);
  }else if(worker){
    ball(0,y+.735,-.053-tilt,.157,.109,.168,0xff6316);
    ball(0,y+.696,-.07-tilt,.179,.022,.202,0xfc5316);
    m.block(0,y+.801,-.053-tilt,.038,.098,.208,0xfc611b);
  }else if(variant===1||variant===5){
    m.block(0,y+.184,.137,.323,.391,.123,0x313f48);
    m.block(0,y+.107,.205,.268,.162,.033,0x996544);
    for(const s of [-1,1])m.tube([s*.112,y+.436,.058],[s*.133,y+.207,-.166],.021,0x313f48);
  }
  if(!shopper&&variant!==3){
    m.surf(14,2,(u,v)=>[.113*cos(TAU*u),y+.414+.067*v,-.052+.105*sin(TAU*u)],pants,M.MAT,out);
  }
  if(phone){
    m.block(0,y+.38,-.331,.1,.16,.024,0x243349);
    m.block(0,y+.38,-.318,.083,.133,.004,0x92c5e5,M.LIT);
  }
  return m;
}

// Privacy glass shares the exterior draw call. The cabin view renders
// its own dash, so there is no reason to build hidden seat geometry.
export function touring(spec,custom){
  const body=new Mesh();
  sculpt(body,M,{...custom,type:spec.id,plate:0,color:custom.paint,speed:1,premium:true});
  const bonnet=hood(new Mesh(),M,custom.paint,custom.sticker,spec.id);
  for(const mesh of [body,bonnet])fitBody(mesh,spec);
  return {body,hood:bonnet};
}
