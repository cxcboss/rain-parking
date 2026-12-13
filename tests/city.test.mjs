import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,CAR,bodyWidth,gap} from '../lot.js';
import {Camera} from '../camera.js';
import {player,walker} from '../mesh.js';
import {surroundings,overhead,furniture} from '../district.js';
import {ROUTES} from '../levels.js';
import {sequence,needsHorn} from './routes.mjs';

test('pedestrian waits for a horn and walks out of the route, crossing traffic cannot be skipped',()=>{
  const first=new Drive(1,()=>.99),second=new Drive(1,()=>.99);
  first.update(3,{drive:-1});assert.equal(first.state,'pedestrian');assert.equal(first.points,0);
  assert.equal(second.honk(),true);assert.equal(second.honk(),false);
  second.update(.25);assert.equal(second.traffic[0].x,0);
  second.update(1.65);assert.ok(second.traffic[0].x>1.5);
  assert.equal(first.traffic[0].x,0);
  const crossing=new Drive(3);
  for(const [drive,steer,ms] of sequence(3))crossing.update(ms/1000,{drive,steer});
  assert.equal(crossing.state,'pedestrian');
  crossing.reset();crossing.honk();
  for(const [drive,steer,ms] of sequence(3).slice(1))crossing.update(ms/1000,{drive,steer});
  assert.equal(crossing.state,'pedestrian');
});
test('the taxi advances and honks, then backs off. Parking neighbour stops for a stationary player',()=>{
  const g=new Drive(5,()=>.99),taxi=g.traffic[0];
  g.update(6,{brake:true});assert.ok(taxi.path>3&&g.beepCount>0);
  g.honk();g.update(5);assert.equal(taxi.path,0);assert.equal(taxi.x,taxi.sx);
  g.reset(12);
  const neighbour=g.traffic[0];
  g.pose={x:2.45,z:2.24+CAR.arm,a:0};g.refresh();
  g.update(8,{brake:true});
  assert.ok(neighbour.path>0&&neighbour.path<neighbour.distance&&gap(g.car,neighbour.b)>.15);
});
test('real throttle, creep, gradual braking, stop and resume, reverse interlock',()=>{
  const g=new Drive(),coast={real:true,gear:1,drive:0};
  g.update(1,coast);assert.equal(g.speed,0);assert.equal(g.gear,0);
  assert.equal(g.shift(1,0),false);assert.equal(g.shift(1,.2),true);
  g.update(1.25,coast);assert.equal(g.speed,.52);
  g.update(.25,{...coast,drive:.6});assert.ok(g.speed>.52);
  const from=g.speed;
  g.update(.1,{...coast,brake:.2});assert.ok(g.speed>0&&g.speed<from);
  const mid=g.speed;g.update(.1,{...coast,brake:.8});assert.ok(mid-g.speed>from-mid);
  g.update(.5,{...coast,brake:1});assert.equal(g.speed,0);
  g.update(.6,coast);assert.ok(g.speed>0);
  g.update(.02,{real:true,gear:-1});assert.ok(g.speed>0&&g.gear===1);
  assert.equal(g.shift(-1,1),false);assert.equal(g.shift(0,1),false);
  g.update(.4,{real:true,brake:1});assert.ok(!g.shift(-1,0)&&g.shift(-1,1));
  g.update(.4,{real:true});assert.ok(g.speed<0&&g.gear===-1);
  g.reset();g.shift(1,1);g.update(11.99,coast);assert.equal(g.state,'driving');
  g.update(1,{...coast,brake:.79});assert.equal(g.state,'driving');
  assert.ok(g.fit.inside);assert.ok(!g.shift(0,0)&&g.shift(0,.35));
  g.update(.75,{real:true});assert.equal(g.state,'won');
});
test('each live camera has independent origin and projects to the correct side',()=>{
  const g=new Drive(1),cam=new Camera(),eyes=new Set();
  for(const kind of ['left','right','mirror','bird','front','back']){
    cam.lens(g,kind,200,100);eyes.add(cam.eye.join(','));
    const sign=kind==='front'||kind==='bird'?-1:1;
    const [x,,depth]=cam.project(2.5,g.car.z+sign*4);
    assert.ok(depth>0&&x>100,kind);
  }
  assert.equal(eyes.size,6);
});
test('all vehicle accessories stay in bounds and district meshes fit WebGL1 index buffers',()=>{
  for(const kit of [0,1])for(const sticker of [0,1,2,3]){
    const {data}=player({paint:0x959493,kit,sticker});
    for(let i=0;i<data.length;i+=12){
      const z=data[i+2];
      assert.ok(Math.abs(z)<=CAR.halfL+.00001&&Math.abs(data[i])<=bodyWidth(z/CAR.sz)*CAR.sx+.00001,[data[i],z]);
    }
  }
  for(const r of ROUTES)for(const make of [surroundings,overhead,furniture]){
    const m=make(r);assert.ok(m.data.length<65536*12&&m.data.every(Number.isFinite));
  }
  for(let i=-1;i<12;i++)assert.ok(walker(i,2).data.every(Number.isFinite));
});

test('all 80 routes with analogue pedals and no automatic braking',()=>{
  assert.equal(ROUTES.length,80);
  for(const [i,r] of ROUTES.entries()){
    const g=new Drive(i);
    if(needsHorn(i))g.honk();

    for(const [drive,steer,ms,horn] of sequence(i)){
      if(horn)g.honk();
      if(drive&&drive!==g.gear)assert.ok(g.shift(drive,.5));
      g.update(ms/1000,{real:true,drive:drive<0?-.57:drive>0?.51:0,brake:drive?0:.5,steer});
    }
    assert.ok(g.shift(0,.5),r.name);
    g.update(.7,{real:true});
    assert.equal(g.state,'won',r.name);assert.ok(!g.fit.wrong);
    assert.equal(g.damage,0,r.name);
  }
});

