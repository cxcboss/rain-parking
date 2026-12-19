import {at,clip} from './lot.js';

// A turn of the hand is a turn on screen, in every view. The front wheels
// have a separate, vehicle-specific lock and retain their collision checks.
export const HAND_LOCK=2*Math.PI;
export function grip(f,g){
 const {hit,x,y}=f;
 f.cx=hit.x+hit.w/2;f.cy=hit.y+hit.h/2;
 f.axis=g.steer/(g.route.turnLock||g.spec.maxSteer);
 f.inner=hit.w*.105;
 anchor(f,x-f.cx,y-f.cy);
}
function anchor(f,x,y){
 f.px=x;f.py=y;f.valid=Math.hypot(x,y)>f.inner;
}
export function rotateGrip(f,x,y){
 const u=x-f.cx,v=y-f.cy;
 if(!f.dragging&&Math.hypot(x-f.x,y-f.y)<2)return;
 f.dragging=true;
 if(f.valid&&Math.hypot(u,v)>f.inner){
  const cross=f.px*v-f.py*u,dot=f.px*u+f.py*v;
  // A chord passing through the hub has no reliable direction. Keep hold
  // and take the next radius as origin, even if no centre sample arrived.
  if(dot>=0||Math.abs(cross)>f.inner*Math.hypot(f.px-u,f.py-v)){
   f.axis=clip(f.axis+Math.atan2(cross,dot)/HAND_LOCK,-1,1);
  }
 }
 anchor(f,u,v);
}

// Project the rotating body at tyre, belt and roof height. Menu controls
// take precedence, and empty space around the showroom stays untappable.
export function onDisplayCar(a,x,y){
 const s=a.scene;
 if(s.isLite){
  const q=a.g.car,[u,v]=s.pin(q.x,q.z);
  return Math.abs(x-u)<45&&Math.abs(y-v)<74;
 }
 const q={x:0,z:0,a:-2.29+a.turn},m=s.spec,cam=s.cam;
 const points=[];
 for(const side of [-1,1])for(const end of [-1,1]){
  for(const [width,long,height] of [[.95,.94,0],[1,1,.57],[.84,.58,1]]){
   points.push(cam.project(...at(q,side*m.half*width,end*m.halfL*long),m.height*height));
  }
 }
 // Intersect the finger's horizontal line with the convex envelope.
 let left=Infinity,right=-Infinity;
 for(const p of points)for(const r of points){
  if(p[1]>y||r[1]<y||r[1]<=p[1])continue;
  const u=p[0]+(y-p[1])*(r[0]-p[0])/(r[1]-p[1]);
  left=Math.min(left,u);right=Math.max(right,u);
 }
 return x>=left-5&&x<=right+5;
}
