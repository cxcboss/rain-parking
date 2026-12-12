// Canvas recovery for unavailable/lost WebGL. Same bounds, controls, physics,
// timer and score as the full renderer. The camera icon identifies plan view.
import {pavement} from './pavement.js';
import {posts,planters,LOT,at,arc,CAR,rnd} from './lot.js';
export class Plan{
  constructor(canvas,art){
    this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.art=art;
    this.isLite=true;this.cam={top:true};const random=rnd(3034);
    this.drops=Array.from({length:77},()=>[random(),random(),random()]);
  }
  size(w,h){
    this.w=w;this.h=h;this.s=Math.min(1.6,devicePixelRatio||1);
    this.canvas.width=Math.round(w*this.s);this.canvas.height=Math.round(h*this.s);
  }
  draw(g,dt,t){
    const {w,h,s,c}=this,q=g.car,look=.38;
    const {bay,parked,cones,fixtures}=g.route;
    if(this.route!==g.route){this.route=g.route;this.road=pavement(this.art[0],g.route)}
    c.setTransform(s,0,0,s,0,0);c.fillStyle='#162936';c.fillRect(0,0,w,h);c.save();
    const k=Math.min(w/Math.max(8.85,Math.abs(q.x-bay.x)*1.4+7.7),h/Math.max(13,Math.abs(q.z-bay.z)*1.5+9.8));
    c.translate(w*.5,h*.44); c.scale(k,k);c.translate(-q.x*(1-look)-bay.x*look,-q.z*(1-look)-bay.z*look);
    c.drawImage(this.road,-12.8,-14,25.6,25.6);
    const rect=(x,z,w,l,r,color)=>{
      c.beginPath();if(c.roundRect)c.roundRect(x-w*.5,z-l*.5,w,l,r);else c.rect(x-w*.5,z-l*.5,w,l);
      c.fillStyle=color;c.fill();
    };
    for(const s of [-1,1])rect(s*(LOT.x+.28),-3.5,.56,19.78,0,'#9ba5ae');
    for(const z of [LOT.front-.28,LOT.rear+.28])rect(0,z,24,.56,0,'#9ba5ae');
    for(const [x,z] of planters)rect(x,z,1.25,3.9,.12,'#4a735d');
    for(const [x,z] of posts){rect(x,z,.586,.74,.04,'#fca237');rect(x,z,.44,.45,.06,'#35434e')}
    for(const [x,z] of cones){rect(x,z,.40,.40,.07,'#ec752f');rect(x,z,.23,.23,.12,'#f3f6f7')}
    for(const f of fixtures){
      c.save();c.translate(f.x,f.z);c.rotate(f.a);
      rect(0,0,f.width,f.length,.02,f.kind==='rail'?'#bdcdd2':f.kind==='stop'?'#ffbd6f':'#d13e32');
      c.restore();
    }
    if(!g.ended){
      c.lineWidth=.045;c.strokeStyle='#d7eff4';c.setLineDash([.165,.055]);
      const dir=g.gear||(g.route.setup?1:g.route.dir);
      for(const side of [-1,1]){
        c.beginPath();
        for(let j=0;j<21;j++){
          const p=arc(g.pose,dir*(.1+.18*j),g.steer);
          c.lineTo(...at(p,side*.893,-(dir*CAR.halfL+CAR.arm)));
        }
        c.stroke();
      }
      c.setLineDash([]);
    }
    function car(x,z,a,col,active=false,type,width=1.886,length=4.402){
      c.save();c.translate(x,z);c.rotate(a);c.scale(width/1.886,length/4.402);
      rect(.09,.11,2.03,4.5,.38,'#0b0e139c');
      rect(0,0,1.844,4.39,.36,col);
      rect(0,.025,1.64,4.05,.35,'#ffffff1b');
      rect(0,.206,1.62,2.85,.28,'#162635');
      rect(0,.15,1.44,1.56,.21,col);
      rect(0,.15,1.28,1.17,.18,'#3d5160');
      if(type==='van')rect(0,.69,1.67,2.65,.10,col);
      if(type==='suv')for(const s of [-1,1])rect(.65*s,.39,.064,2.12,.03,'#acb5bf');
      if(type==='coupe')rect(0,1.83,1.71,.19,.03,'#0e1923');
      for(const s of [-1,1]){
        rect(s*.849,-.74,.173,.209,.08,col);
        rect(s*.51,-2.076,.43,.064,.03,active?'#eafdff':'#b8c6ce');
        rect(s*.533,2.018,.50,.089,.04,active?'#ff5b4b':'#792d36');
        if(active&&g.gear<0)rect(s*.437,2.13,.235,.05,.02,'#efffff');
      }
      c.restore();
    }
    for(const o of parked)car(o.x,o.z,o.a,'#'+o.color.toString(16).padStart(6,'0'),false,o.type,o.width,o.length);
    car(q.x,q.z,q.a,'#e79835',true);c.restore();
    for(const [u,v,m] of this.drops){
      const x=u*w,y=((v+t*(.45+m*.26))%1)*h;
      c.fillStyle='#cbe8f61f';c.fillRect(x,y,.94,m*9);
    }
  }
}

