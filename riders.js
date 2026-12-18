import {Mesh,M} from './mesh.js';

const {sin,cos,PI}=Math;
const ink=0x182531,steel=0x8595a2,white=0xe9e9df,red=0xd94b38,skin=0xcf8960,amber=0xffb33c;
// Forward is -Z. Eight cached wheel phases are indexed by distance, so
// spokes and hands stop together when a rider gives way.
export function rider(kind,frame){
  const m=new Mesh(),chair=kind==='chair',cargo=kind==='cargo';
  const phase=frame*PI/4,paint=chair?0x3583b1:cargo?0x227267:0xde5632;
  function round(x,y,z,w,h,l,color,mat=0){
    m.surf(14,8,(u,v)=>{
      const a=u*PI*2,p=v*PI;
      return [x+w*cos(a)*sin(p),y+h*cos(p),z+l*sin(a)*sin(p)];
    },color,mat,(u,v)=>[cos(u*PI*2)*sin(v*PI),cos(v*PI),sin(u*PI*2)*sin(v*PI)]);
  }
  const rod=(a,b,r,col=steel)=>m.tube(a,b,r,col,M.TRIM,7);
  function wheel(x,z,r,w){
    const rim=(a,radius)=>[x,r+cos(a)*radius,z+sin(a)*radius];
    m.surf(18,7,(u,v)=>{
      const p=rim(2*PI*u,r-w+w*cos(2*PI*v));p[0]+=w*sin(2*PI*v);return p;
    },ink,M.RUBBER,(u,v)=>[sin(2*PI*v),cos(2*PI*v)*cos(2*PI*u),cos(2*PI*v)*sin(2*PI*u)]);
    m.tube([x-w,r,z],[x+w,r,z],r*.26,steel,M.CHROME,12);
    for(let i=0;i<6;i++)rod(rim(i*PI/3-phase,0),rim(i*PI/3-phase,r-w),chair?.009:.019,i?steel:amber);
    if(chair&&r>.25)for(let i=0;i<16;i++)rod(rim(i*PI/8,r-.048),rim((i+1)*PI/8,r-.048),.011,white);
  }
  const y=chair?.536:.79,z=chair?.047:cargo?-.37:.04;
  if(chair){
    m.block(0,.46,.03,.54,.09,.49,ink);
    m.block(0,.713,.258,.52,.51,.079,paint,M.PAINT);
    for(const s of [-1,1]){
      wheel(.329*s,.126,.32,.032);wheel(.241*s,-.263,.084,.025);
      rod([s*.232,.1,-.269],[s*.23,.96,.24],.023);
      rod([s*.232,.96,.24],[s*.23,.96,.386],.025,ink);
      rod([s*.236,.126,.126],[s*.236,.495,-.21],.021,paint);
      m.block(.246*s,.659,0,.071,.052,.396,ink);
      m.block(.118*s,.088,-.387,.228,.035,.213,ink);
    }
  }else{
    const front=cargo?-.863:-.588,back=cargo?.626:.547;
    wheel(0,front,.236,.067);
    if(cargo){
      for(const s of [-1,1])wheel(.421*s,back,.257,.069);
      m.block(0,.43,.516,.975,.142,1.176,ink);
      for(const s of [-1,1]){
        m.block(s*.46,.645,.517,.058,.37,1.174,paint,M.PAINT);
        for(let j=0;j<6;j++)m.block(s*.49,.664,.066+j*.182,.018,.236,.052,0x165953);
        m.block(s*.338,.461,1.108,.192,.092,.02,red,M.STOP);
      }
      for(const zz of [-.04,1.065])m.block(0,.645,zz,.914,.36,.059,paint,M.PAINT);
      for(const s of [-1,1])for(const d of [-1,1]){
        const h=s===d?.49:.36;
        m.block(s*.204,.5+h/2,.5+d*.255,.386,h,.471,s===1?0xbb7e43:0xd6a464);
        m.block(s*.204,.51+h,.5+d*.255,.063,.019,.476,0xf1cb8b);
      }
    }else{
      wheel(0,back,.249,.074);
      round(0,.55,.365,.239,.22,.394,paint,M.PAINT);
      m.block(0,.804,.553,.529,.385,.451,amber,M.PAINT);
      m.block(0,.943,.553,.55,.046,.48,ink);
      m.block(0,.802,.782,.386,.048,.012,white);
      m.block(0,.527,.751,.27,.068,.033,red,M.LIT);
    }
    m.block(0,.307,z-.14,.412,.114,.82,ink);
    round(0,y-.066,z,.212,.097,.297,ink,M.RUBBER);
    round(0,.68,front+.14,.207,.395,.116,paint,M.PAINT);
    round(0,.955,front+.105,.152,.103,.109,white,M.HEAD);
    for(const s of [-1,1]){
      rod([s*.086,.238,front],[s*.086,.94,front+.18],.03);
      rod([0,.915,front+.164],[s*.292,.932,z-.362],.024,ink);
      rod([s*.179,.933,z-.381],[s*.286,1.106,z-.436],.012);
      round(s*.286,1.106,z-.436,.065,.053,.027,ink);
    }
  }
  // Seated figures share hip, knee and handle positions with the frame.
  const coat=chair?0x8e4772:cargo?0x365378:0xeda536;
  round(0,y+.205,z-.031,.189,.283,.139,coat);
  round(0,y+.572,z-.092,.124,.157,.127,skin);
  round(0,y+.64,z-.072,.138,.109,.14,chair?0xd3cbc3:cargo?white:amber,M.PAINT);
  if(!chair)round(0,y+.59,z-.178,.135,.073,.077,0x1b384a,M.GLASS);
  for(const s of [-1,1]){
    const knee=[s*.13,y-.018,z-.284],ankle=[s*.126,chair?.197:.402,z-.318];
    rod([s*.11,y+.041,z],knee,.089,ink);rod(knee,ankle,.069,0x34465b);
    round(ankle[0],ankle[1]-.025,ankle[2]-.066,.076,.059,.137,white);
    const elbow=[s*.218,y+.174,z+(chair?.036:-.158)];
    const hand=chair?[s*.315,.595+.036*sin(phase),.099-.129*cos(phase)]:[s*.262,.938,z-.364];
    rod([s*.143,y+.349,z-.05],elbow,.071,coat);rod(elbow,hand,.052,coat);
    round(...hand,.05,.06,.05,skin);
  }
  return m;
}
