// People keep their authored first crossing. After that they head towards
// a nearby entrance, a service island or another end of the same aisle.
const {abs,hypot,cos,sin,sign,min,max}=Math;
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);

function destination(g,o){
  const random=g.random,side=sign(o.toX)||sign(o.x)||1;
  if(g.route.through&&abs(o.x)>6.5&&!o.verge){
    // Walk along the near kerb instead of repeatedly re-entering a through lane.
    const x=side*(abs(o.x)>8.45?7.89+random()*.45:9.03+random()*.61);
    return {x,z:o.z< -4?-6.85-random()*.28:-1.09-random()*.6};
  }
  if(o.verge)return {x:side*(abs(o.x)>8.5?7.49+random()*.44:9.3+random()*.63),z:o.sz-random()*.39};
  if(o.crossing){
    const sign=o.x>0?1:-1;
    return {x:sign*(abs(o.x)>7.2?4.9:8.2),z:o.sz+(random()-.5)*2.4};
  }
  if(g.route.uturn){
    // Continue across the head of the dead end, or between cars on the
    // same side of the entrance. Keep the turning circle clear afterwards.
    if(o.sx*o.toX<0)return {x:side*(abs(o.x)<7?8.9+random():5.1+random()),z:-.75-random()*.18};
    return {x:side*(3.84+random()*.42),z:o.z< -9?-6.94-random()*.85:-11.95+random()*.78};
  }
  if(abs(o.x)<5.75)return {x:side*(8.34+random()*.93),z:min(-1.05,o.z)-.35+random()*.7};
  const places=g.route.fixtures.filter(p=>p.feature&&p.x*side>6.15)
    .map(p=>({x:p.x,z:p.z-sign(p.z)*(p.length/2+.82)}))
    .filter(p=>distance(p,o)>3.45);
  if(places.length&&random()<.52)return places[Math.floor(random()*places.length)];
  const x=side*(abs(o.x)>8.25?7.24+random()*.81:8.56+random()*.98);
  return {x,z:o.z< -3.62?-1.04-random()*1.65:-6.32+random()*1.55};
}

// Clip a line segment against oriented obstacles expanded for the walker's
// shoulders. If already inside a comfort margin, allow a step back out.
function clear(a,b,blocks){
  for(const p of blocks){
    const dx=a.x-p.x,dz=a.z-p.z;
    const x=dx*p.c+dz*p.s,z=dz*p.c-dx*p.s;
    const u=(b.x-a.x)*p.c+(b.z-a.z)*p.s,v=(b.z-a.z)*p.c-(b.x-a.x)*p.s;
    const w=p.hw+.398,l=p.hl+.398;
    if(abs(x)<w&&abs(z)<l){
      // Do not aim straight through a blocker to a goal beyond it.
      if(abs(x)-w>abs(z)-l?x*u<0:z*v<0)return false;
      continue;
    }
    if(abs(u)<1e-8&&abs(x)>=w||abs(v)<1e-8&&abs(z)>=l)continue;
    const x1=abs(u)<1e-8?-Infinity:(-w-x)/u,x2=abs(u)<1e-8?Infinity:(w-x)/u;
    const z1=abs(v)<1e-8?-Infinity:(-l-z)/v,z2=abs(v)<1e-8?Infinity:(l-z)/v;
    if(max(0,min(x1,x2),min(z1,z2))<=min(1,max(x1,x2),max(z1,z2)))return false;
  }
  return true;
}

// Only search when a trip starts or becomes blocked. The grid follows the
// person's position so the first edge never snaps them to a centre point.
function detour(g,o,goal,blocks){
  const pitch=.51,N=49,mid=(N-1)/2,origin=(N*N-1)/2;
  const prev=new Int16Array(N*N),queue=new Uint16Array(N*N);
  const point=k=>({x:o.x+(k%N-mid)*pitch,z:o.z+(Math.floor(k/N)-mid)*pitch});
  queue[0]=origin;prev.fill(-1);prev[origin]=origin;
  let head=0,tail=1,best=origin,cost=Infinity;
  while(head<tail){
    const k=queue[head++],a=point(k),d=distance(a,goal);
    if(d<cost&&distance(o,a)>.86){best=k;cost=d}
    if(d<.39)break;
    for(const n of [k+1,k-1,k+N,k-N]){
      if(n<0||n>=prev.length||prev[n]!==-1||abs(n%N-k%N)>1)continue;
      const b=point(n);
      if(abs(b.x)>(g.route.yard?11.04:10.19)||b.z<(g.route.lane?g.route.place.front+.5:-12.3)||b.z>5.3||!clear(a,b,blocks))continue;
      prev[n]=k;queue[tail++]=n;
    }
  }
  const path=[];
  while(best!==origin){
    const end=point(best);
    path.unshift(end);
    best=prev[best];
    while(best!==origin&&clear(point(prev[best]),end,blocks))best=prev[best];
  }
  return path;
}

