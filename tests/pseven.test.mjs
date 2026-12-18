import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,rnd,CAR} from '../lot.js';
import {vehicle} from '../vehicles.js';
import {manoeuvres} from './courses.mjs';
import {needsHorn} from './routes.mjs';
import {ROUTES} from '../levels.js';
import {controls} from './timing.mjs';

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
