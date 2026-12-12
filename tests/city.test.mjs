import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,CAR,bodyWidth,gap} from '../lot.js';
import {Camera} from '../camera.js';
import {player,walker} from '../mesh.js';
import {surroundings,overhead,furniture} from '../district.js';
import {ROUTES} from '../levels.js';
import {sequence,needsHorn} from './routes.mjs';

test('pedestrian waits for a horn and walks out of the route, crossing traffic cannot be skipped',()=>{
  const first=new Drive(1),second=new Drive(1);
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
  const g=new Drive(5),taxi=g.traffic[0];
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
  g.update(1.25,coast);assert.equal(g.speed,.52);
  g.update(.25,{...coast,drive:.6});assert.ok(g.speed>.52);
  const from=g.speed;
  g.update(.1,{...coast,brake:.2});assert.ok(g.speed>0&&g.speed<from);
  const mid=g.speed;g.update(.1,{...coast,brake:.8});assert.ok(mid-g.speed>from-mid);
  g.update(.5,{...coast,brake:1});assert.equal(g.speed,0);
  g.update(.6,coast);assert.ok(g.speed>0);
  g.update(.02,{real:true,gear:-1});assert.ok(g.speed>0&&g.gear===1);
  g.update(.4,{real:true,gear:-1});assert.ok(g.speed<0&&g.gear===-1);
  g.reset();g.update(11.99,coast);assert.equal(g.state,'driving');
  g.update(1,{...coast,brake:.79});assert.equal(g.state,'won');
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
      assert.ok(Math.abs(z)<=CAR.halfL+.00001&&Math.abs(data[i])<=bodyWidth(z)+.00001,[data[i],z]);
    }
  }
  for(const r of ROUTES)for(const make of [surroundings,overhead,furniture]){
    const m=make(r);assert.ok(m.data.length<65536*12&&m.data.every(Number.isFinite));
  }
  for(let i=-1;i<12;i++)assert.ok(walker(i,2).data.every(Number.isFinite));
});

test('all 20 routes with analogue pedals and no automatic braking',()=>{
  assert.equal(ROUTES.length,20);
  for(const [i,r] of ROUTES.entries()){
    const g=new Drive(i);
    if(needsHorn(i))g.honk();
    let gear=0;
    for(const [drive,steer,ms,horn] of sequence(i)){
      if(horn)g.honk();
      if(drive)gear=drive;
      g.update(ms/1000,{real:true,gear,drive:drive<0?-.57:drive>0?.51:0,brake:drive||!gear?0:.5,steer});
    }
    assert.equal(g.state,'won',r.name);
    assert.equal(g.damage,0,r.name);
  }
});
