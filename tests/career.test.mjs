import {test} from 'node:test';
import assert from 'node:assert/strict';
import {career,rules,valueFor,products} from '../career.js';
import {cars,vehicle} from '../vehicles.js';
import {ROUTES,STAGES,PLAYABLE,parkingSpace} from '../levels.js';
import {Drive,polygonGap,rnd} from '../lot.js';
import {steeringWheel} from '../interiors.js';
import {groupSize,YARDS} from '../freight.js';
import {install} from '../depots.js';
import {paths} from './special.mjs';
install();
function profile(legacy={}){
  const store=new Map([['vehicle','gt'],...Object.entries(legacy)]);
  let day=1;
  const open=()=>career((k,v)=>store.get(k)??v,(k,v)=>store.set(k,v),()=>new Date(2026,11,day));
  return {open,advance:()=>day++};
}

test('trial cars expire once, historical coins paid once, new career counts distinct stops',()=>{
  const {open}=profile({'classic.best.0':100,'classic.best.1':90,'real.best.2':59,'real.best.3':60}),p=open();
  assert.equal(p.model,'sedan');
  assert.deepEqual(p.convert(true),{coins:65,count:3});
  assert.equal(p.counts().clear,0);
  const q=open();
  assert.equal(q.convert(true),undefined);
  assert.equal(q.coins,65);
  assert.ok(q.lock('mini'));
  assert.equal(q.record(0,100).earned,0);
  assert.equal(q.record(0,103,3,true).earned,3);
  assert.equal(q.record(0,103,3,true).earned,0);
  assert.ok(q.lock('mini'));
  assert.equal(q.record(1,98,0,true).key,true);
  assert.equal(open().key,true);
  assert.equal(q.lock('mini'),'');
  assert.equal(q.record(1,99,0,true).key,false);
  assert.ok(q.lock('coupe'));
  for(let i=2;i<80;i++)q.record(i,90);
  for(const v of cars)assert.equal(open().lock(v.id),'');
  assert.equal(Object.keys(rules).length,cars.length);
  assert.equal(new Set(cars.map(v=>steeringWheel({model:v.id}))).size,cars.length);
});

test('coin totals, rejected orders, shared accessories, once per day rewards',()=>{
  const {open,advance}=profile(),p=open();
  assert.deepEqual([59,60,90,100].map(valueFor),[0,10,25,30]);
  assert.equal(p.purchase({model:'sedan',charm:5}),false);
  assert.equal(p.purchase({model:'sedan',charm:8}),false);
  p.record(0,100);
  assert.equal(p.purchase({model:'mini',charm:5}),false);
  assert.equal(p.purchase({model:'sedan',charm:5,inlay:3}),false);
  assert.equal(p.purchase({model:'sedan',charm:5}),true);
  assert.equal(open().coins,11);
  assert.equal(p.cost({model:'mini',charm:5}),0);
  for(let i=1;i<80;i++)p.record(i,60);
  const {indices}=p.daily();
  assert.equal(new Set(indices).size,3);
  for(const i of indices){
    assert.equal(p.record(i,84).bonus,0);
    assert.equal(p.record(i,85).bonus,5);
    assert.equal(p.record(i,85).earned,0);
  }
  assert.equal(open().daily().done.length,3);
  advance();assert.equal(p.daily().done.length,0);
  assert.ok(Object.values(products).flat().reduce((v,[,c])=>v+c,0)>2600);
});

test('driver distance earns up to three points, waiting or switching at rest earns none',()=>{
  for(const [duration,expected] of [[0,0],[1,0],[2,1],[3,2],[4,3]]){
    const g=new Drive(0,rnd(2),'sedan');
    const ms=Math.min(3.75,duration);
    g.update(ms,{drive:1,driver:true});
    g.update(3.75-ms,{drive:1});
    g.update(2,{driver:duration===0||duration===4});
    assert.equal(g.state,'won');assert.equal(g.viewBonus,expected);
  }
});

test('teaching spaces stay broad, dynamic compact bays and late entry tolerances',()=>{
  const mini=vehicle('mini');
  for(const r of ROUTES.slice(0,2))assert.equal(parkingSpace(r,mini),r);
  const r=ROUTES[34],small=parkingSpace(r,mini);
  assert.ok(small.bay.half<r.bay.half&&small.bay.halfL<r.bay.halfL);
  assert.equal(parkingSpace(r,mini),small);
  assert.equal(ROUTES.filter(r=>r.pullIn).length,10);
  assert.equal(ROUTES[79].bay.maxAngle,5);
});

