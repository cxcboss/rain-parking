import test from 'node:test';
import assert from 'node:assert/strict';
import {motorData,motorLevel,motorRate,radarRange} from '../powertrain.js';
import {cars} from '../vehicles.js';
import {series} from '../freight.js';

test('reverse gear never forces an out-of-range proximity alarm',()=>{
 for(const gear of [-1,0,1]){
  const detect=(d,state='driving')=>radarRange({gear,state,near:{d}});
  assert(!detect(Infinity)&&!detect(.81)&&!detect(2));
  assert(detect(.4)&&detect(.001)&&!detect(.2,'won'));
 }
});
test('22 motor loops have bounded levels and seams, even firing on passenger cars and no stationary EV hum',()=>{
 const loops=new Set();
 for(const v of [...cars,...series.map(s=>s[3])]){
  const pcm=motorData(v),levels=[];
  assert.equal(pcm.length,48000);
  assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
  assert.equal(Math.abs(pcm[0]-pcm[pcm.length-1]),0);
  // A fade to zero at both ends also passes the endpoint equality check.
  // The two milliseconds spanning the wrap must retain audible energy.
  let seam=0;
  for(let j=0;j<24;j++)seam+=pcm[j]**2+pcm[pcm.length-1-j]**2;
  assert(Math.sqrt(seam/48)>.1,v.id+' lost level at loop seam');
  loops.add(pcm.slice(90,122).join(','));
  for(let i=0;i<pcm.length;i+=240){
   let energy=0;for(let j=i;j<i+240;j++)energy+=pcm[j]**2;
   levels.push(Math.sqrt(energy/240));
  }
  const avg=levels.reduce((a,b)=>a+b)/levels.length;
  assert(avg>.13&&avg<.37,v.id+' RMS '+avg);
  const variation=Math.sqrt(levels.reduce((sum,a)=>sum+(a-avg)**2,0)/levels.length)/avg;
  if(['four','five','turbo','flat6'].includes(v.drive))assert(variation<.18,v.id+' pulses '+variation);
  assert.equal(motorLevel(v,0,0)===0,v.drive==='ev');
  assert(motorRate(v,0,0)<motorRate(v,.7,.4));
 }
 assert.equal(loops.size,22);
});
