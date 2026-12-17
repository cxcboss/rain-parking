// Each profile specifies its own windscreen, roof crown, rear glass, belt line
// and taper. Distances are in the shared chassis space before fleet scaling.
import {sign} from './signs.js';
import {clip,mix,PI,TAU,sin,cos,min,max,abs} from './lot.js';
const shapes={
 //      cowl  header  roof end  tail   top   nose  belt   rear   taper
 pocket:[-1.308,-.54,1.05,2.057,1.604,.748,.916,.964,.124],
 cross: [-1.254,-.39,1.016,2.008,1.666,.786,.904,.997,.168],
 sport: [-.751,.183,.749,1.823,1.306,.606,.798,.903,.202],
 modely:[-1.27,-.239, .66,2.046,1.619,.711,.87,.994,.164],
 pseven:[-1.025,-.062,.565,1.985,1.408,.674,.825,.937,.205],
 dolphin:[-1.396,-.45,1.17,2.02,1.542,.712,.869,.994,.116],
 rally: [-1.237,-.30,  .982,1.858,1.439,.685,.837,.936,.148],
 pickup:[-1.07, -.51,  .235, .456,1.712,.917,1.021,1.046,.082],
 wagon: [-1.14,-.188, 1.212,1.962,1.489,.654,.856,.964,.153],
 gt:    [-1.04,-.075,  .44, 1.945, 1.337,.565,.795,.916,.204],
 coupe: [-.90,  .060,  .49, 1.77,  1.255,.554,.760,.844,.234],
 sedan: [-1.17,-.285,  .69, 1.69,  1.466,.703,.874,.945,.176],
 taxi:  [-1.20,-.32,   .78, 1.62,  1.482,.697,.858,.918,.148],
 suv:   [-1.22,-.356, 1.23, 2.085, 1.687,.821,.974,1.04,.129],
 mini:  [-1.38,-.558, 1.14, 2.064, 1.554,.729,.87, .933,.114],
 trail: [-.99, -.59,  1.72, 2.135, 1.844,.96,1.06,1.071,.078],
 mpv:   [-1.56,-.625, 1.44, 2.132, 1.824,.773,.971,1.01,.090],
 van:   [-1.69,-.972, 1.78, 2.153, 2.075,.822,1.012,1.08,.063]
};
export const roofHeight=type=>shapes[type][4];
const ink=0x101820,dark=0x090f16,bright=0xc5d0d3,glass=0x0e1c26,up=[0,1,0];
const ramp=t=>clip(t)**2*(3-2*clip(t));
const dome=t=>Math.exp(-t*t);
const axles=[-1.348,1.292],accents=[0,0xf5f2e5,0x192636,0xffc64a];
const end=2.188;
function weld(data,i,j){
  const a=data[i+3]+data[j+3],b=data[i+4]+data[j+4],c=data[i+5]+data[j+5];
  const l=Math.hypot(a,b,c)||1;
  data[i+3]=data[j+3]=a/l;
  data[i+4]=data[j+4]=b/l;
  data[i+5]=data[j+5]=c/l;
}
function width(z){
  return .886+.04*dome((z+1.34)/.54)+.052*dome((z-1.36)/.61)-.092*ramp((abs(z)-1.72)/.566);
}
function wrapZ(x,z){
  return z-Math.sign(z)*ramp((abs(z)-1.78)/.408)*(.147*x*x+.484*x**8);
}
function skin(type){
  const gt=type==='gt';
  const [cowl,header,back,tail,height,nose,belt,rear,taper]=shapes[type];
  const low=type==='sport'||type==='gt'||type==='coupe';
  const deck=z=>z<cowl?mix(nose,belt,1-(1-clip((z+end)/(cowl+end)))**1.85):
    mix(belt,rear,ramp((z-cowl)/(1.94-cowl)))+(gt?.036*ramp((z-1.74)/.378):low?.037*ramp((z-1.82)/.38):0);
  function shoulder(z){
    return deck(z)+(low?.113:.048)*dome((z+1.48)/.66)+(gt?.099:low?.083:.035)*dome((z-1.41)/.48);
  }
  function top(x,z,offset=0){
    const t=abs(x)/width(z);
    const rise=(shoulder(z)-deck(z))*dome((t-.781)/.209);
    if(gt&&z>0){
      const t2=t*t,wrap=clip((z-1.438)/.75)**1.78;
      const fall=.063*clip((z-1.976)/.212)**2.7;
      const haunch=ramp((z-.61)/1.16);
      return [x,deck(z)+rise-.034*t2-.095*t**12+offset-fall*(1-.49*t2)+haunch*(.049*t**12-.03*t**4),
        z-wrap*(.116*t2+.127*t**7)];
    }
    return [x,deck(z)+rise-.034*t*t-.095*t**12+offset-.052*clip((abs(z)-2.064)/.124)**2,wrapZ(x,z)];
  }
  function side(t,z,dir,offset=0){
    const w=width(z),q=top(w,z);
    const dist=min(abs(z-axles[0]),abs(z-axles[1]));
    const opening=dist<.385?.342+Math.sqrt(max(0,.385**2-dist**2)):.16;
    const depth=q[1]-opening,y=q[1]-t*depth;
    const flare=ramp((dist-.376)/.208);
    const sill=.038*ramp((.38-y)/.2)+.015*dome((y-.41)/.096);
    const bulge=.012*sin(t*PI)-.006*t-flare*sill-.016*ramp((.21-y)/.087)
      -(gt?.039*ramp((z-1.69)/.45)*ramp((.42-y)/.24):0);

    return [dir*(w+bulge+offset),y,q[2]];
  }
  return {cowl,header,back,tail,height,nose,belt,rear,taper,low,top,deck,side};
}

export function hood(m,M,paint,sticker=0,type='gt'){
  const {top,cowl}=skin(type);
  if(type!=='gt'){
    m.surf(36,15,(u,v)=>top((2*u-1)*.855,mix(-2.154,cowl,v)),paint,M.BODY,up);
    for(const s of [-1,1]){
      m.surf(1,16,(u,v)=>top(s*(.416+.21*v+.009*u),mix(-2.132,cowl,v),.006),ink,M.MAT,up);
      m.surf(12,1,(u,v)=>top(s*(.034+.691*u),cowl-.093+.039*u+.023*v,.02),dark,M.TRIM,up);
      if(sticker)stripes(m,M,top,s,sticker);
    }
    m.surf(32,4,(u,v)=>{const p=top((2*u-1)*.854,cowl);return [p[0],p[1]+.012+.033*v,cowl+(abs(cowl)-.13)*v]},dark,M.RUBBER,up);
    return m;
  }
  m.surf(32,16,(u,v)=>top((2*u-1)*.855,-2.12+v*1.08),paint,M.BODY,up);
  // Continue the cowl under the dashboard at narrow and wide aspect ratios.
  m.surf(32,3,(u,v)=>{
    const p=top((2*u-1)*.855,-1.04);
    return [p[0]+(2*u-1)*v*.098,p[1]+v*.023,p[2]+v*.69];
  },paint,M.BODY,up);
  for(const s of [-1,1]){
    m.surf(1,14,(u,v)=>top(s*(.402+.167*v+.008*u),-2.107+v*1.06,.004),ink,M.TRIM,up);
    if(sticker){
      stripes(m,M,top,s,sticker);
      for(let j=0;j<2;j++)m.surf(3,2,(u,v)=>{
        const x=s*(.022+j*.148+u*(j?.019:.13));
        return [x,top(x,-1.04)[1]+.005+.023*v,-1.04+v*.69];
      },accents[sticker],M.MAT,up);
    }
  }
  return m;
}
function stripes(m,M,top,s,sticker){
  for(const [z,l] of [[-2.182,1.17],[1.932,.25]])for(let j=0;j<2;j++){
    m.surf(3,16,(u,v)=>top(s*(.022+j*.148+u*(j?.019:.13)),z+l*v,.004),accents[sticker],M.MAT,up);
  }
}

