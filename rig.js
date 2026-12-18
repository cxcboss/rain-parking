import {Mesh,M,tyre} from './mesh.js';
import {boxVan,midHitch} from './freight.js';
import {sign} from './signs.js';

const navy=0x163745,ink=0x19242b,silver=0xbac5cc,ivory=0xf4efdf,amber=0xffaa33;
// Rolled sheet-metal roof with a pressed edge. Rounded corners catch
// the showroom light without extending the vehicle footprint.
function canopy(m,x,y,z,w,l,rise,col){
  m.surf(36,9,(u,v)=>{
    const t=u*2*Math.PI,a=Math.cos(t),b=Math.sin(t);
    const curve=n=>Math.sign(n)*Math.pow(Math.abs(n),.28);
    return [x+curve(a)*w*.5*v,y+rise*Math.sqrt(Math.max(0,1-v**8)),z+curve(b)*l*.5*v];
  },col,M.PAINT,[0,1,0]);
}
function wheelsFor(spec,hero=true){
  return [-1,1].map(side=>{
    const small=spec.id==='trike',w=tyre(side,hero,0);
    if(!small){
      // Pressed steel dish with ventilation holes and recessed hub bolts.
      const drum=(a,b,r,color,mat,n,y=0,z=0)=>w.tube([side*a,y,z],[side*b,y,z],r,color,mat,n);
      drum(.121,.136,.239,0x8e9a9f,M.TRIM,hero?36:18);
      drum(.136,.144,.211,silver,M.CHROME,hero?36:18);
      drum(.144,.157,.115,0x42515a,M.TRIM,hero?24:12);
      drum(.157,.162,.062,silver,M.CHROME,hero?16:8);
      for(let j=0;j<10;j++){
        const t=j*Math.PI/5,y=Math.sin(t),z=Math.cos(t);
        drum(.144,.147,.026,ink,M.MAT,hero?10:5,.172*y,.172*z);
        if(hero)drum(.157,.165,.012,0xb5bfc0,M.CHROME,6,.091*y,.091*z);
      }
    }
    for(let i=0;i<w.data.length;i+=12)for(let k=0;k<3;k++)w.data[i+k]*=spec.wheelScale;
    return w;
  });
}

