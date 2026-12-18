import {Mesh,M,tyre} from './mesh.js';
import {sign} from './signs.js';

const teal=0x15778b,navy=0x163745,ink=0x19242b,silver=0xbac5cc,ivory=0xf4efdf,amber=0xffaa33;
// Rolled sheet-metal roof with a pressed edge. Rounded corners catch
// the showroom light without extending the vehicle footprint.
function canopy(m,x,y,z,w,l,rise,col){
  m.surf(36,9,(u,v)=>{
    const t=u*2*Math.PI,a=Math.cos(t),b=Math.sin(t);
    const curve=n=>Math.sign(n)*Math.pow(Math.abs(n),.28);
    return [x+curve(a)*w*.5*v,y+rise*Math.sqrt(Math.max(0,1-v**8)),z+curve(b)*l*.5*v];
  },col,M.PAINT,[0,1,0]);
}
function wheelsFor(spec){
  return [-1,1].map(side=>{
    const w=tyre(side,true,0);
    for(let i=0;i<w.data.length;i+=12)for(let k=0;k<3;k++)w.data[i+k]*=spec.wheelScale;
    return w;
  });
}
// A rounded cab-over profile. Vehicle-local Z increases toward the cargo
// doors. The glass, pillars and air deflector follow the same rake.
function truckCab(m,heavy){
  const width=heavy?1.08:.985,front=heavy?-2.35:-2.63,end=heavy?-.18:-.981;
  const paint=heavy?0x137484:0x2369b1,trim=heavy?0x0f4a5b:0x194373;
  const w=width-.096,belt=heavy?1.49:1.245,header=heavy?2.34:1.956;
  const axle=heavy?-1.56:-1.8,radius=heavy?.478:.419;
  const curve=n=>Math.sign(n)*Math.pow(Math.abs(n),.255);
  function section(rows,col,mat=M.PAINT){
    m.surf(48,rows.length-1,(u,v,i,j)=>{
      const [y,left,right,half]=rows[j],a=u*Math.PI*2;
      return [curve(Math.cos(a))*half,y,(left+right+curve(Math.sin(a))*(right-left))*.5];
    },col,mat,(u,v)=>[Math.cos(u*Math.PI*2),.1,Math.sin(u*Math.PI*2)]);
  }
  section([[.6,front+.157,end-.06,w-.034],[.91,front+.074,end,w-.012],
    [belt-.09,front+.056,end,w],[belt,front+.076,end,w-.012]],paint);
  section([[belt,front+.076,end,w-.012],[belt+.106,front+.089,end,w-.014],
    [header,front+.235,end,w-.048]],0x1c394a,M.GLASS);
  section([[header,front+.235,end,w-.048],[header+.066,front+.183,end,w+.015],
    [header+.143,front+.247,end-.014,w-.009]],paint);
  const roof=header+.14;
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
    const door=end-.327;
    m.block(s*(w-.019),belt+.364,door,.09,header-belt+.1,.079,trim);
    m.block(s*w,belt-.204,door-.162,.031,.058,.228,ink);
    m.block(s*(w-.026),belt-.344,(end+front+.38)/2,.058,.088,end-front-.546,ivory);
    // Keep the wheel well open and expose the front hubs.
    for(const [from,to] of [[front+.18,axle-radius],[axle+radius,end]]){
      m.block(s*(w-.048),.735,(from+to)/2,.13,.579,to-from,paint,M.PAINT);
      for(let j=0;j<2;j++)m.block(s*w,.397+.179*j,(from+to)/2,.131,.05,to-from,silver,M.CHROME);
    }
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
  const tealBlue=heavy?0x13798c:0x2262a5,blue=heavy?0x163a4b:0x163d64;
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
    // Painted directional insignia across the roof and the side panels.
    for(let j=0;j<3;j++){
      const u=z+(j-1)*(heavy?.86:.542),a=-s*(heavy?.814:1.044);
      m.block(s*w*.363,roof+.077,u,w*.22,.021,w*.99,j===0?amber:j===1?tealBlue:blue,M.PAINT,a);
      for(const d of [-1,1]){
        const x=s*(w-.012),h=.456*height/2,b=heavy?.58:.304;
        m.quad([x,mid,u-b*.65],[x,mid+d*h,u+b*.43],[x,mid+d*h,u+b],[x,mid,u-.08*b],j===0?amber:j===1?ivory:tealBlue,M.PAINT,[s,0,0]);
      }
    }
  }
  for(const edge of [start+.12,end-.12])m.block(0,roof+.07,edge,2*w-.21,.097,.126,blue);
  m.block(0,.385,end-.14,2*w-.115,.154,.163,0x56616b);
  for(let j=-3;j<=3;j++)m.block(j*w*.247,.386,end-.051,.21,.094,.021,j%2?0xe45232:ivory);
  m.block(0,base-.189,end-.064,.41,.133,.051,0xffb934);
  for(const s of [-1,1])m.block(s*.579,.61,end-.156,.083,.426,.084,ink);
}

