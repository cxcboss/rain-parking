import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,rnd,CAR} from '../lot.js';
import {vehicle} from '../vehicles.js';
import {manoeuvres} from './courses.mjs';
import {sequence,needsHorn} from './routes.mjs';
import {ROUTES} from '../levels.js';



// Re-time each manoeuvre before driving. The P7 accelerates faster than
// the reference car and rolls a different distance while unwinding lock.
// This planning step only sees the vehicle and the reference button times.
function predict(v,d,gasUntil,turnUntil){
  const top=d>0?v.forward:v.reverse;
  const accel=v.accel,braking=3.1*v.braking;
  let angle=0,dist=0,steer=v.maxSteer,speed=0;
  for(let t=0;t<gasUntil+1;){
    const dt=Math.min(1/120,t<gasUntil?gasUntil-t:1,t<turnUntil?turnUntil-t:1);
    const next=t<gasUntil?Math.min(top,speed+dt*accel):Math.max(0,speed-dt*braking);
    const ds=dt*(speed+next)/2;
    if(t>=turnUntil)steer=Math.max(0,steer-1.65*dt);
    angle+=ds*Math.tan(steer)/v.base;
    dist+=ds;speed=next;t+=dt;
    if(t>=gasUntil&&speed===0)break;
  }
  return {dist,angle};
}
function holdMs(goal,hi,measure){
  let lo=0;
  for(let n=0;n<22;n++){
    const mid=(lo+hi)/2;
    if(measure(mid)>goal)hi=mid;else lo=mid;
  }
  return Math.round((lo+hi)*500);
}
function controls(i,car){
  const list=sequence(i),out=[];
  for(let j=0;j<list.length;j++){
    const [d,s,ms,h]=list[j];
    if(!d){out.push(list[j]);continue}
    let time=ms,turn=s?ms:0,beep=0;
    while(list[j+1]?.[0]===d){
      const [,angle,t,honk]=list[++j];
      if(honk)beep=time;
      if(angle)turn+=t;
      time+=t;
    }
    const goal=predict(CAR,d,time/1000,turn/1000);
    const duration=holdMs(goal.dist,12,t=>predict(car,d,t,0).dist);
    const steer=s?holdMs(goal.angle,duration/1000+.6,t=>predict(car,d,duration/1000,t).angle):0;
    const cuts=[...new Set([0,beep,steer,duration])].sort((a,b)=>a-b);
    for(let k=1;k<cuts.length;k++){
      const last=cuts[k-1];
      out.push([last<duration?d:0,last<steer?s:0,cuts[k]-last,last===0?h:last===beep]);
    }
    const wait=list[++j];
    out.push([0,0,wait[2]+time-Math.max(duration,steer),wait[3]]);
  }
  return out;
}
for(const id of ['pseven','sedan'])test(id+' clears all 100 daily stages',()=>{
  // The shorter-wheelbase sedan can match the GT's curvature with less
  // than full steering lock. The P7 still needs its full turning range.
  const v=vehicle(id);
  const maxSteer=Math.min(v.maxSteer,Math.atan(Math.tan(CAR.maxSteer)*v.base/CAR.base));
  const steering=maxSteer/v.maxSteer;
  for(const [i,r] of ROUTES.entries()){
    const inputs=manoeuvres(i,v)||controls(i,{...v,maxSteer}),g=new Drive(i,rnd(76132+i),id);
    if(needsHorn(i))g.honk();
    for(const [drive,steer,ms,horn] of inputs){
      assert.ok(ms>=0&&Math.abs(drive)<=1);
      if(horn)g.honk();
      g.update(ms/1000,{drive,steer:steer*steering});
    }
    assert.equal(g.state,'won',r.name);
    assert.equal(g.damage,0,r.name);
  }
});
