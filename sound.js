// One master bus: toggling mute also silences playing and scheduled tails.
// The horn, scrape and impact use local field recordings. The motor and
// distance warning share the same Web Audio master bus.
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
  reset(){this.releaseHorn(true);this.strikes=0;this.next=0;this.beepCount=0;this.last=0;this.state='ready';this.lastGear=0;this.aligned=false}
  setMute(m){if(m)this.releaseHorn(true);this.muted=m;this.level()}
  activate(){
    if(this.muted)return;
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
    this.ctx=c;this.samples={};
    sources.forEach((promise,i)=>{
      this.samples[recordings[i]]=promise.then(b=>b&&c.decodeAudioData(b.slice(0)))
        .then(buffer=>recordings[i]==='horn'?joinHorn(buffer):buffer).catch(()=>null);
    });
    const bus=this.master=c.createGain();bus.gain.value=.80;bus.connect(c.destination);
    const b=this.noise=c.createBuffer(2,Math.floor(c.sampleRate*2.63),c.sampleRate);
    for(let k=0;k<2;k++){
      const ch=b.getChannelData(k);
      for(let i=0;i<ch.length;i++)ch[i]=this.rand()*2-1;
    }
    const bed=(type,hz,q,amp,offset)=>{
      const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
      src.buffer=b;src.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=amp;
      src.connect(f);f.connect(g);g.connect(bus);src.start(0,offset);
      return g.gain;
    };
    bed('lowpass',420,.56,.014,0);
    this.spray=bed('bandpass',812,.58,0,.62);
    this.rolling=bed('lowpass',253,.2,0,1.51);
    this.motor=[1,2.02].map((multiple,i)=>{
      const osc=c.createOscillator(),g=c.createGain();
      osc.type='sine';osc.frequency.value=76*multiple;g.gain.value=0;
      osc.connect(g);g.connect(bus);osc.start();
      return {f:osc.frequency,g:g.gain,multiple,i};
    });
  }
  tone(hz,end,length,amp,delay=0,type='sine'){
    if(!this.ctx||this.muted||!this.live)return;
    const c=this.ctx,t=c.currentTime+delay,osc=c.createOscillator(),g=c.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+length);
    g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(amp,t+min(.014,length*.21));g.gain.exponentialRampToValueAtTime(.00001,t+length);
    osc.connect(g);g.connect(this.master);osc.start(t);osc.stop(t+length+.012);
  }
  async sample(name,volume,rate=1,delay=0,hold=null){
    if(!this.ctx||!this.live||this.muted)return;
    const c=this.ctx,buffer=await this.samples?.[name];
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
  horn(other=false){
    if(other){
      for(const delay of [0,.25]){
        const burst={released:true};
        this.sample('horn',.34,.83,delay,burst);
      }
    }else if(!this.pressed){
      this.pressed={};this.sample('horn',.74,1,0,this.pressed);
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
      const hz=warn>.11?1075:794;
      this.tone(hz,hz,.16,warn>.11?.091:.061); this.tone(hz*2,hz*2,.11,.021);
      this.next=t+max(.183,.922-warn*.782);
    }
    if(!g.ended&&g.seconds>g.limit-5&&Math.floor(g.seconds)>Math.floor(this.last))this.tone(465,465,.14,.11);
    if(g.beepCount!==this.beepCount){this.beepCount=g.beepCount;this.horn(true)}
    this.spray.setTargetAtTime(v*(.074+.038*abs(g.steer)),t,.061);
    this.rolling.setTargetAtTime(v*.266,t,.085);
    for(const m of this.motor){
      m.g.setTargetAtTime((g.ended?0:.008)+v*(m.i?.021:.052),t,.048);
      m.f.setTargetAtTime((68+54*v)*m.multiple,t,.09);
    }
    this.last=g.seconds;this.state=g.state;this.lastGear=g.gear;this.aligned=g.fit.inside;
  }
}

