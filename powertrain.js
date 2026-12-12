// Low-speed sound design. Combustion engines use an uneven firing cycle,
// overlapping decaying exhaust pulses and filtered intake noise. Electric
// motors have speed-dependent inverter and reduction gear orders instead.
const engines={
  four:  [[1,.92,1,.84],103,298,.041,.18],
  five:  [[1,.84,.73,1,.87],118,345,.033,.17],
  flat6: [[1,.74,.91,.96,.73,.92],148,411,.027,.24],
  v8:    [[1,.93,.71,1,.86,.61,1,.65],88,248,.048,.28],
  diesel:[[1,.72,.91,.82],81,648,.037,.46],
  turbo: [[1,.79,.97,.82],129,323,.036,.21]
};
const tau=2*Math.PI;
// A two-second loop with an integral number of full firing cycles. Generate
// once per model, independent of the visual framerate and AudioContext rate.
export function motorData(spec){
  const rate=24000,out=new Float32Array(2*rate),ev=spec.drive==='ev';
  let seed=spec.idle,low=0,mid=0,peak=0;
  const [orders,bass,bright,decay,hiss]=engines[spec.drive]||[[]];
  const count=ev?0:orders.length*Math.round(2*spec.idle/orders.length);
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223|0)/2147483648);
  if(!ev)for(let j=0;j<count;j++){
    const k=j%orders.length,level=orders[k]*(1+.07*noise());
    const dt=2/count,fire=Math.round(rate*dt*(j+.016*noise()+(spec.drive==='v8'?[0,-.26,.08,.19][k%4]:0)))+out.length;
    const b=bass*(1+.029*noise());
    for(let l=0;l<rate*.21;l++){
      const t=l/rate;
      const valve=Math.sin(tau*(b*t+.17*(1-Math.exp(-t*170))));
      const ring=Math.sin(tau*bright*t+.54*valve);
      const bang=.98*valve+.18*Math.sin(tau*b*2.07*t)+(.52*ring+noise()*hiss)*Math.exp(-t*109);
      out[(fire+l)%out.length]+=level*bang*(1-Math.exp(-t*1840))*Math.exp(-t/decay);
    }
  }
  for(let i=0;i<out.length;i++){
    const t=tau*i/rate,wave=t*spec.idle;
    low+=(noise()-low)*.044;mid+=(noise()-mid)*.173;
    const gear=Math.sin(wave*3+.19*Math.sin(wave)+.34*Math.sin(t*3));
    const whirr=.45*Math.sin(wave*6)+.22*Math.sin(wave*8+.23*Math.sin(t*11));
    const hum=.72*Math.sin(wave)+.49*Math.sin(wave*2+.37*Math.sin(t*2));
    out[i]+=ev?(.5*hum+.22*gear+.11*whirr)*(.94+.06*Math.sin(t*4))+low*.72+mid*.17:
      .135*hum+.12*gear+.34*low+.13*mid+(spec.drive==='turbo'?.061*Math.sin(wave*18):0);
    peak=Math.max(peak,Math.abs(out[i]));
  }
  // Splice only the stochastic layer at the seam.
  for(let i=0;i<out.length;i++){
    if(i<96)out[i]=out[i]*(i/96)+out[out.length-1]*(1-i/96);
    out[i]/=peak;
  }
  return out;
}
export function radarNotes(spec,warn){
  const hz=spec.radar*(warn>.11?1.354:1);
  if(spec.pulse===1)return [[hz,hz*1.17,.082,.093,0],[hz*1.17,hz*1.17,.081,.078,.074]];
  if(spec.pulse===2)return [[hz,hz*.97,.194,.098,0],[hz*1.5,hz*1.45,.144,.037,0]];
  return [[hz,hz,.16,warn>.11?.104:.077,0],[hz*2,hz*2,.11,.026,0]];
}
export function motorRate(spec,v,load){
  return spec.drive==='ev'?.74+v*1.29+load*.19:1+v*.89+load*.52;
}
