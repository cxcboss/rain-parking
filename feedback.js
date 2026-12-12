// A single tactile channel. A proximity pulse must never cancel an impact.
const patterns={
  tap:26,steer:32,forward:43,reverse:[28,40,34],brake:49,test:[85,85,95],center:12,lock:22,shift:[13,35,13],reject:[24,38,24],
  scrape:[18,24,18,24,18],hit:[88,42,46],near:12,close:25,park:[18,70,36]
};
export class Feedback{
  constructor(enabled,device=window.navigator){
    this.available=typeof device?.vibrate==='function';
    this.device=device;this.enabled=enabled&&this.available;
    this.reset();
  }
  reset(){
    this.turn=this.gear=this.strikes=this.next=this.busy=this.priority=0;
    this.last='';this.lock=false;this.armed=false;
  }
  pulse(name,priority=1){
    if(!this.enabled)return;
    const now=performance.now();
    if(now<this.busy&&priority<=this.priority)return;
    const pattern=patterns[name];
    try{
      this.denied=this.device.vibrate(pattern)===false;
      if(this.denied){this.busy=0;return false}
      this.busy=now+(Array.isArray(pattern)?pattern.reduce((a,b)=>a+b):pattern)+55;
      this.priority=priority;
      return true;
    }catch{this.denied=true;return false} // Some WebViews expose a disabled API.
  }
  test(){
    const saved=this.enabled;
    this.enabled=this.available;this.busy=0;
    const ok=this.pulse('test',3);
    this.enabled=saved;return ok;
  }
  press(id){
    const name=({forward:'forward',gas:'forward',reverse:'reverse',pressure:'brake',brake:'brake',
      left:'steer',right:'steer',wheel:'steer'})[id]||'tap';
    // A second finger must still register while a radar or steering pulse is active.
    if(this.priority===3)this.busy=0;
    this.pulse(name,3);
  }
  stop(){
    if(this.enabled&&performance.now()<this.busy)try{this.device.vibrate(0)}catch{}
    this.busy=0;this.armed=this.lock=false;
  }
  sync(g,real=false){
    if(!this.enabled)return;
    const turn=g.steer/g.spec.maxSteer,a=Math.abs(turn);
    if(g.strikes>this.strikes)this.pulse(g.heavy||g.hit?.kind==='person'?'hit':'scrape',5);
    else if(g.state==='won'&&this.last!==g.state)this.pulse('park',4);
    else if(!g.ended){
      if(g.gear!==this.gear&&real)this.pulse('shift',3);
      if(a>.99&&!this.lock){this.lock=true;this.pulse('lock',2)}
      if(a<.87)this.lock=false;
      if(this.armed&&(a<.025||turn*this.turn<0)){this.pulse('center',2);this.armed=false}
      if(a>.19)this.armed=true;
      const d=g.near.d;
      if(d<.64&&Math.abs(g.speed)>.05&&g.seconds>=this.next){
        this.pulse(d<.24?'close':'near');
        this.next=g.seconds+Math.max(.22,d*1.14);
      }
    }
    this.gear=g.gear;this.turn=turn;this.strikes=g.strikes;this.last=g.state;
  }
}
