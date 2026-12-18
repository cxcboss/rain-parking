import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,rnd,CAR,at,polygonGap} from '../lot.js';
import {ROUTES} from '../levels.js';
import {cars} from '../vehicles.js';
import {manoeuvres} from './courses.mjs';
import {series,boxVan} from '../freight.js';
import {rig} from '../rig.js';
import {rider} from '../riders.js';

const courses=ROUTES.flatMap((r,i)=>r.course?[i]:[]);
test('the final district uses distinct starts, ordered checkpoints and interleaved exits',()=>{
  assert.equal(courses.length,32);
  assert.equal(new Set(courses.map(i=>JSON.stringify(ROUTES[i].start))).size,32);
  assert.ok(ROUTES.slice(80).every(r=>r.course&&r.gate&&r.actors.length>=3));
  assert.ok(ROUTES.slice(90).every(r=>r.actors.length===5));
  assert.equal(ROUTES.filter(r=>r.squeeze).length,20);
  assert.equal(ROUTES.filter(r=>r.gate).length,36);
  for(const i of courses){
    const g=new Drive(i,rnd(615));
    if(g.route.squeeze)assert.equal(g.route.opening,manoeuvres(i)[1][1]);
    if(!g.gate)continue;
    assert.equal(g.target,g.gate);
    // A shortcut straight to the destination must not count.
    const b=g.route.bay,[x,z]=at(b,0,CAR.arm);
    g.pose={x,z,a:b.a};g.refresh();g.entered=true;
    g.update(.9,{brake:true});
    assert.equal(g.hold,0);assert.equal(g.entered,false);
    g.reset();assert.equal(g.target,g.gate);
  }
});
test('all 18 garage cars can drive the 32 custom parking layouts without contact',()=>{
  for(const i of courses)for(const model of cars){
    const g=new Drive(i,rnd(76132+i),model.id);
    const scale=Math.min(1,Math.atan(Math.tan(CAR.maxSteer)*model.base/CAR.base)/model.maxSteer);
    for(const [drive,steer,ms,horn] of manoeuvres(i,model)){
      if(horn)g.honk();
      g.update(ms/1000,{drive,steer:steer*scale});
    }
    const label=g.route.number+' '+model.id;
    assert.equal(g.state,'won',label);
    assert.equal(g.strikes,0,label);
    assert.equal(g.target,g.route.bay,label);
    if(g.route.gate)assert.ok(g.gateTime>0,label);
  }
});
test('yielding in the middle of a manoeuvre lets a crossing clear safely',()=>{
  // These use identical pedals and steering, except for one additional
  // stop en route. No initial pause or horn is needed.
  for(const [n,step,wait,role] of [[45,7,2,'foot'],[86,10,6,'runner'],[87,11,4,'chair'],[88,7,10,'scooter'],[95,18,8,'foot']]){
    for(const yielding of [false,true]){
      const g=new Drive(n-1,rnd(76131+n));
      for(const [i,[drive,steer,ms]] of manoeuvres(n-1).slice(1).entries()){
        if(i===step&&yielding)g.update(wait,{brake:true});
        g.update(ms/1000,{drive,steer});
        if(g.ended||g.damage)break;
      }
      if(yielding){
        assert.equal(g.state,'won',String(n));
        assert.equal(g.strikes,0);
      }else assert.equal(g.hit?.role,role,String(n));
    }
  }
});
test('new crossings do not intersect, deadlock or pass through the waiting vehicle',()=>{
  const kinds=new Set();
  for(const i of courses){
    const g=new Drive(i,rnd(704+i));
    for(let t=0;t<500;t++){
      g.update(.1,{brake:true});
      assert.ok(g.near.d>0);
      for(const [k,o] of g.traffic.entries()){
        kinds.add(o.role);
        for(const p of g.traffic.slice(k+1))
          assert.ok(polygonGap(o.b.outline,p.b.outline)>=0,g.route.name);
      }
      if(g.traffic.every(o=>o.path===o.distance))break;
    }
    assert.ok(g.traffic.every(o=>o.path===o.distance),g.route.name);
  }
  assert.deepEqual([...kinds].sort(),['cargo','chair','foot','runner','scooter']);
});
test('freight bodies stay in their collision footprints and rider animation fits WebGL1',()=>{
  for(const [,,,spec] of series){
    const {cab,van}=rig(spec);
    for(const [part,size] of [[cab,spec],[van,boxVan]])if(part){
      assert.ok(part.data.every(Number.isFinite)&&part.data.length/12<65536);
      for(let i=0;i<part.data.length;i+=12){
        assert.ok(Math.abs(part.data[i])<=size.half+.00001,spec.id+' width');
        assert.ok(Math.abs(part.data[i+2])<=size.halfL+.00001,spec.id+' length');
      }
    }
  }
  for(const type of ['scooter','chair','cargo'])for(let frame=0;frame<8;frame++){
    const mesh=rider(type,frame);
    assert.ok(mesh.data.every(Number.isFinite)&&mesh.data.length/12<65536);
  }
});