// All tail features are sampled on the same double-curved panel. At the outer
// boundary the first and last columns match the side panels vertex for vertex.
function gtTail(m,M,{top,side,roof,color,plate,kit,edge,deckRow,flanks,rows}){
  const w=width(end),back=[0,0,1];
  const tail=(x,y,offset=0)=>{
    const u=x/w,h=top(x,end)[1],t=clip((h-y)/(h-.16));
    const p=side(t,end,1);
    // Undercut the lip, dish the plate recess and roll the skirt inwards.
    const cut=.036*ramp(t/.25)+.02*dome((y-.636)/.115)
      -.023*dome((y-.386)/.145)+.117*ramp((.333-y)/.222);
    const bed=(1-ramp((abs(x)-.24)/.18))*(1-ramp((abs(y-.46)-.083)/.106));
    const z=top(x,end)[2]-cut*(1-u**4)*ramp(t/.12);
    return [u*p[0],y,mix(z,2.107,bed)+offset];
  };
  const start=m.data.length;
  m.surf(edge,rows,(u,v)=>{
    const x=(u*2-1)*w;
    return tail(x,mix(top(x,end)[1],.16,v));
  },color,M.BODY,back);
  for(let i=0;i<=edge;i++)weld(m.data,deckRow+12*i,start+12*i);
  for(const s of [-1,1])for(let j=0;j<=rows;j++){
    weld(m.data,flanks[s]+12*j,start+12*(j*(edge+1)+(s>0?edge:0)));
  }
  // A continuous running light returns into two tapered, ribbed lenses.
  const line=x=>.749+.03*(x/w)**2+.006*(x/w)**6;
  const lens=(x,v,depth)=>{
    const flare=ramp((abs(x)-.29)/.37),tip=Math.sqrt(1-clip((abs(x)-.727)/.082)**2);
    return tail(x,line(x)+(.039*v-(.074+.026*flare)*(1-v))*tip,depth);
  };
  m.surf(76,6,(u,v)=>lens((u*2-1)*.808,v,.009+.006*sin(v*PI)),0x12171f,M.TRIM,back);
  m.surf(64,2,(u,v)=>{
    const x=(u*2-1)*.757;
    return tail(x,line(x)+.018*(v-.5),.024);
  },0xff1331,M.STOP,back);
  for(const s of [-1,1]){
    const led=(x,y,o)=>tail(s*x,line(x)+y,o);
    m.surf(14,2,(u,v)=>{
      const a=PI*u;
      return led(.757+(.021+.013*v)*sin(a),(.026+.014*v)*cos(a)-.032,.025);
    },0xff1630,M.STOP,back);
    m.surf(20,1,(u,v)=>led(.757-u*.384,-.065+.038*u**1.75+.014*(v-.5)*(1-.8*u),.024),0xff122b,M.STOP,back);
    for(let j=0;j<13;j++){
      const x=.481+.02*j;
      m.surf(1,1,(u,v)=>led(x+.011*u+.014*v,-.034-.0012*j+(.018+.0011*j)*v,.02),0xaa1420,M.MAT,back);
    }
  }
  sign(m,52,0,.705,tail(0,.705,.027)[2],.263,.044);
  // A separate high-mounted brake light sits flush with the rear glass.
  m.surf(20,2,(u,v)=>roof((2*u-1)*.312,1.701+v*.046,.022),0x430916,M.STOP,up);

  // Flat plate seat with a recessed camera and a light under its brow.
  m.block(0,.46,2.109,.477,.16,.026,ink,M.TRIM);
  sign(m,plate,0,.46,2.124,.449,.139);
  m.block(0,.56,2.116,.467,.033,.033,ink,M.TRIM);
  m.tube([0,.561,2.124],[0,.561,2.138],.012,0x070c11,M.GLASS,12);
  for(const s of [-1,1]){
    m.block(.128*s,.546,2.13,.052,.006,.008,bright,M.LIT);
    // Lower air outlets, inset reflectors and separate reversing lights.
    const vent=(u,v,o)=>{
      const height=(.038+.049*u)*(.36+.64*sin(PI*u)**.46);
      return tail(s*(.531+.237*u+.018*v),.35+.087*u**1.35+(v-.5)*height,o);
    };
    m.surf(18,3,(u,v)=>vent(u,v,.005),ink,M.TRIM,back);
    m.surf(12,1,(u,v)=>vent(.049+u*.888,.66+.19*v,.009),0xe83235,M.MAT,back);
    m.surf(10,1,(u,v)=>vent(.052+u*.516,.24+.22*v,.01),bright,M.REV,back);
  }
  const skirt=(u,v,o)=>{
    const x=(2*u-1)*(.8-.036*v);
    return tail(x,mix(.143,.311-.105*(x/.761)**4,v),o);
  };
  m.surf(44,6,(u,v)=>skirt(u,v,.021),dark,M.TRIM,back);
  m.surf(44,1,(u,v)=>skirt(u,.871+.042*v,.027),kit?0xda3521:0x646975,M.MAT,back);
  for(const s of [-1,1])for(const x of [.247,.398,.52]){
    const z=tail(x,.19)[2];
    m.block(s*x,.179,z-.024,.016,.088,.124,ink,M.TRIM);
  }
}