export function planWalk(g,o,blocked){
  o.exploring=true;o.bypassing=false;
  const blocks=obstacles(g,o);
  const goal=blocked&&distance(o,o.goal)>1.1?o.goal:destination(g,o);
  // Avoid a detour back across the active manoeuvre just to get around a
  // briefly blocked footpath. The next leg can use the cleared space again.
  if(o.x*goal.x>0){
    const keep=min(abs(o.x)-.54,abs(goal.x)-.54,g.route.uturn?3.02:g.route.through?7.28:6.83);
    if(keep>.3)blocks.push({x:0,z:-4,hw:keep,hl:11,c:1,s:0});
  }
  o.goal=goal;
  o.waypoints=clear(o,goal,blocks)?[goal]:detour(g,o,goal,blocks);
  o.blockedFor=0;
  o.speed=o.stride*(.83+g.random()*.38);
  // A short glance at a destination, never a permanent stop at the end.
  o.pause=o.waypoints.length?(blocked?0:g.random()*.32):.55;
}

// Plan against the real cab and trailer at the time of the decision. Leave
// slightly more space at the end moving towards the pedestrian.
function vehicleBox(q,speed){
  const s=sin(q.a),c=cos(q.a),advance=speed*.3;
  return {x:q.x+s*advance,z:q.z-c*advance,c,s,hw:q.spec.half+.055,hl:q.spec.halfL+.065+abs(advance)};
}
function obstacles(g,o){
  const blocks=g.obstacles.filter(p=>p!==o.b);
  blocks.push(vehicleBox(g.car,g.speed));
  if(g.car.trailer)blocks.push(vehicleBox(g.car.trailer,g.speed));
  return blocks;
}

// Try both ends before running a local search. Test every connecting
// segment against people, columns, parked vehicles and the other body.
function around(o,goal,blocks,bodies){
  let best=null,cost=Infinity;
  for(const p of bodies)for(const d of [-1,1]){
    const edge=s=>({x:p.x+s*p.c*(p.hw+.52)-d*p.s*(p.hl+.54),z:p.z+s*p.s*(p.hw+.52)+d*p.c*(p.hl+.54)});
    const a=edge(-1),b=edge(1);
    for(const steps of [[a],[b],[a,b],[b,a]]){
      let prev=o,price=0;
      for(const v of [...steps,goal]){
        if(!clear(prev,v,blocks)){price=Infinity;break}
        price+=distance(prev,v);prev=v;
      }
      if(price<cost){best=[...steps,goal];cost=price}
    }
  }
  return best;
}

// Changes of direction cost time. A nearby moving car does not cause
// an instant dodge, and moving into a pedestrian can still cause a hit.
export function watchRoad(g,o,dt){
  o.scan-=dt;
  if(o.scan>0||!o.waypoints.length)return;
  const step=.103;
  o.scan=step;
  const aim=o.waypoints[0],len=distance(o,aim),ratio=min(1,(.87+o.speed*.94)/max(.001,len));
  const probe={x:o.x+(aim.x-o.x)*ratio,z:o.z+(aim.z-o.z)*ratio};
  const bodies=[vehicleBox(g.car,g.speed)];
  if(g.car.trailer)bodies.push(vehicleBox(g.car.trailer,g.speed));
  const blocked=o.blockedFor>.32;
  if(!blocked&&clear(o,probe,bodies)){
    o.risk=0;
    if(o.bypassing&&o.waypoints.length>1&&clear(o,o.goal,obstacles(g,o))){
      o.waypoints=[o.goal];o.bypassing=false;
    }
    return;
  }
  o.risk+=step;
  if(o.risk<o.lag&&o.blockedFor<o.lag)return;
  if(o.roam||o.exploring){planWalk(g,o,true);o.risk=0;return}
  const blocks=obstacles(g,o),goal=o.goal;
  const path=clear(o,goal,blocks)?[goal]:around(o,goal,blocks,bodies)||detour(g,o,goal,blocks);
  if(path.length){
    const end=path.at(-1);
    if(end!==goal&&clear(end,goal,blocks))path.push(goal);
    o.waypoints=path;o.bypassing=true;
  }
  o.risk=0;o.blockedFor=0;o.scan=.23;
}