// A rounded cab-over profile. Vehicle-local Z increases toward the cargo
// doors. The glass, pillars and air deflector follow the same rake.
function truckCab(m,heavy){
  const width=heavy?1.08:.985,front=heavy?-2.35:-2.63,end=heavy?-.18:-.981;
  const paint=heavy?0x127386:0x148764,trim=heavy?0x0f4a5b:0x145646;
  const w=width-.096,belt=heavy?1.49:1.245,header=heavy?2.34:1.956;
  const axle=heavy?-1.56:-1.8,radius=heavy?.478:.419;
  const curve=n=>Math.sign(n)*Math.pow(Math.abs(n),.255);
  function section(rows,col,mat=M.PAINT){
    m.surf(48,rows.length-1,(u,v,i,j)=>{
      const [y,left,right,half]=rows[j],a=u*Math.PI*2;
      return [curve(Math.cos(a))*half,y,(left+right+curve(Math.sin(a))*(right-left))*.5];
    },col,mat,(u,v)=>[Math.cos(u*Math.PI*2),.1,Math.sin(u*Math.PI*2)]);
  }
  section([[.6,front+.157,end-.06,w-.21],[.91,front+.074,end,w-.063],
    [belt-.09,front+.056,end,w],[belt,front+.076,end,w-.012]],paint);
  section([[belt,front+.076,end,w-.012],[belt+.106,front+.089,end,w-.014],
    [header,front+.235,end,w-.048]],0x1c394a,M.GLASS);
  section([[header,front+.235,end,w-.048],[header+.066,front+.183,end,w+.015],
    [header+.143,front+.247,end-.014,w-.009]],paint);
  const roof=header+.14;
  sign(m,118,0,.526,front+.001,.396,.119,Math.PI);
  // Recessed intake, satin trim and a split sun visor.
  for(let j=-6;j<=6;j++)m.block(j*w*.083,(belt+.69)/2,front+.044,.024,belt-.783,.034,0x35414a);
  m.block(0,belt-.048,front+.057,1.39,.059,.043,silver,M.CHROME);
  m.block(0,header-.013,front+.142,1.537,.047,.19,trim,M.PAINT);
  m.block(0,header-.065,front+.158,1.436,.056,.041,ink,M.TRIM);
  canopy(m,0,roof,(end+front+.23)/2,w*2,(end-front-.23),.104,paint);
  // A pressed fairing lifts air over the leading edge of the cargo box.
  const nose=front+.36,tail=end-.052;
  const fair=(u,v)=>[(2*u-1)*(w-.052)*(.9+.1*v),
    roof+.043+(.54-.095*Math.pow(2*u-1,4))*Math.sin(v*1.57),nose+v*(tail-nose)];
  m.surf(14,10,fair,paint,M.PAINT,[0,1,0]);
  for(const s of [-1,1]){
    m.surf(9,1,(u,v)=>{
      const [x,y,z]=fair(s>0?1:0,u);
      return [x,roof+v*(y-roof),z];
    },trim,M.PAINT,[s,0,0]);
    for(const k of [.17,.23])m.surf(1,8,(u,v)=>{const [x,y,z]=fair(.5+s*(k+.016*u),.22+.72*v);return [x,y+.009,z]},trim,M.TRIM,[0,1,0]);
  }
  m.block(0,roof+.223,tail-.02,1.69,.422,.046,trim);
  m.block(0,roof+.54,tail-.27,.67,.066,.38,ink);
  for(let j=-2;j<=2;j++)m.block(0,roof+.579,tail-.27+j*.065,.59,.012,.022,0x536475);
  for(let j=-2;j<=2;j++)m.block(j*w*.337,header+.091,front+.184,.125,.05,.067,amber,M.LIT);
  m.block(0,.458,front+.185,width*1.93,.286,.331,trim);
  m.block(0,.332,front+.12,width*1.84,.078,.22,ink);
  m.block(0,.528,front+.019,.924,.173,.034,ink);
  m.block(0,.521,front+.01,.355,.094,.018,0xffbc45);
  m.block(0,(belt+.66)/2,front+.079,w*1.23,belt-.717,.071,ink);
  for(let j=0;j<5;j++)m.block(0,.718+(belt-.84)*j/4,front+.039,w*(1.05+j*.029),.039,.028,j%2?0x4a555c:silver,M.CHROME);
  m.block(0,belt-.236,front+.02,.167,.114,.033,silver,M.CHROME);
  for(const s of [-1,1]){
    // A-pillar, two-piece mirrors, and crossed wiper arms.
    m.tube([s*w*.871,belt-.05,front+.153],[s*w*.852,header+.026,front+.31],.063,paint,M.PAINT);
    m.tube([s*.38,belt+.014,front+.064],[s*.38+.269,belt+.178,front+.083],.017,ink);
    m.tube([s*.38-.206,belt+.128,front+.073],[s*.38+.317,belt+.19,front+.085],.019,ink);
    m.tube([s*(w-.048),header-.046,front+.52],[s*(width-.079),header-.136,front+.284],.026,ink);
    m.block(s*(width-.065),belt+.404,front+.313,.115,.402,.165,ink);
    m.block(s*(width-.065),belt+.389,front+.4,.101,.304,.022,0x8ca5ae,M.CHROME);
    m.block(s*(width-.061),belt+.124,front+.31,.117,.111,.154,trim);
    m.block(s*w*.796,.801,front+.096,w*.375,.258,.141,ink);
    m.block(s*w*.797,.845,front+.023,w*.318,.105,.038,ivory,M.HEAD);
    m.block(s*w*.897,.729,front+.029,.115,.052,.037,amber,M.LIT);
    m.block(s*w*.756,.47,front+.032,.21,.068,.034,ivory,M.HEAD);
    m.tube([s*(width-.076),belt-.076,front+.532],[s*(width-.076),belt+.1,front+.281],.026,ink);
    m.block(s*(width-.061),belt+.124,front+.393,.095,.087,.012,silver,M.CHROME);
    sign(m,heavy?112:113,s*(w+.01),belt-.225,front+.694,.737,.193,-s*Math.PI/2);
    const door=end-.327;
    m.block(s*(w-.019),belt+.364,door,.09,header-belt+.1,.079,trim);
    m.block(s*w,belt-.204,door-.162,.031,.058,.228,ink);
    m.block(s*(w-.026),belt-.344,(end+front+.38)/2,.058,.088,end-front-.546,ivory);
    // Keep the wheel well open and expose the front hubs.
    for(const [from,to] of [[front+.18,axle-radius],[axle+radius,end]]){
      m.block(s*(w-.048),.735,(from+to)/2,.13,.579,to-from,paint,M.PAINT);
      for(let j=0;j<2;j++)m.block(s*w,.397+.179*j,(from+to)/2,.131,.05,to-from,silver,M.CHROME);
    }
    m.block(s*(w-.065),.6,end-.171,.142,.59,.302,trim);
    spatter(m,s*(w+.021),.573,(axle+radius+end)/2,end-axle-radius,.178);
    m.surf(18,1,(u,v)=>{
      const a=Math.PI*u,r=radius+v*.064;
      return [s*(width-.034),radius-.05+r*Math.sin(a),axle+r*Math.cos(a)];
    },ink,M.TRIM,[s,0,0]);
  }
}

