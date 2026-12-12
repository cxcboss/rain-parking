// Canvas recovery for unavailable/lost WebGL. Same bounds, controls, physics,
// timer and score as the full renderer. The camera icon identifies plan view.
import {parked,posts,cones,planters,LOT,clip,at,cos,sin,arc,CAR,rnd} from './lot.js';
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
    const {w,h,s,c}=this,q=g.car,look=g.fit.dz>1?.35:0;
    c.setTransform(s,0,0,s,0,0);c.fillStyle='#162936';c.fillRect(0,0,w,h);c.save();
    const k=Math.min(w/Math.max(8.85,Math.abs(q.x)+7.7),h/Math.max(13,Math.abs(q.z-2.28)+9.8));
    c.translate(w*.5,h*.44); c.scale(k,k);c.translate(-q.x*(1-look),-q.z*(1-look)-2.28*look);
    c.drawImage(this.art[0],-12.8,-14,25.6,25.6);
    const rect=(x,z,w,l,r,color)=>{
      c.beginPath();if(c.roundRect)c.roundRect(x-w*.5,z-l*.5,w,l,r);else c.rect(x-w*.5,z-l*.5,w,l);
      c.fillStyle=color;c.fill();
    };
    for(const s of [-1,1])rect(s*(LOT.x+.28),-3.5,.56,19.78,0,'#9ba5ae');
    for(const z of [LOT.front-.28,LOT.rear+.28])rect(0,z,24,.56,0,'#9ba5ae');
    for(const [x,z] of planters)rect(x,z,1.25,3.9,.12,'#4a735d');
    for(const [x,z] of posts){rect(x,z,.586,.74,.04,'#fca237');rect(x,z,.44,.45,.06,'#35434e')}
    for(const [x,z] of cones){rect(x,z,.40,.40,.07,'#ec752f');rect(x,z,.23,.23,.12,'#f3f6f7')}
    if(!g.ended){
      c.lineWidth=.045;c.strokeStyle='#d7eff4';c.setLineDash([.165,.055]);
      const dir=g.gear===1?1:-1;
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
    function car(x,z,a,col,active=false){
      c.save();c.translate(x,z);c.rotate(a);
      rect(.09,.11,2.03,4.5,.38,'#0b0e139c');
      rect(0,0,1.844,4.39,.36,col);
      rect(0,.025,1.64,4.05,.35,'#ffffff1b');
      rect(0,.206,1.62,2.85,.28,'#162635');
      rect(0,.15,1.44,1.56,.21,col);
      rect(0,.15,1.28,1.17,.18,'#3d5160');
      for(const s of [-1,1]){
        rect(s*.849,-.74,.173,.209,.08,col);
        rect(s*.51,-2.076,.43,.064,.03,active?'#eafdff':'#b8c6ce');
        rect(s*.533,2.018,.50,.089,.04,active?'#ff5b4b':'#792d36');
        if(active&&g.gear<0)rect(s*.437,2.13,.235,.05,.02,'#efffff');
      }
      c.restore();
    }
    for(const [x,z,a,col] of parked)car(x,z,a,'#'+col.toString(16).padStart(6,'0'));
    car(q.x,q.z,q.a,'#e79835',true);c.restore();
    for(const [u,v,m] of this.drops){
      const x=u*w,y=((v+t*(.45+m*.26))%1)*h;
      c.fillStyle='#cbe8f61f';c.fillRect(x,y,.94,m*9);
    }
  }
}

