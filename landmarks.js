import {equipment} from './regions.js';
// Street furniture and buildings are authored in a local frame, facing +Z.
import {Mesh,M} from './mesh.js';
import {sign} from './signs.js';
import {PI,TAU,cos,sin,rnd} from './lot.js';
const black=0x1e292d,metal=0x8c9ba2,ivory=0xf0e6cf,yellow=0xf3ad2e,red=0xc02f22;
function oval(m,x,y,z,w,h,l,c,mat=0){
  m.surf(8,5,(u,v)=>[x+w*cos(TAU*u)*sin(PI*v),y+h*cos(PI*v),z+l*sin(TAU*u)*sin(PI*v)],c,mat,
    (u,v)=>[cos(TAU*u)*sin(PI*v),cos(PI*v),sin(TAU*u)*sin(PI*v)]);
}
function lantern(m,x,y,z){
  m.tube([x,y+.17,z],[x,y+.43,z],.012,black,M.MAT,4);
  oval(m,x,y,z,.187,.224,.183,0xff3620,M.LIT);
  m.tube([x,y-.32,z],[x,y-.18,z],.022,yellow,M.LIT,6,.06);
  for(const s of [-1,1])m.block(x,y+s*.195,z,.178,.023,.164,yellow,M.LIT);
}
function canopy(m,w,d,h,col){
  const n=2*Math.ceil(w/.53);
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5),c=i%2?ivory:col;
    m.block(x,h+.05,0,w/n,.08,d,c);
    m.block(x,h-.076,d*.5,w/n,.253,.048,c);
  }
  for(const s of [-1,1])m.block(s*(w*.49-.036),h/2,-d*.28,.063,h,.063,black);
  m.block(0,h-.055,d*.39,w*.89,.034,.038,0xffd892,M.LIT);
}
function stall(m,w,d,seed){
  const trim=[0xaa2617,0x188071,0xe18a16,0x882831,0x245867,0xda6029][seed%6];
  canopy(m,w,d,2.25,trim);
  const f=d*.5-.114;
  m.block(0,.476,f-.42,w*.92,.93,.791,trim);
  for(let i=0;i<9;i++)m.block(w*(i-4)*.095,.474,f-.017,.041,.92,.042,0x995637);
  m.block(0,.971,f-.425,w*.97,.063,.87,0xd1b58a);
  sign(m,seed%2?58:59,0,.581,f+.02,w*.84,.392);
  for(const s of [-1,1])lantern(m,w*.355*s,1.799,f+.022);
  for(let i=-1;i<=1;i++){
    const x=i*w*.28;
    m.block(x,1.014,f-.406,w*.256,.105,.674,0x4c3932);
    for(let k=0;k<6;k++){
      if(seed%2){
        m.tube([x+(k-2.5)*w*.037,1.105,f-.706],[x+(k-2.5)*w*.037,1.11,f-.06],.012,0xdbb683,M.MAT,4);
        m.block(x+(k-2.5)*w*.037,1.113,f-.421,.081,.066,.342,i?0xc5762a:0xbd461a);
      }else oval(m,x+(k%3-1)*w*.069,1.144,f-.29-Math.floor(k/3)*.22,.106,.111,.106,[0xd83813,0xffb327,0x70ad49][i+1]);
    }
  }
}
function cycle(m,x,z,c){
  for(const s of [-1,1]){
    const u=z+.551*s;
    m.surf(14,5,(t,v)=>[x+.033*sin(TAU*v),.303+(.272+.033*cos(TAU*v))*sin(TAU*t),u+(.272+.033*cos(TAU*v))*cos(TAU*t)],
      black,M.RUBBER,(t,v)=>[sin(TAU*v),cos(TAU*v)*sin(TAU*t),cos(TAU*v)*cos(TAU*t)]);
    for(let i=0;i<5;i++)m.tube([x,.3,u],[x,.3+.268*sin(TAU*i/5),u+.268*cos(TAU*i/5)],.008,metal,M.MAT,3,.008,false);
    m.tube([x,.3,u],[x,.327,z-.067],.027,c,M.PAINT,5);
    m.tube([x,.3,u],[x,.951,z+s*.306],.026,c,M.PAINT,5);
  }
  m.tube([x,.321,z-.068],[x,.93,z-.306],.029,c,M.PAINT,5);
  m.tube([x,.347,z-.061],[x,.786,z+.341],.034,c,M.PAINT,5);
  m.block(x,.949,z-.305,.176,.085,.261,black,M.RUBBER);
  m.tube([x-.257,.965,z+.309],[x+.257,.965,z+.309],.023,black,M.RUBBER,6);
  m.block(x,.793,z+.578,.34,.204,.277,c);
  m.block(x,.896,z+.578,.303,.008,.23,black);
}
export function trolley(m,x=0,z=0){
  for(const s of [-1,1]){
    m.tube([x+s*.26,.195,z-.306],[x+s*.26,1.07,z+.363],.023,metal,M.CHROME,5);
    m.block(x+s*.259,.205,z,.045,.049,.82,metal,M.CHROME);
    m.block(x+s*.258,.731,z,.027,.046,.749,metal,M.CHROME);
    for(const d of [-1,1])m.tube([x+s*.219,.1,z+.301*d],[x+s*.275,.1,z+.301*d],.081,black,M.RUBBER,7);
  }
  for(let k=0;k<5;k++)m.block(x+(k-2)*.118,.673,z+.351,.022,.345,.031,metal,M.CHROME);
  m.block(x,.51,z,.54,.044,.721,metal);
  m.block(x,.852,z,.536,.037,.74,metal,M.CHROME);
  m.block(x,1.048,z+.368,.615,.057,.061,red);
}
function carts(m,w,l){
  const n=Math.max(1,Math.floor(w/.94));
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const x=w*((i+.5)/n-.5),z=l*.5-.62-j*.46;
    trolley(m,x,z);
  }
  m.block(0,1.28,-l*.303,w*.946,2.56,.174,black);
  sign(m,54,0,1.945,-l*.303+.093,w*.912,.464);
}
function elevator(m,w,h,z,col){
  m.block(0,h/2,z,w,h,.18,black);
  for(let j=-1;j<=1;j+=2){
    m.block(w*.218*j,1.049,z+.092,w*.425,2.098,.04,0x75818b,M.TRIM);
    m.block(w*.461*j,1.091,z+.121,w*.047,2.182,.064,0xbab9ac,M.CHROME);
    m.block(w*.398*j,1.095,z+.119,w*.014,1.961,.011,metal);
  }
  m.block(0,2.263,z+.118,w*.87,.221,.06,col);
  m.block(0,2.255,z+.151,.245,.056,.016,0x52fabb,M.LIT);
  sign(m,53,0,(h+2.404)*.5,z+.132,w*.954,h-2.439);
}
function packed(m,w,l,repair){
  for(let j=0;j<Math.ceil(w/.89);j++){
    const x=w*((j+.5)/Math.ceil(w/.89)-.5);
    for(let i=0;i<3;i++){
      const z=(i-1)*l*.288,h=1+(j+i*2)%3;
      if(repair&&(i+j)%2===0){
        for(let k=0;k<=h;k++){
          m.tube([x,k*.258,z],[x,k*.258+.242,z],.35,black,M.RUBBER,13);
          m.tube([x,k*.258+.238,z],[x,k*.258+.25,z],.193,0x0a1117,M.MAT,12);
        }
      }else for(let k=0;k<h;k++){
        const col=repair?0xa12b1c:[0xb88a5c,0xc39a69,0x966a48][(i+j+k)%3];
        m.block(x,k*.532+.28,z,.669,.525,.788,col);
        m.block(x,k*.532+.285,z,.112,.531,.791,repair?metal:0xdbb679);
        m.block(x-.167,k*.532+.33,z+.399,.196,.118,.008,ivory);
      }
    }
  }
}
function planter(m,w,l,seed){
  const random=rnd(seed);
  m.block(0,.255,0,w,.51,l,0xc6bfad,M.CONCRETE);
  m.block(0,.517,0,w-.146,.05,l-.146,0x423b29);
  for(let j=0;j<38;j++){
    const x=(random()-.5)*(w-.49),z=(random()-.5)*(l-.49),h=random()*.402;
    // Branch whorls, narrow leaves and clusters of five petals.
    const y=.816+h;
    for(let k=0;k<12;k++){
      const a=j*1.66+2.4*k,dx=cos(a),dz=sin(a),r=.242-.009*k,b=y-.182+.019*k;
      m.quad([x,.532,z],[x+r*.63*dx+.081*dz,b-.055,z+r*.63*dz-.081*dx],
        [x+r*dx,b+.054,z+r*dz],[x+r*.63*dx-.081*dz,b-.055,z+r*.63*dz+.081*dx],
        [0x284d35,0x4d7137,0x608035,0x749344,0x478153][(j+k)%5],M.MAT,[dx,.5,dz]);
    }
    if(j%3===0){
      m.tube([x,.54,z],[x,y+.048,z],.012,0x487e36,M.MAT,4,.012,false);
      for(let k=0;k<5;k++){
        const a=k*TAU/5,dx=cos(a)*.086,dz=sin(a)*.086;
        m.quad([x,y+.048,z],[x+.55*dx+.38*dz,y+.073,z+.55*dz-.38*dx],
          [x+dx,y+.091,z+dz],[x+.55*dx-.38*dz,y+.073,z+.55*dz+.38*dx],
          [0xfbc76a,0xf5eadb,0xe1896c][j%5%3],M.MAT,[0,1,0]);
      }
    }
  }
}
export function island(m,o,route){
  const {feature,width:w,length:l}=o,place=route.place,h=2.89;
  const b=new Mesh(),front=l*.5;
  b.block(0,.087,0,w,.174,l,0xb2b1a8,M.CONCRETE);
  for(const d of [-1,1])b.block((w*.5-.043)*d,.176,0,.083,.03,l,yellow);
  const prop=new Mesh();
  if(route.venue&&feature===route.venue)equipment(prop,place,w,l);
  else if(feature==='garden')planter(prop,w,l,+route.number);
  else if(feature==='cart')carts(prop,w,l);
  else if(feature==='bikes'){
    const n=Math.floor(w/.66);
    for(let i=0;i<n;i++)cycle(prop,w*((i+.5)/n-.5),front-1.08,[0xf8c126,0x129d9f,0x2a8cdc][i%3]);
    prop.block(0,1.11,-front+.2,w,2.22,.18,0x5c6b67);
    sign(prop,60,0,1.74,-front+.305,w*.92,.41);
  }else if(feature==='stall')stall(prop,w,l,o.variant??(+route.number+(o.z>0?1:0)));
  else if(feature==='bus'){
    const d=Math.min(2.4,l),back=-d*.5+.16;
    // Glazed shelter, timetable, seats and a two-sided destination board.
    prop.block(0,2.59,0,w,.156,d,0x167275,M.TRIM);
    for(let i=0;i<7;i++)prop.block(w*(i-3)*.14,2.676,0,.044,.03,d,metal);
    for(const s of [-1,1]){
      prop.block(s*w*.427,1.28,back,.12,2.56,.151,metal,M.TRIM);
      prop.block(s*w*.427,1.28,d*.32,.082,2.56,.084,metal,M.TRIM);
      sign(prop,117,0,2.363,s*(d/2-.031),w*.78,.34,s>0?0:Math.PI);
      prop.block(0,2.365,s*(d/2-.091),w*.8,.378,.09,black);
    }
    prop.block(0,1.411,back,w*.823,1.882,.083,0x416975,M.GLASS);
    sign(prop,104,0,1.495,back+.066,w*.72,.87);
    sign(prop,114,0,1.451,back-.068,w*.72,.922,Math.PI);
    const seats=Math.max(1,Math.floor(w/.77));
    for(let j=0;j<seats;j++){
      const x=w*((j+.5)/seats-.5)*.81;
      prop.block(x,.452,.019,.517,.122,.48,0xe08e47);
      prop.block(x,.231,.019,.119,.447,.196,metal);
    }
  }
  else if(feature==='cargo'||feature==='repair')packed(prop,w,l,feature==='repair');
  else if(feature==='quay'){
    for(let j=-1;j<=1;j++){
      const z=j*l*.33;
      prop.tube([0,0,z],[0,.711,z],.163,0x1a282c);
      prop.tube([0,.69,z],[0,.825,z],.238,yellow);
      for(let k=0;k<3;k++)prop.tube([0,.32+k*.099,z],[0,.411+k*.099,z],.227,0xab895c,0,10);
    }
  }else{
    prop.block(0,h*.5,0,w,h,l-.378,place.accent,M.CONCRETE);
    if(feature==='lobby')elevator(prop,w*.98,h,front-.174,place.accent);
    else if(feature==='pipes'){
      for(let i=0;i<4;i++){
        const x=(i-1.5)*w*.207;
        prop.tube([x,.12,front-.12],[x,2.801,front-.12],.112,i%2?red:metal,0,10);
        for(let j=0;j<4;j++)prop.block(x,.26+j*.69,front-.12,.237,.061,.232,black);
      }
    }else{
      prop.block(0,1.283,front-.117,w*.935,2.24,.16,black);
      prop.block(0,1.326,front-.025,w*.861,1.88,.026,feature==='controls'?metal:0x091f4e);
      sign(prop,53,0,2.628,front-.068,w*.931,.437);
      sign(prop,54,0,1.447,front-.007,w*.814,.431);
      for(let i=-3;i<=3;i++)prop.block(w*.117*i,2.159,front-.01,.046,.047,.021,feature==='cinema'?yellow:ivory,M.LIT);
      if(feature==='controls')for(let j=-2;j<=2;j++)prop.block(j*w*.134,.882,front,.126,.098,.027,j%2?0x22d894:red,M.LIT);
    }
    for(const d of [-1,1])for(let k=0;k<4;k++)prop.block(d*(w*.5-.045),.16+.246*k,0,.096,.122,l-.338,yellow);
    prop.block(0,h+.013,0,w,.061,l,metal,M.TRIM);
    prop.block(0,h+.042,front-.086,w,.043,.093,ivory,M.LIT);
  }
  b.join(prop,0,.175,0);m.join(b,o.x,0,o.z,o.a);
}

