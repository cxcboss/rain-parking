import {panorama} from './regions.js';
import {serviceWall,windows,sprinklers} from './architecture.js';
import {trolley,island,facade,sidewalk,waterfront} from './landmarks.js';
import {sign} from './signs.js';
import {Mesh,M} from './mesh.js';
import {PI,TAU,sin,cos,rnd,LOT,planters} from './lot.js';
const solid=0x64737c,trim=0x31444e,night=0x192c37,white=0xd5e2df,warm=0xffc987,orange=0xffab46;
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
function pier(x,z,i,route){
  const m=new Mesh(),edge=.29,depth=.33;
  m.block(x,1.795,z,.534,3.59,.616,0xa3a9a4,M.CONCRETE);
  m.block(x,.54,z,.573,1.08,.654,0x273039,M.MAT);
  m.block(x,.097,z,.58,.194,.66,0x171f24,M.RUBBER);
  m.block(x,1.226,z,.566,.27,.642,route.place.accent,M.CONCRETE);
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
      m.block(x+dx*s,2.38+dy,z+s*.355,w,h,.024,0xe0f4f8,M.LIT);
    }
  }
  m.block(x,3.52,z,.584,.17,.677,trim,M.TRIM);
  if(i>=3){
    m.block(x,3.63,z,.49,.11,1.96,night,M.TRIM);
    m.block(x,3.565,z,.38,.05,1.79,0xd5eafa,M.LIT);
  }
  return m;
}
// Every solid below uses the same position, angle and footprint as the solver.
export function furniture(route){
  const m=new Mesh();
  if(route.cover)route.cover.build(m,route,true);
  if(!route.place.indoor&&!route.industrial)for(const side of [-1,1])sidewalk(m,route,side,side===1?5.98:(route.place.front??LOT.front)-.15);
  for(const [x,z] of route.cones)barricade(m,x,z);
  for(const o of route.fixtures){
    const {width:w,length:l,kind}=o;
    const b=new Mesh(),long=l>w,len=long?l:w,depth=long?w:l;
    if(o.upright)continue;
    if(o.feature){island(m,o,route);continue}
    if(kind==='cart'){trolley(b);m.join(b,o.x,0,o.z,o.a);continue}
    if(kind==='pole'){
      b.tube([0,0,0],[0,.065,0],.14,night,M.RUBBER,16);
      b.tube([0,.065,0],[0,.76,0],.093,trim,M.TRIM,16,.079);
      for(const h of [.22,.53,.68])b.tube([0,h,0],[0,h+.058,0],.095,orange,M.LIT,16);
      b.tube([0,.76,0],[0,.795,0],.079,solid,M.CHROME,16,.063);
      m.join(b,o.x,0,o.z);continue;
    }
    if(kind==='post'){m.join(pier(o.x,o.z,0,route));continue}
    if(kind==='island'){
      b.block(0,.165,0,len,.33,depth,0xcec7b2,M.CONCRETE);
      const paving=o.gate||o.garden?({campus:0x976d58,parcel:0x959b9b,hotel:0x6c6159,games:0x426280})[route.place.key]:0;
      b.block(0,.45,0,len-.22,.31,depth-.22,paving||0x507438);
    }else if(kind==='stop'){
      const h=o.height;
      b.block(0,h*.5,0,len,h,depth,night,M.RUBBER);
      for(const side of [-1,1]){
        b.block(side*.19,h*.51,0,.13,h+.006,depth+.009,o.low?warm:orange,M.MAT);
        b.tube([side*.29,h,0],[side*.29,h+.008,0],.021,trim,M.TRIM,8);
      }
    }else if(kind==='rail'){
      for(const h of [.28,.68])b.block(0,h,0,len,.10,depth,0xadb9b9,M.CHROME);
      const n=Math.ceil(len/1.65);
      for(let i=0;i<=n;i++){
        const x=(i/n-.5)*(len-.16);
        b.block(x,.38,0,.13,.76,depth,trim,M.TRIM);
        b.block(x,.632,0,.143,.162,depth+.008,orange,M.LIT);
      }
    }else if(kind==='pipe'){
      b.block(0,.63,0,len,1.26,depth*.55,solid,M.CONCRETE);
      for(const h of [.38,.99])for(const s of [-1,1]){
        const z=s*(depth*.5-.058);
        b.tube([-len*.5,h,z],[len*.5,h,z],.058,0xcd352c,M.PAINT,10);
        for(let t=-len*.5+.21;t<len*.5;t+=1.17)
          b.tube([t-.038,h,z],[t+.038,h,z],.063,0xc6b393,M.CHROME,8);
      }
      b.block(0,1.27,0,len,.035,depth*.68,0xffb875,M.LIT);
    }else if(kind==='hydrant'){
      b.block(0,.59,0,len,1.18,depth,0xcd3324,M.PAINT);
      for(const s of [-1,1]){
        const f=depth*.5*s;
        b.block(0,.57,f,len*.865,.934,.006,0x651915);
        b.block(0,.57,f+s*.005,len*.813,.897,.006,0xb8291c);
        b.block(len*.312*s,.537,f+s*.019,.026,.165,.034,0xb5bdb7,M.CHROME);
        for(let j=0;j<4;j++)b.block(0,.203+j*.044,f+s*.012,len*.572,.016,.012,0x621917);
        sign(b,27,0,.82,(depth*.5+.014)*s,len*.94,.18,s<0?PI:0);
        b.block(0,.62,f+s*.01,len*.6,.06,.005,orange,M.LIT);
      }
      b.tube([0,1.18,0],[0,1.27,0],.129,0xc5372b,M.TRIM,10,.104);
      b.tube([-.17,1.20,0],[.17,1.20,0],.03,white,M.CHROME);
    }
    m.join(b,o.x,0,o.z,o.a+(long?PI/2:0));
  }
  return m;
}
function tree(m,x,z,random){
  m.tube([x,0,z],[x,3.3,z],.17,0x604233,M.MAT,7,.084);
  for(let i=0;i<12;i++){
    const a=i*2.4,r=random()*1.47,y0=2.81+random()*1.65,k=.64+random()*.72;
    const u=x+r*sin(a),v=z+r*cos(a);
    m.tube([x,1.62,z],[u,y0,v],.068,0x5e4834,M.MAT,5,.041,false);
    // Overlapping asymmetric clusters. Keep the seam and both poles closed.
    m.surf(10,6,(s,t)=>{
      const theta=TAU*s+.51*t,leaf=sin(PI*t),radius=k*leaf*(1+.14*cos(5*theta+i)+.118*sin(9*theta+14*t));
      return [u+sin(theta)*radius,y0+k*(.86*cos(PI*t)+.106*leaf*sin(4*theta+10*t)),v+cos(theta)*radius];
    },[0x608039,0x749348,0x395c36,0x78983c][i%4],M.MAT,(s,t)=>[sin(TAU*s+.51*t)*sin(PI*t),cos(t*PI),cos(s*TAU+.51*t)*sin(PI*t)]);
  }
}
function building(m,x,z,a,j,retail,night){
  const b=new Mesh(),tone=[0xbbb5a9,0xdacdad,0xaca29b,0xe5dfd0][j%4];
  b.block(0,8,-2,5.9,16,4,tone,M.CONCRETE);
  for(let i=0;i<4;i++)for(const s of [-1,1]){
    const h=i*3+5.14;
    b.block(s*1.4,h,.04,1.76,1.49,.11,night&&i%2?0xffda93:0x456475,night&&i%2?M.LIT:M.GLASS);
    b.block(s*1.4,h,.14,.07,1.5,.09,0xb6c2bf);
    b.block(s*1.4,h-.84,.18,2,.15,.43,0xe3dece);
    b.block(s*2,h-.54,.37,.81,.55,.35,0xb1afa8);
  }
  b.block(0,1.44,.07,5.67,2.89,.2,0x243844,M.GLASS);
  for(let i=-2;i<=2;i++)b.block(i*1.32,1.41,.2,.06,2.8,.07,0xb8b8b0);
  b.block(0,3.02,.36,5.89,1.01,.77,night?0x2e3f47:0x757989);
  windows(b,j,night,retail);
  sign(b,retail?[32,33,34,36,48,49,50,51][j%8]:[86,34,124,33,48,125][j%6],0,3.02,.756,5.75,.96);
  m.join(b,x,0,z,a);
}
function outdoors(m,r){
  const random=rnd(300),curb=r.site==='curb';
  // Sidewalk, shopfronts and apartment windows beyond the kerb.
  m.block(0,-.2,r.lane?-14:-3.5,61,.29,r.lane?68:51,0x85857d,M.CONCRETE);
  for(const s of [-1,1]){
    const z=s===1?5.98:(r.place.front??LOT.front)-.15;

    for(let j=curb?-39:-12;j<(curb?39:12);j++)m.block(j+.5,.076,z,.985,.16,.3,j%2||curb?0xb9b6a9:0xeeb839,M.CONCRETE);
    m.block(0,.025,z+1.72*s,curb?78:30,.19,3.12,0xbbaea2,M.CONCRETE);
    if(curb){
      for(let k=-2;k<=2;k++)m.block(0,.123,z+s*(.647+.069*k),74,.01,.048,0xc39b55);
      for(let j=-11;j<=11;j++)m.block(j,.121,z+1.71*s,.013,.002,3.093,0x756c63);
    }
    if(r.industrial){r.industrial(m,r,z,s);continue}
    if(r.venue){
      m.join(panorama(r,s),0,0,z+s*3.17,s>0?PI:0);
      if(!curb&&!r.through)m.block(11.68*s,.17,-3.5,.36,.34,19.5,trim);
      continue;
    }
    if(r.place.prop==='quay'&&s===1){
      waterfront(m,z);
      continue;
    }
    for(let i=0;i<6;i++){
      building(m,(i-2.5)*6,z+s*(curb?3.7:8),s>0?PI:0,i,curb,r.light==='night');
      if(!curb&&r.place.key==='garden'||i===0||i===5)tree(m,(i-2.5)*4.9,z+s*(curb?2.51:3.41),random);
    }
    for(const x of [-8,8]){
      m.tube([x,0,z],[x,4.6,z],.067,trim);
      m.block(x,4.6,z-.38*s,.28,.18,1.12,trim);
      m.block(x,4.5,z-.5*s,.24,.04,.82,0xffe6b4,M.LIT);
    }
    if(curb){
      for(const x of [20.7,26.6,32.5]){
        building(m,s*x,z+s*3.7,s>0?PI:0,Math.floor(x/6)+1,true,r.light==='night');
      }
      for(let j=0;j<6;j++)building(m,s*38,j*6-18,s*PI/2,j+2,true,r.light==='night');
      for(const x of [15,27]){
        m.tube([s*x,.05,z],[s*x,5.82,z],.091,trim);
        m.block(s*x,5.75,z-s*.8,.17,.14,1.75,trim);
        m.block(s*x,5.66,z-s*1.19,.15,.08,.88,0xffe3a6,M.LIT);
      }
      continue;
    }
    for(let i=0;i<4;i++)building(m,s*18.5,i*6-12,s*PI/2,i,curb,r.light==='night');
    m.block(11.68*s,.13,-3.5,.36,.26,19.5,0xa6a098,M.CONCRETE);
    m.block(11.97*s,.65,-3.5,.43,.79,19.5,0x457139);
  }
  if(r.venue||['stall','bus','quay'].includes(r.place.prop))return;
  m.block(0,1.15,6.19,.095,2.3,.095,trim);
  sign(m,curb?30:41,0,2.18,6.11,2.58,.68,PI);
  if(curb)sign(m,35,0,1.6,6.1,1.75,.42,PI);
}
function garage(m,r){
  const old=r.site==='old',accent=r.place.accent;
  for(const d of [-1,1])if(!(d===1&&r.uturn))facade(m,r,d>0?5.781:-12.813,d>0?PI:0);
  // A pair of open portals replaces the solid walls on through aisles.
  // Carry the concrete slab, stripe and luminaires past the play boundary.
  if(r.through)for(const side of [-1,1]){
    const z=r.through,x=11.7*side;
    for(const [a,b] of [[-13,z-1.79],[z+1.79,6]]){
      m.block(x,1.87,(a+b)/2,.4,3.74,b-a,old?0xbcb39b:0xe3e5df,M.CONCRETE);
      m.block(x,.61,(a+b)/2,.434,1.2,b-a,accent);
    }
    m.block(x,3.24,z,.42,.99,3.61,accent);
    sign(m,26,x-side*.22,3.21,z,2.2,.55,side*PI/2);
    m.block(side*19.5,-.07,z,16,.139,3.62,0x777e82,M.CONCRETE);
    for(const d of [-1,1]){
      m.block(side*19.5,1.65,z+d*1.88,16,3.3,.18,0x747e82,M.CONCRETE);
      m.block(side*19.5,.77,z+d*1.78,16,.51,.035,accent);
      for(let k=0;k<5;k++)m.block(side*11.47,.26+k*.42,z+d*1.81,.13,.4,.16,k%2?0x222526:0xe7ab39);
    }
    for(let k=0;k<3;k++)m.block(side*(13.5+4*k),2.83,z,.19,.09,2,0xe5f5ff,M.LIT);
  }
  // Each wall uses a common local frame, facing inward.
  for(const [x,z,a,w] of [[0,6.02,PI,23.8],[0,-13.05,0,23.8],[11.7,-3.5,PI/2,19],[-11.7,-3.5,-PI/2,19]]){
    if(x&&r.through)continue;
    const b=new Mesh();
    b.block(0,1.87,0,w,3.74,.4,old?0xbcb39b:0xe3e5df,M.CONCRETE);
    b.block(0,.57,.21,w,1.14,.025,old?0x5c766c:accent,M.CONCRETE);
    b.block(0,1.26,.21,w,.075,.03,accent);
    b.block(0,.15,.22,w,.3,.045,0x373f43);
    for(let i=-1;i<=1;i++){
      const u=i*6.34;
      if(i||x||r.uturn&&z>0)sign(b,i===0&&r.uturn&&z>0?47:i===0?26:i>0?25:old?37:r.site==='lift'?39:38,u,2.24,.23,3.3,.83);
      if(!i&&!x&&!(r.uturn&&z>0))continue;
      b.block(u,3.05,.29,2.6,.11,.23,trim);
      b.block(u,3.02,.42,2.41,.065,.055,old?0xffdb9c:0xe6ffff,M.LIT);
      if(old){
        b.tube([u+2.45,.04,.28],[u+2.45,3.38,.28],.083,0x943731,M.MAT);
        for(let j=0;j<5;j++)b.block(u+2.45,j*.66+.22,.28,.21,.057,.215,0x504c45);
      }else{
        for(const s of [-1,1])b.block(u+s*1.56,2.87,.26,.13,.09,.1,s>0?0xed3435:0x2bff96,M.LIT);
      }
    }
    serviceWall(b,r,w);
    m.join(b,x,0,z,a);
  }
}
export function surroundings(r){
  const m=new Mesh(),rand=rnd(48);
  if(r.place.indoor)garage(m,r);else outdoors(m,r);
  if(!r.street&&!r.through&&!r.uturn&&!r.race)for(const [x,z] of planters){
    if(!r.place.indoor)planter(m,x,z,rand);
    else{
      m.block(x,1.72,z,1.24,3.44,3.9,0xc8c9c3,M.CONCRETE);
      m.block(x,.61,z,1.25,1.22,3.91,r.place.accent);
      sign(m,53,x-Math.sign(x)*.636,2.04,z,2.42,.6,Math.sign(x)*PI/2);
    }
  }
  for(const [i,[x,z]] of r.posts.entries()){
    if(r.place.indoor)m.join(pier(x,z,i,r));
    else{
      m.block(x,.33,z,.58,.66,.66,0x898986,M.CONCRETE);
      m.tube([x,.32,z],[x,2.15,z],.052,trim);
      for(const side of [0,PI])sign(m,r.site==='lot'?43:30,x,2,z+cos(side)*.07,1.39,.38,side);
    }
  }
  if(r.site==='lift')for(let j=-3;j<=3;j++){
    const x=j*2.68;
    for(const dx of [-1.34,1.34]){
      m.block(x+dx,1.49,5.57,.13,2.98,.22,trim);
      m.block(x+dx,1.66,4.98,.07,.09,1.33,0xb8b9bb);
    }
    m.block(x,1.63,5.56,2.64,.14,.26,0xd89b2c);
    sign(m,31,x,1.89,5.38,1.44,.38,PI);
  }
  return m;
}
// Ceiling and upper decks are hidden only from cameras above the roof.
export function overhead(r){
  const m=new Mesh();
  if(!r.place.indoor)return m;
  const lift=r.site==='lift',h=lift?5.28:3.61;
  m.block(0,h,-3.55,24,.18,19.5,0xa4aaa8,M.CONCRETE);
  for(let j=-2;j<=2;j++){
    const z=j*4-3.6;
    sprinklers(m,h,z);
    m.block(0,h-.23,z,23,.39,.37,0xbebcb4,M.CONCRETE);
    for(const offset of [.46,.71])m.tube([-11.52,h-.45,z+offset],[11.52,h-.45,z+offset],.079,0xb42c22,M.MAT,8);
    for(let i=-2;i<=2;i++){
      m.block(i*4.68,h-.49,z,2.67,.096,.17,0x505359);
      m.block(i*4.68,h-.55,z,2.54,.065,.16,0xf6fcff,M.LIT);
    }
  }
  for(const s of [-1,1]){
    m.block(s*5.8,h-.55,-3,.56,.24,19,0x7d898d);
    sign(m,s>0?25:29,0,2.63,-6.8+.01*s,3.15,.69,s>0?0:PI);
  }
  if(lift)for(let j=-3;j<=3;j++){
    const x=j*2.68;
    m.block(x,2.27,2.48,2.66,.16,5.45,0x65747f);
    for(const s of [-1,1])m.block(x+1.29*s,2.39,2.48,.082,.32,5.45,0xe2a11b);
    for(let k=-5;k<=5;k++)m.block(x+.228*k,2.26,-.26,.11,.156,.03,0xf3bc2e);
    sign(m,39,x,2.54,-.19,1.72,.4,PI);
  }
  return m;
}

