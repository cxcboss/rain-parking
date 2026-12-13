// Regional scenery uses the same local frame as shopfronts (+Z towards
// the road). Large structures stay off the road behind the pedestrian strip.
// Small sets also fit the raised, collidable islands inside parking garages.
import {Mesh,M} from './mesh.js';
import {PI,TAU,cos,sin,rnd} from './lot.js';
import {sign} from './signs.js';

const white=0xe8ede9,iron=0x313d4a,blue=0x254b65,steel=0x9eafbd,red=0xc03125,wood=0x905737;
function turbine(m,x,z,h,phase){
  const radius=h*.39;
  m.tube([x,0,z],[x,h,z],h*.044,white,M.MAT,12,h*.018);
  m.tube([x,h,z-.12*h],[x,h,z+.06*h],h*.043,steel,M.TRIM,10);
  m.tube([x,h,z+.06*h],[x,h,z+.12*h],h*.041,white,M.MAT,10,.005);
  for(let j=0;j<3;j++){
    const a=phase+j*TAU/3;
    const tip=(t,u)=>[x+radius*(t*cos(a)-u*sin(a)),h+radius*(t*sin(a)+u*cos(a)),z+.065*h];
    m.quad(tip(.02,0),tip(.21,-.087),tip(1,-.026),tip(.22,.037),white,M.MAT,[0,0,1]);
    m.tube(tip(.86,-.035),tip(1,-.026),h*.006,red,M.MAT,5,.002);
  }
}
function scope(m,x,z,h){
  for(let j=0;j<3;j++){
    const a=j*TAU/3;
    m.tube([x+.42*h*cos(a),.03,z+.42*h*sin(a)],[x,h,z],h*.03,steel,M.CHROME,7);
  }
  m.block(x,h,z,h*.22,h*.29,h*.19,iron);
  const point=t=>[x+.56*h*t,h*(1.14+.51*t),z+.35*h*t];
  for(const [a,b,r,c] of [[-.51,.7,.13,white],[-.6,-.48,.08,iron],[.58,.83,.16,iron],[.83,.85,.13,blue]])
    m.tube(point(a),point(b),r*h,c,c===blue?M.GLASS:M.MAT,12);
}
function tyres(m,x,z,n){
  for(let i=0;i<n;i++){
    const y=i*.245;
    m.tube([x,y,z],[x,y+.233,z],.351,0x1d2126,M.RUBBER,14);
    m.tube([x,y+.158,z],[x,y+.183,z],.354,i%2?red:0xfbc734,M.MAT,14);
  }
  m.tube([x,n*.245-.02,z],[x,n*.245,z],.196,0x0c1118,M.MAT,12);
}
function checker(m,x,y,z,w,n){
  const d=w/n;
  for(let k=0;k<n;k++)for(let j=0;j<2;j++)
    m.block(x+(k+.5)*d-w*.5,y+(j-.5)*d,z,d,d,.035,(j+k)%2?iron:white);
}
function cargo(m,x,z,w,h,c){
  m.block(x,h/2,z,w,h,1,c);
  for(let j=-4;j<=4;j++)m.block(x+j*w*.113,h/2,z+.518,w*.041,h*.91,.045,c);
  for(const d of [-1,1])m.block(x,h*(.5+d*.48),z+.515,w,.04,.06,steel);
}
export function equipment(m,place,w,l){
  const {key,accent}=place,z=l/2-.58;
  if(key==='summit')scope(m,0,z-.32,1.26);
  if(key==='wind'){
    cargo(m,0,z,w*.94,1.22,accent);
    turbine(m,0,z-.84,1.96,.37);
  }
  if(key==='circuit'){
    for(const d of [-1,1])tyres(m,d*.36,z,d===1?4:3);
    checker(m,0,1.48,z-.35,w*.92,10);
  }
  if(key==='alpine'){
    for(let i=-2;i<=2;i++){
      const x=w*i*.15;
      m.block(x,.9,z,.114,1.8,.066,[accent,iron,0x449fb6,red,white][i+2]);
      for(const y of [.67,.94])m.block(x,y,z+.063,.139,.121,.134,iron);
      m.tube([x,1.76,z],[x,1.92,z+.08],.057,accent);
    }
    m.block(0,.39,z+.09,w*.95,.11,.13,wood);
  }
  if(key==='tea'){
    for(let j=0;j<3;j++){
      const y=.23+j*.42;
      m.block(0,y,z,w*.9,.085,1.05,wood);
      for(let i=-2;i<=2;i++){
        const x=i*w*.17,r=Math.min(w*.081,.21);
        m.tube([x,y+.04,z],[x,y+.26,z],r*.8,0xb68245,M.MAT,10,r);
        m.tube([x,y+.26,z],[x,y+.32,z],r,0x638441,M.MAT,9,.06);
      }
    }
    m.block(0,1.89,z,w,.16,1.14,0x3c594d);
  }
  if(key==='runway'){
    for(let j=-1;j<=1;j++){
      const x=j*w*.27,h=.66+j*.14;
      m.block(x,h*.5+.09,z,w*.22,h,.4,[0xefb542,0x126379,red][j+1],M.MAT,-.12*j);
      for(const d of [-1,1]){
        m.block(x+d*.075,h+.2,z,.021,.23,.028,steel);
        m.tube([x+d*.112,.072,z],[x+d*.112,.072,z+.078],.072,iron);
      }
      m.block(x,h+.32,z,.198,.052,.04,iron);
    }
  }
  for(const d of [-1,1])m.block(w*.46*d,1.32,z-.47,.063,2.64,.063,iron);
  m.block(0,2.36,z-.43,w,.61,.104,accent);
  sign(m,53,0,2.36,z-.371,w*.975,.53);
}
function terminal(m){
  m.block(0,3.1,-5,47,6.2,.24,blue,M.GLASS);
  for(let i=-11;i<=11;i++){
    const x=i*2;
    m.block(x,3.13,-4.8,.083,6.26,.18,steel);
    m.block(x,3.1,-4.79,2,.1,.18,white);
    if(i%2===0)for(const d of [-1,1])m.tube([x,0,-2.5],[x+1.9*d,5.8,-2.5],.11,white);
    m.block(x,5.94,-3,2,.23,5,white);
    m.block(x,5.8,-.55,1.98,.056,.06,0xffdb90,M.LIT);
  }
  m.tube([8,0,-8],[8,13,-8],.91,steel,M.CONCRETE,10,.65);
  m.tube([8,12,-8],[8,13.4,-8],1.02,white,M.MAT,10,2.4);
  m.tube([8,13.4,-8],[8,15,-8],2.4,blue,M.GLASS,10,2.8);
  m.tube([8,15,-8],[8,15.32,-8],3.03,white,M.MAT,10);
  m.tube([8,15,-8],[8,17.8,-8],.045,iron);
}
function resort(m,random){
  for(let i=-3;i<=3;i++){
    const x=i*7.5,h=8+random()*13;
    m.tube([x,0,-19],[x,h,-19],11,0x81919e,M.MAT,7,.04);
    m.tube([x,h*.64,-19],[x,h,-19],4.05,white,M.MAT,7,.04);
  }
  m.block(0,.024,-6.1,54,.271,12,0xdbe6ed);
  for(let i=-9;i<=9;i++){
    const x=i*2.28,z=-2-random()*4,h=3+random()*3;
    for(let k=0;k<3;k++){
      const y=h*(.1+.19*k);
      m.tube([x,y,z],[x,y+.41*h,z],1.22-.2*k,0x24514a,M.MAT,7,.045);
      m.tube([x,y+.08*h,z],[x,y+.44*h,z],1.04-.16*k,white,M.MAT,7,.025);
    }
  }
  m.tube([-25,4.8,-.6],[25,10.8,-.6],.035,iron);
  for(const x of [-13,-3,7,17]){
    const h=7.8+x*.12;
    m.block(x,h-.41,-.6,.08,.82,.08,iron);
    m.block(x,h-1.69,-.6,1.72,1.81,1.43,red);
    m.block(x,h-1.49,-.6,1.76,.92,1.47,blue,M.GLASS);
    for(const j of [-1,0,1])m.block(x+j*.81,h-1.48,.145,.067,.99,.045,white);
  }
}
function observatory(m,random){
  for(const [x,z,r] of [[-10,-7,4],[6,-8,6.2],[17,-11,3.2]]){
    m.tube([x,0,z],[x,r*.8,z],r,steel,M.CONCRETE,24);
    m.tube([x,r*.7,z],[x,r*.82,z],r+.11,blue,M.TRIM,24);
    for(const side of [-1,1]){
      m.surf(18,9,(u,v)=>{
        const a=u*PI,t=v*PI/2;
        return [x+side*(.22+r*.94*cos(t)*sin(a)),r*(.8+sin(t)),z+r*cos(t)*cos(a)];
      },white,M.MAT,(_,__,p)=>[p[0]-x,p[1]-r*.8,p[2]-z]);
    }
    m.tube([x,r*.87,z],[x,r*1.56,z+r],.19,iron);
    m.tube([x,r*1.56,z+r],[x,r*1.62,z+r*1.08],.24,steel);
  }
  for(let i=0;i<100;i++)m.block(random()*62-31,3+random()*26,-24,.068,.068,.068,white,M.LIT);
}
// A continuous backdrop behind both rows; the far side remains visible
// when reversing, and the pedestrian lane in front stays unobstructed.
export function panorama(r,s){
  const b=new Mesh(),key=r.venue,random=rnd(71+Number(r.number)*s);
  b.block(0,-.11,-9,60,.28,18,key==='wind'?0x266888:0x506252,key==='wind'?M.WATER:M.CONCRETE);
  if(key==='runway')terminal(b);
  if(key==='alpine')resort(b,random);
  if(key==='wind'){
    for(let i=-2;i<=2;i++)turbine(b,i*10,-6-random()*7,8+random()*6,random()*PI);
    for(let i=-9;i<=9;i++)b.block(i*2,.48,-.12,.14,.96,.14,iron);
    b.block(0,.93,-.12,38,.07,.08,white);
  }
  if(key==='tea'){
    for(let i=0;i<9;i++){
      b.block(0,i*.48,-2-i*1.58,48,1.3,1.72,0x876c49);
      for(let j=-5;j<=5;j++){
        const x=j*4.36+(i%2)*.34;
        b.tube([x-2,.96+i*.48,-2-i*1.58],[x+2,.96+i*.48,-2-i*1.58],.66,i%2?0x699637:0x40702e,M.MAT,8);
      }
    }
    for(const x of [-7,8]){
      for(const d of [-1,1])b.block(x+d*1.56,2.5,-4,.19,5,.19,wood);
      b.tube([x,4.93,-4],[x,6.66,-4],3.62,0x334844,M.MAT,6,.24);
    }
  }
  if(key==='circuit'){
    for(let i=0;i<7;i++){
      b.block(0,i*.63,-2.25-i*1.17,46,1.31,1.2,steel,M.CONCRETE);
      for(let j=-17;j<=17;j++)b.block(j*1.23,.86+i*.63,-2.37-i*1.17,1.1,.59,.54,(j+i)%3?red:white);
    }
    checker(b,0,1.05,-.42,36,72);
    for(const s of [-1,1]){
      b.block(10*s,3.06,-.84,.24,6.12,.24,iron);
      for(let i=0;i<5;i++)b.block((i+1)*s,5.34,-.72,.76,.36,.22,0xff4621,M.LIT);
    }
    b.block(0,5.37,-.93,20,.65,.16,iron);
  }
  if(key==='summit')observatory(b,random);
  return b;
}
