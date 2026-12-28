import test from 'node:test';
import assert from 'node:assert/strict';
import {career} from '../career.js';

test('Optional car offers preserve progression, charge once and persist with accessories',()=>{
 const saved={'career.v1':JSON.stringify({converted:true,coins:250,dailyCount:100})};
 const load=prices=>career(k=>saved[k],(k,v)=>saved[k]=v,undefined,prices);
 const car={model:'dolphin',wrap:1},offers={dolphin:180,modely:400};
 assert.equal(load().purchase(car),false);
 const p=load(offers);
 assert.equal(p.cost(car),249);
 assert.equal(p.purchase({model:'mini'}),false);
 assert.equal(p.purchase({model:'modely'}),false);
 assert.equal(p.coins,250);
 assert.ok(p.purchase(car));
 const q=load(offers);
 assert.equal(q.coins,1);
 assert.equal(q.lock('dolphin'),'');
 assert.equal(q.cost(car),0);
 assert.ok(q.purchase(car));
 assert.equal(q.counts().clear,0);
 assert.equal(q.canPlay(1),false);
 for(let i=0;i<20;i++)q.record(i,95);
 assert.equal(q.carPrice('modely'),0);
});

test('An optional video pays only the new earnings once and leaves the best score intact',()=>{
 const state={};
 const load=()=>career(key=>state[key],(key,value)=>state[key]=value);
 const player=load();
 const result=player.record(0,70);
 assert.equal(result.earned,15);
 assert.equal(player.coins,15);
 assert.ok(result.collectBonus());
 assert.equal(result.collectBonus(),false);
 const saved=load();
 assert.equal(saved.best(0),70);
 assert.equal(saved.coins,30);
 assert.equal(saved.record(0,70).collectBonus(),false);
 const improved=saved.record(0,80);
 assert.equal(improved.earned,5);
 assert.ok(improved.collectBonus());
 assert.equal(load().coins,40);
});

test('Driver stats use 100 campaign and 80 job records and cap all six achievement meters',async()=>{
 const {personalBests}=await import('../records.js');
 const {STAGES}=await import('../levels.js');
 const sample=best=>personalBests({best});
 assert.deepEqual(sample(()=>0),{daily:0,jobs:0,perfect:0,values:[0,0,0,0,0,0]});
 assert.deepEqual(sample(i=>i===5?89:i===STAGES.length?100:0),
   {daily:89,jobs:100,perfect:1,values:[1,89,1,1,0,1]});
 assert.deepEqual(sample(i=>i<STAGES.length?103:100),
   {daily:10300,jobs:8000,perfect:180,values:[1,90,10,4,20,100]});
});
