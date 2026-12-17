// Each combustion engine has its own cylinder balance, exhaust resonance,
// intake and pulse tail. Reuse one transient per voice, with tiny variations
// in firing time, speed and level instead of synthesising every stroke anew.
const engines={
  sport:[[1,.83,.76,.91,.8,1,.9,.72],83,324,.05,.35],
  cross:[[1,.96,.76,.93],114,355,.037,.22],
  trike:[[1,.86],155,571,.033,.16],
  boxtruck:[[1,.81,.95,.72],85,460,.048,.43],
  bus:[[1,.82,.98,.72,.85,.79],52,339,.062,.32],
  tractor:[[1,.86,.94,.8,.78,.92],59,384,.059,.49],
  sedan: [[1,.92,1,.84],103,298,.041,.18],
  taxi:  [[1,.69,.94,.81],116,426,.032,.31],
  wagon: [[1,.84,.73,1,.87],118,345,.033,.17],
  coupe: [[1,.74,.91,.96,.73,.92],148,411,.027,.24],
  trail: [[1,.93,.71,1,.86,.61,1,.65],88,248,.048,.28],
  pickup:[[1,.72,.91,.82],81,648,.037,.46],
  van:   [[1,.82,.87,.68],107,872,.026,.58],
  rally: [[1,.79,.97,.82],129,323,.036,.21]
};
// Low-speed acoustic warning, rotor, gear mesh, air, speed sensitivity.
// These are independent frequencies, not transposed petrol engine loops.
const electric={
  pocket:[177,351,860,.55,.76],
  modely:[119,247,648,.41,1.24],
  pseven:[131,269,847,.32,1.31],
  dolphin:[154,306,951,.67,.88],
  gt:  [102,213,738,.47,1.16],
  mini:[164,336,912,.64,.81],
  suv: [94,186,587,.75,.99],
  mpv: [83,138,471,.86,.89]
};
const rate=24000,tau=2*Math.PI;
const sine=Float32Array.from({length:8192},(_,i)=>Math.sin(tau*i/8192));
const wave=phase=>sine[(phase*8192)&8191];
export function motorData(spec){
  const out=new Float32Array(2*rate),ev=electric[spec.id];
  let seed=spec.idle,low=0,mid=0,peak=0;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223|0)/2147483648);
  if(!ev){
    const [orders,bass,bright,decay,hiss]=engines[spec.id];
    const count=orders.length*Math.round(2*spec.idle/orders.length),dt=2/count;
    const pulse=new Float32Array(Math.ceil(rate*decay*5));
    for(let i=0;i<pulse.length;i++){
      const t=i/rate,valve=wave(bass*t+.17*(1-Math.exp(-t*170)));
      const ring=wave(bright*t+.086*valve);
      const bang=valve+.18*wave(bass*2.07*t)+(.52*ring+noise()*hiss)*Math.exp(-t*109);
      pulse[i]=bang*(1-Math.exp(-t*1840))*Math.exp(-t/decay);
    }
    for(let j=0;j<count;j++){
      const k=j%orders.length,level=orders[k]*(1+.07*noise());
      const delay=spec.drive==='v8'?[0,-.26,.08,.19][k%4]:0;
      const fire=Math.round(rate*dt*(j+.016*noise()+delay))+out.length;
      const pace=1+.028*noise();
      for(let i=0,f=0;f<pulse.length-1;i++,f+=pace){
        const a=f|0;
        out[(fire+i)%out.length]+=level*(pulse[a]+(pulse[a+1]-pulse[a])*(f-a));
      }
    }
  }
  for(let i=0;i<out.length;i++){
    const t=i/rate;
    low+=(noise()-low)*.044;mid+=(noise()-mid)*.173;
    if(ev){
      const [body,rotor,mesh,air]=ev;
      const field=wave(rotor*t+.018*wave(t*3));
      const shaft=.42*wave(body*t)+.17*wave(2*body*t+.07*field);
      const gearbox=.086*wave(mesh*t+.063*field)+.037*wave((mesh+rotor)*t);
      const breath=(low+.19*mid)*air;
      out[i]=(shaft+.24*field+gearbox)*(.91+.05*wave(t*2)+.04*wave(t*3.5))+breath;
    }else{
      const a=t*spec.idle;
      out[i]+=.12*wave(a)+.093*wave(2*a)+.095*wave(3*a)+.34*low+.13*mid+
        (spec.drive==='turbo'?.057*wave(a*18+.04*wave(t*2)):0);
    }
    peak=Math.max(peak,Math.abs(out[i]));
  }
  // Periodic motor orders meet at the loop seam. Blend the noise tail.
  for(let i=0;i<96;i++)out[i]=out[i]*(i/96)+out[out.length-1]*(1-i/96);
  for(let i=0;i<out.length;i++)out[i]/=peak;
  return out;
}
export function motorRate(spec,v,load){
  const ev=electric[spec.id];
  const pace=v<1?v:1+Math.log1p(v-1)*.62;
  return ev ? .66+pace*ev[4]+load*.09 : 1+pace*.89+load*.52;
}
export function motorLevel(spec,v,load){
  if(electric[spec.id])return Math.min(1,v*4.6)*(.049+.052*Math.min(v,1.6)+.054*load);
  return .096+.086*Math.min(v,1.58)+load*.052;
}
export function radarNotes(spec,warn){
  const hz=spec.radar*(warn>.11?1.354:1);
  if(spec.pulse===1)return [[hz,hz*1.17,.082,.093,0],[hz*1.17,hz*1.17,.081,.078,.074]];
  if(spec.pulse===2)return [[hz,hz*.97,.194,.098,0],[hz*1.5,hz*1.45,.144,.037,0]];
  return [[hz,hz,.16,warn>.11?.104:.077,0],[hz*2,hz*2,.11,.026,0]];
}