export function sculpt(m,M,{type='gt',color,plate=0,kit=0,sticker=0,speed,windows}){
  const hero=type==='gt',trail=type==='trail',mini=type==='mini'||type==='pocket',van=type==='van',mpv=type==='mpv',taxi=type==='taxi';
  const {cowl,header,back,tail,height,nose,belt,rear,taper,low,top,deck,side}=skin(type);
  const pickup=type==='pickup',rally=type==='rally',wagon=type==='wagon';
  const electric=type==='modely'||type==='pseven'||type==='dolphin';
  const tall=type==='cross'||trail||van||mpv||pickup||type==='suv';
  const premium=!!windows;
  const enamel=hero||premium?M.BODY:M.PAINT;
  const lamp=hero||speed?M.HEAD:M.CHROME;
  const stop=speed?M.STOP:M.MAT;
  const detail=hero||premium?2:1,edge=hero?56:premium?46:24,rows=hero?24:premium?14:7;
  const flanks={};
  const stations=[-end,-2.142,-2.067,-1.978];
  for(const z of axles){
    stations.push(z-.434,z-.386);
    for(let j=0;j<=12*detail;j++)stations.push(z-.3849*cos(PI*j/(12*detail)));
    stations.push(z+.386,z+.434);
    if(z<0)for(let j=1;j<10*detail;j++)stations.push(mix(z+.434,axles[1]-.434,j/(10*detail)));
  }
  if(hero||premium)for(let i=1;i<=18;i++)stations.push(mix(1.726,end,i/18));
  else stations.push(1.90,2.01,2.097,2.163,end);
  stations.sort((a,b)=>a-b);
  const count=stations.length-1;
  const bonnetStart=m.data.length;
  m.surf(edge,count,(u,v,i,j)=>top((u*2-1)*width(stations[j]),stations[j]),color,enamel,up);
  // The side panels terminate on the tyre arches. Close the wheel wells in
  // dark liners, leaving room for the front wheels to turn.
  for(const s of [-1,1]){
    const normal=[s,0,0],surface=(z,y,o)=>{
      const h=top(width(z),z)[1];
      return side((h-y)/(h-.16),z,s,o);
    };
    const sideStart=m.data.length;
    flanks[s]=sideStart+12*count*(rows+1);
    m.surf(rows,count,(u,v,i,j)=>side(u,stations[j],s),color,enamel,normal);
    // Share the tangent across the belt and the rounded bumper returns.
    for(let row=0;row<=count;row++){
      const k=bonnetStart+12*(row*(edge+1)+(s>0?edge:0));
      const l=sideStart+12*row*(rows+1);
      weld(m.data,k,l);
    }
    m.surf(1,count,(u,v,i,j)=>{
      const p=side(1,stations[j],s);p[0]-=s*.22*u;return p;
    },ink,M.RUBBER,[0,-1,0]);
    for(const z of axles){
      m.surf(14*detail,3,(u,v)=>{
        const theta=PI*u,r=.383+(tall?.048:.021)*v;
        const p=z+r*cos(theta);
        return [s*(width(p)+.001+.009*sin(v*PI)-.007*v),.344+r*sin(theta),p];
      },tall?ink:color,tall?M.TRIM:enamel,normal);
    }
    // The rocker and a shallow rising crease are continuous at the doors.
    m.surf(12,2,(u,v)=>surface(mix(-.95,.89,u),.137+v*(.066+.058*u**3),.037),ink,M.TRIM,normal);
    m.surf(12,1,(u,v)=>surface(mix(-.934,.89,u),.169+.048*u**3+v*.013,.04),kit?0xe24622:bright,M.CHROME,normal);
    const split=low?.449:.10;
    const seams=low?[-.881,split]:[-.895,split,.897];
    for(const z of seams){
      m.surf(1,9,(u,v)=>{
        const y=mix(.24,deck(z)-.01,v);
        return surface(z+(u-.5)*.009+.049*sin(PI*v)-.021*v,y,.006);
      },ink,M.MAT,normal);
    }
    if(hero){
      m.surf(15,1,(u,v)=>surface(-.86+u*1.608,.276+.099*u+.097*u**5+.016*v,.006),color,enamel,normal);
      m.surf(10,2,(u,v)=>surface(-.905+.183*u,.586-v*.142*(1-u)**.5,.006),dark,M.TRIM,normal);
      if(sticker){
        sign(m,43+sticker,s*.912,.54,-.212,.685,.177,-s*PI/2);
        stripes(m,M,top,s,sticker);
        for(let k=0;k<3;k++)m.surf(1,8,(u,v)=>surface(.32+.139*k+.156*v+.074*u,.255+.475*v,.012),accents[sticker],M.MAT,normal);
      }
    }
    if(premium&&sticker){
      stripes(m,M,top,s,sticker);
      for(let k=0;k<3;k++)m.surf(1,14,(u,v)=>surface(.282+.138*k+.184*v+.069*u,.26+.53*v,.022),accents[sticker],M.MAT,normal);
      sign(m,43+sticker,s*.918,.516,-.365,.67,.15,-s*PI/2);
    }
    if(taxi||mini||trail||mpv)m.surf(20,2,(u,v)=>{
      const z=mix(-.924,.88,u);
      return surface(z,belt-.36+v*(taxi?.23:.065),.008);
    },taxi?0xf2f2df:trail?ink:bright,taxi||trail?M.MAT:M.CHROME,normal);
    for(const z of (low?[.27]:[-.082,.691])){
      m.surf(5,2,(u,v)=>surface(z+(u-.5)*.16,deck(z)-.139+v*.035,.011),ink,M.TRIM,normal);
      m.surf(5,1,(u,v)=>surface(z+(u-.5)*.151,deck(z)-.128+v*.022,.017),bright,M.CHROME,normal);
    }
  }
  m.block(0,.273,hero?-.06:0,1.42,.265,hero?3.874:3.994,dark,M.RUBBER);
  // The upper glass, pillars and side windows all follow the same belt curve.
  // Avoid intersecting two separate roof shells at the header.
  const crown=z=>{
    const u=clip((z-cowl)/(header-cowl)),v=clip((tail-z)/(tail-back));
    const blend=t=>t+t*t*(1-t);
    return blend(u)*(hero?mix(blend(v),ramp(v),.68):blend(v));
  };
  function roof(x,z,offset=0){
    const f=crown(z),w=.794-taper*f;
    const panel=top(w*x,z),base=panel[1];
    const mid=(back+header)*.5;
    const arch=height-.066*x*x-.038*((z-mid)/(1.06+(back-header)*.27))**2;
    // Tuck the pillars into the curved return of the rear fenders.
    const curve=(1-x*x)*(1-f)*(z<mid?-.066:Math.min(.07,end-tail-.01));
    if(hero&&z>back){
      const t=(z-back)/(tail-back);
      const baseH=top(.794*x,tail)[1];
      const crownH=height-.066*x*x-.038*((back-mid)/(1.06+(back-header)*.27))**2;
      const h=mix(crownH,baseH-.008,ramp(t))-.02*t*(1-t)**2+.134*t*t*(1-t);
      return [w*x,h+offset,panel[2]+curve];
    }
    return [w*x,mix(base,arch,f)+offset,panel[2]+curve];
  }
  function window(z,v,s,o=0){
    const b=top(.798,z),p=roof(1,z),t=crown(z);
    const x=mix(.798,p[0],v)+.026*t*sin(v*PI);
    return [s*(x+o),mix(b[1]-.015,p[1],v),mix(b[2],p[2],v)];
  }
  const twoTone=type==='dolphin'||mini||trail||type==='suv'&&plate%2===1;
  const roofColor=twoTone?(mini?0xf5ebd3:ink):color;
  const midGlass=electric||hero||type==='coupe'||mpv||type==='suv'||wagon;
  if(premium)salon(m,M,{cowl,back,belt,height,low,van,pickup});
  for(const [z1,z2,canopy] of [[cowl,header,true],[header,back,midGlass],[back,tail,!van]]){
    const len=z2-z1,div=hero?24:premium?22:12;
    if(premium&&canopy){
      // Separate a continuous metal surround, bonded black frit and clear pane.
      // The aperture is cut into the body so the seats show in every view.
      const start=z1+(z1===cowl?.064:.038),end=z2-(z2===tail?.109:.039);
      const frame=(u,v)=>roof(u,mix(start,end,v));
      for(const d of [-1,1]){
        const a=d<0?z1:end,b=d<0?start:z2;
        m.surf(32,3,(u,v)=>roof(u*2-1,mix(a,b,v)),color,enamel,up);
        m.surf(4,div,(u,v)=>frame(d*(.89+.11*u),v),color,enamel,up);
        m.surf(2,div,(u,v)=>frame(d*(.853+.037*u),v),ink,M.TRIM,up);
        m.surf(28,2,(u,v)=>frame(.853*(2*u-1),d<0?.046*v:1-.046*v),ink,M.TRIM,up);
      }
      windows.surf(28,div,(u,v)=>frame(.853*(2*u-1),.046+.908*v),glass,16,up);
      continue;
    }
    m.surf(hero?20:14,div,(u,v)=>roof(u*2-1,z1+len*v),z1===header?roofColor:color,z1===header&&twoTone?M.PAINT:enamel,up);
    if(!canopy)continue;
    for(const inset of [0,1]){
      const xLimit=(hero?.899:.885)-inset*.025;
      const open=z1===cowl?.066:midGlass?.013:.041,close=z2===tail?.12:midGlass?.013:.05;
      m.surf(hero?30:14,div,(u,v)=>{
        const edge=hero&&z2===tail?.048*v**12:0;
        return roof((2*u-1)*(xLimit-edge),mix(z1+open+inset*.022,z2-close-inset*.022,v)-edge*(2*u-1)**10,.011+inset*.007);
      },inset?glass:dark,inset?M.GLASS:M.TRIM,up);
    }
  }
  for(const s of [-1,1]){
    const normal=[s,0,0];
    const sample=hero||premium?36:24;
    if(!premium)
    for(const [a,b] of [[cowl,header],[header,back],[back,tail]]){
      m.surf(sample/2,4,(u,v)=>window(mix(a,b,u),v,s),twoTone&&!mini?ink:color,enamel,normal);
    }
    const first=cowl+.135,last=van?.175:tail-(low?.39:trail||pickup?.16:.235);
    const sideGlass=(u,v,o)=>{
      const curve=hero?.14*(v-.46)**2+.105*v**3:0;
      return window(mix(first+.074*v,last-.119*v-curve,u),v,s,o);
    };
    if(!premium)m.surf(sample,4,(u,v)=>sideGlass(u,.06+.89*v,.009),dark,M.TRIM,normal);
    const cuts=low?[0,.644,1]:van?[0,1]:tall?[0,.412,.789,1]:[0,.558,1];
    if(premium){
      const sill=(u,v)=>window(mix(first+.074*v,last-.119*v,u),v,s);
      for(const d of [-1,1]){
        m.surf(28,2,(u,v)=>sill(u,d<0?.096*v:.891+.109*v),ink,M.TRIM,normal);
        m.surf(18,10,(u,v)=>window(d<0?mix(cowl,first+.074*v,u):mix(last-.119*v,tail,u),v,s),twoTone?ink:color,twoTone?M.TRIM:enamel,normal);
      }
      for(const t of cuts)m.surf(3,12,(u,v)=>sill(mix(max(0,t-.016),min(1,t+.016),u),.095+.797*v),dark,M.TRIM,normal);
    }
    for(let j=1;j<cuts.length;j++){
      const lo=cuts[j-1]+.014,hi=cuts[j]-.014;
      if(premium)windows.surf(22,12,(u,v)=>sideGlass(mix(lo,hi,u),.095+.797*v,0),glass,16,normal);
      else m.surf(12,5,(u,v)=>sideGlass(mix(lo,hi,u),.10+.79*v,.015),glass,M.GLASS,normal);
    }
    m.surf(sample,1,(u,v)=>sideGlass(u,.064+.025*v,.012),bright,M.CHROME,normal);
    if(van){
      m.block(.811*s,1.351,1.073,.023,.643,1.402,color,M.PAINT);
      sign(m,57,.826*s,1.396,1.073,1.34,.37,-s*PI/2);
    }
    const z=cowl+.384,y=deck(z)+.083;
    m.tube([.765*s,y-.064,z+.025],[.877*s,y,z],.028,dark,M.TRIM,8,.042);
    m.surf(10*detail,6,(u,v)=>{
      const t=TAU*u,r=sin(PI*v);
      return [s*(.855+.087*r*cos(t)),y+.022+.055*cos(PI*v),z+.112*r*sin(t)];
    },hero||twoTone?ink:color,M.PAINT,normal);
    m.surf(8,3,(u,v)=>[s*(.79+.138*u),y-.007+.059*v,z+.103-.061*(u-.5)**2-.107*(v-.5)**2],bright,M.CHROME,[0,0,1]);
    if(premium||hero){
      m.tube([s*.938,y+.024,z-.044],[s*.927,y+.022,z+.048],.006,bright,M.LIT);
      m.surf(1,16,(u,v)=>top(s*(.366+.188*v+.006*u),-2.119+v*1.065,.006),ink,M.MAT,up);
    }
  }
  // Front and rear fascias sit on the same rounded section as the fenders.
  const face=(s,x,y,o=0)=>{
    const w=width(end),h=top(x,s*end)[1],t=clip((h-y)/(h-.16));
    const inset=(.042*t**5+.034*dome((t-.446)/.18))*(1-(x/w)**4);
    const p=side(t,s*end,1);
    return [x*p[0]/w,y,wrapZ(x,s*end)+s*(o-inset)];
  };
  for(const s of [-1,1]){
    const normal=[0,0,s],w=width(end),rearward=s===1;
    if(rearward&&hero){
      gtTail(m,M,{top,side,roof,color,plate,kit,edge,deckRow:bonnetStart+12*count*(edge+1),flanks,rows});
      continue;
    }
    const strip=(x0,x1,y0,y1,h,col,mat,o=.006,segments=8)=>m.surf(segments,1,
      (u,v)=>face(s,mix(x0,x1,u),mix(y0,y1,u)+h*v,o),col,mat,normal);
    const capStart=m.data.length;
    m.surf(edge,6*detail,(u,v)=>{
      const x=w*(2*u-1);return face(s,x,mix(.16,top(x,s*end)[1],v));
    },color,enamel,normal);
    for(let j=0;j<=edge;j++){
      const k=bonnetStart+12*((s<0?0:count)*(edge+1)+j);
      const l=capStart+12*(6*detail*(edge+1)+j);
      weld(m.data,k,l);
    }
    // Rounded lower valance, corner air curtains and plate plinth.
    const power=rearward?4:2;
    m.surf(16*detail,4,(u,v)=>{
      const x=(2*u-1)*mix(.79,.548,v);
      return face(s,x,mix(.144,(rearward?.321:.412)-.11*(abs(x)/.72)**power,v),.017);
    },dark,M.TRIM,normal);
    strip(-.799,.799,.142,.142,kit?.043:.022,kit?0x272934:ink,M.TRIM,.016,22);
    if(!rearward)for(let j=0;j<3;j++)strip(-.534+j*.055,.534-j*.055,.191+j*.031,.191+j*.031,.013,0x40474d,M.TRIM,.023);
    for(const d of [-1,1]){
      if(!rearward){
        m.surf(4,3,(u,v)=>face(s,d*(.538+.107*v+u*(.227-.104*v)),.224+v*(.209-.04*u),.022),dark,M.TRIM,normal);
        strip(d*.624,d*.704,.216,.403,.016,bright,M.CHROME,.027);
      }else{
        strip(d*.523,d*.758,.347,.386,.028,0xc12a28,M.MAT,.016);
      }
    }
    const py=rearward?(low?.458:.507):.326;
    m.block(0,py,2.167*s,.491,.164,.062,ink,M.TRIM);
    sign(m,plate,0,py,2.201*s,.449,.139,rearward?0:PI);
    if(!rearward){
      if(electric){
        // Smooth closed nose, split low projectors and a shaped DRL.
        const split=type==='pseven',compact=type==='dolphin';
        for(const d of [-1,1]){
          const x=split?.02:compact?.27:.366;
          strip(x*d,.764*d,.519,.565,split?.045:.077,dark,M.TRIM,.018,18);
          strip(x*d,.762*d,.546,.59,.019,0xdafaff,lamp,.024,18);
          if(split){
            strip(.535*d,.738*d,.388,.4,.076,ink,M.TRIM,.019,6);
            for(let k=0;k<3;k++)strip((.56+k*.056)*d,(.59+k*.056)*d,.411,.419,.027,bright,lamp,.026,3);
          }else{
            m.surf(16,3,(u,v)=>top(d*(.444+.304*u),-2.114+.273*u+(v-.5)*.141*sin(u*PI),.012),dark,M.GLASS,up);
            m.surf(16,1,(u,v)=>top(d*(.445+.3*u),-2.116+.27*u+(.14*v-.41)*.14*sin(u*PI),.019),0xe6fcff,lamp,up);
            if(compact)strip(0,.31*d,.53,.55,.014,bright,M.CHROME,.016,6);
          }
        }
      }else if(low){
        // Smoked teardrop lens, white perimeter, two projector elements.
        for(const d of [-1,1]){
          const lens=(t,r,o)=>{
            const a=TAU*t,q=sin(a)*r;
            return top(d*(.592+.085*q+cos(a)*r*(.151-.022*q)),-1.919+.226*q,o);
          };
          m.surf(18*detail,4,(u,v)=>lens(u,.001+v,.009),dark,M.TRIM,up);
          m.surf(18*detail,1,(u,v)=>lens(u,.811+.084*v,.015),0xd2f4ff,lamp,up);
          for(const p of [-1,1]){
            const eye=(u,v,h)=>top(d*(.592+.055*p+.046*cos(u*TAU)*v),-1.925+.067*sin(u*TAU)*v,h);
            m.surf(12,3,(u,v)=>eye(u,v,.017+.009*(1-v)),0x344e62,M.GLASS,up);
            m.surf(12,1,(u,v)=>eye(u,.81+.16*v,.021),bright,M.CHROME,up);
            m.surf(1,1,(u,v)=>top(d*(.592+.055*p+.061*(u-.5)),-1.95+.031*v,.03),0xe1f8ff,lamp,up);
          }
        }
        for(const d of [-1,1])m.surf(1,1,(u,v)=>top(d*(.061*u+.009*v),-2.064+.049*u+.034*v,.008),bright,M.CHROME,up);
      }else{
        const y=nose-.192;
        if(type==='suv'||type==='cross'||pickup){
          m.surf(18,6,(u,v)=>face(-1,(u*2-1)*(.437-.125*v**3),.355+.324*v,.012),ink,M.TRIM,normal);
          for(let j=-5;j<=5;j++){
            const x=.071*j;
            strip(x-.012,x+.012,.416,.416,.226-.051*(j/5)**4,0x78858c,M.CHROME,.019,1);
          }
          strip(-.741,.741,.685,.685,.024,bright,lamp,.018,26);
        }else if(rally||wagon){
          m.surf(20,5,(u,v)=>face(-1,(u*2-1)*(.383-.117*v**3),.36+v*.232,.028),dark,M.TRIM,normal);
          if(rally){
            for(let j=0;j<4;j++)strip(-.298,.298,.402+j*.047,.402+j*.047,.009,0x46535d,M.TRIM,.033);
            strip(-.363,.363,.18,.18,.024,0xd64227,M.MAT,.037,16);
          }else{
            for(let j=-6;j<=6;j++)strip(j*.044-.006,j*.044+.006,.4,.4,.17,bright,M.CHROME,.033,1);
            strip(-.32,.32,.569,.569,.019,bright,M.CHROME,.034,16);
          }
        }else if(type==='sedan'){
          strip(-.293,.293,.514,.514,.02,bright,M.CHROME,.016,12);
          m.tube([0,.52,-2.145],[0,.52,-2.185],.046,bright,M.CHROME,8,.037);
        }else if(mini){
          strip(-.292,.292,y-.008,y-.008,.026,bright,M.CHROME,.016);
          m.tube([0,y, -2.139],[0,y,-2.195],.055,bright,M.CHROME,12);
        }else{
          m.surf(14,3,(u,v)=>face(-1,(u*2-1)*mix(.324,.414,v),mix(.363,nose-.087,v),.017),ink,M.TRIM,normal);
          if(trail||mpv)for(let j=-4;j<5;j++)strip(.078*j-.012,.078*j+.012,.432,.432,nose-.541,bright,M.CHROME,.024,1);
          else for(let j=0;j<3;j++)strip(-.336,.336,y-.057*j,y-.057*j,.017,bright,M.CHROME,.024);
        }
        for(const d of [-1,1]){
          if(type==='suv'||type==='cross'||pickup){
            strip(.475*d,.753*d,.433,.473,.141,ink,M.TRIM,.021);
            strip(.718*d,.755*d,.46,.477,.189,bright,lamp,.028,2);
            for(let j=0;j<2;j++)strip(d*(.5+.108*j),d*(.585+.108*j),.475,.494,.058,bright,M.CHROME,.027,3);
          }else if(wagon){
            strip(.345*d,.773*d,.467,.505,.123,ink,M.TRIM,.019);
            strip(.359*d,.772*d,.537,.572,.023,bright,lamp,.029);
            strip(.56*d,.598*d,.479,.484,.101,bright,lamp,.034,2);
            strip(.711*d,.755*d,.341,.358,.129,bright,lamp,.027,2);
          }else if(type==='sedan'||rally){
            m.surf(12,3,(u,v)=>face(-1,d*(.276+.484*u),.464+.097*u+v*(.064+.044*sin(PI*u)),.017),ink,M.TRIM,normal);
            strip(.301*d,.752*d,.498,.597,.018,bright,lamp,.029);
            for(let j=0;j<3;j++)strip(d*(.458+.075*j),d*(.513+.075*j),.515+.014*j,.532+.014*j,.041,bright,M.CHROME,.026,2);
          }else if(trail||mini){
            const circle=(u,v,r,o)=>face(-1,d*((mini?.551:.598)+r*v*cos(TAU*u)),y+r*v*sin(TAU*u),o);
            m.surf(16,3,(u,v)=>circle(u,v,.149,.013),dark,M.TRIM,normal);
            m.surf(18,3,(u,v)=>circle(u,.49*v,.149,.02+.017*(1-v)),0x577383,M.GLASS,normal);
            strip(d*(mini?.498:.55),d*(mini?.606:.661),y-.018,y-.018,.034,bright,lamp,.041,4);
            m.surf(16,1,(u,v)=>circle(u,.784+v*.21,.131,.023),bright,lamp,normal);
          }else{
            strip(.395*d,.773*d,y-.072,y-.041,.137,ink,M.TRIM,.016);
            if(taxi||van)strip(.427*d,.487*d,y-.053,y-.041,.091,0xf89b25,M.MAT,.029,2);
            strip(.418*d,.773*d,y+.017,y+.044,.035,bright,lamp,.026);
            for(let j=0;j<3;j++)strip(d*(.465+.076*j),d*(.522+.076*j),y-.034,y-.034,.044,bright,M.CHROME,.025,2);
          }
        }
      }
    }else{
      const y=rear-(low?.165:.203);
      for(const d of [-1,1]){
        const start=low||mpv||type==='pseven'||type==='dolphin'?0:d*(trail||van||mini?.567:taxi?.331:.411);
        const lift=low?.013:.007;
        strip(start,d*.794,y-.057,y+lift-.058,.104,0x330e15,M.TRIM,.012,14);
        strip(start,d*.786,y+.006,y+lift+.006,.021,0xfb192d,stop,.023,14);
        strip((mini||trail||van?.567:.413)*d,.782*d,y-.031,y+lift-.03,.012,0xe6242c,stop,.021);
        strip(.769*d,.782*d,y+lift-.029,y+lift-.029,.04,0xf4292b,stop,.025,2);
        strip(.306*d,.425*d,.323,.327,.03,bright,speed?M.REV:M.MAT,.014);
        if(tall||mini){
          const bottom=y-(mini?.122:.232),a=(trail||mini?.57:.642)*d;
          strip(a,.779*d,bottom,bottom,y-bottom,0x75121b,M.TRIM,.015,4);
          for(let j=0;j<3;j++)strip(a+.014*d,.764*d,bottom+.063*j,bottom+.063*j,.038,0xc81820,stop,.022,3);
          if(van||trail)strip(a,.76*d,bottom+.051,bottom+.051,.046,bright,M.MAT,.028,3);
        }
      }
      if(van){
        m.surf(1,12,(u,v)=>roof((u-.5)*.016,mix(back,tail,v),.016),ink,M.TRIM,[0,0,1]);
        for(const d of [-1,1]){
          for(const t of [.24,.66])m.surf(3,2,(u,v)=>roof(d*(.838+.109*u),mix(back,tail,t+.064*v),.017),bright,M.CHROME,[0,0,1]);
          m.surf(7,6,(u,v)=>roof(d*(.063+.717*u),mix(back,tail,.135+.413*v),.011),glass,M.GLASS,[0,0,1]);
        }
      }else if(trail){
        m.tube([0,1.302,1.86],[0,1.302,2.193],.363,dark,M.RUBBER,28);
        m.tube([0,1.302,2.193],[0,1.302,2.197],.291,color,M.PAINT,28);
        m.tube([0,1.302,2.197],[0,1.302,2.2],.251,ink,M.TRIM,28);
        sign(m,63,0,1.296,2.201,.302,.079);
      }
    }
  }
  if(!hero){
    finishCoach(m,M,{type,face,top,roof,side,deck,cowl,tail,height,back,belt,rear,low,lamp,stop,premium,kit,color});
    // Each family carries its own hardware, not just different proportions.
    const roofPane=!pickup&&!trail&&!van&&!taxi&&!midGlass&&plate%3!==0;
    if(roofPane){
      for(const j of [0,1])m.surf(12,6,(u,v)=>{
        const z=mix(header+.07+.026*j,back-.082-.026*j,v);
        const x=(2*u-1)*(.782-.036*j-.041*(v*2-1)**6);
        return roof(x,z,.008+.006*j);
      },j?glass:ink,j?M.GLASS:M.TRIM,up);
    }
    if(!van&&!trail&&!pickup){
      // Rear screen heater, brake lamp and a short arm resting on the glass.
      for(let k=0;k<5;k++)m.surf(8,1,(u,v)=>roof((u*2-1)*.806,mix(back,tail,.28+.102*k+.005*v),.021),0x41515b,M.MAT,[0,0,1]);
      m.surf(8,1,(u,v)=>roof((u*2-1)*.305,mix(back,tail,.125+.058*v),.023),0x751728,stop,[0,0,1]);
      if(tall||mini)m.surf(7,1,(u,v)=>roof(-.63+.73*u,mix(back,tail,.727+.073*u+.03*v),.027),dark,M.TRIM,[0,0,1]);
    }
    for(const s of [-1,1]){
      // Wiper blades follow the curved base of the screen.
      m.surf(8,1,(u,v)=>roof((s<0?-.808:.015)+u*.752,mix(cowl,header,.142+.035*u+.022*v),.025),dark,M.RUBBER,up);
      m.surf(1,14,(u,v)=>top(s*(.415+.206*v+.008*u),mix(-2.127,cowl-.026,v),.006),ink,M.TRIM,up);
      if(tall||mini){
        m.surf(12,2,(u,v)=>{
          const z=mix(-.943,.88,u);
          return side(.84+.112*v,z,s,.011);
        },trail||type==='suv'?ink:color,trail||type==='suv'?M.TRIM:M.PAINT,[s,0,0]);
      }
      if(van||mpv){
        m.block(s*.909,.845,.247,.035,.046,1.203,ink,M.TRIM);
        m.block(s*.91,.846,.256,.039,.016,1.182,bright,M.CHROME);
      }
      if(!tall&&!mini){
        m.surf(9,2,(u,v)=>face(1,s*(.36+.275*u),.195+.049*v,.032),dark,M.TRIM,[0,0,1]);
        m.surf(9,1,(u,v)=>face(1,s*(.363+.263*u),.195+.011*v,.036),bright,M.CHROME,[0,0,1]);
      }
    }
    if(van){
      for(const s of [-1,1])for(let j=0;j<3;j++){
        m.surf(1,10,(u,v)=>roof(s*(.31+.182*j+.023*u),mix(header+.115,back-.105,v),.012),color,M.PAINT,up);
      }
      m.block(0,.68,2.185,.426,.069,.021,ink,M.TRIM);
    }else if(!taxi&&!trail){
      const h=roof(0,back-.11)[1];
      m.surf(8,3,(u,v)=>[.049*(u*2-1)*(1-v),h+.076*v,back-.186+.176*u+.047*v],ink,M.TRIM,up);
      m.tube([0,h-.019,back-.19],[0,h+.064,back-.092],.048,ink,M.TRIM,6,.019);
    }
    if(type==='suv'||mpv||mini||rally||wagon){
      m.surf(14,3,(u,v)=>{
        const t=(u*2-1)*.848,p=roof(t,back);
        return [p[0],p[1]+.022+.016*v,p[2]+.196*v-.035];
      },type==='suv'?ink:color,M.PAINT,up);
      const h=roof(0,back)[1];
      m.block(0,h+.017,back+.159,.32,.031,.024,0xb52125,stop);
    }
    if(type==='sedan'&&plate%2){
      for(const s of [-1,1])m.surf(9,1,(u,v)=>face(-1,s*(.071+.634*u),.545+.037*u+.019*v,.029),bright,lamp,[0,0,-1]);
    }
    if(taxi)for(const s of [-1,1])sign(m,40,s*.918,.615,-.401,.522,.142,-s*PI/2);
  }
  if((kit&&(low||taxi||type==='sedan'))||type==='coupe'){
    for(const s of [-1,1])m.tube([s*.472,deck(1.922)-.06,1.922],[s*.514,1.106,1.966],.032,ink,M.TRIM);
    const wing=(u,v,y)=>[(u*2-1)*.812,1.097+.03*v+.04*(2*u-1)**4+y,1.912+.186*v-.115*(2*u-1)**2];
    m.surf(20,4,(u,v)=>wing(u,v,0),ink,M.TRIM,up);
    for(const edge of [0,1]){
      m.surf(20,1,(u,v)=>wing(u,edge,-v*.034),ink,M.TRIM,[0,0,2*edge-1]);
      m.surf(3,1,(u,v)=>wing(edge,u,.05*(v-.5)),ink,M.TRIM,[2*edge-1,0,0]);
    }
  }
  if(!hero&&!speed&&(plate%5===0||plate%7===0)&&!van){
    sign(m,plate%2?55:56,.407,rear-.379,2.173,.236,.069);
  }
  if(taxi){
    m.block(0,height+.039,.163,.524,.129,.216,0xeac441);
    sign(m,40,0,height+.042,.276,.462,.115);
    sign(m,40,0,height+.042,.05,.462,.115,PI);
  }
  if(trail||type==='suv'||mpv||wagon){
    for(const s of [-1,1]){
      const x=(wagon?.536:.572)*s;
      for(const z of [header+.09,back-.08])m.tube([x,height-.094,z],[x,height+.037,z],.038,dark,M.TRIM);
      m.tube([x,height+.03,header+.052],[x,height+.03,back-.046],.029,bright,M.CHROME);
    }
    if(trail){
      for(const z of [-.317,.313,1.085])m.block(0,height+.074,z,1.52,.052,.071,ink,M.TRIM);
      m.block(0,height+.16,.423,1.286,.129,1.38,0x353738,M.TRIM);
      for(let i=-3;i<=3;i++)m.block(i*.17,height+.225,.416,.036,.032,1.26,ink,M.TRIM);
    }
  }
  return m;
}