// Outdoor approaches are continuous with the parking area. Every raised
// island below has a matching collision footprint in the course data.
// Entrance landmarks sit on the islands, inside the same collision outline.
function entrance(m,key,o,accent){
  const {z,side:s,edge,width}=o,face=z-o.length/2;
  const at=d=>edge+s*d,reach=width-.32;
  if(key==='estate'){
    // Low masonry boundary, coping stones, open pickets and courtyard lamps.
    for(let d=3.77;d<reach;d+=2.03){
      const x=at(d);
      m.block(x,1.18,z,.31,1.21,.38,0xaf977e,M.CONCRETE);
      m.block(x,1.83,z,.44,.11,.48,trim);
      m.block(x,2.02,z,.235,.27,.235,0xffedb0,M.LIT);
      m.block(x,2.18,z,.32,.061,.32,trim);
      if(d+2.03>reach)break;
      m.block(at(d+1),.78,z,2.03,.36,.26,0x9b8872,M.CONCRETE);
      m.block(at(d+1),1.61,z,2.03,.06,.074,trim);
      for(let j=1;j<=7;j++)m.block(at(d+j*.251),1.32,z,.039,.796,.038,trim);
    }
  }else if(key==='campus'){
    for(let d=3.86;d<reach;d+=.96){
      m.block(at(d),1.11,face+.45,.096,1.09,.096,orange);
      m.block(at(d),1.42,face+.45,.101,.116,.101,white);
      if(d+.96<reach)for(const h of [.98,1.56])m.block(at(d+.48),h,face+.45,.96,.07,.063,orange);
    }
    const x=at(Math.min(reach-.28,4.28));
    m.tube([x,.6,z],[x,3.29,z],.074,white);
    for(const [r,y,c] of [[.56,2.91,0xbf321e],[.47,2.91,white]]){
      m.tube([x,y,z-.1],[x,y,z-(r>.5?.17:.19)],r,c,M.MAT,24);
    }
    sign(m,43,x,2.91,z-.196,.737,.285,PI);
  }else if(key==='parcel'){
    for(let d=4.03;d<reach;d+=1.13){
      const x=at(d);
      m.block(x,.682,z,.99,.15,1.13,0x91603b);
      for(let j=0;j<(d<5?2:3);j++){
        const y=1.016+j*.537;
        m.block(x,y,z,.936,.519,1.04,j%2?0xae743e:0xc49961);
        m.block(x,y,z,.095,.526,1.05,0xe1ba84);
        m.block(x+s*.248,y,z-.524,.227,.14,.012,0xeee9dc);
        for(let k=-3;k<=3;k++)m.block(x+s*(.248+k*.025),y,z-.532,.012,.086,.009,night);
      }
    }
  }else if(key==='hotel'){
    for(let d=3.87;d<reach;d+=2.21){
      const x=at(d);
      m.block(x,1.64,z,.172,2.1,.175,0x613325);
      m.block(x,2.66,z-.32,.18,.117,.94,0xd59b46,M.LIT);
      m.tube([x,1.33,z-.63],[x,2.67,z-.63],.024,orange);
      for(const y of [1.79,2.39])m.tube([x,y-.06,z-.63],[x,y+.06,z-.63],.208,0xffbb43,M.LIT);
      m.surf(16,8,(u,v)=>[x+.395*sin(PI*v)*sin(TAU*u),2.09+.35*cos(PI*v),z-.63+.395*sin(PI*v)*cos(TAU*u)],
        0xe33a1b,M.LIT,(u,v)=>[sin(TAU*u),cos(PI*v),cos(TAU*u)]);
      m.block(x,1.56,z-.63,.083,.302,.079,0xe6a83d,M.LIT);
    }
  }else if(key==='games'){
    for(let d=3.91,i=0;d<reach;d+=1.51,i++){
      const x=at(d),col=i%2?0xf3962a:accent;
      m.tube([x,.61,z],[x,3.97,z],.04,white);
      m.block(x,2.74,z-.084,.924,2.26,.068,col);
      for(let j=0;j<3;j++)m.block(x,1.96+j*.186,z-.121,.924,.074,.016,white);
      m.tube([x,3.1,z-.13],[x,3.1,z-.16],.324,white,M.MAT,16);
      m.tube([x,3.1,z-.16],[x,3.1,z-.18],.23,col,M.MAT,16);
    }
  }
}
export function accessRoad(r){
  const m=new Mesh(),random=rnd(901+Number(r.number));
  const {accent,key,front}=r.place,depth=-front-12.85;
  const lit=r.light!=='day',brick=key==='campus',yards=key==='parcel';
  const strip=(x,y,z,w,h,col,mat=M.MAT)=>m.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],
    [x+w/2,y+h/2,z],[x-w/2,y+h/2,z],col,mat,[0,0,1]);
  for(const s of [-1,1]){
    const z=front+depth/2;
    m.block(s*11.68,.102,z,.36,.204,depth,0xadaea7,M.CONCRETE);
    m.block(s*15,-.038,z,6.4,.24,depth,0x898b84,M.CONCRETE);
    for(let j=0;j<depth/9;j++){
      const u=-16.87-j*9;
      m.block(s*12.32,.19,u,1.02,.24,7.87,0x546746);
      m.tube([s*12.31,.15,u],[s*12.31,4.4,u],.064,trim);
      m.block(s*11.85,4.42,u,1.19,.09,.26,trim);
      m.block(s*11.52,4.36,u,.48,.045,.259,0xffdf9c,M.LIT);
      if(j%2===0)tree(m,s*13.39,u-2,random);
      const b=new Mesh(),floors=yards?2:key==='estate'?5+j%4:brick?3:4+j%2;
      const paint=yards?0x727f87:brick?0xac624a:key==='hotel'?0xaa916c:0xc2b49b;
      b.block(0,floors*1.4,0,8.96,floors*2.8,4.44,paint,M.CONCRETE);
      b.block(0,floors*2.8,0,9,.24,4.7,trim);
      for(let k=0;k<floors;k++){
        const y=1.53+k*2.8;
        b.block(0,y-1.19,2.31,8.94,.19,.3,0xdbd7bf,M.CONCRETE);
        for(let n=-1;n<=1;n++){
          const glass=lit&&random()>.7;
          b.block(n*2.92,y,2.24,2.24,1.65,.06,0x34414b);
          for(const a of [-1,1])b.block(n*2.92+a*.537,y,2.28,1.017,1.52,.036,glass?0xf8c177:0x486471,glass?M.LIT:M.MAT);
        }
        if(!yards&&k%2){
          b.block(0,y-.88,2.54,5.98,.136,.85,0xe0ded2);
          for(const a of [-1,0,1])b.block(a*2.9,y-.41,2.89,.064,.84,.06,trim);
          b.block(0,y+.04,2.89,5.97,.077,.08,trim);
        }
      }
      if(yards||j%2){
        b.block(0,2.89,2.47,7.98,.68,.52,accent);
        sign(b,j%3?124:125,0,2.89,2.734,3.08,.61);
        if(yards)for(let k=0;k<11;k++)b.block(0,.25+.21*k,2.4,5.81,.19,.12,0xa6adb2);
      }
      m.join(b,s*17.5,0,u,s*PI/2);
    }
  }
  for(const o of r.fixtures.filter(o=>o.garden||o.gate)){
    const {z,side:s,edge:e}=o;
    const face=z-o.length/2;
    for(let i=.4;i<o.width;i+=.83){
      strip(e+s*i,.18,face-.012,.4,.22,Math.floor(i*1.21)%2?orange:trim);
      if(!o.gate||key==='estate'||key==='hotel'){
        const u=e+s*i;
        m.tube([u,.57,face+.46],[u,.84,face+.46],.365,random()>.5?0x5d8638:0x426a4a,M.MAT,7,.272);
        if(i%2<1)m.tube([u,.83,face+.46],[u,.96,face+.46],.265,0x73904a,M.MAT,7,.072);
      }
    }
    for(const dz of [-1.62,1.62]){
      m.block(e+s*.19,.58,z+dz,.19,1.16,.18,trim);
      for(const y of [.72,.97])m.block(e+s*.19,y,z+dz,.2,.11,.19,orange,M.LIT);
    }
    if(o.gate){
      entrance(m,key,o,accent);
      // Open red-and-white lifting arm, intercom, guard hut and reader.
      const x=e+s*.47;
      m.block(x,.84,z,.51,1.24,.56,yards?orange:accent);
      m.block(x,1.44,z,.53,.21,.59,trim);
      for(let j=0;j<10;j++)m.block(x,1.67+j*.248,z,.108,.247,.12,j%2?0xfbfbeb:0xc82f22);
      m.block(x,1.05,z-.3,.34,.39,.07,night);
      m.block(x,1.06,z-.345,.18,.08,.03,0x51f795,M.LIT);
      const a=e+s*2.23;
      if(s>0){
        m.block(a,1.01,z,2.32,1.32,2.24,0xd8d0bb,M.CONCRETE);
        m.block(a,2.19,z,2.3,1.14,2.12,0x324c59);
        for(const d of [-1,1])for(const k of [-1,1])m.block(a+d*1.12,2.23,z+k*1.04,.112,1.29,.11,trim);
        m.block(a,2.94,z,2.77,.34,2.57,accent);
        sign(m,124,a,2.94,z-1.295,2.22,.32,PI);
      }else{
        m.block(a,1.19,z,.12,2.37,.12,trim);
        m.block(a,2.23,z,2.73,1.42,.13,accent);
        sign(m,124,a,2.51,z-.068,2.49,.61,PI);sign(m,125,a,1.92,z-.068,2.5,.53,PI);
      }
    }else{
      const x=e+s*1.2;
      if(o.width>2.6){
        m.block(x,1.23,z-.86,.073,1.85,.074,trim);
        m.block(x,2.04,z-.86,1.83,.5,.083,accent);
        sign(m,43,x,2.04,z-.905,1.8,.46,PI);
        if(o.width>4.9)tree(m,e+s*3.64,z,random);
      }
      if(o.width>9&&yards)for(let j=0;j<2;j++){
        m.block(o.x,1.18+1.15*j,z,4.46,1.11,2.31,j?0xd17832:0x467999);
        for(let k=-6;k<=6;k++)m.block(o.x+.337*k,1.18+1.15*j,z-1.161,.048,1.02,.035,trim);
      }
    }
  }
  return m;
}
