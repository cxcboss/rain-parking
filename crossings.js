// Width, length and cruising speed in scene units. All use an oriented
// footprint including handlebars, footrests or the cargo bed.
const profiles={
  foot:[.46,.46,1.28],runner:[.48,.5,2.72],chair:[.74,1.04,.97],
  scooter:[.74,1.74,3.45],cargo:[1.01,2.24,2.15]
};
export function crossing([role,x,z,toX,toZ],delay){
  const [width,length,speed]=profiles[role];
  return {role,x,z,toX,toZ,a:Math.atan2(toX-x,z-toZ),width,length,speed,delay};
}
// Two people on crossing or opposing paths must not meet nose to nose.
// A later departure waits at its clear starting position until the earlier
// participant passes the intersection, even if the driver delays them.
export function rightOfWay(actors){
  const lanes=[];
  for(const o of actors){
    if(!o.role||o.patrol)continue;
    const dx=o.toX-o.x,dz=o.toZ-o.z,length=Math.hypot(dx,dz);
    const w=o.width/2+.19,l=length/2+o.length/2;
    const x=o.x+dx/2,z=o.z+dz/2,c=Math.cos(o.a),s=Math.sin(o.a);
    o.blockers=[];
    for(const p of lanes){
      const u=p.x-x,v=p.z-z,dot=Math.abs(c*p.c+s*p.s),cross=Math.abs(c*p.s-s*p.c);
      if(Math.abs(c*u+s*v)<=w+p.w*dot+p.l*cross&&Math.abs(c*v-s*u)<=l+p.l*dot+p.w*cross&&
         Math.abs(p.c*u+p.s*v)<=p.w+w*dot+l*cross&&Math.abs(p.c*v-p.s*u)<=p.l+l*dot+w*cross)
        o.blockers.push(p.o);
    }
    lanes.push({o,w,l,x,z,c,s});
  }
}