// Ribbed roof and roll-formed door surround. The sockets, cam bars and
// lamps all sit within the existing collision length, even on a bent rig.
function cargoBody(m,heavy){
  const w=heavy?1.11:.985,end=heavy?4.6:2.63,start=heavy?-4.6:-.91;
  const length=end-start,z=(end+start)/2,base=heavy?1.07:.867,roof=heavy?3.186:2.718;
  const tealBlue=heavy?0x13798c:0xf1a521,blue=heavy?0x163a4b:0x105d49;
  const height=roof-base,mid=(base+roof)/2;
  m.block(0,mid,z,w*2-.15,height,length-.203,0xd4dede,M.PAINT);
  m.block(0,base-.111,z,2*w-.094,.208,length-.152,ink);
  m.block(0,roof+.009,z,2*w-.055,.064,length-.073,0xebece7);
  const ribs=heavy?23:10;
  for(let j=1;j<ribs;j++){
    const u=start+length*j/ribs;
    m.block(0,roof+.052,u,2*w-.217,.023,.054,0xb6c3c8);
    for(const s of [-1,1])m.block((w-.072)*s,mid,u,.027,height-.14,.055,0xa7b7ba);
  }
  for(const s of [-1,1]){
    m.block(s*(w-.073),roof+.066,z,.116,.105,length-.134,blue,M.PAINT);
    m.block(s*(w-.048),mid,z,.06,height*.507,length-.24,blue,M.PAINT);
    m.block(s*(w-.034),base+.276,z,.04,.096,length-.223,tealBlue);
    const bands=heavy?16:7;
    for(let j=0;j<bands;j++){
      const u=start+.112+(j+.5)*(length-.224)/bands;
      m.block(s*(w-.035),base-.062,u,.046,.085,(length-.224)/bands-.04,j%2?ivory:0xd84431);
      if(j%2===0){
        m.block(s*(w-.023),base+.055,u,.041,.064,.119,amber,M.LIT);
        m.block(s*(w-.073),roof+.123,u,.089,.026,.176,amber);
      }
    }
    for(const edge of [start+.085,end-.104])m.block(s*(w-.066),mid,edge,.124,height+.136,.116,silver,M.CHROME);
    // Recessed rear doors, hinges, separate red, white and amber lamps.
    m.block(s*w*.478,mid,end-.093,w*.926,height-.065,.057,ink);
    m.block(s*w*.478,mid,end-.069,w*.876,height-.119,.035,0xe3e6df);
    for(let j=0;j<4;j++){
      const y=base+.231+(height-.462)*j/3;
      m.block(s*w*.875,y,end-.042,.215,.088,.055,0x77858e);
      m.block(s*w*.952,y,end-.029,.048,.135,.045,silver,M.CHROME);
    }
    for(const ratio of [.268,.627]){
      const x=s*ratio*w;
      m.block(x,mid,end-.038,.046,height-.249,.051,0x485764);
      m.block(x-.009,mid,end-.009,.017,height-.249,.012,silver,M.CHROME);
      for(const sign of [-1,1])m.block(x,mid+sign*(height/2-.163),end-.027,.085,.129,.052,ink);
      m.block(x+.06*s,mid-.38,end-.014,.18,.049,.022,0x536068);
    }
    m.block(s*w*.476,base+.199,end-.048,w*.833,.087,.012,0xd94927);
    m.block(s*w*.758,base-.199,end-.088,.474,.204,.157,ink);
    for(const [i,mat,col] of [[0,M.REV,ivory],[1,M.STOP,0xef2823],[2,M.LIT,amber]])
      m.block(s*(w*.758+(i-1)*.139),base-.189,end-.01,.12,.099,.016,col,mat);
    m.block(s*w*.822,roof-.058,end-.038,.191,.084,.064,0xe33220,M.STOP);
    // The transfer print is on the outer skin, clear of the pressed ribs.
    sign(m,heavy?112:113,s*(w-.011),mid,z,heavy?7.54:3.16,heavy?1.39:1.17,-s*Math.PI/2);
    sign(m,heavy?116:121,s*.482,roof-.277,end-.014,.754,.203);
    spatter(m,s*(w-.009),base-.063,z,length-.38,.218);
    for(let j=0;j<3;j++){
      m.block(s*(w-.16),roof+.078,z+(j-1)*.284,.091,.019,.113,amber);
      m.block(s*(w-.024),mid+.169,end-.205,.032,.413,.078,silver,M.CHROME);
    }
    // Door edge scuffs and the two spring latches.
    for(const dy of [-.29,.29])m.block(s*.075,mid+dy,end-.025,.113,.047,.042,0x606d73);
    for(let k=1;k<16;k++){
      const y=base+.056+.47*((k*23)%43)/43;
      m.block(s*(.18+((k*37)%79)*.009),y,end-.046,.053+.027*(k%4),.014,.008,k%2?0xbcac92:0xa3a39c);
    }
  }
  // Fleet number on a flat service panel; no painted arrows on the roof.
  const plate=heavy?120:121;
  const h=roof+.081,u=heavy?1.717:1.429,v=heavy?.776:.621;
  const tx=plate%4/4,ty=Math.floor(plate/4)/32;
  m.quad([-u/2,h,z-v/2],[u/2,h,z-v/2],[u/2,h,z+v/2],[-u/2,h,z+v/2],
    ivory,M.PRISM,[0,1,0],[tx+.003,ty+.001,tx+.247,ty+.03025]);
  if(heavy){
    // The headboard is visible from the cab mirrors during tight turns.
    m.block(0,mid,start+.074,2*w-.19,height-.126,.086,0xc3cdd0);
    for(let j=-6;j<=6;j++)m.block(j*.145,mid,start+.029,.043,height-.171,.049,0x95a8ad,M.TRIM);
    m.block(0,base+.356,start+.041,.75,.268,.063,ink);
    for(const s of [-1,1]){
      m.block(s*.862,mid,start+.033,.089,height-.118,.058,blue);
      m.block(s*.894,roof-.049,start+.036,.13,.079,.057,amber,M.LIT);
      m.block(s*.19,base+.35,start+.013,.093,.106,.02,s>0?amber:0xc54326);
    }
  }else{
    // Nose-mounted cooler with twin fans, louvres and supply lines.
    m.block(0,h+.047,start+.489,1.295,.148,.66,0xd4dbd8);
    for(const s of [-1,1]){
      m.tube([s*.331,h+.121,start+.491],[s*.331,h+.129,start+.491],.219,ink,M.TRIM,20);
      for(let j=-3;j<=3;j++)m.block(s*.331,h+.134,start+.491+j*.054,.419-.013*j*j,.008,.018,silver);
      m.tube([s*.76,h-.019,start+.131],[s*.76,h-.019,start+.87],.022,ink);
    }
  }
  sign(m,118,0,base-.188,end-.015,.402,.131);
  for(const edge of [start+.12,end-.12])m.block(0,roof+.07,edge,2*w-.21,.097,.126,blue);
  m.block(0,.385,end-.14,2*w-.115,.154,.163,0x56616b);
  for(let j=-3;j<=3;j++)m.block(j*w*.247,.386,end-.051,.21,.094,.021,j%2?0xe45232:ivory);
  m.block(0,base-.189,end-.064,.41,.133,.051,0xffb934);
  for(const s of [-1,1])m.block(s*.579,.61,end-.156,.083,.426,.084,ink);
}

