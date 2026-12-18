import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assembleGT,decodeGT} from '../grandtour.js';
import {CAR,bodyWidth} from '../lot.js';

const file=readFileSync(new URL('../ling.glb',import.meta.url));
const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
const gt=decodeGT(bytes);

function check(mesh){
  const {data,index}=mesh,count=data.length/12,kinds=new Set();
  assert.ok(Number.isInteger(count)&&count>0&&count<=65535);
  assert.ok(index.length>0&&index.length%3===0);
  assert.ok(index.every(i=>Number.isInteger(i)&&i>=0&&i<count));
  assert.ok(data.every(Number.isFinite));
  for(let i=0;i<data.length;i+=12){
    const z=data[i+2],length=Math.hypot(data[i+3],data[i+4],data[i+5]);
    assert.ok(Math.abs(length-1)<.001);
    assert.ok(Math.abs(z)<=CAR.halfL+.00001&&Math.abs(data[i])<=bodyWidth(z/CAR.sz)*CAR.sx+.00001);
    kinds.add(data[i+9]);
  }
  return kinds;
}
test('Blender export has separate glass, paint, lighting, trim, steering and kit channels',()=>{
  assert.throws(()=>decodeGT(bytes.slice(0,32)),/Invalid GLB/);
  for(const name of ['body','hood','glass','aero','livery','stripes'])assert.ok(gt[name]);
  assert.deepEqual([...check(gt.glass)],[16]);
  const stock=assembleGT(gt,{kit:0,sticker:0});
  const kinds=check(stock.body);
  for(const id of [6,7,8,11,15,16])assert.ok(kinds.has(id),String(id));
  assert.ok(!kinds.has(19)&&!kinds.has(17)&&!kinds.has(18));
});
test('all GT configurations fit the parking solver and 16-bit WebGL, without mutating the stock meshes',()=>{
  const stock=assembleGT(gt,{kit:0,sticker:0});
  for(const kit of [0,1])for(const sticker of [0,1,2,3]){
    const {body,hood}=assembleGT(gt,{kit,sticker});
    assert.equal(check(body).has(19),Boolean(sticker));
    assert.equal(check(hood).has(19),Boolean(sticker));
    assert.equal(body.index.length,stock.body.index.length+kit*gt.aero.index.length+
      (sticker?gt.livery.index.length+gt.stripes.index.length+12:0));
  }
  assert.deepEqual(assembleGT(gt,{kit:0,sticker:0}),stock);
});
