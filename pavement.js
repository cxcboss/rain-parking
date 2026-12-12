import {PI,posts,planters} from './lot.js';

// Reuse the original rain texture, but repaint the service apron, bays and
// contact shadows once per layout. Nothing here runs on the animation clock.
export function pavement(image,route){
  const canvas=document.createElement('canvas'),size=1024,k=size/25.6;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.setTransform(k,0,0,k,12.8*k,14*k);
  ctx.drawImage(image,-12.8,-14,25.6,25.6);
  const n=image.width/25.6;
  const patch=(x,z,w,l)=>{
    ctx.drawImage(image,9.2*n,7.46*n,7*n,5.36*n,x,z,w,l);
  };
  // Remove the old painted number, arrows and fixed shadows in the lower row.
  patch(-11.64,-1.48,23.28,7.54);
  if(route.omitFar!=null)patch(-4.65,-12.9,3.01,5.66);
  const local=(q,draw)=>{
    ctx.save();ctx.translate(q.x,q.z);ctx.rotate(q.a||0);draw();ctx.restore();
  };
  const line=(x,z,u,v,w,color)=>{
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=w;
    ctx.moveTo(x,z);ctx.lineTo(u,v);ctx.stroke();
  };
  const {bay}=route;
  if(route.goal!=='侧方'){
    const spacing=route.goal.startsWith('斜')?3.28:3.18;
    for(let j=-4;j<=4;j++){
      if(!j)continue;
      const x=bay.x+j*spacing;
      if(Math.abs(x)>11.4)continue;
      const side=Math.sign(j);
      const a=bay.a>PI/2?bay.a-PI:bay.a;
      local({x,z:bay.z,a},()=>{
        const edge=side*spacing*.5;
        line(edge,-2.8,edge,2.8,.063,'#bdc8c397');
        line(edge-.20,-2.8,edge+.20,-2.8,.058,'#c3cfcf99');
      });
    }
  }
  local(bay,()=>{
    const w=bay.half,l=bay.halfL;
    if(route.paint){
      ctx.globalAlpha=route.paint;
      ctx.fillStyle='#24746683';ctx.fillRect(-w,-l,w*2,l*2);
      for(const side of [-1,1]){
        line(side*w,-l,side*w,l,.084,'#82e8cf');
        line(-w,side*l,w,side*l,.084,'#82e8cf');
        for(let j=-3;j<=3;j++)line(side*w,j*.48,side*(w-.13),j*.48,.035,'#82e8cf');
      }
      ctx.globalAlpha=1;
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#adfbe6';ctx.font='600 56px monospace';
    ctx.save();ctx.scale(1/k,1/k);ctx.fillText(route.number,0,0);ctx.restore();
    // Studs sit at the usable ends, with no continuous outline on level 9.
    if(!route.paint)for(const end of [-1,1])for(const side of [-1,1]){
      const x=side*(w-.055),z=end*(l-.055);
      ctx.fillStyle='#202d38';ctx.fillRect(x-.11,z-.11,.22,.22);
      ctx.fillStyle='#e0ae62';ctx.fillRect(x-.068,z-.068,.136,.136);
    }
    for(const s of [-1,1]){
      line(-.116,s*1.68,.116,s*1.68,.075,'#e9c180');
      line(s*.34,-route.dir*1.06,0,-route.dir*1.26,.054,'#a0f0d8');
    }
  });
  function shadow(q,w,l){
    local(q,()=>{
      for(const [inflate,alpha] of [[.46,.12],[.23,.22],[.04,.48],[-.16,.58]]){
        ctx.fillStyle='rgba(3,10,17,'+alpha+')';
        ctx.beginPath();
        const a=w+inflate,b=l+inflate;
        if(a<=0||b<=0)continue;
        if(ctx.roundRect)ctx.roundRect(-a/2,-b/2,a,b,Math.min(.34,a/2,b/2));
        else ctx.rect(-a/2,-b/2,a,b);
        ctx.fill();
      }
    });
  }
  for(const obj of [...route.parked,...route.fixtures])shadow(obj,obj.width,obj.length);
  for(const [x,z] of posts)shadow({x,z},.63,.79);
  for(const [x,z] of route.cones)shadow({x,z},.42,.42);
  for(const [x,z] of planters)shadow({x,z},1.3,3.97);
  return canvas;
}
