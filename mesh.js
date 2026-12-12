import {sculpt,hood} from './bodywork.js';
import {fleet} from './levels.js';
import {bodyWidth,CAR,PI,TAU,abs,sin,cos,hypot,clip,mix} from './lot.js';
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

    m.surf(n,1,(u,v)=>point(.113,.265+.003*v,u),0x292932,M.RUBBER,face);
    for(let j=0;j<24;j++)for(let k=0;k<2;k++){
      const t=(j+k*.5)/24,r=.158+k*.023;
      m.quad(point(.09,r,t),point(.09,r+.008,t),point(.09,r+.008,t+.008),point(.09,r,t+.008),black,M.RUBBER,face);
    }
  }
  for(let k=0;k<spokes;k++){
    const ang=k/spokes,t=[.012,.043,.009,.034][style];
    const sweep=style===0?(k%2===0?.021:-.021):.022;
    const start=ang+sweep,end=ang-.008;
    // Machined face and the two dark bevels on either side of the spoke.
    const blade=(r,q,h)=>point(h,r,mix(start,end,(r-.056)/.184)+q*t*.169/r);
    if(hero)for(const s of [-1,1]){
      m.quad(blade(.057,s,.114),blade(.239,s,.122),blade(.222,s*1.48,.096),blade(.067,s*1.45,.092),0x313b47,M.TRIM,face);
    }
    m.quad(blade(.054,-1,.114),blade(.239,-1,.122),blade(.239,1,.122),blade(.054,1,.114),metal,style?M.MAT:M.CHROME,face);
  }
  if(!hero)m.tube([side*.102,0,0],[side*.123,0,0],.066,0x414d55,M.CHROME,9);
  if(hero){
    m.tube([side*.105,0,0],[side*.121,0,0],.071,0x596267,M.CHROME,12,.062,true);
    for(let i=0;i<5;i++){
      const t=i*TAU/5;
      m.tube([side*.118,.044*cos(t),.044*sin(t)],[side*.125,.044*cos(t),.044*sin(t)],.009,black,M.MAT,6);
    }
    m.surf(n,1,(u,v)=>point(.087,.125+v*.073,u),0x595f65,M.MAT,[side,0,0]);
    for(const x of [-.04,0,.04])m.surf(18,1,(u,v)=>point(x+v*.007,.347,u),0x090d13,M.RUBBER,(u,v)=>[0,cos(u*TAU),sin(u*TAU)]);
  }
  return m;
}

// Callipers steer with the hub but stay still as the rim rotates.
export function caliper(side){
  const m=new Mesh();
  m.block(side*.097,.057,.154,.012,.161,.076,0xdb351a);
  for(const y of [.01,.093])m.block(side*.103,y,.154,.006,.011,.049,0xfdcaa6);
  return m;
}
// The steering solver and the side cameras both assume this same outline.
function constrain(m,sx=1,sz=1){
  const d=m.data;
  for(let i=0;i<d.length;i+=12){
    const z=clip(d[i+2],-CAR.halfL,CAR.halfL),w=bodyWidth(z);
    d[i]=clip(d[i],-w,w)*sx;
    d[i+2]=z*sz;
  }
  return m;
}
export function fixedCar(o){
  const m=sculpt(new Mesh(),M,o);
  for(const s of [-1,1]){
    const wheel=tyre(s,false,o.type==='taxi'||o.type==='van'?0:o.type==='trail'?1:((o.plate||0)+o.type.length)%4);
    for(const z of [-1.348,1.292])m.join(wheel,s*.791,.347,z);
  }
  const {width,length}=fleet[o.type];
  return constrain(m,width/(2*CAR.half),length/(2*CAR.halfL));
}
export function bonnet(color,sticker){
  return hood(new Mesh(),M,color,sticker);
}
export function player({paint,sticker,kit}){
  return constrain(sculpt(new Mesh(),M,{color:paint,sticker,kit}));
}

