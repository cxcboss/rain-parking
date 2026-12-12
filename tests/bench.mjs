// Headless JS costs only. No browser, raster timing or GPU FPS measurements.
import {performance} from 'node:perf_hooks';
import {Drive,arc,centre} from '../lot.js';
import {Camera} from '../camera.js';
import {fixedCar,coach} from '../mesh.js';
import {compact} from '../stream.js';
import {ROUTES,fleet} from '../levels.js';
import {sequence,needsHorn} from './routes.mjs';
const vals=[];
let count=0;
for(let j=0;j<6;j++)for(const [i] of ROUTES.entries()){
  const g=new Drive(i),cam=new Camera();
  if(needsHorn(i))g.honk();
  for(const [drive,steer,ms,horn] of sequence(i)){
    if(horn)g.honk();
    for(let left=ms;left>1e-6&&!g.ended;left-=1000/60){
      const dt=Math.min(1/60,left/1000);
      const start=performance.now();
      g.update(dt,{drive,steer});cam.frame(g,390,844,dt);
      // Upper bound on probes used by a curved parking guide, ignoring cache.
      const dir=g.gear||g.route.dir;
      for(let k=0;k<18;k++){
        const t=(.149+k*.242)*dir;
        const q=centre(arc(g.pose,t,g.steer));
        if(g.clear(q,g.steer).d<.19)break;
      }
      if(j)vals.push(performance.now()-start);
      count++;
    }
  }
}
vals.sort((a,b)=>a-b);
console.log('Node',process.version,process.platform,process.arch);
console.log('Physics + chase projection + guide collision probes (ms per simulated frame)');
console.log({samples:vals.length,warmup:count-vals.length,median:vals[Math.floor(vals.length*.5)],p95:vals[Math.floor(vals.length*.95)],p99:vals[Math.floor(vals.length*.99)]});
const triangles=m=>m.index.length/3;
console.log('Mesh triangle counts (full, compact)');
console.log('player body',triangles(coach()),triangles(compact(1,0,true)));
for(const type in fleet){
  const vehicle={type,color:1};
  console.log(type,triangles(fixedCar(vehicle)),triangles(fixedCar(vehicle,compact(1,Number(type==='van'||type==='suv')))));
}