// Extra footpaths between the existing pillars and parked cars.
const paths={
  1:[['runner',2.53,-2.65,9.77,1.34]],
  2:[['chair',10.47,-2.38,3.93,-2.22]],
  3:[['scooter',5.9,-10.12,6.75,-1.66]],
  4:[['foot',0.07,-6.2,8.28,-4.71]],
  5:[['cargo',-8.59,2.64,-7.64,-1.38]],
  7:[['foot',-2.17,-2.91,-9.26,1.51]],
  8:[['runner',9.83,-6.81,2.34,-2.57]],
  10:[['scooter',-7.78,-1.11,-9.92,4.52]],
  11:[['foot',4.39,-4.53,1.93,-11.23],['runner',-3.52,-5.78,-4.63,-12.29]],
  12:[['cargo',-4.55,-9.71,-5.14,-1.25],['runner',3.03,-1.7,7.13,-8.34]],
  13:[['runner',-10.47,4.22,-5.61,-0.56],['runner',-4.85,-6.51,-4.79,-12.07]],
  14:[['foot',0.62,-6.29,8,-6.37],['runner',-3.58,-0.6,-8.17,4.07]],
  15:[['runner',4.5,-0.91,0.31,-7.93],['runner',-10.48,-7.92,-3.53,-2.84]],
  16:[['chair',-2.98,-11.23,-2.6,-5.89],['runner',-4.48,-11.63,-4.54,-6.25]],
  18:[['foot',-1.93,-5.65,-4.21,2.41],['runner',9.9,-1.66,3.53,1.88]],
  19:[['runner',5.04,-4.85,0.81,-12.03]],
  20:[['runner',5.56,-6.46,-2.09,-6.24],['runner',-1.84,-7.57,-9.35,-8.61]],
  21:[['foot',-10.76,-2.24,-3.08,-2.14],['runner',9.62,-9.09,3.52,-7.07]],
  23:[['chair',-7.13,-6.48,-10.31,1.45],['runner',1.43,-4.44,9.47,-1.85]],
  25:[['foot',-10.12,-6.38,-2.31,-6.15],['runner',-9.54,-0.17,-3.4,-0.24]],
  26:[['cargo',-2.99,-10.96,-3.35,-6.35],['runner',-4.53,-4.39,-4.52,-6.97]],
  27:[['runner',2.94,-2.71,3.18,4.35],['runner',-5.81,-0.9,-7.71,4.89]],
  30:[['chair',3.8,-1.21,7.97,0.14],['runner',-8.2,-4.96,-1.86,-5.72]],
  31:[['scooter',-6.9,-7.15,0.71,-7.32],['runner',5.96,-5.39,9.96,-11.83],['foot',-2.11,-1.77,-9.91,-1.05]],
  34:[['runner',-2.43,-0.41,-9.9,-0.18],['runner',-7.01,-2.37,-1.97,-2.21],['foot',3.39,-0.67,9.17,-0.44]],
  35:[['foot',-7.55,-8.06,-9.3,-1.04],['runner',3.65,-0.51,9.4,-1],['foot',8.95,-2.09,4.57,-1.49]],
  36:[['runner',2.33,-7.24,8.46,-6.77],['runner',-3.99,-5.5,-4.57,-11.13],['foot',-4.42,3.3,-4.13,-0.79]],
  37:[['chair',9.91,-6.18,2.9,-6.07],['runner',-2.43,-5.12,-9.15,-5.44],['foot',-2.74,-0.66,-9.95,-0.47]],
  40:[['cargo',-2.53,-5.51,-9.45,-5.56],['runner',-1.06,-8.53,6.74,-7.89],['foot',-5.23,-0.89,-10.01,0.27]],
  43:[['runner',4.17,-1.55,10.73,0.72],['runner',-6.37,-8.11,2.16,-8.32],['foot',-7.1,-2.32,-7.36,3.35]],
  44:[['chair',0.54,-5.59,8.1,-7.52],['runner',8.44,-6.36,0.75,-4.34],['foot',8,-3.59,2.24,0.01]],
  46:[['foot',-2.63,-6.77,-9.66,-6.66],['runner',-9.2,-0.5,-4.05,0.29],['foot',10.55,-0.75,4.56,0.47]],
  48:[['runner',-9.27,-1.99,-1.2,-2.77],['runner',-1.89,-1.4,-10.26,0.03],['foot',5.46,-8.19,10.34,-1.12]],
  51:[['chair',1.84,-10.66,-5.29,-6.08],['runner',2.76,-0.91,10.41,0.38],['foot',2.99,-5.88,10.76,-5.64]],
  54:[['cargo',7.24,-8.78,3.8,-0.95],['runner',2.62,-7.61,2.3,-1.72],['foot',-6.94,-7.39,-1.44,-6.49]],
  55:[['runner',1.97,-10.72,3.93,-4.92],['runner',-3.99,-10.64,-4.48,-5.2],['foot',8.5,-0.27,8.5,5.11]],
  56:[['foot',-1.11,-5.39,-9.62,-6],['runner',5.1,-5.74,-1.35,-11.08],['foot',4.16,-7.79,9.16,-5.85]],
  58:[['chair',3.42,-1.26,10.25,-0.33],['runner',-10.69,-1.49,-2.55,-1.46],['foot',3.15,-2.48,10.88,-1.19]],
  60:[['foot',-3.7,-5.7,-1.88,-12.21]],
  61:[['cargo',-7.12,-8.22,-3.55,-3.03],['runner',-2.73,-0.76,-7.86,-4.35],['foot',-1.96,-2.25,-2.68,-8.24]],
  64:[['runner',-1.69,-8.56,5.88,-7.3],['runner',-8.45,-2.77,-0.24,-2.32],['foot',8.83,-2.5,8.07,3.28]],
  65:[['chair',-4.47,-0.79,-10.62,-0.15],['runner',8.01,-7.89,9.41,-2.52],['foot',-7.32,-5.87,-7.47,-12.05]],
  66:[['scooter',-4.16,-11.56,-3.49,-6.56],['runner',-6.45,0.29,-10.7,-2.09],['foot',5.92,-3.95,10.23,-4.03]],
  67:[['foot',-1.19,-8.8,6.98,-7.94],['runner',-7.22,3.65,-9.63,-2.47],['foot',8.23,4.66,5.63,-2.81]],
  70:[['foot',2.21,-1.04,10.63,0.33],['runner',1.33,-11.99,-4.37,-6.59],['foot',1.59,-2.18,6.84,-1.97]],
  71:[['runner',-3.6,-1.7,-9.95,-7.29],['runner',-5.67,-7.39,-2.29,-1.29],['foot',9.74,-1.18,2.96,-1.2]],
  72:[['chair',3.44,-6.48,2.36,-10.87],['runner',1.83,-7.18,1.08,-11.15],['foot',7.44,-0.64,2.76,0.4]],
  75:[['cargo',-4.66,-6.17,0.72,-9.97],['runner',2.24,-6.03,9.11,-5.82],['foot',10.89,0.4,5.21,-0.8]],
  77:[['foot',7.33,-7.96,6.97,-0.96],['runner',-10.83,-7.89,-2.95,-7.33],['foot',-9.09,-5.89,-3.57,-5.58]],
  78:[['runner',1.67,-2.01,4.77,1.57],['runner',5.64,-6.56,-0.84,-8.87],['foot',-1.58,-11.72,-2.01,-6.56]],
  79:[['chair',-5.76,-5.48,1.39,-10.29],['runner',9.71,-5.14,1.36,-6.19],['foot',8.4,0.18,3.89,-0.8]],
  80:[['scooter',9.38,-0.94,6.79,-0.51],['runner',-5.33,-6.97,-10.89,-6.68],['foot',-6.17,-4.04,-10.69,-3.79]]
};
export function localTraffic(routes){
  for(const [i,r] of routes.entries()){
    if(r.street){
      // One fast jogger on each sidewalk. Keep the original separation
      // in the platoons, and mix speeds without changing traffic timing.
      const people=r.actors.filter(o=>o.footway);
      for(const j of [1,4]){
        people[j].runs=true;people[j].speed=2.65;
      }
      continue;
    }
    for(const [j,lane] of (paths[i+1]||[]).entries())r.actors.push(crossing(lane,.2+j*1.46));
  }
}