export function facade(m,r,z,orientation){
  const {accent,prop,key}=r.place,b=new Mesh();
  if(r.site==='mall'||key==='tower'){
    b.block(0,1.7,0,9.36,3.4,.17,0x262d36);
    for(const s of [-1,1]){
      if(prop==='aquarium'||prop==='cinema'){
        const x=s*2.433;
        b.block(x,1.726,.09,3.971,2.72,.078,accent);
        sign(b,prop==='cinema'?61:62,x,1.731,.137,3.77,2.527);
      }else{
        elevatorAt(b,s*1.352,2.209,accent);

        for(let j=0;j<12;j++)b.block(s*(2.63+.163*j),1.61,.096,.078,3.185,.086,0xad885a);
        sign(b,s>0?54:28,s*3.537,1.74,.154,1.773,.442);
      }
      b.block(s*4.592,1.612,.091,.067,3.12,.115,0xffcf96,M.LIT);
    }
    if(prop!=='cinema'&&prop!=='aquarium'){
      b.block(0,1.175,.154,.173,.522,.023,metal,M.CHROME);
      b.block(0,1.276,.173,.092,.093,.025,0xffc73e,M.LIT);
    }
    b.block(0,3.29,.097,9.3,.207,.18,accent);
    b.block(0,3.176,.171,9.28,.037,.081,ivory,M.LIT);
  }else if(r.site==='old'){
    b.block(0,1.5,0,5.82,3,.134,0x474d4b);
    for(let i=0;i<24;i++)b.block(0,.103+i*.102,.101,5.48,.081,.088,i%3?0x888c83:0x727d78,M.TRIM);
    sign(b,53,0,2.74,.114,3.077,.489);
    sign(b,54,0,1.612,.163,2.04,.523);
    for(const s of [-1,1]){
      b.block(s*2.804,1.321,.087,.154,2.642,.136,0x233638);
      for(let i=0;i<5;i++)b.block(s*2.804,.206+.239*i,.162,.14,.114,.018,yellow);
    }
  }else{
    for(let j=-2;j<=2;j++){
      b.block(j*2.11,1.49,0,1.995,2.944,.22,0x78898c,M.TRIM);
      for(let i=0;i<5;i++)b.block(j*2.11,.563+.128*i,.128,1.69,.074,.053,black);
      sign(b,j===0?53:39,j*2.11,2.16,.142,1.87,.432);
    }
  }
  m.join(b,0,0,z,orientation);
}
function elevatorAt(b,x,w,accent){
  const m=new Mesh();
  elevator(m,w,3.074,.057,accent);
  if(x>0)sign(m,79,0,2.739,.202,2.115,.643);
  b.join(m,x);
}
function stop(m,w){
  m.block(0,1.373,-.537,w,2.616,.124,black);
  m.block(0,2.746,0,w+.27,.155,1.474,0x385755);
  m.block(0,2.665,.683,w+.193,.042,.062,0xffedbd,M.LIT);
  for(let j=-1;j<=1;j++){
    const x=j*w*.309;
    m.block(x,1.577,-.455,w*.298,1.882,.069,0xf2ead8);
    sign(m,j===0?53:54,x,2.171,-.413,w*.275,.456);
    for(let i=0;i<7;i++)m.block(x,1.114+.112*i,-.406,w*(i%3===1?.197:.246),.035,.014,0x385168);
    m.block(x,.22,.096,.083,.44,.496,black);
  }
  for(let j=0;j<4;j++)m.block(0,.472,-.121+.141*j,w*.91,.068,.116,0xa46845);
}
export function sidewalk(m,r,s,z){
  const {prop,key}=r.place,angle=s>0?PI:0;
  const random=rnd(71+Number(r.number));
  const b=new Mesh();
  const x=Number(r.number)%2===1?-.83:.83;
  if(r.venue){
    for(const x of [-7.8,6.8]){
      const set=new Mesh();
      equipment(set,r.place,3.1,1.86);
      b.join(set,x,0,-.27);
    }
    for(const d of [-1,1])b.block(d*2.65,1.75,-.62,.094,3.5,.094,metal);
    sign(b,124,0,2.86,-.56,5.46,1.35);
    sign(b,54,0,1.89,-.56,3.17,.68);
  }else if(prop==='stall'){
    for(let j=-3;j<=3;j++){
      const a=new Mesh();
      stall(a,2.722,1.793,j+5);
      b.join(a,x+j*3.39,0,-.093);
    }
    for(let j=-7;j<=7;j++){
      const h=2.975+.236*Math.cos(j*.91);
      lantern(b,j*1.43,h,-.6);
      if(j<7)b.tube([j*1.43,h+.397,-.6],[(j+1)*1.43,3.372+.236*Math.cos((j+1)*.91),-.6],.014,black,M.MAT,4);
    }
  }else if(prop==='bus'){
    const shelter=new Mesh();
    stop(shelter,6.1);b.join(shelter,x*3.4,0,.092);
    for(let i=0;i<5;i++)cycle(b,-Math.sign(x)*(3.41+i*.873),0,i%2?yellow:0x19add1);
  }else if(prop==='quay'){
    for(let j=-6;j<=6;j++){
      b.block(j*2,.569,.536,.114,1.138,.128,metal);
      for(const y of [.403,.985])b.block(j*2,y,.536,2.02,.062,.064,metal);
      if(j%2===0)b.block(j*2,1.178,.536,.235,.137,.239,ivory,M.LIT);
    }
  }else if(key==='depot'){
    for(let j=-2;j<=2;j++){
      const c= j%2?0x285365:0x9f3c23;
      b.block(j*5.23,1.191,-.323,5.12,2.382,2.04,c);
      for(let k=-9;k<=9;k++)b.block(j*5.23+k*.254,1.191,.743,.067,2.238,.111,c);
      sign(b,53,j*5.23,1.398,.815,2.45,.606);
    }
  }else if(prop==='garden'){
    for(let j=-2;j<=2;j++){
      const bed=new Mesh();
      planter(bed,3.94,1.882,118+j);b.join(bed,j*4.82);
    }
  }else{
    if(prop==='shop'){
      const awning=new Mesh();canopy(awning,5.812,1.71,2.718,0x0c8073);
      sign(awning,53,0,2.207,.79,4.387,.683);
      b.join(awning,1.29,0,-.494);
      for(let j=0;j<3;j++){
        b.block(j*1.02,1.037,-.417,.982,2.074,.48,j===1?0xc23222:0xf8eed4);
        for(let k=-2;k<=2;k++)for(let row=0;row<4;row++)
          b.block(j*1.02+k*.165,1.18+row*.215,-.158,.115,.184,.093,[0xe98a11,0x2371aa,red][(row+k+3)%3],M.LIT);
      }
    }else{
      const shop=new Mesh();stall(shop,3.166,1.876,Number(r.number));b.join(shop,x*1.36);
    }
    for(let i=0;i<7;i++)cycle(b,-9+i*.921,.041,[0x18baba,yellow,red][Math.floor(random()*3)]);
  }
  m.join(b,0,.128,z+s*1.72,angle);
}

