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
