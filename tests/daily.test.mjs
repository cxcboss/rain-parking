import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arc,at,CAR,Drive,LINE_WIDTH,inspect,rnd,wheelAngle} from '../lot.js';
import {cars,vehicle,METRES} from '../vehicles.js';
import {fleet,ROUTES} from '../levels.js';
import {sequence} from './routes.mjs';

test('the highlighted pedal matches the first manoeuvre in every daily stage',()=>{
  ROUTES.forEach((r,i)=>assert.equal(r.firstGear,sequence(i).find(([drive])=>drive)[0],r.name));
});

test('physical wheelbases, parking envelopes and constant-lock circles share one scale',()=>{
  assert.deepEqual(vehicle('pseven').mm,[5017,1970,1427,3008]);
  assert.equal(Math.round(vehicle('pseven').track*2000*METRES),1682);
  assert.equal(Math.round(CAR.track*2000*METRES),1693);
  assert.equal(Math.round(CAR.rearTrack*2000*METRES),1682);
  for(const v of cars){
    assert.ok(v.tyreWidth>0&&Math.max(v.track,v.rearTrack)+.114*v.tyreWidth<v.half);
    const mm=[v.length,v.width,v.height,v.front+v.arm].map(n=>Math.round(n*1000*METRES));
    assert.deepEqual(mm,v.mm);
    if(fleet[v.id])assert.deepEqual(fleet[v.id],{width:v.width,length:v.length,wheelbase:v.base});
    for(const side of [-1,1]){
      const steer=side*v.maxSteer,r=v.base/Math.tan(steer);
      const outside=wheelAngle(steer,-side,v);
      assert.ok(Math.abs(outside)<Math.abs(steer));
      assert.ok(Math.abs(v.base*METRES/Math.sin(Math.abs(outside))-v.radius)<1e-8);
      for(const fraction of [-.75,-.25,.1,.25,.5,1]){
        const pose=arc({x:0,z:0,a:0},fraction*Math.PI*2*Math.abs(r),steer,v);
        const [x,z]=at(pose,-side*v.track,-v.base);
        assert.ok(Math.abs(Math.hypot(x-r,z)*METRES-v.radius)<1e-8,v.id);
        assert.ok(Math.abs((pose.x-r)*Math.sin(pose.a)-pose.z*Math.cos(pose.a))<1e-8);
      }
    }
  }
  assert.ok(vehicle('mini').radius<vehicle('modely').radius);
  assert.ok(vehicle('pseven').radius<vehicle('mpv').radius);
  assert.ok(vehicle('mpv').radius<vehicle('pickup').radius);
});

test('flush edges, 1–24 cm overhangs, two-edge deductions and the passing score',()=>{
  function park(cm,damage=0){
    const g=new Drive(0),b=g.route.bay;
    g.pose={x:b.half-LINE_WIDTH/2-CAR.half+cm/100/METRES,z:b.z-CAR.arm,a:Math.PI};
    g.refresh();g.entered=true;g.damage=damage;g.update(2.2,{brake:true});
    return g;
  }
  const flush=park(0),barely=park(1),more=park(12),far=park(24);
  assert.ok(flush.fit.inside&&flush.points>barely.points);
  assert.equal(barely.deductions[0][0],'压线 1 cm');
  assert.equal(more.deductions[0][0],'压线 12 cm');
  assert.ok(barely.points>more.points&&more.points>far.points);
  assert.equal(far.state,'short');assert.equal(park(25).state,'driving');
  assert.equal(park(12,more.points-60).state,'won');
  assert.equal(park(12,more.points-59).state,'short');
  const b=ROUTES[1].bay;
  const corner=inspect({...b,x:b.half-CAR.half,z:b.z+b.halfL-CAR.halfL},0,b);
  assert.ok(corner.parked&&corner.edgeX<0&&corner.edgeZ<0);
});

test('garage traffic keeps crossing after the player clears the driving lane',()=>{
  const busy=ROUTES.filter(r=>r.through);
  assert.equal(busy.length,24);
  for(const r of busy){
    const g=new Drive(ROUTES.indexOf(r),rnd(333)),b=r.bay;
    g.pose={x:b.x,z:b.z+CAR.arm,a:0};g.refresh();
    let n=0;
    for(let k=0;k<320;k++){
      const incoming=g.traffic.filter(o=>o.aisle&&o.x*o.direction<0);
      g.update(.1,{brake:true});
      n+=incoming.filter(o=>o.x*o.direction>=0).length;
    }
    assert.ok(n>=4,r.name+' '+n);
  }
});

test('a hot-tempered driver steps out, points, returns and clears the collision footprint',()=>{
  const g=new Drive(9,()=>.05),before=g.obstacles.length,phases=new Set();
  let outside=false;
  for(let i=0;i<220;i++){
    g.update(.1,{brake:true});
    if(g.outside){
      outside=true;phases.add(g.outside.phase);
      assert.ok(g.obstacles.includes(g.outside.b));
    }else if(outside)break;
  }
  assert.deepEqual([...phases],['out','point','back']);
  assert.equal(g.outside,null);assert.equal(g.obstacles.length,before);
  assert.ok(g.beepCount>=2);
});
