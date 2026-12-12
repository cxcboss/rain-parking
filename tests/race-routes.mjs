// Reference driver: compute ordinary key holds once, then replay against
// independent traffic seeds and the browser. No in-game pose changes.
import {Drive,rnd,wrap,clip} from '../lot.js';
import {RACES,ROUTES} from '../levels.js';
const targets=[0,-3.24,0,0,3.24,3.24,0,0,-3.24,3.24];
export function raceInputs(i,real=false){
  const g=new Drive(ROUTES.length+i,rnd(17)),r=RACES[i],goal=targets[i]??0;
  const points=r.lane?[[r.start.x,r.start.z-2],[r.start.x,r.start.z+5],...r.lane.slice(1),[goal,-9],[goal,4]]:[];
  function line(z){
    const n=points.findIndex(q=>q[1]>=z);
    if(n<0)return goal;
    if(!n)return points[0][0];
    const [x,a]=points[n-1],[u,b]=points[n],t=clip((z-a)/(b-a));
    return x+(u-x)*t*t*(3-2*t);
  }
  const steps=[];
  function hold(d,s,time){
    const last=steps.at(-1);
    if(last&&last[0]===d&&last[1]===s)last[2]+=time;
    else steps.push([d,s,time]);
    g.update(time/1000,{drive:d,steer:s,real,brake:real&&!d?1:0});
  }
  if(real)g.shift(1,1);
  if(r.lane)hold(0,0,6650); // let the first pedestrian pass
  const pace=real&&(i===11||i===12)?4.4:3.55;
  for(let j=0;j<500&&!g.ended;j++){
    if(2.59-g.car.z<=g.speed*g.speed/(real?11.88:6.2)+g.speed*.052){
      hold(0,0,1600);break;
    }
    const p=g.pose,L=(p.z>-9?3.4:4.4)+g.speed*.19,dx=line(p.z+L)-p.x;
    const angle=Math.atan2(dx,L)-wrap(Math.PI-p.a);
    const desired=-Math.atan(2*g.spec.base*Math.sin(angle)/Math.hypot(L,dx));
    const s=Math.abs(desired)<.047?0:desired>0?Number(desired>g.steer-.034):-Number(desired<g.steer+.034);
    hold(Number(g.speed<=(g.car.z< -18?pace:8.5)),s,125);
  }
  return steps;
}
export const races=RACES.map((_,i)=>raceInputs(i));