// Local origins are body centres, so the box stays pinned to the tractor
// as the two models rotate independently about the fifth wheel.
export function rig(spec){
  const wheels=wheelsFor(spec);
  if(spec.id!=='tractor')return {cab:serviceBody(spec),wheels};
  const cab=new Mesh(),van=new Mesh();
  cab.block(0,.62,0,1.61,.43,4.53,ink);
  truckCab(cab,true);
  cab.tube([0,.87,1.48],[0,1.09,1.48],.57,ink,M.TRIM,22);
  for(const s of [-1,1]){
    cab.tube([s*.837,.61,.266],[s*.837,.61,.837],.211,silver,M.CHROME,18);
    for(const z of [.34,.76])cab.tube([s*.837,.61,z],[s*.837,.61,z+.045],.219,ink,M.TRIM,16);
    cab.block(s*.862,.888,1.501,.42,.146,1.149,ink);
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

export function serviceBody(spec){
  const m=new Mesh(),{id,half:w,halfL:l}=spec;
  if(id==='trike'){
    m.block(0,.373,0,.83,.18,2.54,ink);
    m.block(0,.935,-.756,1.04,1.04,.964,0x16866d,M.PAINT);
    m.block(0,1.191,-.787,1.045,.57,.915,0x183741,M.GLASS);
    canopy(m,0,1.455,-.756,1.14,1.12,.144,ivory);
    for(let j=-2;j<=2;j++)m.block(.17*j,1.593,-.75,.025,.027,.761,0xdad8c7);
    for(let i=-3;i<=3;i++)m.block(i*.15,.56,.7,.139,.026,1.36,i%2?0xa98759:0x88633e);
    for(const s of [-1,1]){
      m.block(.287*s,.694,.67,.48,.254,.68,0xb96c2a);
      m.block(.287*s,.822,.67,.066,.012,.68,0xe4b971);
      m.block(.287*s,.834,.9,.22,.008,.104,ivory);
      m.tube([s*.515,.956,.01],[s*.515,.956,1.4],.027,silver,M.CHROME);
    }
    for(const s of [-1,1]){
      m.tube([s*.431,1.308,-1.176],[s*.558,1.305,-1.298],.017,ink);
      m.block(s*.562,1.318,-1.293,.096,.127,.049,ink);
      m.block(s*.399,.849,1.466,.223,.068,.019,amber);
      m.block(s*.521,.761,1.465,.059,.352,.017,silver);
      m.block(s*.366,.878,-1.241,.109,.082,.055,amber,M.LIT);
    }
    m.tube([-.295,.937,-1.26],[.123,1.107,-1.261],.014,ink);
    m.block(0,.736,-1.263,.278,.177,.083,ivory,M.HEAD);
    m.block(0,.496,.716,1.19,.124,1.51,0x735a39);
    m.block(0,.731,1.423,1.196,.479,.082,teal,M.PAINT);
    for(const s of [-1,1]){
      m.block(s*.493,1.16,-1.199,.066,.72,.068,teal);
      m.block(s*.573,.732,.708,.07,.482,1.523,teal);
      for(const z of [.1,.75,1.39])m.block(s*.59,.73,z,.047,.48,.064,silver);
      m.block(s*.44,.559,1.468,.22,.092,.024,0xc73b28,M.STOP);
    }
  }else if(id==='bus'){
    m.block(0,1.284,0,2.206,2.081,9.14,ivory,M.PAINT);
    m.block(0,.71,0,2.22,.67,9.16,0x13797e,M.PAINT);
    m.block(0,1.718,0,2.226,1.16,9.16,0x193847,M.GLASS);
    canopy(m,0,2.316,0,2.232,9.196,.162,ivory);
    for(const s of [-1,1]){
      m.block(s*.99,2.435,0,.12,.075,8.65,0x106269);
      m.block(s*.904,2.222,4.587,.28,.11,.052,0xd94533,M.STOP);
      m.block(s*.907,2.448,-4.29,.18,.043,.29,amber,M.LIT);
    }
    for(const z of [-.34,.83]){
      m.tube([0,2.67,z],[0,2.701,z],.451,ink,M.TRIM,28);
      for(let i=0;i<5;i++)m.block(0,2.715,z,.744,.018,.063,0x61717d,M.TRIM,i*.6283);
      m.tube([0,2.719,z],[0,2.745,z],.119,silver,M.CHROME,18);
    }
    m.block(0,2.535,.282,1.485,.29,3.438,0xa7b5bc);
    for(const z of [-2.94,2.87])m.block(0,2.483,z,1.16,.11,.75,silver);
    for(let j=0;j<14;j++)m.block(0,2.681,-.81+.15*j,1.144,.018,.063,ink);
    for(let j=0;j<8;j++)m.block(0,1.69,-4.4+j*1.256,2.238,1.183,.083,ink);
    for(const z of [-3.48,.62])for(const d of [-1,1]){
      m.block(1.108,1.318,z+d*.279,.024,1.864,.536,ink);
      m.block(1.119,1.489,z+d*.279,.002,1.377,.44,0x3c5c69,M.GLASS);
    }
    for(const s of [-1,1]){
      m.block(s*.977,1.797,-4.581,.132,1.21,.065,teal);
      m.tube([s*.739,1.182,-4.59],[s*.112,1.456,-4.596],.023,ink);
      for(let j=0;j<4;j++)m.block(s*.834,2.51,-2.7+1.78*j,.042,.052,1.52,silver);
      m.block(s*.87,.97,4.593,.158,.443,.037,0xad2c21,M.STOP);
    }
    for(let i=0;i<6;i++)m.block(0,.437+.086*i,4.589,1.334,.038,.032,navy);
    sign(m,53,0,2.057,-4.593,1.634,.383,Math.PI);
  }else{
    m.block(0,.57,0,1.692,.44,5,ink);
    truckCab(m,false);
    cargoBody(m,false);
    for(const s of [-1,1]){
      m.block(s*.872,.568,-.312,.202,.386,1.191,navy);
      for(const z of [-.76,.141])m.block(s*.941,.57,z,.077,.397,.061,silver);
      m.block(s*.786,.37,1.591,.34,.407,.062,ink);
    }
  }
  if(id==='bus')for(const s of [-1,1]){
    m.block(s*(w-.281),.625,-l+.04,.341,.16,.07,ivory,M.HEAD);
    m.block(s*(w-.28),.658,l-.041,.279,.17,.067,0xdd3d29,M.STOP);
    m.block(s*(w-.514),.658,l-.041,.112,.153,.066,ivory,M.REV);
  }
  return m;
}