// Local origins are body centres, so the box stays pinned to the tractor
// as the two models rotate independently about the fifth wheel.
export function rig(spec,hero=true){
  const wheels=wheelsFor(spec,hero);
  if(spec.id!=='tractor')return {cab:serviceBody(spec),wheels};
  const cab=new Mesh(),van=new Mesh();
  cab.block(0,.62,0,1.61,.43,4.53,ink);
  truckCab(cab,true);
  // Catwalk, coiled service lines and landing gear behind the cab.
  for(let j=0;j<8;j++)cab.block(0,.86,.036+j*.072,1.33,.034,.041,0x7a898c,M.TRIM);
  for(const s of [-1,1]){
    for(let j=0;j<13;j++){
      const plug=k=>[s*(.18+.09*Math.sin(k*1.83)),.973-.07*Math.sin(k*.23),-.16+.071*k];
      cab.tube(plug(j),plug(j+1),.029,s<0?0xb54224:0xf9a837,M.RUBBER,6);
    }
    van.block(s*.712,.731,-1.71,.171,.589,.181,ink);
    van.block(s*.712,.448,-1.71,.252,.059,.258,silver,M.TRIM);
    for(const z of [2.52,3.44])arch(van,s*1.06,.429,z,.447,.049,ink);
  }
  cab.tube([0,.87,1.48],[0,1.09,1.48],.57,ink,M.TRIM,22);
  for(const s of [-1,1]){
    cab.tube([s*.837,.61,.266],[s*.837,.61,.837],.211,silver,M.CHROME,18);
    for(const z of [.34,.76])cab.tube([s*.837,.61,z],[s*.837,.61,z+.045],.219,ink,M.TRIM,16);
    cab.block(s*.862,.888,1.501,.42,.146,1.149,ink);
    arch(cab,s*1.059,.416,1.48,.448,.059,ink);
    cab.block(s*.919,.675,-.063,.182,.533,.209,navy);
    cab.block(s*.977,.324,.392,.152,.15,.924,0x16515b,M.PAINT);
    for(let k=0;k<3;k++)cab.block(s*.99,.372,.131+.267*k,.117,.061,.116,amber,M.LIT);
    cab.block(s*.872,.454,1.998,.402,.46,.065,ink);
    cab.block(s*.831,.665,2.238,.362,.156,.086,0xc72c27,M.STOP);
    for(let j=0;j<3;j++)van.block(s*.928,.532+j*.138,-.672,.065,.066,3.815,silver);
    for(const z of [-2.45,.05,1.12])van.block(s*.928,.744,z,.073,.517,.081,navy);
    van.block(s*.887,.535,3.987,.386,.604,.068,ink);
    van.block(s*.868,.902,2.983,.436,.062,1.855,navy);
  }
  van.block(0,.822,0,1.49,.278,8.87,ink);
  cargoBody(van,true);
  return {cab,van,wheels};
}

