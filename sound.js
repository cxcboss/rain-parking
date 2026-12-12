// One master bus: toggling mute also silences playing and scheduled tails.
// All layers are generated locally in Web Audio, without samples or tracking.
import {clip,rnd,abs,min,max} from './lot.js';
export class Sound{
  constructor(muted){this.muted=muted;this.live=true;this.rand=rnd(18661);this.reset()}
  reset(){this.strikes=0;this.next=0;this.beepCount=0;this.last=0;this.state='ready';this.lastGear=0;this.aligned=false}
  setMute(m){this.muted=m;this.level()}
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
    this.live=!freeze;this.level();
    if(!this.ctx)return;
    if(freeze)this.ctx.suspend().catch(()=>{});else if(!this.muted)this.ctx.resume().catch(()=>{});
  }
  setup(c){
    this.ctx=c;const bus=this.master=c.createGain();bus.gain.value=.80;bus.connect(c.destination);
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
  horn(other=false){
    for(const delay of other?[0,.195]:[0]){
      for(const hz of other?[345,435]:[405,501])this.tone(hz,hz*.98,other?.41:.58,other?.091:.119,delay,'sawtooth');
    }
  }
  crush(){
    const c=this.ctx,t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    s.buffer=this.noise;f.type='lowpass';f.frequency.setValueAtTime(2650,t);f.frequency.exponentialRampToValueAtTime(185,t+.19);
    g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.00001,t+.31);
    s.connect(f);f.connect(g);g.connect(this.master);s.start(t);s.stop(t+.33);
    this.tone(154,41,.44,.34);this.tone(298,119,.23,.132,.052,'triangle');
  }
  sync(g){
    if(!this.ctx||!this.live||this.muted){this.strikes=g.strikes;return}
    const t=this.ctx.currentTime,v=clip(abs(g.speed)/1.57);
    if(g.strikes!==this.strikes){
      this.strikes=g.strikes;
      if(g.heavy)this.crush();
      else{
        const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),a=c.createGain();
        s.buffer=this.noise;f.type='bandpass';f.frequency.value=1350;f.Q.value=.55;
        a.gain.setValueAtTime(.12,t);a.gain.exponentialRampToValueAtTime(.0001,t+.29);
        s.connect(f);f.connect(a);a.connect(this.master);s.start(t);s.stop(t+.31);
        this.tone(334,183,.2,.075);
      }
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

