// One master bus: toggling mute also silences playing and scheduled tails.
// The horn, scrape and impact use local field recordings. The motor and
// distance warning share the same Web Audio master bus.
import {vehicle} from './vehicles.js';
import {motorData,motorRate,radarNotes} from './powertrain.js';
import {clip,rnd,abs,min,max} from './lot.js';
const recordings=['horn','scrape','crash'];
const loopIn=.205,loopOut=.853;
// Match the waveform on either side of the loop, retaining the onset for taps.
function joinHorn(buffer){
  if(!buffer||buffer.duration<=loopOut)return buffer;
  const a=Math.round(buffer.sampleRate*loopIn),b=Math.round(buffer.sampleRate*loopOut);
  const fade=Math.floor(buffer.sampleRate*.037);
  for(let i=0;i<buffer.numberOfChannels;i++){
    const pcm=buffer.getChannelData(i);
    for(let k=0;k<fade;k++){
      const f=.5-.5*Math.cos(Math.PI*k/fade);
      pcm[b-fade+k]=pcm[b-fade+k]*(1-f)+pcm[a-fade+k]*f;
    }
  }
  return buffer;
}
const sources=typeof fetch==='function'?recordings.map(name=>
  fetch(new URL(name+'.mp3',import.meta.url).href).then(r=>r.arrayBuffer()).catch(()=>null)):[];
