import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,CAR,gap,rnd} from '../lot.js';
import {ROUTES} from '../levels.js';

const streets=ROUTES.flatMap((r,i)=>r.street?[i]:[]);
function park(g,x,z,a=g.route.bay.a){
  g.pose={x:x-Math.sin(a)*CAR.arm,z:z+Math.cos(a)*CAR.arm,a};
  g.refresh();
}
test('partial lane obstruction produces a smooth pass and a return, in both directions',()=>{
  for(const i of streets){
    const g=new Drive(i,()=>.12),car=g.traffic.find(o=>o.cycle),d=car.direction;
    park(g,d*5.7,.94);
    let shift=0,bend=0;
    for(let f=0;f<225;f++){
      const prev=car.z;
      g.update(.04,{brake:true});
      assert.ok(Math.abs(prev-car.z)<.105,'no lateral jump');
      shift=Math.max(shift,Math.abs(car.z-car.sz));
      bend=Math.max(bend,Math.abs(car.a-car.startYaw));
      assert.ok(gap(g.car,car.b)>.15,'clear of player');
      for(const p of g.traffic)if(p!==car)
        assert.ok(gap(car,p.b,car.b.hw,car.b.hl)>0,'clear of other traffic');
    }
    assert.ok(shift>.45&&shift<1.25&&bend>.06&&bend<.25,g.route.name);
    assert.ok(car.x*d>11&&Math.abs(car.z-car.sz)<.09,g.route.name);
    assert.equal(g.damage,0);
  }
});
test('cars allow for a nose swinging out of a parallel space in either direction',()=>{
  for(const i of [21,27])for(const [degrees,z] of [[8,1.2],[16,1.51],[23,1.76]]){
    const g=new Drive(i,()=>.12),car=g.traffic.find(o=>o.cycle),d=car.direction;
    park(g,d*5.6,z,g.route.bay.a-d*degrees*Math.PI/180);
    assert.ok(g.near.d>0);
    for(let frame=0;frame<70;frame++){
      g.update(.1);
      assert.ok(gap(g.car,car.b)>.28);
    }
    assert.ok(car.x*d>11);
  }
});
test('a close approach leaves room for the rear of the passing car to clear the player',()=>{
  // Short initial gaps that used to wedge a van, an MPV and a sedan mid-turn.
  for(const [i,seed] of [[21,158042],[5,98215],[51,98261]]){
    const g=new Drive(i,rnd(seed)),car=g.traffic.find(o=>o.cycle);
    park(g,7.5,.89);
    for(let frame=0;frame<140;frame++){
      g.update(.05);
      assert.ok(gap(g.car,car.b)>.15);
    }
    assert.ok(car.x>15&&Math.abs(car.z-car.sz)<.08,g.route.name);
  }
});
test('a driver caught too close backs up before steering around the player',()=>{
  const g=new Drive(21,rnd(657)),car=g.traffic.find(o=>o.cycle);
  park(g,7.5,.84);
  let reversed=false,turned=false;
  for(let i=0;i<1200;i++){
    const prev=car.x;
    g.update(1/120,{brake:true});
    if(car.reversing&&car.x<prev)reversed=true;
    if(reversed&&car.pace>0&&car.steering<-.25)turned=true;
    assert.ok(gap(g.car,car.b)>.15);
    for(const p of g.traffic)if(p!==car)assert.ok(gap(car,p.b,car.b.hw,car.b.hl)>0);
  }
  assert.ok(turned&&car.x>16&&Math.abs(car.z-car.sz)<.12);
});
test('a blocked road queues traffic, then releases it after the player clears the lane',()=>{
  for(const i of [5,16,21,56]){
    const g=new Drive(i,()=>.22),[car,behind]=g.traffic.filter(o=>o.cycle);
    const x=5.7*car.direction;
    park(g,x,car.sz);
    g.update(7,{brake:true});
    assert.ok(!car.walking&&!behind.walking&&gap(g.car,car.b)>1);
    assert.ok(gap(car,behind.b,car.b.hw,car.b.hl)>.15);
    park(g,x,1.81);
    g.update(7,{brake:true});
    assert.ok((car.x-x)*car.direction>3&&behind.walking);
  }
});
test('passing in the opposite lane respects the far kerb',()=>{
  for(const i of [8,27]){
    const g=new Drive(i,()=>.32);
    const car=g.traffic.find(o=>o.cycle&&o.sz< -2&&o.x*o.direction< -7);
    // Isolate one approaching driver, leaving the oncoming lane occupied.
    const remove=g.traffic.filter(o=>o.sz===car.sz&&o!==car);
    g.traffic=g.traffic.filter(o=>!remove.includes(o));
    g.obstacles=g.obstacles.filter(b=>!remove.some(o=>o.b===b));
    park(g,0,-2.51);
    let shift=0;
    for(let j=0;j<120;j++){
      g.update(.04,{brake:true});
      shift=Math.max(shift,car.sz-car.z);
      const extent=Math.abs(car.b.s)*car.b.hw+Math.abs(car.b.c)*car.b.hl;
      assert.ok(car.z-extent>g.route.place.front);
      assert.ok(gap(g.car,car.b)>.13);
    }
    assert.ok(shift>.43&&car.x*car.direction>5);
  }
});
test('walkers continue past their first destination and route around parked vehicles and one another',()=>{
  for(const i of [0,1,2,7,10,17,19,25,30,38,43,51,57,59]){
    const g=new Drive(i,rnd(i+4205));
    g.honk();
    const people=g.traffic.filter(o=>!o.type&&!o.role);
    assert.ok(people.length);
    g.update(12,{brake:true});
    for(let k=0;k<3;k++){
      const before=people.map(o=>o.path);
      g.update(4,{brake:true});
      for(const [j,o] of people.entries()){
        assert.ok(o.path>before[j]+.6,g.route.name+' walker '+j);
        for(const b of g.obstacles)if(b!==o.b)assert.ok(gap({x:o.x,z:o.z,a:0},b,.23,.23)>0,g.route.name);
      }
    }
  }
});
test('restarts vary driver, timing, outfit and destination without changing the level',()=>{
  const g=new Drive(21,rnd(218));
  const route=g.route,vehicles=new Set(),people=new Set(),entrances=new Set();
  for(let n=0;n<10;n++){
    g.reset(21);assert.equal(g.route,route);
    const car=g.traffic.find(o=>o.cycle),person=g.traffic.find(o=>o.footway);
    vehicles.add(car.type+'/'+car.color);entrances.add(car.x);people.add(person.variant);
    const start=person.x;g.update(1);
    assert.ok(Math.abs(start-person.x)>.8&&g.seconds===0);
  }
  assert.ok(vehicles.size>=4&&entrances.size===10&&people.size>=3);
  const destinations=new Set();
  for(let n=0;n<8;n++){
    g.reset(1);g.honk();g.update(3,{brake:true});
    destinations.add(g.traffic[0].goal.x);
  }
  assert.ok(destinations.size>=4);
});
