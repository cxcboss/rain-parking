import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,rnd,gap,polygonGap} from '../lot.js';
import {RACES,ROUTES} from '../levels.js';
import {vehicle} from '../vehicles.js';
import {fixedCar} from '../mesh.js';
import {races,raceInputs} from './race-routes.mjs';

const base=ROUTES.length;
test('low rubber stops hold the wheels without a damage event; high stops hit the bumper',()=>{
  const styles=new Set(ROUTES.map(r=>r.fixtures.find(o=>o.kind==='stop')?.height||0));
  assert.deepEqual(styles,new Set([0,.088,.27]));
  const g=new Drive(1,rnd(44));g.honk();g.update(2);
  g.update(6,{drive:-1});
  assert.equal(g.blocked?.low,true);
  assert.ok(g.touchStop&&g.fit.inside&&g.car.z>g.route.bay.z);
  assert.equal(g.damage+g.strikes,0);assert.equal(g.contact,null);
  g.update(.8);assert.equal(g.state,'won');assert.deepEqual(g.deductions,[]);
  const high=new Drive(0);high.update(5,{drive:1});
  assert.equal(high.hit.kind,'stop');assert.equal(high.damage,18);
});
test('traffic rolls and steers with a rear axle that does not skid sideways',()=>{
  const g=new Drive(21,()=>.12),o=g.traffic.find(c=>c.cycle);
  const mesh=fixedCar(o);
  const ids=new Set();
  for(let k=10;k<mesh.data.length;k+=12)if(Math.abs(mesh.data[k])>=3.5)ids.add(mesh.data[k]);
  assert.deepEqual(ids,new Set([-4,-5,4,5]));
  g.pose.x+=g.route.approachMetres;g.pose.z=.94;g.refresh();
  const rear=()=>[o.x-vehicle(o.type).arm*Math.sin(o.a),o.z+vehicle(o.type).arm*Math.cos(o.a)];
  let changes=0,positive=false,negative=false;
  for(let j=0;j<540;j++){
    const [x,z]=rear(),a=o.a,t=o.roll;
    g.update(1/120);const [u,v]=rear(),mid=(a+o.a)*.5;
    const ds=Math.hypot(u-x,v-z);
    assert.ok(Math.abs((u-x)*Math.cos(mid)+(v-z)*Math.sin(mid))<.00001);
    assert.ok(Math.abs(ds+.345*vehicle(o.type).wheelScale*Math.atan2(Math.sin(o.roll-t),Math.cos(o.roll-t)))<.00001);
    if(o.roll!==t)changes++;
    if(o.steering>.04)positive=true;
    if(o.steering<-.04)negative=true;
  }
  assert.ok(positive&&negative&&changes===540);
});
test('race starts at the gate and all stages can be taken by rivals without player input',()=>{
  assert.equal(RACES.length,15);
  for(const [j,r] of RACES.entries())for(const seed of [4,37,627]){
    const g=new Drive(base+j,rnd(seed));
    assert.ok(g.car.z< -9&&g.near.d>0);
    assert.ok(g.contest.rivals.length>=2);
    for(const [i,b] of g.obstacles.entries())for(const p of g.obstacles.slice(i+1)){
      if(p.kind==='wall'&&b.kind==='wall')continue;
      assert.ok(polygonGap(b.outline,p.outline)>0,r.name+' '+b.kind+' / '+p.kind);
    }
    g.update(r.lane?r.limit:21);
    assert.equal(g.state,'lost',r.name);
    assert.equal(g.contest.left,0);assert.equal(g.points,0);
    for(const {owner,bay} of g.contest.bays)assert.ok(owner.parked&&Math.hypot(owner.x-bay.x,owner.z-bay.z)<.01);
    g.reset();assert.equal(g.contest.left,r.bays.length);
    assert.equal(g.route.bay,r.bay);
  }
});
test('contest driver can win in either mode with actual inputs and no collision',()=>{
  for(const [j,steps] of races.entries())for(const real of [false,true])for(const seed of [17,9333]){
    const g=new Drive(base+j,rnd(seed));
    if(real)assert.ok(g.shift(1,1));
    for(const [drive,steer,ms] of real?raceInputs(j,true):steps){
      if(real&&drive&&g.gear!==drive)assert.ok(g.shift(drive,.5));
      g.update(ms/1000,{drive,steer,real,brake:real&&!drive?1:0});
    }
    if(real){assert.equal(g.state,'driving');assert.ok(g.shift(0,.5));g.update(.7,{real})}
    assert.equal(g.state,'won',g.route.name+' '+real);
    assert.equal(g.damage,0);assert.ok(g.fit.inside&&!g.fit.wrong);
    for(const other of g.contest.rivals)assert.ok(gap(g.car,other.b)>0);
  }
});
test('a signal can divert a nearby undecided driver, and a hint can cycle available bays',()=>{
  const g=new Drive(base+2,rnd(42)),other=g.contest.rivals[1];
  const original=g.route.bay;
  g.locate();g.locate();assert.notEqual(g.route.bay,original);
  g.update(2.08,{drive:1});
  const first=other.target,point=[other.x,other.z];g.honk();g.update(.05,{drive:1});
  assert.ok(first&&other.target&&other.target!==first);
  assert.ok(Math.hypot(other.x-point[0],other.z-point[1])<.12);
  assert.equal(g.contest.changed,other.target.bay.mark);
  assert.equal(RACES[2].bay,original);
});

test('long winding entrances accelerate progressively, with pedestrians and moving cross traffic',()=>{
  for(const [i,r] of RACES.entries()){
    if(i<10)continue;
    assert.ok(r.lane.length>=3&&r.start.z<=-58);
    assert.ok(r.actors.some(o=>o.crossing&&!o.type));
    assert.ok(r.actors.some(o=>o.type&&!o.rival&&!o.leaving));
    const g=new Drive(base+i,rnd(1234));
    g.update(.5,{drive:1});const first=g.speed;
    g.update(.8,{drive:1});const second=g.speed;
    g.update(.65,{drive:1});assert.ok(first>0&&second>first&&g.speed>second&&g.speed>g.spec.forward);
  }
});