export class Sound{
  constructor(muted){this.muted=muted;this.live=true;this.rand=rnd(18661);this.reset()}
  reset(){this.speed=0;this.stopEngines();this.releaseHorn(true);this.strikes=0;this.next=0;this.beepCount=0;this.last=0;this.state='ready';this.lastGear=0;this.aligned=false}
  setMute(m){if(m)this.releaseHorn(true);this.muted=m;this.level()}
  activate(preview=false){
    if(this.muted&&!preview)return;
    if(!this.ctx){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try{this.setup(new Context({latencyHint:'interactive'}))}catch{this.ctx=null;return}
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
    this.level();
  }
  level(){
    if(!this.ctx)return;
    const k=this.master.gain;
    k.cancelScheduledValues(this.ctx.currentTime);
    k.setValueAtTime(this.muted||!this.live?0:.80,this.ctx.currentTime);
  }
  suspend(freeze){
    if(freeze)this.releaseHorn(true);
    this.live=!freeze;this.level();
    if(!this.ctx)return;
    if(freeze)this.ctx.suspend().catch(()=>{});else if(!this.muted)this.ctx.resume().catch(()=>{});
  }
  setup(c){
    this.ctx=c;this.samples={};this.motors=new Map();this.horns=new Map();this.voices=new Map();
    sources.forEach((promise,i)=>{
      this.samples[recordings[i]]=promise.then(b=>b&&c.decodeAudioData(b.slice(0)))
        .then(buffer=>recordings[i]==='horn'?joinHorn(buffer):buffer).catch(()=>null);
    });
    const bus=this.master=c.createGain();bus.gain.value=.80;bus.connect(c.destination);
    this.engines=c.createGain();this.engines.connect(bus);
    const b=this.noise=c.createBuffer(2,Math.floor(c.sampleRate*2.63),c.sampleRate);
    for(let k=0;k<2;k++){
      const ch=b.getChannelData(k);
      for(let i=0;i<ch.length;i++)ch[i]=this.rand()*2-1;
    }
    const bed=(type,hz,q,amp,offset)=>{
      const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
      src.buffer=b;src.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=amp;
      src.connect(f);f.connect(g);g.connect(this.engines);src.start(0,offset);
      return g.gain;
    };
    bed('lowpass',420,.56,.014,0);
    this.spray=bed('bandpass',812,.58,0,.62);
    this.rolling=bed('lowpass',253,.2,0,1.51);
  }
  motor(spec,dest){
    const c=this.ctx;
    if(!this.motors.has(spec.id)){
      const pcm=motorData(spec),buffer=c.createBuffer(1,pcm.length,24000);
      buffer.getChannelData(0).set(pcm);this.motors.set(spec.id,buffer);
    }
    const src=c.createBufferSource(),amp=c.createGain(),pan=c.createStereoPanner?.();
    src.buffer=this.motors.get(spec.id);src.loop=true;amp.gain.value=0;
    src.connect(amp);
    if(pan){amp.connect(pan);pan.connect(dest)}else amp.connect(dest);
    src.start();
    return {src,level:amp.gain,pan:pan?.pan,rate:src.playbackRate};
  }
  stopEngines(){
    if(!this.voices)return;
    for(const voice of this.voices.values())voice.src.stop();
    this.voices.clear();
    for(const v of [this.spray,this.rolling])v.setTargetAtTime(0,this.ctx.currentTime,.03);
  }
  drive(g,t){
    if(!this.voices)return;
    if(g.ended){this.stopEngines();return}
    const {spec,car}=g;
    const run=(key,v,speed,load,volume,pan)=>{
      let voice=this.voices.get(key);
      if(!voice){voice=this.motor(v,this.engines);this.voices.set(key,voice)}
      voice.time=t;
      voice.level.setTargetAtTime(volume,t,.07);
      voice.rate.setTargetAtTime(motorRate(v,speed,load),t,.123);
      voice.pan?.setTargetAtTime(pan,t,.063);
    };
    const speed=clip(abs(g.speed)/spec.forward,0,1.45),load=g.brake?0:clip((abs(g.speed)-this.speed)*14);
    this.speed=abs(g.speed);
    const level=spec.drive==='ev'?.006+.096*speed:.096+.086*speed;
    run(g,spec,speed,load,level+load*.052,0);
    // Only the closest two vehicles are audible from the cabin.
    let first,second,d1=10,d2=10;
    for(const o of g.traffic)if(o.type&&o.walking){
      const d=Math.hypot(o.x-car.x,o.z-car.z);
      if(d<d1){second=first;d2=d1;first=o;d1=d}
      else if(d<d2){second=o;d2=d}
    }
    for(const o of [first,second])if(o){
      const x=o.x-car.x,z=o.z-car.z,dist=o===first?d1:d2;
      run(o,vehicle(o.type),min(1.44,abs(o.pace)/2.67),.13,.084*(1-dist/10)**2,
        clip((x*Math.cos(car.a)+z*Math.sin(car.a))*.29,-.94,.94));
    }
    for(const [key,voice] of this.voices){
      if(voice.time===t)continue;
      if(t-voice.time>.32){voice.src.stop();this.voices.delete(key)}
      else voice.level.setTargetAtTime(0,t,.061);
    }
    this.engines.gain.setTargetAtTime((this.pressed||g.flash)?.41:1,t,.084);
  }
  tone(hz,end,length,amp,delay=0,type='sine',dest=this.master){
    if(!this.ctx||dest===this.master&&(this.muted||!this.live))return;
    const c=this.ctx,t=c.currentTime+delay,osc=c.createOscillator(),g=c.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+length);
    g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(amp,t+min(.014,length*.21));g.gain.exponentialRampToValueAtTime(.00001,t+length);
    osc.connect(g);g.connect(dest);osc.start(t);osc.stop(t+length+.012);
  }
  // Keep the recorded attack for both long and short presses. Build a second
  // reed at each model's tuning, then crossfade the complete loop together.
  hornBuffer(raw,spec){
    if(!spec?.chord)return raw;
    if(this.horns.has(spec.id))return this.horns.get(spec.id);
    const out=this.ctx.createBuffer(1,raw.length,raw.sampleRate),a=raw.getChannelData(0),b=out.getChannelData(0);
    const start=Math.round(loopIn*raw.sampleRate),period=Math.round((loopOut-loopIn)*raw.sampleRate);
    for(let i=0;i<raw.length;i++){
      let x=Math.max(0,i-428)*spec.chord;
      if(x>start)x=start+(x-start)%period;
      const j=Math.floor(x);
      b[i]=a[i]*.81+.46*(a[j]+(a[j+1]-a[j])*(x-j));
    }
    this.horns.set(spec.id,joinHorn(out));return out;
  }
  async sample(name,volume,rate=1,delay=0,hold=null,spec=null){
    if(!this.ctx||!this.live||this.muted)return;
    const c=this.ctx,raw=await this.samples?.[name];
    const buffer=raw&&spec?this.hornBuffer(raw,spec):raw;
    if(!buffer||this.muted||!this.live||hold?.cancelled)return;
    const src=c.createBufferSource(),amp=c.createGain(),t=c.currentTime+delay;
    src.buffer=buffer;src.playbackRate.value=rate;
    amp.gain.value=volume;src.connect(amp);amp.connect(this.master);
    if(hold){
      src.loop=true;src.loopStart=loopIn;src.loopEnd=loopOut;
      Object.assign(hold,{src,gain:amp.gain,started:t});
    }
    src.start(t);
    if(hold?.released)this.fadeHorn(hold);
  }
  horn(other=false,spec=vehicle()){
    if(other){
      for(const delay of [0,.25]){
        const burst={released:true};
        this.sample('horn',.30,spec.horn*.97,delay,burst,spec);
      }
    }else if(!this.pressed){
      this.pressed={};this.sample('horn',.67,spec.horn,0,this.pressed,spec);
    }
  }
  fadeHorn(hold){
    const t=max(this.ctx.currentTime,hold.started+.165);
    hold.gain.setTargetAtTime(0,t,.027);hold.src.stop(t+.16);
  }
  releaseHorn(cancelled=false){
    const hold=this.pressed;if(!hold)return;
    this.pressed=null;hold.released=true;hold.cancelled=cancelled;
    if(hold.src)this.fadeHorn(hold);
  }
  crush(heavy){
    const variation=.96+this.rand()*.08;
    this.sample(heavy?'crash':'scrape',heavy?1.1:2.42,variation);
  }
  endDemo(){
    const d=this.preview;
    if(!d)return;
    this.preview=null;d.bus.gain.setTargetAtTime(0,this.ctx.currentTime,.012);
    d.src.stop(this.ctx.currentTime+.06);
  }
  async demo(id){
    this.endDemo();this.activate(true);
    const c=this.ctx,spec=vehicle(id);
    if(!c)return;
    // Audition only through a temporary bus. Do not change the saved mute
    // preference or wake paused traffic, radar and collision tails.
    const bus=c.createGain();bus.gain.value=.8;bus.connect(c.destination);
    const engine=this.motor(spec,bus),t=c.currentTime;
    const session=this.preview={bus,src:engine.src};
    engine.level.setTargetAtTime(spec.drive==='ev'?.13:.21,t,.074);
    engine.rate.setValueAtTime(motorRate(spec,0,0),t);
    engine.rate.linearRampToValueAtTime(motorRate(spec,1,.78),t+.87);
    engine.rate.linearRampToValueAtTime(1,t+1.29);
    engine.level.setTargetAtTime(0,t+1.15,.071);engine.src.stop(t+1.52);
    for(const [a,b,l,v,d] of radarNotes(spec,.5))for(const offset of [1.31,1.61])
      this.tone(a,b,l,v*1.6,offset+d,'sine',bus);
    const raw=await this.samples.horn;
    if(!raw||this.preview!==session)return;
    const horn=c.createBufferSource(),gain=c.createGain();
    horn.buffer=this.hornBuffer(raw,spec);horn.playbackRate.value=spec.horn;
    const at=max(c.currentTime,t+1.97);
    gain.gain.value=.54;gain.gain.setTargetAtTime(0,at+.36,.027);
    horn.connect(gain);gain.connect(bus);horn.start(at);horn.stop(at+.54);
  }
  sync(g){
    if(!this.ctx||!this.live||this.muted){this.strikes=g.strikes;return}
    const t=this.ctx.currentTime,v=clip(abs(g.speed)/1.57);
    if(g.strikes!==this.strikes){
      this.strikes=g.strikes;
      if(g.hit?.kind!=='person')this.crush(g.heavy);
    }
    if(g.state!==this.state){
      if(g.state==='expired'){this.tone(466,349,.39,.157);this.tone(311,233,.47,.145,.19)}
      if(g.state==='won'){
        [523.25,659.25,783.99,1046.5].forEach((hz,i)=>{
          this.tone(hz,hz,.68,.129,i*.092);this.tone(hz*2,hz*2,.49,.028,i*.092)
        });
      }
    }
    if(g.gear&&g.gear!==this.lastGear){this.tone(238,122,.125,.103);this.next=t+.061}
    if(g.fit.inside&&!this.aligned&&!g.ended)this.tone(1174.65,1318.51,.24,.086);
    if((g.gear===-1||g.near.d<.86)&&!g.ended&&t>=this.next){
      const warn=clip((1.01-g.near.d)/.93);
      for(const note of radarNotes(g.spec,warn))this.tone(...note);
      this.next=t+max(.183,.922-warn*.782);
    }
    if(!g.ended&&g.seconds>g.limit-5&&Math.floor(g.seconds)>Math.floor(this.last))this.tone(465,465,.14,.11);
    if(g.beepCount!==this.beepCount){this.beepCount=g.beepCount;this.horn(true,vehicle(g.beeper))}
    this.spray.setTargetAtTime(v*(.074+.038*abs(g.steer)),t,.061);
    this.rolling.setTargetAtTime(v*.266,t,.085);
    this.drive(g,t);
    this.last=g.seconds;this.state=g.state;this.lastGear=g.gear;this.aligned=g.fit.inside;
  }
}