// Rounded van sections with independently placed windscreen, belt and roof.
function shell(m,rows,col,material=M.PAINT,power=.235){
  const bend=n=>Math.sign(n)*Math.pow(Math.abs(n),power);
  m.surf(48,rows.length-1,(u,v,i,j)=>{
    const [y,nose,tail,w]=rows[j],t=u*2*Math.PI;
    return [w*bend(Math.cos(t)),y,(nose+tail+bend(Math.sin(t))*(tail-nose))*.5];
  },col,material,u=>[Math.cos(u*2*Math.PI),.07,Math.sin(u*2*Math.PI)]);
}
function arch(m,x,y,z,r,lip,col){
  m.surf(24,3,(u,v)=>{
    const a=Math.PI*u,d=r+v*lip;
    return [x-Math.sign(x)*.022*Math.abs(2*v-1),y+Math.sin(a)*d,z+d*Math.cos(a)];
  },col,M.TRIM,[Math.sign(x),0,0]);
}
// Road grime stays in the wheel spray zone. Flat chips are attached to
// the panels, so marks turn and articulate with their respective parts.
function spatter(m,x,y,z,length,depth){
  const s=Math.sign(x);
  for(let j=1;j<=38;j++){
    const v=(j*37%89)/89,h=y+depth*v*v;
    const t=z+length*((j*41%97)/97-.5),w=.01+.055*(1-v);
    m.quad([x,h,t-w],[x,h+.015,t-w*.63],[x,h+.024,t+w],[x,h,t+w*.41],
      [0x706351,0x55493d,0xa08b6e,0x807461][j%4],M.MAT,[s,0,0]);
  }
}
function harvest(m,s){
  const x=.266*s,wood=s<0?0xad7040:0xdfae66;
  for(const z of [.387,1.031]){
    m.block(x,.639,z,.487,.146,.581,0x735542);
    for(const d of [-1,1]){
      for(let j=0;j<3;j++){
        m.block(x,.751+.087*j,z+d*.28,.489,.073,.028,wood);
        m.block(x+d*.231,.751+.087*j,z,.028,.073,.552,wood);
      }
      for(const k of [-1,1])m.block(x+d*.205,.824,z+k*.246,.044,.293,.044,wood);
    }
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const cx=x+(i-1)*.14,cz=z+(j-1)*.157,cy=.932+.025*Math.sin(i+j*7+s);
      const green=s>0&&z<.8;
      m.surf(9,6,(u,v)=>{
        const t=u*2*Math.PI,r=Math.sin(v*Math.PI)*.076;
        return [cx+r*Math.cos(t),cy-(green?.118:.076)*Math.cos(v*Math.PI),cz+r*Math.sin(t)];
      },green?[0x5c9a45,0x87ac48,0x99c861][i]:s<0?0xf2a12b:0xc94425,M.MAT,
        (u,v,p)=>[p[0]-cx,p[1]-cy,p[2]-cz]);
      m.tube([cx,cy+.063,cz],[cx+.028,cy+.106,cz],.016,0x3d6a33,M.MAT,4);
    }
  }
}