// Interior at the scale of the selected greenhouse. Rounded leather shells,
// head restraints, visible contrast piping, instrument binnacle and wheel.
function salon(m,M,{cowl,back,belt,height,low,van,pickup}){
  const y=belt-.035;
  const cushion=(x,h,z,w,r,l,kind,col=0x816352)=>{
    const shape=t=>Math.sign(t)*abs(t)**.48;
    m.surf(20,10,(u,v)=>{
      const a=TAU*u,b=PI*v;
      return [x+w*shape(cos(a)*sin(b)),h+r*shape(cos(b)),z+l*shape(sin(a)*sin(b))];
    },col,kind,(u,v)=>[cos(TAU*u)*sin(PI*v),cos(PI*v),sin(TAU*u)*sin(PI*v)]);
  };
  m.block(0,y-.155,cowl+.24,1.58,.278,.52,ink,M.TRIM);
  m.block(0,y+.012,cowl+.26,1.48,.042,.33,dark,M.RUBBER);
  m.block(0,y+.071,cowl+.46,.395,.2,.039,dark,M.TRIM);
  m.block(0,y+.071,cowl+.481,.37,.171,.012,0x294664,M.GLASS);
  m.block(0,y-.296,.22,1.58,.21,2.48,dark,M.TRIM);
  m.block(0,y-.153,-.09,.223,.14,1.19,ink,M.TRIM);
  m.block(0,y-.062,-.31,.141,.028,.251,0x656871,M.CHROME);
  const seat=(x,z,scale)=>{
    const a=height-.37;
    cushion(x,y-.182,z-.147,.262,.083,.256,17);
    cushion(x,a-.155,z+.045,.253,.274,.105,17);
    cushion(x,a+.105,z+.079,.153,.103,.091,17);
    if(scale){
      for(const s of [-1,1]){
        m.tube([x+s*.084,a-.03,z+.074],[x+s*.084,a+.071,z+.074],.014,bright,M.CHROME);
        cushion(x+.215*s,a-.163,z-.011,.064,.242,.09,17);
        m.tube([x+.189*s,a-.317,z-.057],[x+.189*s,a+.011,z-.044],.005,0xd6c4ab,M.TRIM,5);
      }
    }
  };
  for(const s of [-1,1]){
    seat(s*.36,.061,true);
    if(!low&&!van&&!pickup)seat(s*.369,min(back+.1,.951),false);
  }
  const z=cowl+.605;
  m.surf(30,8,(u,v)=>{
    const r=.174+.019*cos(TAU*v);
    return [-.366+r*cos(TAU*u),y+.034+r*sin(TAU*u),z-.045*sin(TAU*u)+.02*sin(TAU*v)];
  },ink,18);
  cushion(-.366,y+.036,z,.081,.061,.036,18);
  m.block(-.366,y+.035,z,.32,.031,.022,ink,18);
  m.block(0,height-.186,cowl+.727,.249,.063,.041,ink,M.TRIM);
  m.block(0,height-.183,cowl+.751,.23,.049,.007,bright,M.CHROME);
}
function finishCoach(m,M,o){
  const {type,face,top,roof,deck,side,height,back,belt,rear,low,lamp,stop,premium,kit,color}=o;
  const paint=premium?M.BODY:M.PAINT,steel=0x71838c;
  fascia(m,M,o);
  if(premium){
    for(const s of [-1,1]){
      // Pressed bonnet shoulders and the bright lip inside the headlamp.
      const extent=type==='sport'?1.19:type==='van'?.33:low?.95:.62;
      m.surf(3,19,(u,v)=>top(s*(.317+v*.252+u*.022),-2.024+extent*v,
        (.004+.009*sin(PI*u))*sin(PI*v)),color,paint,up);
      if(type==='pocket'){
        m.surf(32,2,(u,v)=>face(-1,s*.55+(.13+v*.012)*cos(u*TAU),.57+(.13+v*.012)*sin(u*TAU),.039),0xffebbc,M.HEAD,[0,0,-1]);
      }else if(type==='sport'){
        for(let j=0;j<5;j++)m.surf(6,1,(u,v)=>top(s*(.28+u*.16),-1.31+.053*j+.034*v,.009),ink,M.TRIM,up);
      }else if(type==='cross'){
        m.tube([s*.53,height-.042,-.27],[s*.53,height-.042,.94],.027,steel,M.CHROME,12);
      }else if(type==='sedan'||type==='taxi'){
        for(let j=0;j<3;j++)m.surf(16,1,(u,v)=>face(-1,s*(.06+.51*u),.24+.04*j+.018*v+.015*u*u,.024),steel,M.CHROME,[0,0,-1]);
      }
    }
  }
  for(const s of [-1,1]){
    const normal=[s,0,0];
    // Rising highlight, embossed side skirts, sill and key recesses.
    m.surf(24,2,(u,v)=>side(.077+.028*v,-.89+1.75*u,s,.006),color,paint,normal);
    const fuel=(a,r)=>{
      const z=1.427+.117*r*cos(a*TAU);
      return side(.24+.127*r*sin(a*TAU),z,s,.007);
    };
    if(s===1&&type!=='mini'&&type!=='van'&&type!=='coupe')
      m.surf(18,1,(u,v)=>fuel(u,.948+.047*v),0x232731,M.TRIM,normal);
    const x=s*.658;
    if(premium){
      for(const dir of [-1,1]){
        const n=[0,0,dir];
        for(const k of [.354,.682]){
          const ring=(u,r,h)=>face(dir,s*k+.014*r*cos(TAU*u),.412+.014*r*sin(TAU*u),h);
          m.surf(14,1,(u,v)=>ring(u,.76+.23*v,.023),ink,M.TRIM,n);
        }
      }
      // Stepped light guides follow the corners rather than lying on a quad.
      const y=rear-(low?.165:.203);
      for(let j=0;j<8;j++)m.surf(2,1,(u,v)=>face(1,s*(.595+.021*j+.012*u+.01*v),y-.019+v*.021,.027),0xfe4742,stop,[0,0,1]);
      m.tube([s*.802,belt+.082,o.cowl+.306],[s*.925,belt+.087,o.cowl+.329],.006,bright,M.CHROME,6);
    }
    if(type==='wagon'||type==='rally'){
      m.surf(18,2,(u,v)=>face(1,s*(.338+.409*u),rear-.172-.039*u+.014*v,.024),0xec253e,stop,[0,0,1]);
      const y=roof(s*.7,back)[1];
      m.block(s*.468,y+.026,back+.03,.101,.078,.115,ink,M.TRIM);
    }
    if(type==='rally'){
      m.surf(20,1,(u,v)=>side(.73+.074*v,-.88+1.721*u,s,.013),0xf6d8a5,M.MAT,normal);
      for(const k of [0,1]){
        const x=s*(.36+.201*k);
        const z=face(-1,x,.377,.035)[2];
        m.tube([x,.36,z+.064],[x,.365,z-.014],.091,ink,M.TRIM,22);
        m.tube([x,.366,z-.014],[x,.367,z-.025],.076,0xffdc82,lamp,22,.069);
      }
      for(const z of [-.906,1.725])m.block(.803*s,.225,z,.22,.211,.023,0x941720,M.RUBBER);
    }
    if(type==='rally'){
      for(let k=0;k<4;k++)m.surf(5,1,(u,v)=>top(s*(.298+u*.182),-1.86+.085*k+v*.048-.054*u,.011),ink,M.TRIM,up);
    }
    if(type==='pickup'){
      m.tube([s*.68,1.04,1.021],[s*.687,1.489,.479],.052,steel,M.CHROME,12);
      m.tube([s*.68,1.04,.451],[s*.687,1.489,.479],.046,steel,M.CHROME,12);
      m.block(s*.756,1.058,1.216,.108,.069,1.583,ink,M.RUBBER);
      for(let j=0;j<4;j++)m.block(s*.741,1.089,.705+j*.391,.047,.023,.121,steel,M.CHROME);
    }
    if(kit&&!low&&type!=='taxi'&&type!=='sedan'){
      m.block(s*.84,.174,0,.131,.108,1.745,dark,M.TRIM);
      m.block(s*.898,.188,0,.02,.024,1.709,0xf49137,M.LIT);
    }
  }
  if(type==='pickup'){
    m.block(0,1.048,1.249,1.437,.051,1.626,dark,M.TRIM);
    for(let k=-7;k<=7;k++)m.block(k*.089,1.083,1.249,.047,.022,1.581,0x31404a,M.TRIM);
    m.tube([-.686,1.487,.479],[.686,1.487,.479],.052,steel,M.CHROME,16);
    m.block(0,.857,2.177,.322,.092,.037,ink,M.TRIM);
    m.block(0,.859,2.199,.213,.03,.021,steel,M.CHROME);
    if(kit)for(const x of [-.42,-.14,.14,.42])m.block(x,1.555,.471,.222,.061,.07,0xffe7b5,lamp);
  }else if(kit&&!low&&!['sedan','taxi'].includes(type)){
    for(const z of [-.193,.647])m.block(0,height+.055,z,1.334,.067,.076,ink,M.TRIM);
    const pod=(u,v,h)=>{
      const r=sin(PI*v),a=TAU*u;
      return [.482*r*cos(a),height+.185+h+.148*cos(PI*v),.257+.953*r*sin(a)];
    };
    m.surf(38,12,(u,v)=>pod(u,v,0),0x263138,M.PAINT,up);
    m.surf(38,1,(u,v)=>pod(u,.49+.026*v,.004),0xd09b5d,M.CHROME,up);
  }
}