test('all kerbside starts have moving platoons, conflicting turns and a safe gap',()=>{
  const streets=ROUTES.filter(r=>r.street);
  assert.equal(streets.length,14);
  for(const route of streets){
    // A short headway puts the lead car alongside before the driver turns.
    // With a longer headway the same turn can now be avoided.
    const i=ROUTES.indexOf(route),g=new Drive(i,()=>.75),moving=g.traffic.filter(o=>o.cycle);
    assert.ok(moving.length>=8&&moving.some(o=>o.toX>o.x)&&moving.some(o=>o.toX<o.x));
    const start=moving.map(o=>o.x);
    g.update(.7);assert.equal(g.seconds,0);assert.ok(moving.every((o,j)=>o.x!==start[j]));
    g.reset();g.honk();
    // Same steering inputs as the successful route, skipping the two waits.
    const impatient=sequence(i).slice(2);
    // Reproduce the same headway at the turn, regardless of run-up.
    g.pose.x+=route.approachMetres*Math.sin(g.pose.a);g.refresh();
    for(const [drive,steer,ms] of impatient)g.update(ms/1000,{drive,steer});
    assert.equal(g.hit?.kind,'car',route.name);
    assert.ok(g.damage>0);
  }
});
test('vehicle exits, backs up and blocks the path before the player gets a turn',()=>{
  for(const i of [20,26,38,48,53]){
    const g=new Drive(i,()=>.39),o=g.traffic[0];
    assert.ok(Math.hypot(o.x-g.route.bay.x,o.z-g.route.bay.z)<.1);
    g.update(1.25,{brake:true});assert.ok(o.walking);
    assert.equal(o.reversing,i!==20);
    g.update(10,{brake:true});assert.ok(o.z< -8);
    g.reset();g.honk();
    for(const [drive,steer,ms] of sequence(i).slice(1))g.update(ms/1000,{drive,steer});
    assert.equal(g.hit?.kind,'car');
  }
});
test('the dead ends are packed. Parking nose-first here does not skip the turn',()=>{
  const turns=ROUTES.filter(r=>r.uturn);
  assert.equal(turns.length,11);
  for(const r of turns){
    const g=new Drive(ROUTES.indexOf(r));
    assert.ok(r.parked.length>=13&&r.bay.z>2);
    if(r.venue){
      assert.ok(r.start.z< -8&&Math.cos(r.start.a)<-.96&&r.firstGear===-1);
      assert.ok(Math.abs(Math.sin(r.start.a))>.10);
    }else assert.ok(r.start.z< -8&&Math.cos(r.start.a)<-.99);
    g.pose={x:r.bay.x,z:r.bay.z-CAR.arm-.06,a:Math.PI};g.refresh();
    g.update(.18,{drive:1});g.update(1);
    assert.ok(g.fit.inside&&g.fit.wrong&&!g.entered&&!g.ended);
  }
});
test('finder is temporary, keeps the clock stopped and covers the target in both views',()=>{
  for(const [i,r] of ROUTES.entries()){
    const g=new Drive(i);g.locate();g.update(1.23);
    assert.ok(g.hint>0);assert.equal(g.seconds,0);
    for(const [w,h] of [[1280,720],[320,568]]){
      const cam=new Camera();
      for(const lens of [false,true]){
        if(lens)cam.lens(g,'bird',65,100);else cam.frame(g,w,h,.016);
        const [x,y,d]=cam.project(r.bay.x,r.bay.z);
        assert.ok(d>0&&x>0&&x<cam.w&&y>0&&y<cam.h,r.name);
      }
    }
    g.update(2);assert.equal(g.hint,0);assert.equal(g.seconds,0);
  }
});

test('per-encounter awareness reacts to approach, never idling or moving away',()=>{
  let roll=.1;
  const g=new Drive(1,()=>roll);
  g.update(.6,{brake:true});assert.equal(g.traffic[0].path,0);
  g.update(.45,{drive:1});assert.equal(g.traffic[0].path,0);
  g.reset();g.update(2.4,{drive:-1});
  assert.ok(!g.hit&&g.traffic[0].path>1.5&&g.honkTime<0);
  roll=.9;g.reset();g.update(.7,{drive:-1});
  assert.ok(g.traffic[0].wait&&g.traffic[0].path===0);
  assert.ok(g.honk());g.update(2,{brake:true});assert.ok(g.traffic[0].path>1.5);
  for(const [value,behaviour] of [[.2,'back'],[.5,'stop'],[.95,'push']]){
    const car=new Drive(5,()=>value),taxi=car.traffic[0];
    car.update(4,{brake:true});car.update(.44,{drive:-1});
    assert.equal(taxi.response,behaviour);
    assert.equal(taxi.retreat,behaviour==='back');
    assert.equal(!!taxi.yielding,behaviour==='stop');
    car.update(.4,{brake:true});car.honk();car.update(5,{brake:true});
    assert.equal(taxi.path,0);assert.ok(!taxi.yielding);
  }
});

test('the reference routes still clear each possible response',()=>{
  for(const [i,r] of ROUTES.entries()){
    if(!r.actors.some(o=>o.wait||o.push))continue;
    for(const value of [.03,.49,.95]){
      const g=new Drive(i,()=>value);
      if(needsHorn(i))g.honk();
      for(const [drive,steer,ms,horn] of sequence(i)){
        if(horn)g.honk();
        g.update(ms/1000,{drive,steer});
      }
      assert.equal(g.state,'won',r.name);assert.equal(g.damage,0,r.name);
    }
  }
});
