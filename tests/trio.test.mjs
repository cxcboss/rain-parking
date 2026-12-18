import {test} from 'node:test';
import assert from 'node:assert/strict';
import {career} from '../career.js';
import {Drive,clearanceCorners,rnd,CAR} from '../lot.js';
import {vehicle} from '../vehicles.js';
import {STAGES} from '../levels.js';
import {install} from '../depots.js';
import {controls} from './timing.mjs';
import {manoeuvres} from './courses.mjs';
import {needsHorn} from './routes.mjs';

function player(){
  let date=1;
  const map=new Map(),open=()=>career((k,f)=>map.get(k)??f,(k,v)=>map.set(k,v),()=>new Date(2026,11,date,12));
  return {open,advance:(n=1)=>date+=n};
}

test('the stamp, bonus and set prize are each issued once, even across reloads and modes',()=>{
  const {open,advance}=player();
  const p=open(),{day,indices:[a,b,c]}=p.daily();
  assert.equal(p.trial(a,59,day),null);
  assert.equal(p.trial(0,100,day),null);
  assert.equal(p.trial(a,60,day).earned,0);
  assert.deepEqual(open().daily().done,[a]);
  assert.equal(p.trial(b,85,day).earned,5);
  assert.equal(p.trial(c,92,day).earned,15);
  assert.equal(p.trial(c,100,day).earned,0);
  assert.equal(p.trial(a,85,day).earned,5);
  assert.equal(open().coins,25);
  assert.equal(p.daily().streak,1);
  assert.equal(p.bestScore(a),0);
  assert.equal(p.canPlay(1),false);
  assert.equal(p.model,'sedan');
  assert.ok(p.lock('mini'));
  for(let i=0;i<a;i++)p.record(i,60);
  assert.equal(p.record(a,90).bonus,0);
  advance();
  assert.equal(p.trial(a,90,day),null);
  assert.equal(p.daily().done.length,0);
  for(const prize of [15,20,25,30,30]){
    const {indices,day}=p.daily();
    assert.equal(p.daily().prize,prize);
    for(const i of indices)assert.equal(p.trial(i,60,day).prize,i===indices[2]?prize:0);
    assert.equal(open().daily().prize,prize);
    advance();
  }
  advance();
  assert.equal(p.daily().streak,0);
  assert.equal(p.daily().prize,10);
});

function drive(i,id,aid=false){
  const v=vehicle(id),maxSteer=Math.min(v.maxSteer,Math.atan(Math.tan(CAR.maxSteer)*v.base/CAR.base));
  const g=new Drive(i,rnd(76132+i),id);
  g.aided=aid;
  if(needsHorn(i))g.honk();
  for(const [drive,s,ms,horn] of manoeuvres(i,v)||controls(i,{...v,maxSteer})){
    if(horn)g.honk();
    g.update(ms/1000,{drive,steer:s*maxSteer/v.maxSteer});
  }
  assert.equal(g.state,'won',id+' on '+(i+1));
  assert.equal(g.damage,0);
  assert.equal(g.ball?.hitAt==null,true);
  return g.points;
}

test('every rotating loan resolves to a clearable stop, with a different car at every stop',()=>{
  const {open,advance}=player(),p=open(),seen=new Set();
  let prior;
  // LCM of the route and car rotations.
  for(let n=0;n<840;n++){
    const today=p.daily();
    assert.equal(new Set(today.indices).size,3);
    assert.equal(new Set(today.models).size,3);
    for(const [k,i] of today.indices.entries()){
      const id=today.models[k],key=i+'-'+id;
      assert.notEqual(i,prior?.indices[k]);assert.notEqual(id,prior?.models[k]);
      if(!seen.has(key))drive(i,id);
      seen.add(key);
    }
    prior=today;advance();
  }
});

test('unlocks and clearance aid preserve fair early parking, including the first MINI drive',()=>{
  const p=player().open(),garage=['sedan'];
  assert.deepEqual(p.upcoming(),{id:'mini',count:0,total:2});
  for(let i=0;i<10;i++){
    for(const id of garage)assert.equal(drive(i,id,true),drive(i,id));
    const prize=p.record(i,100);
    if(i===1)assert.deepEqual(prize.models,['mini']);
    garage.push(...prize.models);
  }
  assert.ok(garage.length>=5);
  install();
  for(const [index,lines] of [[0,8],[STAGES.length+60,16]]){
    const g=new Drive(index);let n=0;
    clearanceCorners(g.car,(a,b)=>{
      assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<.5);n++;
    });
    assert.equal(n,lines);
  }
});
