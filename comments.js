import {say} from './language.js';
// Bystanders react to witnessed input, independently from the traffic RNG.
// Pick the closest person with an unobstructed line of sight to the driver.
const lines={
  scrape:[say('这声我听着都贵。','That sounded expensive.'),say('漆留下，人先走？','Leaving a paint sample?'),say('钣金师傅来活了。','My cousin does bodywork.'),say('这下两车同色了。','Hey, matching paint!')],
  bump:[say('柱子可没动啊！','That post came out of nowhere!'),say('我都替你踩刹车了。','I hit my imaginary brake.'),say('这动静，楼上都听见了。','They heard that upstairs.')],
  shuffle:[say('师傅，揉面呢？','Is this a three-point turn or a tour?'),say('再来回两趟，地都抛光了。','Nice job buffing the floor.'),say('要不我给你喊拍子？','Want me to count you in?'),say('这车位按次收费吗？','Do they charge per try?')],
  horn:[say('听见啦，这就让。','I hear you! I’m moving.'),say('别催，腿没倒挡。','I don’t have reverse!'),say('你先过，我不着急。','Go ahead, I’ve got time.')],
  impatient:[say('按喇叭能把车位按大吗？','Honk again. Maybe it’ll get wider.'),say('知道了，知道了！','Okay, okay!'),say('喇叭倒是停得挺准。','At least the horn works.')],
  wait:[say('谢谢啊，借过一下。','Thanks for stopping!'),say('慢点，还有人呢。','Easy, I’m still here.'),say('这位师傅挺讲究。','Now that’s how you yield.')],
  close:[say('差一点就贴上了。','That was close.'),say('后视镜收一收呀。','Mind the mirrors!'),say('你这空隙按毫米算？','Got a ruler in there?')],
  wrong:[say('地上那箭头看见没？','See that arrow?'),say('车头又跑反了。','Other way around!')],
  clean:[say('嚯，一把进！','First try!'),say('这手可以啊。','Now that’s parking.'),say('我还准备给你指挥呢。','Guess you don’t need a spotter.')],
  angle:[say('你这停法，隔壁咋开门？','How do I get out now?'),say('斜着停能省停车费？','Two spots for the price of one?'),say('线在那边呢。','The lines are over there.')],
  race:[say('这格我也看上了。','I had my eye on that one.'),say('那边还有人抢呢！','You’ve got company!'),say('别急，等人家先出来。','Let them pull out first.')],
  creep:[say('师傅，车还在溜。','You’re still rolling!'),say('轻点刹车，快到了。','Easy on the brake.')],
  step:[say('我让，我让。','I’m moving!'),say('你慢慢倒，我绕一下。','Go ahead, I’ll walk around.'),say('我走这边，别跟着我呀。','I’ll go this way. You stay there.')]
};
function occluded(g,p){
  const dx=p.x-g.car.x,dz=p.z-g.car.z;
  for(const o of g.obstacles){
    if(o===p.b||!['post','car','island','wall'].includes(o.kind))continue;
    const x=o.x-g.car.x,z=o.z-g.car.z;
    const t=(x*dx+z*dz)/(dx*dx+dz*dz);
    if(t<.07||t>.99)continue;
    const u=t*dx-x,v=t*dz-z;
    if(Math.abs(u*o.c+v*o.s)<o.hw+.04&&Math.abs(v*o.c-u*o.s)<o.hl+.04)return true;
  }
  return false;
}
export class Bystanders{
  constructor(){this.reset()}
  reset(){
    this.speech=null;this.cooldown=0;this.next=0;this.seen=new Set();
    this.horns=0;this.honk=-10;this.hits=0;this.impact=-10;this.serial=0;this.stopped=0;
  }
  see(g){
    const t=g.seconds;
    if(g.ended||t>this.speech?.end)this.speech=null;
    if(g.ended||t<this.next||t<=0)return;
    this.next=t+.085;
    if(g.complaint?.end>t){
      this.speech=g.complaint;this.cooldown=t+1;return;
    }
    if(g.honkTime!==this.honk){this.honk=g.honkTime;this.horns++}
    if(g.strikes!==this.hits){this.hits=g.strikes;this.impact=t}
    if(Math.abs(g.speed)>.06)this.stopped=t;
    const hit=t-this.impact<.37;
    if(!hit&&t<this.cooldown)return;
    let who=null,best=7.5;
    for(const p of g.traffic){
      if(p.type||p.driver||p.role&&p.role!=='foot')continue;
      const dx=g.car.x-p.x,dz=g.car.z-p.z;
      const d=Math.hypot(dx,dz);
      if(d>best||d>4&&!hit&&t-this.honk>.85&&dx*Math.sin(p.a)-dz*Math.cos(p.a)<-.25*d||occluded(g,p))continue;
      best=d;who=p;
    }
    if(!who)return;
    const {fit}=g;
    let kind;
    if(hit)kind=g.heavy?'bump':'scrape';
    else if(t-this.honk<.68)kind=this.horns>1?'impatient':'horn';
    else if(g.shifts>=3&&!this.seen.has('shuffle'))kind='shuffle';
    else if(fit.inside&&fit.wrong)kind='wrong';
    else if(fit.inside&&g.entered&&g.shifts<2&&fit.dx<.09&&fit.angle<.055)kind='clean';
    else if(fit.dz<1.6&&fit.dx<.6&&Math.abs(g.speed)<.61&&fit.angle>.18&&fit.angle<1.05)kind='angle';
    else if(g.near.d<.24&&Math.abs(g.speed)>.25&&g.near.obj?.kind!=='stop')kind='close';
    else if(g.contest&&g.car.z> -8.4)kind='race';
    else if(best<4.4&&t-this.stopped>.72&&who.walking)kind='wait';
    else if(best<4.15&&who.walking&&Math.abs(g.speed)>.34)kind='step';
    else if(fit.inside&&g.gear&&g.speed&&Math.abs(g.speed)<.61)kind='creep';
    if(!kind||this.seen.has(kind)&&!hit)return;
    const pool=lines[kind];
    const k=Math.floor(Math.random()*pool.length);
    const text=pool[k]===this.speech?.text?pool[(k+1)%pool.length]:pool[k];
    this.seen.add(kind);
    this.speech={who,text,kind,end:t+2.47,id:++this.serial};
    this.cooldown=t+5.1;
  }
}
