import {test} from 'node:test';
import assert from 'node:assert/strict';
import {career} from '../career.js';
test('代驾仅解锁后续关，个人纪录、金牌与车库仍靠本人取得',()=>{
 let data={dailyCount:100,converted:true,assists:[0,2,115,115,-1,105,500],scores:{},coins:0};
 const p=career(k=>k==='career.v1'?JSON.stringify(data):null,(k,s)=>{if(k==='career.v1')data=JSON.parse(s)});
 assert.ok(p.canPlay(1)&&p.canPlay(116)&&!p.canPlay(117)&&!p.canPlay(3));
 assert.equal(p.best(0),0);assert.equal(p.counts().clear,0);
 assert.ok(p.lock('mini'));assert.equal(p.coins,0);
 p.record(1,96);p.reload();assert.ok(p.canPlay(3));assert.equal(p.counts().clear,1);
 assert.deepEqual(data.assists,[0,2,115]);assert.ok(p.record(0,88).first);assert.equal(p.lock('mini'),'');
});