// Articulated walking cycle. Cache these poses and share them across all cameras.
export function walker(frame,variant){
  const m=new Mesh(),phase=TAU*frame/12,step=frame<0?0:sin(phase);
  const coat=[0xda6637,0x237b7d,0xefa418,0xeae0cf,0x495583,0x992c39,0x6d8350][variant%7];
  const pants=[0x293044,0x786e5c,0x272f39,0x466188][variant%4];
  const skin=[0xe7ae81,0xd79b6c,0xf3c79e][variant%3],hair=variant===6?0x938f87:0x292325;
  const y=.88+.036*Math.abs(step);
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
  m.surf(14,1,(t,v)=>torso(t,.018+.047*v,.003),pants,M.MAT,out);
  if(variant===2||variant===4){
    for(const h of [.347,.698])m.surf(14,1,(t,v)=>torso(t,h+.096*v,.01),variant===2?0xfded7f:0xd0e0ee,M.MAT,out);
  }
  m.surf(1,7,(t,v)=>torso(.744+.013*t,v,.009),pants,M.MAT,[0,0,-1]);
  ball(0,y+.391,-.026,.227,.112,.161,coat);
  m.tube([0,y+.39,-.039],[0,y+.572,-.065],.078,skin);
  ball(0,y+.607,-.074,.119,.157,.124,skin);
  ball(0,y+.687,-.044,.131,.106,.142,hair);
  ball(0,y+.605,.032,.115,.106,.082,hair);
  if(variant%2)ball(0,y+.55,.098,.072,.151,.085,hair);
  if(variant===0||variant===5){
    ball(0,y+.777,-.013,.079,.069,.083,hair);
    m.tube([0,y+.717,-.016],[0,y+.741,-.016],.071,0xe2a350,M.MAT,9);
  }
  if(variant===3||variant===6){
    for(const s of [-1,1])m.block(s*.054,y+.625,-.187,.087,.046,.014,0x2b3035,M.GLASS);
    m.block(0,y+.63,-.186,.037,.009,.016,hair);
  }
  for(const s of [-1,1]){
    ball(s*.061,y+.622,-.179,.011,.009,.009,hair);
    ball(s*.114,y+.591,-.051,.023,.04,.032,skin);
    const swing=s*step;
    const hip=[s*.1,y-.06,0],knee=[s*.106,.44,-.081-.154*swing],ankle=[s*.108,.102+.092*Math.max(0,-s*cos(phase))*Number(frame>=0),-.29*swing];
    m.tube(hip,knee,.105,pants,0,8,.08);m.tube(knee,ankle,.079,pants,0,8,.058);
    ball(...knee,.08,.081,.08,pants);
    ball(ankle[0],ankle[1]-.024,ankle[2]-.06,.079,.067,.14,0xf1e8de);
    ball(ankle[0],ankle[1]-.063,ankle[2]-.067,.083,.029,.143,0x343737);
    const elbow=[.226*s,y+.153,.11*swing],hand=[.21*s,y+(frame<0?.345:-.078),frame<0?-.307:.188*swing-.067];
    m.tube([.155*s,y+.394,-.031],elbow,.083,coat,0,8,.063);m.tube(elbow,hand,.067,coat,0,8,.048);
    ball(...elbow,.067,.069,.069,coat);
    ball(...hand,.048,.067,.056,skin);
    if(s>0&&frame>=0&&variant%2===0){
      m.block(.245,hand[1]-.22,hand[2],.15,.278,.245,0xe1bd85);
      for(const u of [-1,1])m.tube(hand,[.236,hand[1]-.094,hand[2]+u*.09],.011,0x643f24);
    }
  }
  ball(0,y+.58,-.196,.019,.023,.019,skin);
  ball(0,y+.537,-.18,.027,.006,.008,0x9a6047);
  if(variant===2){
    ball(0,y+.748,-.058,.135,.062,.14,0x334253);
    ball(0,y+.701,-.168,.132,.014,.089,0x334253);
  }else if(variant===1||variant===5){
    m.block(0,y+.184,.137,.323,.391,.123,0x313f48);
    m.block(0,y+.107,.205,.268,.162,.033,0x996544);
    for(const s of [-1,1])m.tube([s*.112,y+.436,.058],[s*.133,y+.207,-.166],.021,0x313f48);
  }
  for(const s of [-1,1])m.tube([s*.145,y+.373,-.144],[s*.045,y+.291,-.19],.017,0xf2ecd9);
  if(frame<0){
    m.block(.15,y+.38,-.311,.1,.16,.024,0x243349);
    m.block(.15,y+.38,-.298,.083,.133,.004,0x92c5e5,M.LIT);
  }
  return m;
}
