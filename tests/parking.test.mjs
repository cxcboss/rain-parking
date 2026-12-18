import test from 'node:test';
import {METRES} from '../vehicles.js';
import assert from 'node:assert/strict';
import {Drive,rnd,CAR,LOT,LINE_WIDTH,RAD,at,bodyWidth,inspect,polygonGap} from '../lot.js';
import {ROUTES,fleet} from '../levels.js';
import {Camera} from '../camera.js';
import {M,coach,fixedCar} from '../mesh.js';
import {sequence,needsHorn} from './routes.mjs';
import {Sound} from '../sound.js';

function replay(i,fps,jitter=0){
  const g=new Drive(i,rnd((i+1)*11537+fps+101*jitter));
  let nearest=g.near.d;
  if(needsHorn(i))g.honk();
  for(const [drive,steer,ms,horn] of sequence(i)){
    if(horn)g.honk();
    const shift=jitter?30*Math.sin(i*7+ms*3.3+17*jitter)*Math.cos(ms/400+jitter):0;
    for(let t=ms+shift;t>.0001;t-=1000/fps){
      g.update(Math.min(t/1000,1/fps),{drive,steer});
      nearest=Math.min(nearest,g.near.d);
    }
  }
  assert.equal(g.state,'won',g.route.name+' '+fps+' fps, jitter '+jitter);
  assert.equal(g.damage,0);
  assert.ok(g.hold>=.6&&g.speed===0&&(jitter?g.fit.parked:g.fit.inside)&&g.entered&&nearest>0);
  return [g.seconds.toFixed(2),g.points,nearest.toFixed(3)];
}
for(const [i,r] of ROUTES.entries())test(r.number+' '+r.name,()=>{
  for(const fps of [15,24,30,60,90,120])replay(i,fps);
  for(let j=1;j<=12;j++)replay(i,30,j);
  console.log(r.number,'seconds/points/minimum gap',...replay(i,60));
  const g=new Drive(i);
  for(const [j,o] of g.obstacles.entries())for(const p of g.obstacles.slice(j+1)){
    if(o.kind==='wall'&&p.kind==='wall'||o.kind==='pipe'&&p.kind==='hydrant')continue;
    assert.ok(polygonGap(o.outline,p.outline)>-.001,o.kind+' intersects '+p.kind);
  }
});
test('no success on an edge, at speed or skewed. Reversed heading counts with a 40 point penalty',()=>{
  for(const r of ROUTES){
    const b=r.bay;
    assert.ok(inspect(b,0,b).inside);
    const reverse=inspect({...b,a:b.a+Math.PI},0,b);assert.ok(reverse.inside&&reverse.wrong);
    assert.ok(!inspect({...b,a:b.a+8.01*RAD},0,b).inside);
    for(const [u,v] of [[b.half-CAR.half,0],[0,b.halfL-CAR.halfL]]){
      const [x,z]=at(b,u,v);assert.ok(!inspect({x,z,a:b.a},0,b).inside);
    }
  }
  const g=new Drive(0);
  g.update(3.9,{drive:1,steer:0});
  assert.ok(g.fit.inside&&g.speed>1&&g.hold===0);
  g.update(.25,{brake:true,drive:0,steer:0});assert.equal(g.state,'driving');
  const parked=new Drive(1);parked.honk();parked.update(1.8);parked.pose={x:0,z:2.28+CAR.arm+.15,a:0};parked.refresh();
  parked.update(.24,{drive:1,steer:0});parked.update(1);
  assert.ok(parked.fit.inside&&parked.entered&&parked.state==='won');
  const reverse=new Drive(0);reverse.pose={x:0,z:2.28+CAR.arm+.04,a:0};reverse.refresh();
  reverse.update(.16,{drive:1,steer:0});reverse.update(1);
  assert.equal(reverse.state,'won');assert.ok(reverse.points<=60);assert.deepEqual(reverse.deductions[0],['车头反向',40]);
});
test('out of time, interrupted inputs and reset',()=>{
  const g=new Drive(9);g.update(15,{drive:0,steer:1});
  assert.equal(g.seconds,0);g.update(1,{drive:1,steer:0});g.interrupt();
  assert.equal(g.speed,0);g.update(g.limit);assert.equal(g.state,'expired');assert.equal(g.seconds,78);
  g.reset();assert.equal(g.state,'ready');assert.equal(g.seconds,0);assert.equal(g.damage,0);
});
test('coupe actually straddles the line, repeated pressure, light and heavy damage',()=>{
  const g=new Drive(4),gas={drive:-1,steer:0};
  const coupe=g.obstacles.find(b=>b.type==='coupe');
  assert.ok(Math.min(...coupe.outline.map(([x])=>x))<g.route.bay.half-LINE_WIDTH/2);
  g.update(2.19,gas);g.update(.7);g.update(.72,gas);
  assert.equal(g.hit,coupe);assert.equal(g.damage,12);assert.ok(!g.heavy);
  const pose=g.car;g.update(1.4,gas);assert.deepEqual(g.car,pose);assert.equal(g.strikes,1);
  assert.ok(g.near.d>=0&&g.near.d<.0001);
  g.update(1.09,{drive:1,steer:0});g.update(.8);g.update(2,gas);
  assert.equal(g.damage,48);assert.equal(g.loss,36);assert.ok(g.heavy);
  g.update(1.09,{drive:1,steer:0});g.update(.8);g.update(2,gas);
  assert.equal(g.state,'impact');g.reset();assert.equal(g.strikes,0);
});
test('slow and fast contacts against solid objects stay at the visible boundary',()=>{
  for(const [i,kind] of [[0,'stop'],[2,'cone'],[4,'car'],[7,'pipe'],[8,'cone']]){
    for(const power of [.27,1]){
      const g=new Drive(i);
      for(let n=0;!g.hit&&n<1000;n++)g.update(.035,{drive:g.route.dir*power,steer:0});
      assert.equal(g.hit?.kind,kind);assert.ok(g.contact);
      assert.ok(g.near.d>=0&&g.near.d<.0001);
      assert.equal(g.loss,(i===4?2:1)*(power===1?18:6));
    }
  }
  for(const [x,z,a] of [[0,0,0],[0,0,Math.PI],[-6,-1.78,-Math.PI/2],[6,-1.78,Math.PI/2]]){
    const g=new Drive(0);
    g.pose={x,z,a};g.obstacles=g.obstacles.filter(o=>o.kind==='wall');g.refresh();
    g.update(12,{drive:1,steer:0});
    assert.equal(g.hit?.kind,'wall');assert.equal(g.strikes,1);assert.equal(g.loss,18);
    assert.ok(g.near.d>=0&&g.near.d<.0001);
    assert.ok(Math.abs(g.car.x)<LOT.x&&g.car.z>LOT.front&&g.car.z<LOT.rear);
  }
});
test('all detailed bodies, moving fleet and mirrors within solver footprints',()=>{
  function check(mesh,width,length){
    assert.ok(mesh.data.every(Number.isFinite));
    assert.ok(mesh.index.every(i=>i>=0&&i<mesh.data.length/12&&i<65536));
    let top=0;
    for(let i=0;i<mesh.data.length;i+=12){
      const x=mesh.data[i]*1.886/width,z=mesh.data[i+2]*4.402/length;
      assert.ok(Math.abs(x)<=bodyWidth(z)+.00001&&Math.abs(z)<=2.20101);
      top=Math.max(top,mesh.data[i+1]);
    }
    return top;
  }
  check(coach(),CAR.width,CAR.length);
  for(const speed of [0,2]){
    const roofs={};
    for(const [type,{width,length}] of Object.entries(fleet)){
      roofs[type]=check(fixedCar({type,color:55,speed}),width,length);
    }
    assert.ok(roofs.coupe<roofs.sedan&&roofs.sedan<roofs.suv&&roofs.suv<roofs.van);
  }
});
test('camera switches do not move the car or invalidate collision, eye inside the cabin',()=>{
  for(const [i] of ROUTES.entries()){
    const g=new Drive(i),cam=new Camera();
    if(needsHorn(i))g.honk();
    for(const [drive,steer,ms,horn] of sequence(i)){
      if(horn)g.honk();
      g.update(ms/1000,{drive,steer});
      const state=JSON.stringify([g.car,g.near,g.hold,g.seconds,g.damage]);
      for(const [w,h] of [[320,568],[390,844],[844,390],[1440,900]]){
        for(const mode of [0,1,2,0]){
          cam.mode=mode;cam.initial=true;cam.frame(g,w,h,.016);
          assert.ok(cam.matrix.every(Number.isFinite));
          if(mode===1){
            const [x,z]=at(g.car,-.335*CAR.sx,.095*CAR.sz);
            assert.deepEqual(cam.eye,[x,CAR.eye,z]);
          }else{
            const [x,y,d]=cam.project(g.car.x,g.car.z);
            assert.ok(x>=0&&x<w&&y>=0&&y<h&&d>0);
          }
        }
      }
      assert.equal(JSON.stringify([g.car,g.near,g.hold,g.seconds,g.damage]),state);
    }
  }
});
test('sound dispatch for repeated contact, reverse ping, master mute and pause',()=>{
  const sound=new Sound(false),tones=[],levels=[];
  const gain={setTargetAtTime(){},setValueAtTime(v){levels.push(v)},cancelScheduledValues(){},exponentialRampToValueAtTime(){}};
  const node=()=>({gain,Q:{},frequency:gain,connect(){},start(){},stop(){}});
  sound.ctx={currentTime:1,createBufferSource:node,createGain:node,createBiquadFilter:node,
    suspend:async()=>{},resume:async()=>{}};
  sound.motor=[];sound.rolling=gain;sound.spray=gain;sound.master={gain};
  sound.tone=hz=>tones.push(hz);
  const impacts=[];sound.crush=heavy=>impacts.push(heavy);
  const g=new Drive(4);g.update(.15,{drive:-1,steer:0});sound.sync(g);
  sound.ctx.currentTime+=1;sound.sync(g);assert.ok(tones.includes(794*1.354));
  g.update(3,{drive:-1,steer:0});sound.sync(g);sound.sync(g);assert.deepEqual(impacts,[true]);
  sound.reset();g.reset();g.update(2.19,{drive:-1,steer:0});g.update(.7);
  g.update(.72,{drive:-1,steer:0});sound.sync(g);assert.deepEqual(impacts,[true,false]);
  sound.setMute(true);assert.equal(levels.at(-1),0);
  sound.setMute(false);sound.suspend(true);assert.equal(levels.at(-1),0);
  sound.suspend(false);assert.ok(levels.at(-1)>0);
});