// A river crossing seen from the driver's seat and down the promenade.
export function waterfront(m,z){
  const random=rnd(528);
  m.block(0,-.073,z+14,86,.129,24,0x2e7184,M.WATER);
  for(let j=-12;j<=12;j++){
    const h=3+random()*16,x=j*3.91;
    m.block(x,h*.5,z+28.1,3.71,h,3.8,j%3?0x596f7f:0xa69986,M.CONCRETE);
    for(let y=2;y<h-1;y+=1.61){
      m.block(x,y,z+26.19,3.16,.79,.072,j%2?0x4b5864:0x385065,M.GLASS);
      if(random()<.58)m.block(x-1.01+random()*2,y,z+26.122,.65,.68,.084,0xffdb8a,M.LIT);
    }
  }
  m.block(0,1.78,z+17,85,.341,1.79,0x929791,M.CONCRETE);
  for(const s of [-1,1]){
    const x=s*10.7;
    m.block(x,5.17,z+16.6,.629,10.37,.73,0xe9dfd0);
    m.block(x,10.3,z+16.6,.652,.129,.837,0xff5f29,M.LIT);
    for(let j=-6;j<=6;j++)if(j){
      m.tube([x,8+.36*Math.abs(j),z+16.6],[x+1.568*j,1.95,z+16.6],.039,0xf1e5ce,M.MAT,4);
    }
  }
  for(let i=-14;i<=14;i++){
    m.block(i*2.46,2.12,z+16.14,.075,.48,.096,metal);
    m.block(i*2.46,2.36,z+16.14,.131,.082,.126,0xffde87,M.LIT);
  }
  for(const x of [-6.19,4.81]){
    const b=new Mesh();
    b.surf(16,3,(u,v)=>[2.99*(1-.34*v)*cos(TAU*u),.606-.579*v,.97*(1-.34*v)*sin(TAU*u)],0x962c20,M.PAINT,
      u=>[cos(TAU*u),-.3,sin(TAU*u)]);
    b.block(0,.598,0,5.22,.121,1.29,ivory);
    b.block(.26,1.037,0,3.446,.826,1.354,ivory);
    for(let j=-2;j<=2;j++)b.block(.26+j*.648,1.114,-.697,.574,.473,.054,0x1c445e,M.GLASS);
    b.block(.26,1.488,0,3.771,.162,1.651,0x1c7086);
    b.block(.52,1.946,0,.079,.942,.066,metal);
    b.block(.76,2.252,0,.466,.261,.041,red);
    m.join(b,x,0,z+5.27,x*.019);
  }
}
