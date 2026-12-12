// Screen-space trim frames two live WebGL projections. No player hull is drawn
// through the seat. The same steering control stays active over the dash.
import {CAR,TAU,cos,sin,rnd} from './lot.js';
const ink='#091119',rim='#31404b',silver='#80929c',ice='#bce2e6',amber='#f5ac4a',mint='#7df9df';
function shape(c,color,...points){
  c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fillStyle=color;c.fill();
}
function arc(c,x,y,r,a,b,width,color){
  c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function radar(c,g,x,y,size){
  c.save();c.translate(x,y);
  const r=size*.5;
  c.fillStyle=ink;c.beginPath();c.rect(-r,-r,size,size);c.fill();c.clip();
  c.scale(size/11,size/11);
  const q=g.car,b=g.route.bay;
  c.save();c.rotate(-q.a);c.translate(-q.x,-q.z);
  for(const o of g.obstacles){
    c.beginPath();
    for(const [x,z] of o.outline)c.lineTo(x,z);
    c.fillStyle=o===g.near.obj&&g.near.d<.32?'#fc7657':o.type==='coupe'?'#ce5747':'#516370';c.fill();
  }
  c.translate(b.x,b.z);c.rotate(b.a);
  c.strokeStyle=mint;c.lineWidth=.13;
  if(g.route.paint)c.strokeRect(-b.half,-b.halfL,2*b.half,2*b.halfL);
  else shape(c,mint,-.25,0,0,-.25,.25,0,0,.25);
  c.restore();
  c.fillStyle=amber;c.fillRect(-CAR.half,-CAR.halfL,2*CAR.half,2*CAR.halfL);
  c.fillStyle=rim;c.fillRect(-.69,-1.26,1.38,.73);
  shape(c,ice,-.42,-2.52,0,-3.09,.42,-2.52);
  c.restore();
}
export class Cabin{
  constructor(canvas){
    this.canvas=canvas;this.c=canvas.getContext('2d');
    const roll=rnd(942);
    this.drops=Array.from({length:176},()=>[roll(),roll(),.6+roll()*1.52,roll()]);
  }
  draw(scene,g,time){
    const {w,h,mirrorRect:[mx,my,mw,mh]}=scene,c=this.c,land=w>h;
    const scale=Math.min(devicePixelRatio||1,1.6,Math.sqrt(1230000/(w*h)));
    const pw=Math.round(w*scale),ph=Math.round(h*scale);
    if(this.canvas.width!==pw||this.canvas.height!==ph){
      this.canvas.width=pw;this.canvas.height=ph;
    }
    c.setTransform(pw/w,0,0,ph/h,0,0);c.clearRect(0,0,w,h);
    const base=h*(land?.675:.624),speed=Math.abs(g.speed);
    const t=scene.reduce?0:time;
    // Small refractive highlights and a delayed intermittent wiper sweep.
    const cycle=t%4.6,sweep=cycle<1.64?Math.sin(cycle/1.64*Math.PI)**2:0;
    for(const [u,v,r,f] of this.drops){
      const x=u*w,y=((v+t*.012*f)%1)*base;
      if(x>mx-4&&x<mx+mw+4&&y<my+mh+4)continue;
      if(u>.12&&u<.91&&v>.22&&f<.76)continue;
      if(cycle<1.8&&y>base*(1-sweep))continue;
      arc(c,x,y,r,.18,2.75,1,'#0610199c');
      arc(c,x,y,r,3.2,4.98,.83,'#daeffbcb');
    }
    for(const side of [0,1]){
      c.save();if(side){c.translate(w,0);c.scale(-1,1)}
      shape(c,ink,0,0,w*.133,0,w*.018,base,0,base);
      shape(c,rim,w*.085,0,w*.113,0,w*.013,base,0,base);
      shape(c,silver,w*.134,0,w*.137,0,w*.02,base,w*.018,base);
      c.restore();
    }
    shape(c,ink,0,0,w,0,w,h*.062,w*.82,h*.041,w*.18,h*.041,0,h*.062);
    c.fillStyle=ink;c.fillRect(w*.5-9,0,18,my);
    c.strokeStyle=ink;c.lineWidth=8;c.strokeRect(mx-3,my-3,mw+6,mh+6);
    c.strokeStyle=g.gear<0?mint:silver;c.lineWidth=1;c.strokeRect(mx-1,my-1,mw+2,mh+2);
    const y=base+2;
    const length=Math.min(w*.49,base*.79);
    // Wipers are outside the glass, behind the interior mirror.
    c.save();c.beginPath();c.rect(0,0,w,h);
    c.rect(mx-7,my-7,mw+14,mh+14);c.clip('evenodd');
    for(const pivot of [.48,.94]){
      c.save();c.translate(w*pivot,y);c.rotate(.026+sweep*1.12);
      c.fillStyle=ink;c.fillRect(-length,-3,length,5);
      c.fillStyle=rim;c.fillRect(-length*.89,-6,length*.78,3);c.restore();
    }
    c.restore();
    shape(c,'#1d303d',0,base,w*.25,base-h*.019,w*.72,base-h*.019,w,base,w,h,0,h);
    shape(c,ink,0,base+h*.08,w*.15,base+h*.064,w*.57,base+h*.068,w,base+h*.088,w,h,0,h);
    shape(c,rim,0,base+h*.107,w*.58,base+h*.09,w,base+h*.121,w,base+h*.126,0,base+h*.118);
    const dashX=w*(land?.30:.24),radius=Math.min(w*.143,h*.137);
    arc(c,dashX,base+radius*.77,radius*1.29,Math.PI,TAU,radius*.53,ink);
    for(const s of [-1,1]){
      const x=dashX+s*radius*.61,y=base+radius*.53,r=radius*.53;
      arc(c,x,y,r,2.58,6.82,3,silver);
      arc(c,x,y,r,2.58,2.65+(s<0?speed/1.86:Math.min(.98,.17+speed*.39))*4,4,s<0?mint:amber);
      for(let i=0;i<17;i++){
        const a=2.58+.26*i;
        arc(c,x,y,r*.82,a,a+.034,i%4===0?6:3,ice);
      }
      const a=2.58+(s<0?speed/1.86:.14+speed*.4)*4;
      shape(c,amber,x-2,y,x+2,y,x+cos(a)*r*.76,y+sin(a)*r*.76);
    }
    for(let i=0;i<5;i++){
      c.fillStyle=rim;c.fillRect(w*.73,base+h*.02+i*4,w*.19,2);
    }
    const size=Math.min(w*.24,h*.234);
    radar(c,g,w*(land?.55:.51),land?h*.831:base+size*.55,size);
  }
}
