import {Mesh,M,plus,mul} from './mesh.js';
import {PI,TAU,sin,cos,rnd,LOT,cones,planters,posts} from './lot.js';
const solid=0x64737c,trim=0x31444e,night=0x192c37,white=0xd5e2df,warm=0xffc987,orange=0xffab46;
function wall(m,x,z,w,length,yaw){
  function panel(offset,y,depth,width,height,thick,col,style){
    const ox=cos(yaw)*offset-sin(yaw)*depth,oz=sin(yaw)*offset+cos(yaw)*depth;
    m.block(x+ox,y,z+oz,width,height,thick,col,style,yaw);
  }
  panel(0,.48,0,w,.96,length,solid,M.CONCRETE);
  panel(0,.975,0,w,.064,length+.035,0x8e9ca3,M.CHROME);
  panel(0,.369,.008,w,.16,length+.017,0x314f58,M.CONCRETE);
  panel(0,.497,.012,w,.028,length+.026,0xd0a259,M.MAT);
  for(let j=-Math.floor(w/4);j<=Math.floor(w/4);j++){
    panel(2*j,.48,0,.027,.956,length+.008,0x324653,M.CONCRETE);
    if(j%2===0){
      panel(2*j,.18,.014,.72,.18,length+.05,0x26343e,M.TRIM);
      panel(2*j,.193,.04,.53,.044,length+.067,j===0?white:warm,M.LIT);
    }
  }
}
function barricade(m,x,z){
  m.block(x,.042,z,.392,.084,.392,0x26323a,M.RUBBER);
  for(const [a,b,r,r2,col,style] of [[.07,.24,.147,.106,0xfe7732,M.MAT],[.24,.33,.106,.085,0xf7f6e0,M.MAT],[.33,.442,.085,.056,0xe45420,M.MAT],[.442,.51,.056,.036,0xf7f6e0,M.MAT],[.51,.56,.036,.028,0xf36a28,M.MAT]]){
    m.tube([x,a,z],[x,b,z],r,col,style,9,r2,false);
  }
}
function planter(m,x,z,rand){
  m.block(x,.30,z,1.24,.60,3.9,0x6b777c,M.CONCRETE);
  m.block(x,.61,z,1.17,.055,3.84,0x182b29,M.RUBBER);
  for(let j=0;j<57;j++){
    const ox=(rand()-.5)*.92,oz=(rand()-.5)*3.46,h=.3+rand()*.57;
    const o=[x+ox,.59,z+oz],leaf=[x+ox+.21*(rand()-.5),.6+h,z+oz+.24*(rand()-.5)];
    m.tube(o,leaf,.132,[0x375646,0x65845c,0x507665,0x314d44][j%4],M.MAT,4,.027,false);
  }
}
export function pier(x,z,i){
  const m=new Mesh(),edge=.29,depth=.33;
  m.block(x,1.795,z,.534,3.59,.616,0xa3a9a4,M.CONCRETE);
  m.block(x,.54,z,.573,1.08,.654,0x273039,M.MAT);
  m.block(x,.097,z,.58,.194,.66,0x171f24,M.RUBBER);
  m.block(x,1.226,z,.566,.27,.642,0xd5913d,M.CONCRETE);
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const y=.238+j*.235;
      const k=(u,v)=>[x+u*.282,y+.197*(u+.99)*.5+.117*v,z+s*.33];
      m.quad(k(-1,0),k(1,0),k(1,1),k(-1,1),orange,M.MAT,[0,0,s]);
      const l=(u,v)=>[x+s*.29,y+.197*(u+.99)*.5+.117*v,z+u*.324];
      m.quad(l(-1,0),l(1,0),l(1,1),l(-1,1),orange,M.MAT,[s,0,0]);
    }
    m.block(x,2.40,z+s*.32,.46,.69,.055,0x194554,M.TRIM);
    for(const [dx,dy,w,h] of [[-.097,0,.048,.392],[0,.173,.20,.046],[0,0,.20,.047],[.092,.081,.044,.18]]){
      m.block(x+dx,2.38+dy,z+s*.355,w,h,.024,0xe0f4f8,M.LIT);
    }
  }
  m.block(x,3.52,z,.584,.17,.677,trim,M.TRIM);
  if(i>=3){
    m.block(x,3.63,z,.49,.11,1.96,night,M.TRIM);
    m.block(x,3.565,z,.38,.05,1.79,0xd5eafa,M.LIT);
  }
  return m;
}
export function deck(){
  const m=new Mesh(),rand=rnd(587);
  wall(m,0,LOT.rear+.20,23.55,.4,PI);
  wall(m,0,LOT.front-.20,23.55,.4,0);
  for(const s of [-1,1]){
    wall(m,s*(LOT.x+.20),-3.54,18.97,.4,s*PI/2);
    for(let i=0;i<3;i++)m.tube([s*11.63,1.05,-12.85],[s*11.63,1.05,5.92],.053,0x84999e,M.CHROME,6,.053,false);
  }
  for(const [x,z] of cones)barricade(m,x,z);
  for(const [x,z] of planters)planter(m,x,z,rand);
  // Service conduits and slim rear stops, entirely outside the legal bay.
  for(let k=-3;k<=3;k++){
    const x=3.18*k;
    for(const s of [-1,1]){
      m.block(x+s*.71,.064,5.69,.78,.124,.20,0x1a2226,M.RUBBER);
      for(const dx of [-.21,.21])m.block(x+s*.71+dx,.073,5.69,.151,.13,.207,0xb89963,M.MAT);
    }
    m.block(x,.664,6.002,.626,.071,.446,k===0?0x7efae5:0xfece8f,M.LIT);
  }
  for(let i=-5;i<=5;i++){
    m.block(i*2.12,2.05,-12.906,.072,2.066,.112,trim,M.TRIM);
    if(i<5)for(let j=0;j<4;j++)m.block(i*2.12+1.06,1.28+j*.48,-12.907,2.12,.033,.054,trim,M.TRIM);
  }
  return m;
}
export function awning(){
  const m=new Mesh();
  for(const x of [-8.01,0,8.01]){
    m.block(x,3.455,-9.93,.276,.278,5.93,trim,M.TRIM);
    m.block(x,3.493,-9.93,.361,.058,5.98,0x839195,M.TRIM);
    m.block(x,3.553,-9.93,.29,.063,5.98,0x708491,M.CONCRETE);
  }
  for(const z of [-7.27,-9.78,-12.51]){
    m.block(0,3.32,z,22.9,.33,.303,0x536974,M.CONCRETE);
    m.block(0,3.486,z,22.9,.045,.388,0x9fafb0,M.CHROME);
    m.block(0,3.161,z+.1,22.9,.038,.24,0xb1753a,M.TRIM);
  }
  for(let k=-3;k<=3;k++){
    const x=k*3.18;
    for(const z of [-7.27,-12.51]){
      m.block(x,3.135,z+.103,2.24,.085,.285,0x334249,M.TRIM);
      m.block(x,3.116,z+.203,1.93,.065,.186,warm,M.LIT);
    }
    for(let i=0;i<3;i++)m.block(x+i*.18-.18,3.367,-9.94,.059,.048,5.41,0x64767b,M.TRIM);
  }
  return m;
}
export function towers(){
  const m=new Mesh(),rand=rnd(200);
  // Nearer service buildings close the gap below the distant skyline.
  for(let j=0;j<28;j++){
    const t=j*TAU/28,r=19+rand()*4,x=r*sin(t),z=-r*cos(t);
    const h=3.8+rand()*7,w=.17*r,u=cos(t)*w,v=sin(t)*w;
    m.quad([x-u,-24,z-v],[x+u,-24,z+v],[x+u,h,z+v],[x-u,h,z-v],j%3?0x8db0c9:0xc0c1b2,M.CITY,[-sin(t),0,cos(t)],[0,0,.68,(h+24)/16]);
  }
  for(let k=0;k<58;k++){
    const a=(k+rand()*.46)*TAU/58, radius=31+(k%2===0?24:0)+rand()*9;
    const x=sin(a)*radius,z=-cos(a)*radius,w=4+rand()*6,h=3+rand()*24,depth=3+rand()*5;
    const col=[0xb7dfff,0xe5f2ff,0x8ab5cc,0xefe3c5][k%4];
    for(const side of [-1,1]){
      m.quad([x-w/2,-6,z+side*depth/2],[x+w/2,-6,z+side*depth/2],[x+w/2,h,z+side*depth/2],[x-w/2,h,z+side*depth/2],col,M.CITY,[0,0,side],[0,0,w/13,(h+6)/27]);
      m.quad([x+side*w/2,-6,z-depth/2],[x+side*w/2,-6,z+depth/2],[x+side*w/2,h,z+depth/2],[x+side*w/2,h,z-depth/2],0x8e9fb1,M.CITY,[side,0,0],[0,0,depth/13,(h+6)/27]);
    }
    if(k%4===0)m.block(x,h+.073,z,w+.039,.151,depth+.039,k%8?0x81d5f6:0xe8ba90,M.LIT);
  }
  return m;
}