function tricycle(m){
  const green=0x128577,trim=0x135449,glass=0x0c2027;
  m.block(0,.364,.14,.75,.194,2.16,ink);
  // Tapered nose with separate fork, guard and projecting round lamp.
  shell(m,[[.431,-1.171,-.183,.424],[.684,-1.312,-.165,.501],[.847,-1.296,-.157,.524],
    [.945,-1.244,-.154,.516]],green);
  shell(m,[[.945,-1.244,-.154,.516],[1.429,-1.106,-.174,.491]],glass,M.GLASS);
  shell(m,[[1.429,-1.106,-.174,.491],[1.477,-1.154,-.127,.524]],green);
  canopy(m,0,1.476,-.663,1.11,1.164,.119,ivory);
  for(let j=-2;j<=2;j++)m.block(.166*j,1.59,-.65,.036,.021,.729,0xd2d2c8);
  for(const s of [-1,1]){
    m.tube([s*.114,.262,-1.202],[s*.114,.704,-1.111],.032,silver,M.CHROME);
    m.tube([s*.451,.91,-1.199],[s*.426,1.464,-1.074],.051,green,M.PAINT);
    m.tube([s*.448,.913,-.227],[s*.432,1.47,-.24],.059,trim,M.PAINT);
    m.tube([s*.438,1.308,-1.127],[s*.559,1.306,-1.28],.016,ink);
    m.block(s*.562,1.318,-1.283,.096,.127,.049,ink);
    m.block(s*.561,1.317,-1.255,.082,.107,.014,silver,M.CHROME);
    m.block(s*.507,.891,-.65,.043,.052,.749,0xf4cc75);
    m.block(s*.499,.787,-.363,.054,.044,.171,ink);
    m.block(s*.48,.429,-.631,.144,.073,.839,ink);
    m.block(s*.34,.773,-1.278,.126,.085,.076,amber,M.LIT);
    m.block(s*.515,.263,1.091,.177,.324,.061,ink);
    arch(m,s*.59,.254,.78,.292,.058,trim);
  }
  // Folded front mudguard, bumper hoop and pressed ventilation slots.
  m.surf(18,6,(u,v)=>{
    const t=.39+u*2.16;
    return [.28*(v-.5),.265+.305*Math.sin(t)-.023*(2*v-1)**2,-1.2-.297*Math.cos(t)];
  },green,M.PAINT,[0,1,0]);
  for(const s of [-1,1]){
    m.tube([s*.107,.279,-1.199],[s*.142,.485,-1.356],.014,ink,M.TRIM);
    m.tube([s*.352,.566,-1.301],[s*.434,.568,-1.107],.029,silver,M.CHROME);
    m.block(s*.479,.625,-.704,.048,.023,.639,trim);
    m.block(s*.499,.594,-.712,.016,.022,.612,0x86b496);
    m.block(s*.482,.397,-.748,.141,.052,.64,silver,M.TRIM);
    for(let j=0;j<2;j++)m.block(s*.472,.683+j*.184,-.99,.068,.055,.032,ink);
  }
  m.tube([-.358,.566,-1.302],[.358,.566,-1.302],.032,silver,M.CHROME);
  for(let j=0;j<3;j++)m.block(0,.863+.025*j,-1.302+j*.015,.397,.012,.021,trim);
  m.block(0,1.183,-.149,.841,.414,.048,trim);
  m.block(0,1.18,-.121,.724,.325,.036,glass,M.GLASS);
  m.tube([-.3,.981,-1.243],[.172,1.085,-1.219],.014,ink);
  m.tube([0,.738,-1.286],[0,.738,-1.357],.159,ink,M.TRIM,20);
  m.tube([0,.738,-1.357],[0,.738,-1.381],.125,silver,M.CHROME,20);
  m.tube([0,.738,-1.381],[0,.738,-1.391],.099,ivory,M.HEAD,20);
  m.block(0,.485,.716,1.19,.13,1.51,0x735a39);
  for(let i=-3;i<=3;i++)m.block(i*.15,.56,.7,.139,.026,1.36,i%2?0xa98759:0x88633e);
  m.block(0,.73,1.417,1.19,.435,.083,green,M.PAINT);
  sign(m,115,0,.753,1.461,.81,.225);
  sign(m,118,0,.442,1.46,.317,.107);
  for(const s of [-1,1]){
    harvest(m,s);
    m.tube([s*.569,.96,-.023],[s*.569,.96,1.427],.027,silver,M.CHROME);
    m.block(s*.565,.728,.708,.083,.459,1.523,green,M.PAINT);
    for(const z of [.068,.718,1.391])m.block(s*.59,.73,z,.047,.48,.064,silver);
    for(const z of [.38,1.04]){
      m.tube([s*.584,.74,z],[s*.536,1.042,z],.019,0x805f37);
      if(s===1)m.tube([-.536,1.042,z],[.536,1.042,z],.018,0xcfbb80);
    }
    m.block(s*.44,.559,1.468,.22,.092,.024,0xc73b28,M.STOP);
    m.block(s*.494,.84,1.46,.118,.061,.035,amber,M.LIT);
    m.block(s*.437,.647,1.456,.052,.166,.031,silver,M.CHROME);
    spatter(m,s*.608,.523,.682,1.32,.158);
    sign(m,115,s*.61,.777,.379,.501,.156,-s*Math.PI/2);
    sign(m,115,s*.61,.777,1.046,.501,.156,-s*Math.PI/2);
  }
}

