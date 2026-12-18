import {Mesh,M} from './mesh.js';
import {LOT,PI,TAU,sin,cos,rnd} from './lot.js';
import {sign} from './signs.js';
import {panorama} from './regions.js';

const iron=0x34414a,black=0x192326,steel=0x98abae,bronze=0xb69a6c,cream=0xeee7d0;
const red=0xb83221,gold=0xf7b728,white=0xd8eff3,teal=0x278479;
const front=[0,0,1];
function panel(m,x,y,z,w,h,color,mat=M.MAT){
  const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2;
  m.quad([a,l,z],[b,l,z],[b,t,z],[a,t,z],color,mat,front);
}
function disk(m,x,y,z,r,color,mat=M.MAT,n=12){
  m.surf(n,1,(u,v)=>[x+r*v*sin(TAU*u),y+r*v*cos(TAU*u),z],color,mat,front);
}
function hoop(m,x,y,z,r,t,color,mat=M.MAT){
  m.surf(24,1,(u,v)=>[x+(r+v*t)*sin(TAU*u),y+(r+v*t)*cos(TAU*u),z],color,mat,front);
}
function screen(m,x,y,z,w,h,id){
  m.block(x,y,z,w+.065,h+.067,.064,black,M.TRIM);
  sign(m,id,x,y,z+.035,w,h);
}
// Each wall is built in local coordinates, with the aisle facing +Z.
function lobby(m,r){
  const {accent,prop}=r.place;
  if(prop==='cinema'||prop==='aquarium'){
    for(const s of [-1,1])for(let j=0;j<13;j++){
      const x=s*(.49+.319*j);
      for(const y of [.322,3.102])disk(m,x,y,.164,.038,prop==='cinema'?0xffc36e:0x9cfeff,M.LIT);
    }
    return;
  }
  for(const s of [-1,1]){
    const x=1.352*s;
    // Brushed steel lift doors, warning decals, light box and sill grooves.
    for(const t of [-1,1]){
      const u=x+t*.467;
      m.block(u,1.052,.174,.91,2.09,.018,0x848e91,M.TRIM);
      for(let k=-4;k<=4;k++)panel(m,u+.091*k,1.052,.186,.082,2.062,[0x87969a,0x94a0a1,0x7e8b91][Math.abs(k+t)%3],M.TRIM);
      panel(m,u,.135,.19,.913,.24,iron,M.TRIM);
      panel(m,u,.239,.192,.894,.014,bronze,M.CHROME);
      sign(m,73,u,1.135,.193,.395,.098);
      m.block(x+1.059*t,1.076,.206,.026,2.141,.026,0xffdfa1,M.LIT);
    }
    m.block(x,.012,.19,2.089,.019,.139,steel,M.CHROME);
    for(let k=0;k<3;k++)m.block(x,.024,.159+k*.038,1.956,.006,.013,iron);
    screen(m,x,2.261,.223,.489,.139,127);
    screen(m,s*3.56,2.586,.151,1.789,.434,s>0?124:125);
    if(s>0){
      // Wall-mounted payment terminal, backlight, reader and receipt slot.
      const u=3.546;
      m.block(u,.837,.192,.739,1.654,.138,0x444f55,M.TRIM);
      m.block(u,1.173,.263,.651,.782,.045,black);
      sign(m,65,u,1.438,.292,.532,.133);
      panel(m,u,1.118,.293,.528,.441,0xaee2d6,M.LIT);
      for(let i=0;i<5;i++)panel(m,u-.121,1.25-.056*i,.297,.21-(i%3)*.026,.018,teal);
      for(let k=0;k<11;k++)for(let j=0;j<11;j++)if((k*k+j*(2+k))%7>2)panel(m,u+.038+k*.017,1.045+j*.017,.297,.017,.017,iron);
      panel(m,u,.632,.265,.496,.036,black);
      panel(m,u,.585,.271,.213,.094,cream);
      panel(m,u,.277,.265,.52,.032,accent,M.LIT);
      disk(m,u+.159,.745,.27,.027,0x49f694,M.LIT);
    }else{
      screen(m,-3.55,1.07,.177,1.62,.504,104);
      panel(m,-3.55,.753,.155,1.69,.04,0xffd492,M.LIT);
    }
  }
  m.block(0,1.225,.212,.179,.449,.068,black,M.TRIM);
  for(const h of [1.147,1.296]){
    disk(m,0,h,.252,.056,steel,M.CHROME);
    disk(m,0,h,.257,.036,h<1.2?gold:0x85c6c4,M.LIT);
  }
}
function utility(m,r){
  const board=r.place.key==='flats'?81:125;
  for(const s of [-1,1]){
    const x=3.627*s;
    // Butterfly valve, flanged coupling and pressure gauge.
    m.tube([x,.051,.094],[x,3.33,.094],.087,0x9c3f2b,M.MAT,12);
    for(const y of [.27,.94,1.147,2.06,2.872]){
      m.tube([x,y,.094],[x,y+.07,.094],.126,iron,M.TRIM,12);
      for(const a of [-1,1])panel(m,x+a*.061,y+.037,.221,.026,.044,steel);
    }
    const y=1.43;
    m.tube([x,y,.112],[x,y,.256],.051,iron);
    hoop(m,x,y,.254,.165,.031,red);
    for(let k=0;k<5;k++)m.tube([x,y,.251],[x+.18*cos(TAU*k/5),y+.18*sin(TAU*k/5),.251],.014,red,M.MAT,5);
    m.tube([x,1.784,.112],[x,1.784,.218],.114,iron);
    disk(m,x,1.784,.224,.097,cream);
    m.tube([x,1.784,.227],[x-.049,1.838,.227],.008,red);
    screen(m,x,2.353,.191,.896,.206,76);
    screen(m,5.858*s,1.46,.108,2.33,.49,s>0?board:80);
    for(let i=0;i<4;i++){
      const v=2.43+i*.057;
      m.tube([2.88*s,v+.395,.183],[3.28*s,v+.265,.183],.014,black,M.RUBBER,4);
      m.tube([3.28*s,v+.265,.183],[4.191*s,v+.272,.183],.014,black,M.RUBBER,4);
    }
  }
  // Faded warning tape and rivets along the old rolling shutter.
  for(let j=-12;j<=12;j++){
    const x=j*.216;
    panel(m,x,.104,.154,.217,.089,j%2?gold:black);
    disk(m,x,.228,.154,.016,black,M.RUBBER,6);
  }
  for(let k=-1;k<=1;k++)panel(m,k*.013,1.129,.156,.005,1.743,0x48433d);
  screen(m,0,2.162,.164,1.29,.24,board);
}
function stacker(m){
  for(let i=-3;i<=3;i++){
    const x=i*2.68;
    screen(m,x,1.365,5.383,1.058,.245,i===0?75:74);
    // A captive roller chain running through both guides of each platform.
    const u=x+1.34;
    m.block(u,1.42,5.436,.112,2.83,.088,black,M.TRIM);
    for(let j=0;j<21;j++)panel(m,u,.113+j*.128,5.386,.084,.045,steel,M.CHROME);
    for(let k=-1;k<=1;k+=2){
      const v=x+k*.948;
      m.block(v,1.641,5.431,.347,.215,.075,iron,M.TRIM);
      for(const a of [-1,1])disk(m,v+a*.104,1.643,5.388,.031,steel,M.CHROME,8);
      panel(m,v,1.621,5.384,.057,.114,i%3?gold:red,M.LIT);
    }
    m.tube([u,2.454,5.463],[u,2.454,5.335],.16,0x465869,M.TRIM,16);
    disk(m,u,2.454,5.33,.094,bronze,M.CHROME);
    disk(m,u,2.454,5.324,.032,black);
    for(const s of [-1,1]){
      m.block(x+.844*s,.019,4.175,.455,.033,2.015,iron,M.TRIM);
      for(let j=0;j<12;j++)m.block(x+.844*s,.042,3.25+.164*j,.423,.022,.062,0x68767b,M.TRIM);
    }
  }
}
function column(m,x,z,index,r){
  const old=r.site==='old';
  for(const side of [-1,1]){
    const u=x+.271*side;
    m.block(u,.593,z,.025,1.023,.672,black,M.RUBBER);
    for(const t of [-1,1]){
      m.block(u,1.008,z+.314*t,.024,1.673,.029,steel,M.TRIM);
      for(const y of [.181,.971,1.789])m.block(u,y,z+.33*t,.031,.027,.025,black);
    }
    const a=side>0?0:PI;
    sign(m,126,x,1.639,z+.321*side,.491,.169,a);
    m.block(x,1.406,z+.332*side,.492,.051,.036,r.place.accent);
    if(index%2===0)sign(m,old?76:72,x+.296*side,1.791,z,.544,.148,-side*PI/2);
  }
  const t=index%2?1:-1;
  m.block(x+.271*t,2.65,z-.189,.024,1.785,.043,old?black:steel);
  m.block(x+.276*t,2.204,z-.185,.043,.252,.179,iron,M.TRIM);
  m.block(x+.305*t,2.255,z-.189,.024,.049,.117,index%3?0x4effb6:0xf45232,M.LIT);
}
function garage(m,r){
  for(const side of [-1,1]){
    if(side===1&&r.uturn)continue;
    const b=new Mesh();
    if(r.site==='old')utility(b,r);
    else if(r.site==='mall'||r.place.key==='tower')lobby(b,r);
    else for(let i=-2;i<=2;i++){
      screen(b,2.11*i,1.416,.164,1.56,.334,i%2?69:73);
      for(const s of [-1,1])b.block(i*2.11+.924*s,1.526,.141,.037,2.853,.036,gold);
    }
    for(const s of [-1,1]){
      const x=s*6.31;
      screen(b,x,2.83,.08,1.34,.277,r.site==='lift'?68:r.site==='old'?84:s>0?66:64);
      if(r.site==='mall')for(let i=-2;i<=2;i++){
        b.block(x+i*.357,1.514,.012,.32,.226,.04,0x323e48,M.TRIM);
        panel(b,x+i*.357,1.544,.036,.21,.02,i%3?0x43eea3:red,M.LIT);
      }
    }
    m.join(b,0,0,side>0?5.781:-12.813,side>0?PI:0);
  }
  if(r.site==='lift')stacker(m);
  const piers=[...r.posts,...r.fixtures.filter(o=>o.kind==='post').map(o=>[o.x,o.z])];
  piers.forEach(([x,z],i)=>column(m,x,z,i,r));
}

