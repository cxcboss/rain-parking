// A loose ball is light enough to bounce away. It cannot block a car
// or trigger pedestrian damage. Contacts use the same oriented footprints
// as the rest of the lot, including the cars on either side of the gap.
const {cos,sin,abs,hypot,min,max}=Math;
export const ballRadius=.145;
export function looseBall({x,z,vx,vz}){
  return {x,z,vx,vz,radius:ballRadius,a:Math.atan2(vx,-vz),spin:0,hitAt:null};
}
function bounce(b,x,z,c,s,hw,hl,vx=0,vz=0){
  const dx=b.x-x,dz=b.z-z;
  if(abs(dx)>hw+hl+b.radius||abs(dz)>hw+hl+b.radius)return false;
  const u=dx*c+dz*s,v=dz*c-dx*s;
  const rx=u-max(-hw,min(hw,u)),rz=v-max(-hl,min(hl,v));
  const d=hypot(rx,rz);
  if(d>=b.radius||d===0)return false;
  const nx=(rx*c-rz*s)/d,nz=(rx*s+rz*c)/d;
  b.x+=nx*(b.radius-d);b.z+=nz*(b.radius-d);
  const closing=(vx-b.vx)*nx+(vz-b.vz)*nz;
  if(closing<=0)return false;
  b.vx+=1.66*closing*nx;b.vz+=1.66*closing*nz;
  return true;
}
export function rollBall(g,dt){
  const b=g.ball,q=g.car,c=cos(q.a),s=sin(q.a);
  const speed=hypot(b.vx,b.vz);
  if(speed){
    const next=max(0,speed-.39*dt),ds=(speed+next)*.5*dt;
    b.x+=b.vx/speed*ds;b.z+=b.vz/speed*ds;
    b.spin-=ds/b.radius;b.a=Math.atan2(b.vx,-b.vz);
    b.vx*=next/speed;b.vz*=next/speed;
  }
  for(const o of g.obstacles)bounce(b,o.x,o.z,o.c,o.s,o.hw,o.hl);
  // If the ball hits a stopped player, or rolls into the side as they
  // are pulling away, it simply rebounds. Only driving into it costs points.
  const into=(b.x-q.x)*s-(b.z-q.z)*c;
  if(bounce(b,q.x,q.z,c,s,q.spec.half,q.spec.halfL,s*g.speed,-c*g.speed)&&
      b.hitAt===null&&abs(g.speed)>.22&&into*Math.sign(g.speed)>q.spec.halfL-.12)b.hitAt=g.seconds;
}
