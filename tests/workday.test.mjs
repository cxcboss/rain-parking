import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Drive,rnd,at,gap,wrap} from '../lot.js';
import {STAGES,PLAYABLE} from '../levels.js';
import {YARDS,foldLimit} from '../freight.js';
import {install} from '../depots.js';
import {paths} from './special.mjs';
import {crossing} from '../crossings.js';
import {footPose,gaitLength} from '../mesh.js';
import {lenses} from '../cabin.js';
import {Camera} from '../camera.js';
install();
const start=STAGES.length;

test('working mirrors fit phones and keep cab and trailer anchors separate',()=>{
  for(const i of [0,20,40,62]){
    const g=new Drive(start+i,rnd(101)),q=g.car,cam=new Camera();
    cam.mode=1;cam.frame(g,390,844,.016);
    const [x,z]=at(q,...g.spec.seat);
    assert.deepEqual(cam.eye,[x,g.spec.eye,z]);
    for(const [w,h] of [[320,568],[390,844],[740,360],[844,390],[1280,720]]){
      const views=lenses(w,h,0,true,false,g.spec.id,w<1000),frames=new Map(views.frames);
      for(const kind of ['bird','left','right','back','mirror']){
        const [x,y,u,v]=frames.get(kind);
        assert.ok(x>=0&&y>=0&&x+u<=w&&y+v<=h&&u>20&&v>20,kind+' '+g.spec.id);
        if(kind==='left'||kind==='right'){
          if(i)assert.ok(v/u>1.6);
          assert.ok(y+v<views.base);
        }
        const lens=new Camera();lens.lens(g,kind,u,v);
        if(kind==='back'){
          const body=q.trailer||q,[X,Z]=at(body,0,body.spec.halfL+.025);
          assert.deepEqual([lens.eye[0],lens.eye[2]],[X,Z]);
        }
        if(kind==='left'){
          const [X,Z]=at(q,-g.spec.half-.135,g.spec.seat[1]-.24);
          assert.deepEqual([lens.eye[0],lens.eye[2]],[X,Z]);
        }
      }
    }
  }
});

test('all jobs start in motion, clear of posts and inside the playable yard',()=>{
  for(const [i,r] of YARDS.entries()){
    const g=new Drive(start+i,rnd(81+i));
    assert.ok(!('gate' in r),r.mark);
    assert.ok(r.actors.length>=4&&r.parked.length>=1&&r.cover.height>r.spec.height+.5,r.mark);
    assert.ok(g.traffic.filter(o=>o.walking).length>=3,r.mark);
    for(const o of [...r.parked,...r.actors]){
      for(const [x,z] of [[o.x,o.z],[o.toX??o.x,o.toZ??o.z]]){
        assert.ok(Math.abs(x)<11.5&&z<5.82&&z>r.place.front,r.mark);
      }
    }
    for(const o of g.traffic){
      const length=o.length+o.distance;
      const c={x:(o.x+o.toX)/2,z:(o.z+o.toZ)/2,a:o.a};
      for(const b of g.obstacles)if(o.b!==b)assert.ok(gap(c,b,o.width/2,length/2)>0,r.mark);
    }
    g.update(.12);
    assert.ok(g.traffic.some(o=>o.steps>.05),r.mark);
    assert.equal(g.seconds,0);
  }
});

test('the four junctions require a true U-turn before reversing the straightened semi',()=>{
  for(const i of [63,67,72,78]){
    const g=new Drive(start+i,rnd(12+i));
    const a=g.car.a;
    const median=g.route.fixtures.find(o=>o.kind==='island'&&!o.feature);
    assert.ok(median&&median.x===0&&median.length>=6);
    for(const [s,ms,d] of paths[i]){
      if(s)g.update(.8,{steer:s});
      for(let j=0;j<ms;j+=100){
        g.update(Math.min(ms-j,100)/1000,{drive:d,steer:s});
        assert.ok(!g.foldStop&&g.fit.fold<foldLimit);
      }
      g.update(1.2);
    }
    g.update(1);
    assert.ok(g.gear===-1&&Math.abs(wrap(a-g.car.a))>3.08);
    assert.equal(g.state,'won');assert.equal(g.damage,0);
  }
});

test('walking and jogging plant the stance foot, then lift it on the return',()=>{
  for(const run of [false,true]){
    const [a,y]=footPose(.06,run),[b,z]=footPose(.3,run);
    assert.equal(y+z,0);assert.ok(Math.abs(b-a-.24*gaitLength(run))<1e-6);
    assert.ok(footPose(.79,run)[1]>.075);
  }
});

test('delayed detours choose either end, keep the goal and still allow a late reverse collision',()=>{
  function encounter(i,z,reverse){
    const r=YARDS[i],slot=start+i;
    // Each scenario uses a fresh route object for the obstacle cache.
    PLAYABLE[slot]={...r,actors:[crossing(['foot',-4,z,4,z],0)],
      start:{x:0,z:-8,a:0,trailer:0},fixtures:[],parked:[]};
    let g;
    try{g=new Drive(slot,rnd(3))}finally{PLAYABLE[slot]=r}
    const o=g.traffic[0];
    const goal=o.goal;
    let first=0,furthest=0;
    for(let k=0;k<340&&!g.ended;k++){
      g.update(.05,reverse?{drive:-1}:{});
      if(o.bypassing&&!first)first=g.ambient;
      if(Math.abs(o.z-z)>Math.abs(furthest))furthest=o.z-z;
      assert.ok(gap(g.car,o.b)>-.001);
      if(g.car.trailer)assert.ok(gap(g.car.trailer,o.b)>-.001);
      assert.equal(o.goal,goal);
    }
    if(!g.ended){
      assert.ok(first>=.3&&o.path===o.distance);
      assert.ok(Math.hypot(o.x-4,o.z-z)<.02);
    }
    return {furthest,state:g.state};
  }
  assert.ok(encounter(1,-8.5).furthest< -1);
  assert.ok(encounter(2,-7).furthest>1);
  assert.ok(encounter(61,-7).furthest< -3);
  assert.equal(encounter(3,-4.1,true).state,'driving');
  assert.equal(encounter(4,-3,true).state,'pedestrian');
});