// Long views along the kerb have their own cross street, skyline and signal
// gantry. All decoration is outside the drivable bounds and walking strips.
function horizon(m,r,s,random){
  const b=new Mesh(),lit=r.light==='night';
  if(r.venue)b.join(panorama(r,2*s),0,0,-1.91);
  else for(let i=-5;i<=5;i++){
    const x=6.32*i,h=8+random()*22;
    b.block(x,h*.5,-5,6.24,h,6.2,[0x92a0a6,0xb2a59a,0x849094][(i+6)%3],M.CONCRETE);
    b.block(x,h+.36,-4.85,4,.86,3.51,iron);
    for(let y=2;y<h-1;y+=2.04){
      panel(b,x,y,-1.89,5.74,1.051,0x374f62,M.GLASS);
      for(let j=-2;j<=2;j++){
        const u=x+j*1.062;
        panel(b,u,y,-1.88,.087,1.061,0xb1afb2);
        if(lit&&random()<.34)panel(b,u+.51,y,-1.86,.914,1,0xffd384,M.LIT);
      }
    }
  }
  if(r.street){
    for(const x of [-7.42,7.42])b.tube([x,0,10],[x,6.17,10],.124,iron,M.TRIM,10,.078);
    b.block(0,6.17,10,15,.132,.148,iron);
    screen(b,0,5.419,10.12,4.93,1.23,35);
    for(const x of [-4.3,4.3]){
      b.block(x,5.71,10.113,1.506,.582,.266,black);
      for(let i=-1;i<=1;i++)disk(b,x+i*.438,5.71,10.256,.163,i===s?(i>0?0x36fa88:0xff4021):0x25272c,i===s?M.LIT:M.MAT);
    }
  }
  // Intersect the skyline with a pavement instead of terminating the
  // carriageway in sky. Continue the quay railing beyond the playable block.
  if(r.street){
    b.block(0,-.014,1.565,61,.119,7.164,0x737870,M.CONCRETE);
    if(!r.venue)for(let j=-5;j<=5;j++){
      const x=6.32*j;
      b.block(x,1.587,-1.62,6.18,3.09,.47,iron);
      sign(b,[32,33,34,36,49,50][(j+5)%6],x,2.689,-1.351,5.868,.778);
      for(let k=-2;k<=2;k++)panel(b,x+k*1.115,1.207,-1.364,1.044,1.989,k%3?0x4e5d66:0x8a7460,M.GLASS);
    }
    for(let i=0;i<10;i++)b.block(0,.028,7.06+i*.381,11.29,.017,.211,0xd7d7cc);
    for(const x of [15.6,20.4,25.2,30.3]){
      for(const z of [6.67,(r.place.front??-7)-.77]){
        m.tube([s*x,.05,z],[s*x,4.84,z],.087,iron,M.TRIM,8,.046);
        m.block(s*x,4.854,z-Math.sign(z)*.57,.27,.115,1.562,steel);
        m.block(s*x,4.764,z-Math.sign(z)*.926,.235,.068,.668,0xffdda6,M.LIT);
        m.block(s*x,2.921,z,.087,1.734,.583,r.place.accent);
        sign(m,35,s*x-.055*s,3.134,z,.522,.189,s*PI/2);
      }
    }
    if(r.place.prop==='quay')for(let i=0;i<12;i++){
      const x=(13+i*2)*s;
      m.block(x,.654,6.485,.107,1.295,.12,steel);
      for(const y of [.569,1.213])m.block(x,y,6.485,2.028,.072,.072,steel);
    }
  }
  m.join(b,s*(r.street?40:35),0,-3.6,s*PI/2);
}
function shadeTree(m,x,z,random,autumn){
  const leaves=autumn?[0xaf6230,0xcb8b3d,0x91562d,0xdaba58]:[0x4c7539,0x6e8e46,0x325d3e,0x89a146];
  m.tube([x,0,z],[x+.07,3.1,z-.13],.132,0x6b4f3e,M.MAT,9,.094);
  for(let j=0;j<6;j++){
    const a=TAU*j/6,dx=cos(a),dz=sin(a),u=x+dx*1.17,v=z+dz*.97,h=2.68+random()*1.12;
    m.tube([x,1.62+random()*.46,z],[u,h,v],.067,0x503e32,M.MAT,6,.021,false);
    for(let i=0;i<38;i++){
      const f=random()*TAU,r=Math.sqrt(random()),cx=u+r*cos(f),cz=v+r*sin(f),y=h+.83*(1-r*r)+random()*.55;
      const size=.161+random()*.249;
      m.quad([cx-size,y,cz],[cx,y+random()*.45,cz-size],[cx+size,y+.2,cz],[cx,y-.12,cz+size],
        leaves[(j+i)%4],M.MAT,[dx,.83,dz]);
    }
  }
}
function awnings(m,x,j,lit,retail){
  const color=[0xa6392a,0x15766c,0xf89432,0x21596a,0x8d5030,0x285436][j%6];
  // Pitched canvas, under-bracing, chalkboard specials and product shelves.
  for(let k=-6;k<=6;k++){
    const u=x+k*.412,col=k%2?color:cream;
    m.quad([u-.206,2.565,.236],[u+.206,2.565,.236],[u+.206,2.341,1.059],[u-.206,2.341,1.059],col,M.MAT,[0,1,1]);
    panel(m,u,2.261,1.06,.412,.162,col);
  }
  for(const s of [-1,1]){
    const u=x+s*2.455;
    m.tube([u,1.893,.216],[u,2.351,1.053],.019,iron,M.MAT,5);
    m.block(x+s*1.228,2.315,.823,2.282,.037,.041,0xffdfac,M.LIT);
    if(!retail){
      panel(m,x+1.965*s,1.186,.192,1.118,1.941,iron);
      for(let k=0;k<4;k++){
        const h=.324+.456*k;
        panel(m,x+1.965*s,h,.201,1.156,.05,cream);
        for(let i=-2;i<=2;i++)panel(m,x+1.965*s+.204*i,h+.164,.211,.17,.242,
          [0xe59824,0x986144,0x667d93,0xa82834,0xaab666][(i+k+j+2)%5],lit?M.LIT:M.MAT);
      }
    }
    for(const y of [.36,2.128])panel(m,x+s*.666,y,.204,1.144,.096,color);
  }
  screen(m,x+.694,1.216,.257,.912,.246,89+j%7);
  // Apartment laundry and condenser fan grilles.
  for(const s of [-1,1]){
    const u=x+s*2;
    disk(m,u,4.594,.565,.213,0x555957);
    for(const r of [.06,.119,.18])hoop(m,u,4.594,.571,r,.015,steel);
    if(s===1||j%2===1)continue;
    m.tube([x-2.46,5.971,.544],[x-.312,5.971,.544],.019,iron);
    for(let i=0;i<3;i++){
      const a=x-2.075+i*.642;
      const col=[cream,0x53778b,0xe8a28d,0x859a9f][(i+j)%4];
      panel(m,a,5.521,.55,.397,.751,col);
      panel(m,a,5.787,.555,.558,.184,col);
      panel(m,a,5.917,.56,.034,.144,iron);
    }
  }
}
function promenade(b,r,s){
  const {key,prop}=r.place;
  if(prop==='quay'){
    for(const x of [-9.4,-3.39,3.39,9.4]){
      const z=.661;
      hoop(b,x,.768,z,.259,.093,0xe44718);
      for(const t of [-1,1]){
        panel(b,x+.301*t,.768,z+.005,.109,.118,cream);
        panel(b,x,.768+.301*t,z+.005,.118,.109,cream);
      }
      b.block(x,.172,.521,.51,.128,.257,iron);
    }
    screen(b,0,1.683,.568,2.683,.536,s>0?87:107);
    for(const t of [-1,1])b.block(.938*t,.754,.479,.061,1.495,.07,iron);
  }else if(prop==='garden'){
    for(const x of [-7.2,7.2]){
      for(const u of [-1.36,1.36])b.block(x+u,1.377,-.816,.111,2.74,.175,0x865435);
      for(let j=0;j<6;j++)b.block(x,2.767,.583-.295*j,3.311,.131,.174,0x85573a);
      for(const u of [-1.351,1.351])b.block(x+u,2.622,-.091,.135,.161,1.875,0x673f25);
      screen(b,x,2.219,-.659,2.163,.581,x<0?108:85);
    }
  }else if(prop==='bus'){
    const x=((+r.number)%2===1?-1:1)*6.651;
    b.block(x,1.42,.138,.096,2.851,.134,iron);
    screen(b,x,2.524,.268,1.633,.442,111);
    screen(b,x,1.924,.268,1.49,.587,104);
    screen(b,x,1.373,.268,1.37,.285,103);
  }else if(prop==='stall'){
    for(let j=-3;j<=3;j++){
      const x=(+r.number%2===1?-.83:.83)+j*3.39;
      screen(b,x,1.754,.772,1.446,.381,92+j);
      for(let k=-4;k<=4;k++)disk(b,x+k*.273,2.114,.849,.039,k%2?0xfaa649:0xffebb5,M.LIT);
      for(const t of [-1,1])b.block(x+t*.429,1.997,.682,.019,.452,.028,iron);
    }
  }else if(key==='depot'){
    for(let j=-2;j<=2;j++){
      const x=j*5.23;
      for(const u of [-2.243,2.243]){
        b.block(x+u,1.237,.876,.06,2.331,.066,steel,M.CHROME);
        for(const y of [.331,1.081,1.691,2.257])b.block(x+u,y,.897,.19,.065,.096,iron);
      }
      screen(b,x,.675,.84,1.537,.342,j%2?88:101);
    }
  }else{
    // A bank of parcel lockers. Footway traffic passes in front.
    const x=6.6;
    b.block(x,1.149,0,3.298,2.298,.575,black);
    for(let i=-3;i<=3;i++)for(let j=0;j<6;j++){
      const a=x+i*.458,h=.312+j*.349;
      panel(b,a,h,.294,.439,.325,i%3?gold:0xd59f53);
      panel(b,a+.121,h+.013,.303,.03,.063,iron);
    }
    screen(b,x,2.419,.154,3.175,.405,71);
    screen(b,x,1.233,.362,.582,.784,65);
    panel(b,x,1.373,.403,.445,.258,0x7ec0c8,M.LIT);
  }
}
function streets(m,r){
  const random=rnd(731+Number(r.number)),curb=r.street;
  for(const s of [-1,1]){
    const z=s>0?5.98:(r.place.front??LOT.front)-.15,a=s>0?PI:0;
    const local=new Mesh();
    if(!r.venue&&!r.industrial)promenade(local,r,s);
    m.join(local,0,.128,z+s*1.72,a);
    // Road studs, numbered spaces, drainage and kerb ramp warning tiles.
    for(let j=-5;j<=5;j++){
      const x=j*2.24;
      m.block(x,.164,z,.143,.019,.188,steel,M.CHROME);
      m.block(x,.177,z-.058*s,.092,.009,.047,j%3?gold:white,M.LIT);
    }
    if(curb){
      for(const x of [-10.3,10.3]){
        m.block(x,.133,z+.62*s,.65,.016,.717,0xe8b94e);
        for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
          m.block(x+.125*i,.147,z+.62*s+.127*j,.065,.021,.058,0xcba045);
      }
    }
    horizon(m,r,s,random);
    if(r.industrial||r.venue||r.place.prop==='quay'&&s===1)continue;
    const stores=new Mesh();
    for(let j=0;j<6;j++){
      if(j%2===0||!curb)awnings(stores,(j-2.5)*6,j,r.light==='night',curb);
    }
    m.join(stores,0,0,z+s*(curb?3.7:8),a);
    for(const x of [-11.22,11.22,...(r.place.prop==='garden'?[-5,1,6]:[])])
      shadeTree(m,x,z+s*(curb?2.46:4.519),random,+r.number%3===0);
  }
}
export function streetscape(r){
  const m=new Mesh();
  if(r.place.indoor)garage(m,r);else streets(m,r);
  return m;
}
