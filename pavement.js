import {PI,planters,rnd} from './lot.js';

// Shared metres-to-texels transform for the ground shader and Canvas recovery.
export function pavement(route){
  const canvas=document.createElement('canvas'),size=2048,k=size/25.6;
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d',{alpha:false}),random=rnd(662);
  c.setTransform(k,0,0,k,12.8*k,14*k);
  const {site,bay,paint}=route,mall=site==='mall',old=site==='old',lift=site==='lift',curb=site==='curb';
  const white=old?'#e0d9ba':'#fffdf0',yellow='#f4b939',asphalt='#68696a';
  const rect=(x,z,w,l,color)=>{c.fillStyle=color;c.fillRect(x,z,w,l)};
  const local=(q,draw)=>{c.save();c.translate(q.x,q.z);c.rotate(q.a||0);draw();c.restore()};
  function line(x,z,u,v,w,color){
    c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.moveTo(x,z);c.lineTo(u,v);c.stroke();
  }
  function label(text,x,z,h,color=white){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
    c.font='bold '+Math.round(h*k)+'px "Arial", "PingFang SC", sans-serif';
    c.save();c.scale(1/k,1/k);c.fillText(text,x*k,z*k);c.restore();
  }
  function arrow(x,z,s,color){
    c.save();c.translate(x,z);c.scale(s,s);c.fillStyle=color;c.beginPath();
    for(const [u,v] of [[0,-.69],[.42,-.02],[.112,-.12],[.112,.55],[-.112,.55],[-.112,-.12],[-.42,-.02]])c.lineTo(u,v);
    c.closePath();c.fill();c.restore();
  }
  rect(-13,-14,26,26,mall?'#959fa0':old?'#96928a':lift?'#797f81':asphalt);
  if(mall&&!route.uturn){
    rect(-12,-.52,24,6.5,'#327770');rect(-12,-13,24,5.62,'#327770');
    for(const z of [-7.19,-.77])line(-12,z,12,z,.11,yellow);
    for(const x of [-9.6,8.13])for(let i=0;i<10;i++)rect(x,-6.84+i*.59,1.57,.29,white);
  }
  if(curb){
    for(const z of [-2.23,-2.07])line(-12,z,12,z,.086,yellow);
    for(let x=-11;x<12;x+=3.52)rect(x,-5.18,1.97,.1,white);
    rect(-12,5.52,24,.09,yellow);
  }
  if(!route.uturn){
    for(const x of [-5.8,5.8])local({x,z:curb?-.4:-3.93,a:curb?bay.a:PI/2},()=>arrow(0,0,1.38,white));
    if(!curb)for(let x=-11.1;x<12;x+=3.18){
      line(x,-12.8,x,-7.48,.084,white);line(x-.22,-7.48,x+.22,-7.48,.084,white);
    }
  }else{
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const z=-12.75+2.94*i;
      line(4.64*s,z,10.42*s,z,.08,white);line(4.64*s,z-.25,4.64*s,z+.25,.08,white);
    }
    local({x:0,z:-3.13,a:PI},()=>label('此 路 不 通',0,0,.65,yellow));
    local({x:0,z:-6,a:PI},()=>arrow(0,0,1.44,white));
  }
  const signedAngle=bay.a>PI/2?bay.a-PI:bay.a;
  const pitch=route.goal.startsWith('斜')?3.42:route.uturn?2.6:Math.min(3.18,bay.half*2+.26);
  for(let i=-5;i<=5;i++)if(i){
    const x=bay.x+i*(curb?6:pitch);
    if(Math.abs(x)>12.8)continue;
    local({x,z:bay.z,a:signedAngle},()=>{
      c.globalAlpha=old?.48:curb?.63:.9;
      const w=curb?1.2:pitch*.5,l=curb?3:2.68;
      const edge=w*Math.sign(i);
      if(!curb){
        line(edge,-l,edge,l,.09,white);line(edge-.22,-l,edge+.22,-l,.09,white);
        line(-w,l,w,l,.07,white);
      }else if(paint)c.strokeStyle=white,c.lineWidth=.09,c.strokeRect(-w,-l,w*2,l*2);
      if(!curb||paint){
        c.rotate(route.dir===1?PI:0);
        label(route.mark[0]+String(100+Number(route.number)+i).padStart(3,'0'),0,route.dir*(l-.4),.44);
      }
    })
  }
  local(bay,()=>{
    const w=bay.half,l=bay.halfL;
    if(lift){
      rect(-w,-l,w*2,l*2,'#adb3b2');
      for(let i=-l;i<l;i+=.109)line(-w,i,w,i,.023,'#525860');
      for(const s of [-1,1]){
        rect(s*.75-.25,-l,.5,2*l,'#343b40');
        for(let i=-l;i<l-.15;i+=.28)line(s*w,i,s*(w-.15),i+.14,.116,yellow);
      }
    }
    if(paint){
      c.globalAlpha=paint;
      const stripe=(x1,z1,x2,z2)=>{
        for(let j=0;j<24;j++){
          if(paint<1&&random()>paint+.37)continue;
          const a=j/24,b=(j+1.02)/24;
          line(x1+(x2-x1)*a,z1+(z2-z1)*a,x1+(x2-x1)*b,z1+(z2-z1)*b,.095,lift?yellow:white);
        }
      };
      for(const s of [-1,1]){
        stripe(s*w,-l,s*w,l);stripe(-w,s*l,w,s*l);
        line(s*w-.26,route.dir*l,s*w+.26,route.dir*l,.096,white);
      }
      c.globalAlpha=Math.max(.52,paint);
      arrow(0,-.85,1.08,white);
      label('车头方向',0,.28,.38);
      label(route.mark,0,route.dir*(l-.48),lift?.36:.52);
    }else{
      for(const end of [-1,1])for(const side of [-1,1]){
        const x=side*(w-.055),z=end*(l-.055);
        rect(x-.09,z-.09,.18,.18,'#292e36');rect(x-.055,z-.055,.11,.11,yellow);
      }
      arrow(0,-.5,.76,'#d1c395');label(route.mark,0,.52,.45,'#d1c395');
    }
  });
  // Expansion joints, old patches, tyre scuffs and flaking paint.
  if(old||mall)for(let i=-3;i<=3;i++){
    line(i*4.33,-14,i*4.33,6,.014,'#202c322e');line(-12,i*4.33,12,i*4.33,.014,'#202c322e');
  }
  for(let j=0;j<(old?155:34);j++){
    const x=random()*24-12,z=random()*19-13;
    c.beginPath();c.arc(x,z,2+random()*4,j%6,j%6+random()*.71);c.lineWidth=.03+random()*.145;
    c.strokeStyle=old?'#2a1b1021':'#1f222819';c.stroke();
    if(old){
      let u=x,v=z;
      for(let i=0;i<12;i++){
        const a=u+random()*.39,b=v+random()*.5-.25;
        line(u,v,a,b,.014,'#392d2159');u=a;v=b;
      }
    }
  }
  for(let i=0;i<(old?9600:2800);i++)rect(random()*24-12,random()*19-13,random()*.08,random()*.046,i%2?'#13171132':'#f3eed02c');
  function shadow(q,w,l){
    local(q,()=>{
      for(const [inflate,alpha] of [[.58,.09],[.32,.19],[.08,.41],[-.16,.62]]){
        c.fillStyle='rgba(9,14,20,'+alpha+')';c.beginPath();
        const a=w+inflate,b=l+inflate;
        if(a<=0||b<=0)continue;
        if(c.roundRect)c.roundRect(-a/2,-b/2,a,b,Math.min(.34,a/2,b/2));else c.rect(-a/2,-b/2,a,b);
        c.fill();
      }
    });
  }
  for(const obj of [...route.parked,...route.fixtures])shadow(obj,obj.width,obj.length);
  for(const [x,z] of route.posts)shadow({x,z},.63,.79);
  for(const [x,z] of route.cones)shadow({x,z},.42,.42);
  if(!route.street&&!route.uturn)for(const [x,z] of planters)shadow({x,z},1.3,3.97);
  return canvas;
}
