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
test('the final district uses distinct starts and interleaved exits',()=>{
  assert.equal(courses.length,32);
  assert.equal(new Set(courses.map(i=>JSON.stringify(ROUTES[i].start))).size,32);
  assert.ok(ROUTES.slice(80).every(r=>r.course&&r.actors.length>=3));
  assert.ok(ROUTES.slice(90).every(r=>r.actors.length===5));
  assert.equal(ROUTES.filter(r=>r.squeeze).length,18);
  assert.ok(ROUTES.every(r=>!('gate' in r)));
});
test('settling in the marked space works without driving any particular approach',()=>{
  for(const i of courses){
    const g=new Drive(i,rnd(615)),b=g.route.bay;
    const [x,z]=at(b,0,CAR.arm+g.route.dir*.06);
    g.pose={x,z,a:b.a};g.refresh();
    assert.equal(g.entered,false);
    g.update(.21,{drive:g.route.dir});
    g.update(1.8);
    assert.equal(g.state,'won',g.route.number);
  }
});
test('the loading bay starts occupied in the wrong direction and cannot settle in place',()=>{
  for(const v of cars){
    const g=new Drive(44,rnd(701),v.id);
    assert.ok(g.fit.inside&&g.fit.wrong,v.id);
    g.update(.2,{drive:-1});g.update(2);
    assert.equal(g.hold,0);assert.ok(!g.ended);
  }
});
test('a rolling basketball rebounds without blocking the car, and only a moving hit costs points',()=>{
  for(const fps of [15,60,120]){
    const g=new Drive(90,rnd(456)),start=g.ball.x;
    for(let i=0;i<2*fps;i++)g.update(1/fps,{drive:1});
    assert.ok(g.ball.x>start&&g.ball.vz>0&&g.ball.spin<0);
    assert.ok(g.ball.hitAt>1.4&&g.ball.hitAt<1.6&&g.speed>1);
    assert.equal(g.damage,0);
    assert.deepEqual(g.deductions[0],['撞到篮球',5]);
    g.reset();
    assert.equal(g.ball.x,start);
    g.update(1.15,{drive:1});g.update(.9,{brake:true});
    assert.ok(g.ball.vz>0&&g.ball.hitAt===null&&g.speed===0);
    g.reset(62);assert.equal(g.ball,null);
  }
});
test('the airport shortcut stops even a microcar, and both flanks work for all 18 cars',()=>{
  for(const v of cars){
    const g=new Drive(62,rnd(76194),v.id);
    g.update(2,{drive:1});
    assert.equal(g.hit?.kind,'pole',v.id);
    const steering=Math.min(1,Math.atan(Math.tan(CAR.maxSteer)*v.base/CAR.base)/v.maxSteer);
    for(const side of [-1,1]){
      g.reset();
      for(const [drive,steer,ms,horn] of manoeuvres(62,v)){
        if(horn)g.honk();
        g.update(ms/1000,{drive,steer:side*steer*steering});
      }
      assert.equal(g.state,'won',v.id);
      assert.equal(g.damage,0,v.id);
    }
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
    if(g.ball)assert.equal(g.ball.hitAt,null,label);
    assert.ok(g.fit.inside,label);
  }
});
test('yielding at the start or during a manoeuvre lets a crossing clear safely',()=>{
  // Replay identical pedals and steering, with and without a single stop.
  for(const [n,step,wait,role] of [[45,0,5,'chair'],[82,2,2,'foot'],[87,11,4,'chair'],[88,7,12,'scooter'],[97,26,2,'foot']]){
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