test('paint clearance uses the driver’s left, right, front and rear for both headings',()=>{
  assert.deepEqual(ROUTES.slice(0,3).map(r=>+(r.bay.half*2*METRES).toFixed(2)),[2.36,2.33,2.36]);
  for(const [i,{bay:b}] of ROUTES.entries()){
    if(i>=2)assert.ok(b.half*METRES>=1.095-1e-9&&b.half*METRES<=(i<10?1.18:1.145)+1e-9);
    const slack=b.half-CAR.half-LINE_WIDTH/2;
    const depth=b.halfL-CAR.halfL-LINE_WIDTH/2;
    for(const s of [1,-1]){
      const a=b.a+(s<0?Math.PI:0);
      for(const [edge,x,z] of [['left',-slack-.032,0],['right',slack+.032,0],['front',0,-depth-.032],['rear',0,depth+.032]]){
        const [px,pz]=at(b,x*s,z*s);
        const fit=inspect({x:px,z:pz,a},0,b);
        assert.equal(fit.inside,false);
        assert.ok(Math.abs(fit[edge]+.032)<1e-6,edge+' in '+(i+1));
      }
    }
  }
});

test('rounded bumper clears the paint, turned tyre can still cross it',()=>{
  const b={...ROUTES[2].bay,half:1.2/METRES};
  const fit=inspect({...b,x:.035,a:3*RAD},0,b);
  assert.ok(fit.inside&&fit.right>.02);
  const q={...b,x:.10};
  assert.ok(inspect(q,0,b).inside);
  assert.ok(inspect(q,CAR.maxSteer,b).right<0);
});

test('tail lamps curve back around both shoulders, traffic has working stop and reverse lamps',()=>{
  const {data}=coach();
  const lights=[];
  for(let i=0;i<data.length;i+=12)if(data[i+9]===M.STOP)lights.push(data.slice(i,i+3));
  const bar=lights.filter(([x,y])=>y<.9);
  const center=bar.find(([x])=>Math.abs(x)<.001);
  assert.ok(lights.some(([x,y])=>y>.95&&Math.abs(x)<.2));
  for(const s of [-1,1])assert.ok(bar.some(([x,y,z])=>s*x>.77*CAR.sx&&z<center[2]-.11*CAR.sz&&y>center[1]));
  for(const type in fleet){
    const car=fixedCar({type,color:0x222222,speed:1});
    const materials=new Set();
    for(let i=9;i<car.data.length;i+=12)materials.add(car.data[i]);
    assert.ok(materials.has(M.STOP)&&materials.has(M.REV)&&!materials.has(M.BODY),type);
  }
});