// Creased sheet metal, an inset number plate, seams and a lens above the
// handle. All of it follows the same curved bumper surface as the lamps.
function fascia(m,M,{type,face,top,rear,low,premium,lamp,stop}){
  const id={mini:113,coupe:114,sedan:115,rally:116,wagon:117,suv:118,trail:119,pickup:120,taxi:121,mpv:122,van:123}[type];
  const van=type==='van',ute=type==='pickup',tour=type==='wagon',rally=type==='rally',mini=type==='mini';
  const utility=van||ute||type==='trail',p=low?.458:.507,y=rear-(low?.165:.203),n=[0,0,1];
  const band=(x0,x1,y0,y1,h,c,mat,d=.015,k=10)=>m.surf(k,1,(u,v)=>face(1,mix(x0,x1,u),mix(y0,y1,u)+v*h,d),c,mat,n);
  const ring=(x,y,r,z,color,mat)=>m.surf(18,2,(u,v)=>face(1,x+v*r*cos(u*TAU),y+v*r*sin(u*TAU),z),color,mat,n);
  const wide=mini?.472:utility?.59:.555;
  for(const s of [-1,1]){
    m.surf(10,2,(u,v)=>face(1,s*(.239+.153*u),p+(v-.5)*(.166-.128*u),.009),0x364148,M.TRIM,n);
    band(.228*s,wide*s,p+.085,p+.039,.009,0xb5bcc0,M.CHROME,.018);
    band(.219*s,.326*s,p-.077,p-.051,.009,ink,M.TRIM);
    const seam=(u,v)=>face(1,s*(wide+.009*u+.045*v-.086*(1-v)**7),.375+(rear-.407)*v,.008);
    m.surf(1,14,seam,ink,M.TRIM,n);
    band(0,s*(wide-.084),.356,.376,.008,dark,M.RUBBER);
    if(tour||rally||type==='suv'){
      const tip=tour?.799:.721;
      band(.048*s,.578*s,y-.043,y+.016,.043,ink,M.TRIM,.024);
      band(.048*s,.578*s,y-.028,y+.027,.017,0xff2234,stop,.029);
      if(tour)band(tip*s,.75*s,y+.004,rear-.064,.026,0xef222c,stop,.028);
    }
    if(!id){
      const t=type==='pseven'?0:type==='modely'?.17:.32;
      band(s*t,s*.61,y+.052,y+.073,.016,0xff2337,stop,.023,18);
      for(let j=0;j<4;j++)band(s*(.486+j*.06),s*(.509+j*.06),y-.042,y-.033,.02,0xff3d49,stop,.027,3);
      band(.31*s,.67*s,.189,.213,.012,bright,M.TRIM,.034);
    }else if(utility){
      band(.204*s,.69*s,.234,.242,.067,0x535e67,M.TRIM,.03);
      for(let i=0;i<5;i++)band(s*(.266+i*.074),s*(.294+i*.074),.24,.24,.052,dark,M.RUBBER,.035,2);
      if(van)for(let j=0;j<4;j++)band(s*(.252+.105*j),s*(.354+.105*j),.398,.398,.039,j%2?0xf6eee1:0xb7151e,M.MAT,.02,3);
    }else if(!mini&&type!=='mpv'){
      const x=s*(low?.533:.471);
      ring(x,.225,.065,.04,0xcdd4d8,M.CHROME);ring(x,.225,.049,.044,dark,M.RUBBER);
      if(rally||low){ring(x+s*.138,.225,.06,.042,steelTint,M.CHROME);ring(x+s*.138,.225,.045,.047,dark,M.RUBBER)}
    }
    if(premium){
      band(s*.094,s*.163,p+.076,p+.076,.01,0xfff6cf,lamp,.042,3);
      for(let i=0;i<3;i++)band(s*(.693+.023*i),s*(.71+.023*i),y-.051,y-.048,.008,0xf7c875,M.MAT,.035,2);
    }
  }
  if(!low&&!van&&!ute&&!mini&&type!=='trail')band(-.413,.413,y-.051,y-.051,.105,ink,M.TRIM,.018,22);
  if(van)band(-.005,.005,p+.11,p+.11,rear-p-.12,dark,M.RUBBER,.026,1);
  const h=van?.818:ute?.722:y-.003;
  if(!id){
    for(const s of [-1,1])band(0,.062*s,h+.014,h+.044,.013,bright,M.CHROME,.032,4);
  }else if(mini){
    ring(0,h,.065,.024,bright,M.CHROME);ring(0,h,.048,.026,ink,M.TRIM);
    band(-.165,.165,h-.009,h-.009,.018,bright,M.CHROME,.029);
  }else{
    const x=van?.312:0,w=van?.35:ute?.426:.257;
    sign(m,id,x,h,face(1,x,h,.033)[2],w,w*.221);
  }
  band(-.17,.17,p+.078,p+.078,.029,ink,M.TRIM,.03);
  ring(0,p+.098,.018,.039,0x637681,M.GLASS);
}
const steelTint=0x8e9aa4;
