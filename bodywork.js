// Each profile specifies its own windscreen, roof crown, rear glass, belt line
// and taper. Distances are in the shared chassis space before fleet scaling.
import {sign} from './signs.js';
import {clip,mix,PI,TAU,sin,cos,min,max,abs} from './lot.js';
const shapes={
 //      cowl  header  roof end  tail   top   nose  belt   rear   taper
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
  const low=type==='gt'||type==='coupe';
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

export function hood(m,M,paint,sticker=0){
  const {top}=skin('gt');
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

export function sculpt(m,M,{type='gt',color,plate=0,kit=0,sticker=0,speed}){
  const hero=type==='gt',trail=type==='trail',mini=type==='mini',van=type==='van',mpv=type==='mpv',taxi=type==='taxi';
  const {cowl,header,back,tail,height,nose,belt,rear,taper,low,top,deck,side}=skin(type);
  const tall=trail||van||mpv||type==='suv';
  const enamel=hero?M.BODY:M.PAINT;
  const lamp=hero||speed?M.HEAD:M.CHROME;
  const stop=speed?M.STOP:M.MAT;
  const detail=hero?2:1,edge=hero?56:20,rows=hero?24:5;
  const flanks={};
  const stations=[-end,-2.142,-2.067,-1.978];
  for(const z of axles){
    stations.push(z-.434,z-.386);
    for(let j=0;j<=12*detail;j++)stations.push(z-.3849*cos(PI*j/(12*detail)));
    stations.push(z+.386,z+.434);
    if(z<0)for(let j=1;j<10*detail;j++)stations.push(mix(z+.434,axles[1]-.434,j/(10*detail)));
  }
  if(hero)for(let i=1;i<=18;i++)stations.push(mix(1.726,end,i/18));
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
  const twoTone=mini||trail||type==='suv'&&plate%2===1;
  const roofColor=twoTone?(mini?0xf5ebd3:ink):color;
  const midGlass=hero||type==='coupe'||mpv||type==='suv';
  for(const [z1,z2,canopy] of [[cowl,header,true],[header,back,midGlass],[back,tail,!van]]){
    const len=z2-z1,div=hero?24:11;
    m.surf(hero?20:14,div,(u,v)=>roof(u*2-1,z1+len*v),z1===header?roofColor:color,enamel,up);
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
    const sample=hero?36:20;
    for(const [a,b] of [[cowl,header],[header,back],[back,tail]]){
      m.surf(sample/2,4,(u,v)=>window(mix(a,b,u),v,s),twoTone&&!mini?ink:color,enamel,normal);
    }
    const first=cowl+.135,last=van?.175:tail-(low?.39:trail?.16:.235);
    const sideGlass=(u,v,o)=>{
      const curve=hero?.14*(v-.46)**2+.105*v**3:0;
      return window(mix(first+.074*v,last-.119*v-curve,u),v,s,o);
    };
    m.surf(sample,4,(u,v)=>sideGlass(u,.06+.89*v,.009),dark,M.TRIM,normal);
    const cuts=low?[0,.644,1]:van?[0,1]:tall?[0,.412,.789,1]:[0,.558,1];
    for(let j=1;j<cuts.length;j++){
      const lo=cuts[j-1]+.014,hi=cuts[j]-.014;
      m.surf(9*detail,4,(u,v)=>sideGlass(mix(lo,hi,u),.10+.79*v,.015),glass,M.GLASS,normal);
    }
    m.surf(sample,1,(u,v)=>sideGlass(u,.064+.034*v,.02),bright,M.CHROME,normal);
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
    if(hero){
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
      if(low){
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
        if(type==='suv'){
          m.surf(18,6,(u,v)=>face(-1,(u*2-1)*(.437-.125*v**3),.355+.324*v,.012),ink,M.TRIM,normal);
          for(let j=-5;j<=5;j++){
            const x=.071*j;
            strip(x-.012,x+.012,.416,.416,.226-.051*(j/5)**4,0x78858c,M.CHROME,.019,1);
          }
          strip(-.741,.741,.685,.685,.024,bright,lamp,.018,26);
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
          if(type==='suv'){
            strip(.475*d,.753*d,.433,.473,.141,ink,M.TRIM,.021);
            strip(.718*d,.755*d,.46,.477,.189,bright,lamp,.028,2);
            for(let j=0;j<2;j++)strip(d*(.5+.108*j),d*(.585+.108*j),.475,.494,.058,bright,M.CHROME,.027,3);
          }else if(type==='sedan'){
            m.surf(12,3,(u,v)=>face(-1,d*(.276+.484*u),.464+.097*u+v*(.064+.044*sin(PI*u)),.017),ink,M.TRIM,normal);
            strip(.301*d,.752*d,.498,.597,.018,bright,lamp,.029);
            for(let j=0;j<3;j++)strip(d*(.458+.075*j),d*(.513+.075*j),.515+.014*j,.532+.014*j,.041,bright,M.CHROME,.026,2);
          }else if(trail||mini){
            const circle=(u,v,r,o)=>face(-1,d*((mini?.551:.598)+r*v*cos(TAU*u)),y+r*v*sin(TAU*u),o);
            m.surf(16,3,(u,v)=>circle(u,v,.149,.013),dark,M.TRIM,normal);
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
        const start=low||mpv?0:d*(trail||van||mini?.567:taxi?.331:.411);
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
    // Each family carries its own hardware, not just different proportions.
    const roofPane=!trail&&!van&&!taxi&&!midGlass&&plate%3!==0;
    if(roofPane){
      for(const j of [0,1])m.surf(12,6,(u,v)=>{
        const z=mix(header+.07+.026*j,back-.082-.026*j,v);
        const x=(2*u-1)*(.782-.036*j-.041*(v*2-1)**6);
        return roof(x,z,.008+.006*j);
      },j?glass:ink,j?M.GLASS:M.TRIM,up);
    }
    if(!van&&!trail){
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
    if(type==='suv'||mpv||mini){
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
  if(kit||type==='coupe'){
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
  if(trail||type==='suv'||mpv){
    for(const s of [-1,1]){
      const x=.572*s;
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