test('four independent job tracks, no skips, all 80 real vehicle paths fit, finish and unlock',()=>{
  const {open}=profile(),p=open();
  assert.equal(YARDS.length,80);
  assert.equal(paths.length,YARDS.length);
  for(let i=0;i<8;i++){
    const next=STAGES.length+Math.floor(i/2)*groupSize;
    assert.equal(p.freightLock(next),'');
    assert.equal(p.record(next+1,90),null);
    p.record(i,92);
    if(i%2)assert.equal(p.freightLock(next),'');
  }
  const unique=new Set();
  for(const [i,moves] of paths.entries()){
    const index=STAGES.length+i,g=new Drive(index),r=PLAYABLE[index];
    const label=r.number+' '+r.name;
    unique.add(JSON.stringify(r.start));
    assert.equal(r.number,String(81+i));
    assert.equal(p.freightLock(index),'');
    if(i%groupSize!==groupSize-1)assert.ok(p.freightLock(index+1));
    for(const [j,o] of g.obstacles.entries())for(const b of g.obstacles.slice(j+1)){
      if(o.kind==='wall'&&b.kind==='wall')continue;
      assert.ok(polygonGap(o.outline,b.outline)>=-.001,label);
    }
    assert.ok(g.near.d>0,label);
    for(const [s,t,d] of moves){
      if(s)g.update(.8,{steer:s});
      g.update(t/1000,{drive:d||r.dir,steer:s});
      g.update(1.2);
    }
    g.update(1);
    assert.equal(g.state,'won',label);assert.equal(g.damage,0,label);
    assert.ok(g.fit.inside,label);assert.equal(g.viewBonus,0);
    assert.ok(p.record(index,g.points).earned>0);
  }
  assert.equal(unique.size,80);assert.equal(open().counts().clear,8);
});

test('60 is inclusive, locked replays cannot score, and partial saves cannot jump gaps',()=>{
  const {open}=profile(),p=open();
  for(const i of [1,79,80,94,99,100,114,-1,1.5,undefined,NaN,STAGES.length+80]){
    assert.equal(p.canPlay(i),false);
    assert.equal(p.record(i,100),null);
  }
  assert.equal(p.record(0,59),null);
  assert.equal(p.record(0,62,3),null);
  assert.equal(open().canPlay(1),false);
  assert.ok(p.record(0,60));
  assert.equal(open().resume(77),1);
  assert.equal(p.canPlay(2),false);
  assert.ok(p.record(0,99));
  assert.equal(open().canPlay(2),false);
  assert.equal(open().canPlay(1),true);
  assert.equal(p.coins,29);
  const old=profile({'classic.best.0':59,'real.best.0':61,'classic.best.2':98,
    'classic.best.3':'Infinity','classic.daily.best.79':91,'dailyStage':79});
  const q=old.open();
  assert.equal(q.resume(79),1);
  assert.equal(q.bestScore(79),91);
  assert.equal(q.record(2,99),null);
  q.record(1,60);
  assert.equal(old.open().resume(79),3);
  assert.equal(q.canPlay(4),false);
});

test('every special group has its own chain independent of daily scores',()=>{
  const scores={0:80,1:90,3:81,4:68,[STAGES.length+1]:90};
  const {open}=profile({'career.v1':JSON.stringify({scores,dailyCount:100,converted:true})});
  const p=open(),first=STAGES.length;
  assert.equal(p.canPlay(first),true);
  assert.equal(p.canPlay(first+2),false);
  assert.equal(p.canPlay(first+20),true);
  assert.equal(p.record(first,61,1),null);
  assert.equal(p.record(first,59),null);
  assert.ok(p.record(first,60));
  assert.equal(open().canPlay(first+2),true);
  assert.ok(p.record(2,60));
  assert.equal(open().canPlay(first+20),true);
  assert.equal(open().canPlay(first+21),false);
});

test('an existing 80-level clear starts at 81 and keeps the depot scores separate',()=>{
  const scores=Object.fromEntries(Array.from({length:80},(_,i)=>[i,90]));
  scores[95]=85;scores[155]=92;
  const {open}=profile({'career.v1':JSON.stringify({scores,paid:{95:22},converted:true})});
  const p=open();
  assert.equal(p.resume(79),80);
  assert.equal(p.best(95),0);
  assert.equal(p.best(STAGES.length),85);
  assert.equal(p.best(STAGES.length+60),92);
  assert.equal(p.record(STAGES.length,85).earned,0);
  assert.ok(open().canPlay(STAGES.length+1));
  assert.ok(!open().canPlay(81));
  assert.equal(open().best(95),0);
});
