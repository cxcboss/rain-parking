// Canvas recovery for unavailable/lost WebGL. Same bounds, controls, physics,
// timer and score as the full renderer. The camera icon identifies plan view.
import {pavement} from './pavement.js';
import {clearanceCorners,planters,LOT,at,arc,CAR} from './lot.js';
export class Plan{
  constructor(canvas){
    this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});
    this.isLite=true;this.cam={top:true};

  }
  size(w,h){
    this.w=w;this.h=h;this.s=Math.min(1.6,devicePixelRatio||1);
    this.canvas.width=Math.round(w*this.s);this.canvas.height=Math.round(h*this.s);
  }
  draw(g,dt,t){
    const {w,h,s,c}=this,q=g.car,look=g.route.lane&&!g.hint?Math.min(.38,3/Math.max(1,g.route.bay.z-q.z)):.38;
    const {parked,cones,fixtures}=g.route,{spec}=g,bay=g.route.bay;
    const key=g.route.race||g.route;
    if(this.route!==key){this.route=key;this.road=pavement(g.route)}
    c.setTransform(s,0,0,s,0,0);c.fillStyle='#162936';c.fillRect(0,0,w,h);c.save();
    const k=q.trailer?Math.min(w/26,h/52):g.route.yard?Math.min(w/Math.max(10,spec.length*1.85),h/(spec.length*2.6+Math.abs(q.z-bay.z))):g.route.lane&&!g.hint?Math.min(w/15,h/22):Math.min(w/Math.max(8.85,Math.abs(q.x-bay.x)*1.4+7.7),h/Math.max(13,Math.abs(q.z-bay.z)*1.5+9.8));
    const cx=q.trailer?0:q.x*(1-look)+bay.x*look,cz=q.trailer?-13:q.z*(1-look)+bay.z*look;
    c.translate(w*.5,h*.44);c.scale(k,k);c.translate(-cx,-cz);
    this.pin=(x,z)=>[w*.5+k*(x-cx),h*.44+k*(z-cz)-k*.42,1];
    if(g.route.lane)c.drawImage(this.road,-12.8,-90.8,25.6,102.4);
    else c.drawImage(this.road,-12.8,-14,25.6,25.6);
    const rect=(x,z,w,l,r,color)=>{
      c.beginPath();if(c.roundRect)c.roundRect(x-w*.5,z-l*.5,w,l,r);else c.rect(x-w*.5,z-l*.5,w,l);
      c.fillStyle=color;c.fill();
    };
    if(!g.route.street)for(const s of [-1,1]){
      const z=g.route.through;
      if(!z)rect(s*(LOT.x+.28),-3.5,.56,19.78,0,'#9ba5ae');
      else for(const [a,b] of [[-13,z-1.8],[z+1.8,6]])rect(s*(LOT.x+.28),(a+b)/2,.56,b-a,0,'#9ba5ae');
    }
    for(const z of [(g.route.place.front??LOT.front)-.28,LOT.rear+.28])rect(0,z,24,.56,0,'#9ba5ae');
    if(!g.route.street&&!g.route.through&&!g.route.uturn&&!g.route.race)for(const [x,z] of planters)rect(x,z,1.25,3.9,.12,'#4a735d');
    for(const [x,z] of g.route.posts){rect(x,z,.586,.74,.04,'#fca237');rect(x,z,.44,.45,.06,'#35434e')}
    for(const [x,z] of cones){rect(x,z,.40,.40,.07,'#ec752f');rect(x,z,.23,.23,.12,'#f3f6f7')}
    for(const f of fixtures){
      c.save();c.translate(f.x,f.z);c.rotate(f.a);
      rect(0,0,f.width,f.length,.02,f.kind==='island'?'#627d72':f.kind==='rail'?'#bdcdd2':f.kind==='stop'?(f.low?'#ccc4a8':'#ff9b30'):'#d13e32');
      c.restore();
    }
    if(g.hint>0){
      c.save();c.translate(bay.x,bay.z);c.rotate(bay.a);
      rect(0,0,bay.half*2,bay.halfL*2,.14,'#f8ad2966');
      c.strokeStyle='#ffbc48';c.lineWidth=.14;c.stroke();c.restore();
    }
    if(g.aided&&!g.ended){
      c.beginPath();clearanceCorners(g.car,(a,b)=>{c.moveTo(...a);c.lineTo(...b)});
      c.lineWidth=.065;c.strokeStyle='#34efe0';c.stroke();
    }
    if(!g.ended&&!g.hold&&g.near.d<(g.aided?1.55:.66)){
      const {from,to}=g.sensor;
      c.beginPath();c.moveTo(...from);c.lineTo(...to);
      c.lineWidth=.105;c.strokeStyle=g.near.d<.23?'#ff492f':'#ffbe41';c.stroke();
    }
    if(!g.aided&&g.index===0&&!g.ended){
      c.lineWidth=.045;c.strokeStyle='#d7eff4';c.setLineDash([.165,.055]);
      const dir=g.gear||(g.route.setup?1:g.route.dir);
      for(const side of [-1,1]){
        c.beginPath();
        for(let j=0;j<21;j++){
          const p=arc(g.pose,dir*(.1+.18*j),g.steer,spec);
          c.lineTo(...at(p,side*(spec.half-.05),-(dir*spec.halfL+spec.arm)));
        }
        c.stroke();
      }
      c.setLineDash([]);
    }
    function car(x,z,a,col,active=false,type,width=1.886,length=4.402){
      c.save();c.translate(x,z);c.rotate(a);c.scale(width/1.886,length/4.402);
      rect(.09,.11,2.03,4.5,.38,'#0b0e1352');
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
    for(const o of [...parked,...g.traffic.filter(o=>o.type)])car(o.x,o.z,o.a,'#'+o.color.toString(16).padStart(6,'0'),false,o.type,o.width,o.length);
    for(const o of g.traffic)if(!o.type){
      c.save();c.translate(o.x,o.z);c.rotate(o.a);
      const rider=o.role==='scooter'||o.role==='cargo',chair=o.role==='chair';
      if(rider||chair){
        rect(0,0,o.width,o.length,.12,chair?'#acbcca':o.role==='scooter'?'#ff9331':'#149580');
        for(const d of [-1,1])rect(d*(o.width/2-.05),.18,.1,.6,.03,'#121820');
        if(o.role==='cargo')rect(0,.47,.86,1.1,.06,'#b28250');
      }
      if(rider)c.translate(0,-.36);
      rect(0,0,.49,.42,.19,o.wait?'#fa9129':o.runs||o.role==='runner'?'#42d0bc':'#e25149');
      rect(0,-.03,.27,.27,.13,rider?'#fff1cd':'#261910');c.restore();
    }
    if(g.ball){
      const {x,z,a,radius,spin}=g.ball;
      c.save();c.translate(x,z);c.rotate(a);
      c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fillStyle='#ff8624';c.fill();
      c.clip();rect(-radius,Math.sin(spin)*radius-.014,2*radius,.028,0,'#482712');
      rect(-.014,-radius,.028,2*radius,0,'#482712');c.restore();
    }
    if(q.trailer){
      const t=q.trailer;
      c.save();c.translate(q.x,q.z);c.rotate(q.a);
      rect(0,0,2.16,4.7,.09,'#202e37');rect(0,-1.16,2.16,2.38,.09,'#15869d');
      rect(0,-1.96,1.96,.44,.06,'#13252b');c.restore();
      c.save();c.translate(t.x,t.z);c.rotate(t.a);
      rect(0,0,2.22,9.2,.06,'#e2e6e3');
      for(let j=-9;j<=9;j++)rect(0,j*.46,1.88,.06,0,'#aeb8bc');
      rect(0,4.47,2.14,.18,0,'#f56b36');c.restore();
    }else if(g.route.yard){
      c.save();c.translate(q.x,q.z);c.rotate(q.a);
      rect(0,0,spec.width,spec.length,.09,'#cfd7d9');
      rect(0,-spec.halfL+.65,spec.width,1.29,.09,'#187881');
      rect(0,-spec.halfL+.19,spec.width*.88,.24,.05,'#1b2936');
      rect(0,.48,spec.width*.8,spec.length*.48,.04,spec.id==='trike'?'#926940':'#a7b5bc');
      c.restore();
    }else car(q.x,q.z,q.a,'#'+this.custom.paint.toString(16).padStart(6,'0'),true,spec.id,spec.width,spec.length);c.restore();
  }
  tune(custom){this.custom=custom}
}
