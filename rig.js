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
// Local origins are body centres, so the box stays pinned to the tractor
// as the two models rotate independently about the fifth wheel.
export function rig(spec){
  const wheels=wheelsFor(spec);
  if(spec.id!=='tractor')return {cab:serviceBody(spec),wheels};
  const cab=new Mesh(),van=new Mesh();
  cab.block(0,.62,0,1.61,.43,4.53,ink);
  cab.block(0,1.51,-1.27,2.06,2.05,2.02,teal,M.PAINT);
  cab.block(0,2.01,-1.32,2.074,.77,1.96,0x203b48,M.GLASS);
  cab.block(0,2.56,-1.25,2.1,.28,2.03,teal,M.PAINT);
  canopy(cab,0,2.66,-1.2,2.09,2.06,.34,teal);
  for(const x of [-.72,-.56,.56,.72])cab.block(x,2.993,-1.15,.043,.038,1.24,navy);
  for(let i=-2;i<=2;i++)cab.block(.32*i,2.88,-2.14,.127,.052,.088,amber,M.LIT);
  cab.block(0,2.987,-1.31,.92,.066,.65,navy);
  cab.block(0,1.08,-2.293,1.58,.78,.065,ink);
  cab.block(0,.47,-2.23,2.1,.27,.23,navy);
  cab.block(0,1.01,1.48,1.44,.15,.82,ink);
  for(let j=0;j<5;j++)cab.block(0,.79+j*.14,-2.332,1.42,.038,.025,silver,M.CHROME);
  for(const s of [-1,1]){
    cab.block(s*.96,2,-2.24,.1,.84,.15,teal);
    cab.block(s*.85,.65,-2.307,.32,.16,.066,ivory,M.HEAD);
    cab.block(s*.78,2.74,-2.04,.27,.08,.06,amber,M.LIT);
    cab.block(s*1.043,1.99,-.64,.025,.88,.095,teal);
    cab.block(s*1.04,1.17,-1.28,.037,.12,1.96,ivory);
    cab.block(s*1.039,1.45,-.59,.042,.051,.23,ink);
    cab.block(s*.902,.622,.248,.29,.52,.96,silver,M.CHROME);
    cab.block(s*.88,.911,1.49,.4,.106,1.11,ink);
    cab.block(s*.97,1.82,-2.087,.16,.42,.12,ink);
    cab.block(s*.836,.59,2.25,.33,.18,.08,0xe62e27,M.STOP);
  }
  van.block(0,.797,0,1.72,.48,8.92,ink);
  van.block(0,2.136,0,2.132,2.12,9.13,ivory,M.PAINT);
  van.block(0,3.218,0,2.2,.053,9.17,silver,M.CHROME);
  van.block(0,.526,4.49,2.16,.21,.2,ink);
  for(let i=-9;i<=9;i++)van.block(0,3.254,i*.456,1.93,.026,.058,0x9eabb2);
  for(const s of [-1,1]){
    van.block(1.04*s,3.252,0,.082,.051,9.16,navy);
    for(let k=-4;k<=4;k++)van.block(1.035*s,3.285,k*1.02,.081,.026,.33,k%2?amber:ivory);
    van.block(.54*s,3.268,1.6,.29,.03,2.94,0x216182,M.PAINT,s*.27);
  }
  for(const z of [-4.2,4.18])van.block(0,3.261,z,2.12,.045,.17,navy);
  for(const s of [-1,1]){
    van.block(1.077*s,2.13,0,.045,1.54,9.13,navy,M.PAINT);
    van.block(1.083*s,1.252,0,.046,.13,9.15,amber);
    van.block(s*1.08,3.055,0,.044,.23,9.16,teal);
    for(let j=-4;j<=4;j++){
      van.block(1.086*s,.997,j*1.02,.031,.118,.92,j%2?ivory:0xc5472d);
      van.block(s*1.064,1.174,j*1.02,.072,.058,.128,amber,M.LIT);
    }
    sign(van,53,s*1.104,2.153,0,5.4,1.3,s*Math.PI/2);
    van.block(.529*s,2.134,4.568,1.04,2.03,.032,0xdce1dc);
    van.block(.28*s,2.134,4.59,.042,1.94,.02,ink);
    van.block(.768*s,.811,4.54,.482,.147,.11,0xc32525,M.STOP);
    van.block(.425*s,.811,4.54,.171,.13,.11,ivory,M.REV);
    van.block(.84*s,3.187,4.58,.15,.065,.04,amber,M.LIT);
    for(let j=0;j<4;j++)van.block(s*.944,1.32+.54*j,4.59,.175,.078,.02,silver,M.CHROME);
  }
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
    sign(m,53,0,2.057,-4.593,1.634,.383,Math.PI);
  }else{
    m.block(0,.57,0,1.692,.44,5,ink);
    m.block(0,1.242,-1.799,1.884,1.672,1.567,0x2564a2,M.PAINT);
    m.block(0,1.573,-1.821,1.894,.716,1.555,0x1e3543,M.GLASS);
    canopy(m,0,2.053,-1.797,1.908,1.581,.264,0x185486);
    for(const s of [-1,1]){
      m.block(s*.814,2.312,-1.78,.055,.047,1.09,0x1a446a);
      m.block(s*.924,2.788,.85,.071,.067,3.5,0x21618e);
      for(const z of [-.54,.92,2.19])m.block(s*.932,2.827,z,.069,.028,.19,amber);
    }
    m.block(0,1.723,.856,1.931,2.081,3.495,ivory,M.PAINT);
    for(const s of [-1,1]){
      m.block(s*.957,1.84,.854,.046,.861,3.483,0x2564a2);
      m.block(s*.92,1.7,-2.528,.078,.841,.076,0x2564a2);
      m.block(s*.293,1.713,2.608,.067,1.926,.04,ink);
      sign(m,53,s*.983,1.849,.84,2.91,.721,s*Math.PI/2);
    }
    for(let j=-4;j<=4;j++)m.block(0,2.78,.85+j*.352,1.84,.038,.061,silver);
  }
  if(id!=='trike')for(const s of [-1,1]){
    m.block(s*(w-.281),.625,-l+.04,.341,.16,.07,ivory,M.HEAD);
    m.block(s*(w-.28),.658,l-.041,.279,.17,.067,0xdd3d29,M.STOP);
    m.block(s*(w-.514),.658,l-.041,.112,.153,.066,ivory,M.REV);
  }
  return m;
}