function transit(m){
  const glass=0x0c2332,paint=0x087777,cream=0xece7da;
  m.block(0,.408,0,1.91,.43,8.96,ink);
  // Recessed lower body. Follow the two wheel arches instead of
  // drawing a solid panel over the outer faces of the wheels.
  shell(m,[[.265,-4.487,4.494,.876],[.39,-4.552,4.542,.892],
    [.921,-4.538,4.54,.907],[.98,-4.535,4.542,1.094],[1.11,-4.547,4.54,1.094]],paint,M.PAINT,.169);
  for(const s of [-1,1]){
    for(const [from,to] of [[-4.364,-3.568],[-2.592,1.492],[2.468,4.364]]){
      m.block(s*.987,.631,(from+to)*.5,.216,.713,to-from,paint,M.PAINT);
      m.block(s*1.083,.45,(from+to)*.5,.057,.054,to-from,amber);
    }
    for(const axle of [-3.08,1.98]){
      m.surf(24,1,(u,v)=>{
        const a=u*Math.PI;
        return [s*1.095,.415+.489*Math.sin(a)+v*(.58-.489*Math.sin(a)),axle+.488*Math.cos(a)];
      },paint,M.PAINT,[s,0,0]);
    }
  }
  shell(m,[[1.108,-4.547,4.54,1.094],[1.302,-4.556,4.546,1.09],
    [2.126,-4.427,4.496,1.075],[2.316,-4.389,4.439,1.058]],glass,M.GLASS,.171);
  shell(m,[[2.316,-4.389,4.439,1.058],[2.419,-4.344,4.417,1.055],
    [2.46,-4.28,4.35,1.016]],cream,M.PAINT,.164);
  canopy(m,0,2.456,.03,2.068,8.643,.074,cream);
  m.block(0,2.565,.37,1.493,.185,3.64,0xb5c3c7);
  for(const z of [-.24,.92]){
    m.tube([0,2.651,z],[0,2.697,z],.474,ink,M.TRIM,28);
    for(let j=0;j<10;j++){
      const a=Math.PI*j/5;
      m.block(.228*Math.sin(a),2.705,z-.228*Math.cos(a),.094,.019,.348,0x536171,M.TRIM,a+.48);
    }
    for(const r of [.22,.33,.432])m.surf(32,1,(u,v)=>
      [(r+.013*v)*Math.sin(6.283*u),2.723,z+(r+.013*v)*Math.cos(6.283*u)],silver,M.CHROME,[0,1,0]);
    m.tube([0,2.719,z],[0,2.745,z],.11,silver,M.CHROME,18);
  }
  for(const z of [-2.94,3.17]){
    m.block(0,2.536,z,1.16,.11,.75,silver);
    m.block(0,2.595,z,1.04,.029,.64,0x51626b);
    m.block(0,2.618,z,.93,.042,.55,cream);
  }
  for(let j=0;j<7;j++)for(const z of [-1.327,1.601])m.block(0,2.661,z+.071*j,1.144,.017,.044,ink);
  for(const s of [-1,1]){
    m.block(s*.979,2.463,.036,.089,.063,8.026,0x106269);
    m.block(s*1.09,1.087,0,.043,.09,8.312,cream);
    m.block(s*1.083,2.237,0,.035,.081,8.086,paint);
    for(const z of [-4.02,-2.92,-1.84,-.773,.28,1.337,2.46,3.64]){
      m.block(s*1.077,1.687,z,.036,1.164,.082,ink);
      m.block(s*1.08,2.23,z,.046,.053,.166,amber,M.LIT);
    }
    m.block(s*1.08,1.992,0,.029,.024,7.9,ink);
    for(const axle of [-3.08,1.98]){
      // Inset the skirt around the tyre and trim the cut edge.
      arch(m,s*1.116,.415,axle,.462,.068,ink);
      arch(m,s*1.116,.415,axle,.532,.022,silver);
      m.block(s*.941,.284,axle+.454,.264,.301,.058,ink);
      spatter(m,s*1.104,.43,axle+.19,1.286,.192);
    }
    m.block(s*.967,1.787,-4.405,.122,1.242,.073,paint);
    m.tube([s*.676,1.136,-4.58],[s*.122,1.456,-4.548],.024,ink);
    m.tube([s*.82,2.223,-4.345],[s*1.046,2.047,-4.506],.031,ink);
    m.block(s*1.041,1.87,-4.511,.15,.419,.108,ink);
    m.block(s*1.041,1.87,-4.45,.133,.36,.016,silver,M.CHROME);
    m.block(s*.804,.686,-4.526,.431,.275,.145,ink);
    for(const k of [-1,1])m.tube([s*.804+k*.084,.707,-4.598],[s*.804+k*.084,.707,-4.613],.071,ivory,M.HEAD,14);
    m.block(s*.839,.56,-4.605,.283,.034,.021,amber,M.LIT);
    m.block(s*.862,.884,4.532,.209,.849,.147,ink);
    for(let j=0;j<3;j++)m.block(s*.862,.62+.188*j,4.61,.178,.14,.017,[ivory,0xf54636,amber][j],[M.REV,M.STOP,M.LIT][j]);
    m.block(s*.798,2.245,4.49,.38,.088,.104,0xce2625,M.STOP);
    sign(m,117,s*1.106,2.046,-2.132,1.032,.265,-s*Math.PI/2);
  }
  // Two glazed double doors, recessed rubber seals and contrasting steps.
  for(const z of [-3.965,.802])for(const d of [-1,1]){
    const u=z+d*.263;
    m.block(1.096,1.337,u,.038,1.84,.513,ink);
    m.block(1.116,1.39,u,.008,1.573,.42,glass,M.GLASS);
    m.block(1.115,.48,u,.009,.054,.5,amber);
    m.block(1.117,1.351,u,.006,.023,.441,silver);
  }
  sign(m,122,1.12,1.72,.803,.835,.209,-Math.PI/2);
  sign(m,114,-1.104,.807,-.513,3.69,.517,Math.PI/2);
  sign(m,114,1.105,.804,-1.083,2.672,.528,-Math.PI/2);
  for(let i=0;i<6;i++)m.block(0,.451+.079*i,4.552,1.329,.035,.036,navy);
  m.block(0,.898,-4.548,1.32,.072,.057,cream);
  m.block(0,2.04,-4.46,1.777,.418,.102,ink);
  sign(m,117,0,2.045,-4.514,1.653,.35,Math.PI);
  sign(m,117,0,2.053,4.52,1.564,.312);
  sign(m,114,0,1.37,4.559,1.432,.574);
  sign(m,118,0,.562,4.585,.452,.148);
  sign(m,118,0,.554,-4.586,.473,.152,Math.PI);
}

