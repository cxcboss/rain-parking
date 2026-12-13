import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cars,vehicle,METRES} from '../vehicles.js';
import {Drive,inspect,rnd,bodyWidth} from '../lot.js';
import {STAGES,fleet} from '../levels.js';
import {touring} from '../mesh.js';
import {following} from '../menu.js';
import {motorData,motorLevel,motorRate,radarNotes} from '../powertrain.js';
import {Bystanders} from '../comments.js';
import {accessRoad} from '../district.js';
import {streetscape} from '../streetscape.js';
import {Feedback} from '../feedback.js';
import {sequence} from './routes.mjs';

test('all traffic families playable, with unique handling, motors, radar and horn tunings',()=>{
  assert.equal(cars.length,15);
  for(const family of Object.keys(fleet))assert.equal(vehicle(family).id,family);
  assert.equal(vehicle('constructor').id,'gt');
  assert.equal(vehicle('unknown').id,'gt');
  for(const k of ['id','radius','accel','forward','reverse','radar','horn']){
    assert.equal(new Set(cars.map(v=>v[k])).size,cars.length,k);
  }
  const motors=new Set(),tones=new Set();
  for(const v of cars){
    const samples=motorData(v);
    assert.ok(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
    motors.add(samples.slice(300,501).join(','));
    tones.add(JSON.stringify(radarNotes(v,.72)));
    const drive=new Drive(0,rnd(123),v.id);
    drive.update(.18,{drive:1});
    assert.ok(Math.abs(drive.speed-v.accel*.18)<1e-6);
    drive.update(1.75,{drive:1});
    assert.equal(drive.speed,v.forward);
    drive.reset(0);drive.update(1,{steer:1});
    assert.equal(drive.steer,v.maxSteer);
    assert.ok(Math.abs(METRES*Math.hypot(v.base,v.base/Math.tan(drive.steer)+v.track)-v.radius)<1e-6);
  }
  assert.equal(motors.size,cars.length);assert.equal(tones.size,cars.length);
});

test('1425 car and stage combinations start clear and fit every target before moving traffic',()=>{
  for(const [i,r] of STAGES.entries())for(const v of cars){
    const g=new Drive(i,rnd(34),v.id),label=v.id+' '+r.name;
    assert.ok(g.near.d>.008,label);
    g.obstacles=g.obstacles.filter(o=>!g.traffic.some(t=>o===t.b));
    for(const bay of r.bays||[r.bay]){
      const q={...bay,spec:v};
      assert.ok(g.clear(q,0).d>.009,label);
      assert.ok(inspect(q,0,bay).inside,label);
    }
  }
});

test('drive all 15 cars into a forward bay, a reverse bay with an NPC, and the first contested bay',()=>{
  for(const v of cars)for(const i of [0,1,80]){
    const g=new Drive(i,rnd(342),v.id);
    if(i===1){g.honk();g.update(1.8)}
    for(let n=0;n<650&&g.fit.dz>g.speed*g.speed/(6.2*v.braking)+.018;n++)g.update(.02,{drive:i===1?-1:1});
    g.update(1.54);
    assert.equal(g.state,'won',v.id+' '+i);assert.equal(g.damage,0);
    assert.equal(g.fit.wrong,false);
  }
});
test('watching an upcoming reversing arc gives the passing car room on the fourth approach',()=>{
  for(const seed of [324,352,479,553]){
    const g=new Drive(5,rnd(9218753*seed));g.honk();
    for(const [drive,steer,ms,horn] of sequence(5)){
      if(horn)g.honk();
      if(drive&&drive!==g.gear)assert.ok(g.shift(drive,.5));
      g.update(ms/1000,{real:true,drive:drive<0?-.57:drive>0?.51:0,brake:drive?0:.5,steer});
    }
    assert.ok(g.shift(0,.5));g.update(.7,{real:true});
    assert.equal(g.state,'won');assert.equal(g.damage,0);
  }
});
test('all coachwork, glass, bonnets, accessories and surroundings fit indexed WebGL batches',()=>{
  function check(mesh,v){
    const d=mesh.data;
    assert.ok(d.length>0&&d.length/12<65536&&d.every(Number.isFinite));
    assert.ok(mesh.index.every(k=>k>=0&&k<d.length/12));
    if(v)for(let j=0;j<d.length;j+=12){
      assert.ok(Math.abs(d[j+2])<=v.halfL+.0001);
      assert.ok(Math.abs(d[j])<=bodyWidth(d[j+2]/v.sz)*v.sx+.0001);
    }
  }
  for(const v of cars.slice(1))for(const kit of [0,1]){
    const model=touring(v,{paint:v.paint,kit,sticker:2});
    for(const mesh of Object.values(model))check(mesh,v);
  }
  for(const r of STAGES){check(streetscape(r));if(r.lane)check(accessRoad(r))}
});

test('local remarks need a witness, skip occluded people and have a cooldown',()=>{
  const g=new Drive(1,rnd(123)),b=new Bystanders();
  g.honk();g.update(.12,{brake:true});b.see(g);
  assert.equal(b.speech.kind,'horn');
  const first=b.speech;
  g.update(.51);g.honk();b.see(g);assert.equal(b.speech,first);
  g.update(2.54);b.see(g);assert.equal(b.speech,null);
  const p=g.traffic.find(o=>!o.type);p.x=0;p.z=2;
  g.traffic=[p];g.car={x:0,z:0};g.obstacles=[{kind:'wall',x:0,z:1,c:1,s:0,hw:1,hl:.15}];
  b.reset();g.honk();b.see(g);assert.equal(b.speech,null);
  g.obstacles=[];g.seconds+=.1;b.see(g);assert.equal(b.speech.kind,'horn');
  g.state='won';b.see(g);assert.equal(b.speech,null);
});
test('tactile priority, return through centre, mute and unsupported devices',()=>{
  const pulses=[],f=new Feedback(true,{vibrate:v=>pulses.push(v)}),g=new Drive();
  g.steer=.31;f.sync(g);g.steer=0;f.sync(g);assert.deepEqual(pulses,[12]);
  f.pulse('hit',5);f.pulse('tap');assert.deepEqual(pulses.at(-1),[88,42,46]);
  f.stop();assert.equal(pulses.at(-1),0);f.enabled=false;f.pulse('lock');assert.equal(pulses.length,3);
  const none=new Feedback(true,{});assert.equal(none.enabled,false);none.sync(g);
});

test('electric cars have no idling loop and the approach keeps raising pitch above parking speed',()=>{
  for(const v of cars){
    assert.equal(motorLevel(v,0,1)===0,v.drive==='ev');
    assert.ok(motorLevel(v,.25,.6)>0);
    assert.ok(motorRate(v,3.85,.4)>motorRate(v,1.55,.4));
  }
});
test('scene playlists stay in the selected location and end at the last matching number',()=>{
  for(const race of [false,true])for(const site of ['all','mall','curb','old','lot','lift']){
    const indices=STAGES.flatMap((r,i)=>!!r.race===race&&(site==='all'||site===r.site)?[i]:[]);
    for(const [n,i] of indices.entries())assert.equal(following(i,site),indices[n+1]??-1);
  }
});
