import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,rnd,CAR} from '../lot.js';
import {vehicle} from '../vehicles.js';
import {sequence,needsHorn} from './routes.mjs';
import {ROUTES} from '../levels.js';

const p7=vehicle('pseven');

// Re-time each manoeuvre before driving. The P7 accelerates faster than
// the reference car and rolls a different distance while unwinding lock.
// This planning step only sees the vehicle and the reference button times.
function predict(v,d,real,gasUntil,turnUntil){
  const target=d>0?CAR.forward:CAR.reverse;
  const pedal=real?(target-v.creep)/((d>0?v.realForward:v.realReverse)-v.creep):1;
  const top=real?target:(d>0?v.forward:v.reverse);
  const accel=real?(.74+1.52*pedal)*v.accel/1.55:v.accel;
  const braking=(real?3.09:3.1)*v.braking;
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
  return {dist,angle,pedal};
}
function holdMs(goal,hi,measure){
  let lo=0;
  for(let n=0;n<22;n++){
    const mid=(lo+hi)/2;
    if(measure(mid)>goal)hi=mid;else lo=mid;
  }
  return Math.round((lo+hi)*500);
}
function controls(i,real){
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
    const goal=predict(CAR,d,false,time/1000,turn/1000);
    const duration=holdMs(goal.dist,12,t=>predict(p7,d,real,t,0).dist);
    const steer=s?holdMs(goal.angle,duration/1000+.6,t=>predict(p7,d,real,duration/1000,t).angle):0;
    const gas=predict(p7,d,real,duration/1000,0).pedal*d;
    const cuts=[...new Set([0,beep,steer,duration])].sort((a,b)=>a-b);
    for(let k=1;k<cuts.length;k++){
      const last=cuts[k-1];
      out.push([last<duration?gas:0,last<steer?s:0,cuts[k]-last,last===0?h:last===beep]);
    }
    const wait=list[++j];
    out.push([0,0,wait[2]+time-Math.max(duration,steer),wait[3]]);
  }
  return out;
}
for(const real of [false,true])test('new P7 clears all 80 daily stages, '+(real?'automatic with P lock':'classic'),()=>{
  for(const [i,r] of ROUTES.entries()){
    const inputs=controls(i,real),g=new Drive(i,rnd(76132+i),'pseven');
    if(needsHorn(i))g.honk();
    for(const [drive,steer,ms,horn] of inputs){
      assert.ok(ms>=0&&Math.abs(drive)<=1);
      if(horn)g.honk();
      if(real&&drive&&Math.sign(drive)!==g.gear)assert.ok(g.shift(Math.sign(drive),.5));
      g.update(ms/1000,{real,drive,steer,brake:real&&!drive?.5:0});
    }
    if(real){assert.ok(g.shift(0,.5));g.update(.7,{real})}
    assert.equal(g.state,'won',r.name);
    assert.equal(g.damage,0,r.name);
  }
});