export function serviceBody(spec){
  const m=new Mesh();
  if(spec.id==='trike')tricycle(m);
  else if(spec.id==='bus')transit(m);
  else{
    m.block(0,.57,0,1.692,.44,5,ink);
    truckCab(m,false);
    cargoBody(m,false);
    for(const s of [-1,1]){
      m.block(s*.872,.568,-.312,.202,.386,1.191,navy);
      for(const z of [-.76,.141])m.block(s*.941,.57,z,.077,.397,.061,silver);
      m.block(s*.786,.37,1.591,.34,.407,.062,ink);
    }
  }
  return m;
}

// Build the same equipment at rest with lighter wheel meshes. The centre of
// the whole articulated vehicle is offset from both of its body origins.
export function parkedRig(spec,color){
  const {cab,van,wheels}=rig(spec,false),m=new Mesh();
  const z=van?-midHitch-spec.arm:0;
  m.join(cab,0,0,z);
  if(van)m.join(van,0,0,boxVan.hitch-midHitch);
  const y=.346*spec.wheelScale;
  for(const [i,s] of [[0,-1],[1,1]]){
    if(spec.track||i===0)m.join(wheels[i],s*spec.track,y,z-spec.front);
    m.join(wheels[i],s*spec.rearTrack,y,z+spec.arm);
    if(van)for(const d of [-.46,.46])m.join(wheels[i],s*.907,y,boxVan.base-midHitch+d);
  }
  for(let k=9;k<m.data.length;k+=12){
    if(m.data[k]===M.PAINT&&m.data[k-3]<.32){
      m.data[k-3]=(color>>16)/255;m.data[k-2]=((color>>8)&255)/255;m.data[k-1]=(color&255)/255;
    }
    if([M.STOP,M.REV,M.HEAD].includes(m.data[k]))m.data[k]=M.MAT;
  }
  return m;
}
