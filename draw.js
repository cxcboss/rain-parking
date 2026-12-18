import {tractor,midHitch} from './freight.js';
import {rider} from './riders.js';
import {touchDevice} from './display.js';
import {streetscape} from './streetscape.js';
import {loadGT,assembleGT} from './grandtour.js';
import {atlas,plateTexture} from './signs.js';
import {lenses,SIDE_HEIGHT} from './cabin.js';
import * as shaders from './shaders.js';
import {Mesh,rgb,bonnet,player,fitBody,fitWheel,touring,tyre,caliper,fixedCar,walker,gaitLength} from './mesh.js';
import {accessRoad,surroundings,overhead,furniture} from './district.js';
import {showroom} from './showroom.js';
import {Camera} from './camera.js';
import {pavement} from './pavement.js';
import {vehicle} from './vehicles.js';
import {LINE_WIDTH,abs,min,max,sin,cos,arc,centre,at,clip,wheelAngle} from './lot.js';
// Submit translation and rotation together for each actor in each lens.
const model=(x,y,z,yaw=0,spin=0)=>{
  const c=cos(yaw),s=sin(yaw),p=cos(spin),q=sin(spin);
  return [c,0,s,0,-s*q,p,c*q,0,-s*p,-q,c*p,0,x,y,z,1];
};
const I=model(0,0,0);
const resource=(name)=>new Promise((ok,fail)=>{
  const t=new Image();t.onload=()=>ok(t);t.onerror=()=>fail(new Error(name));t.src=new URL(name+'.webp',document.baseURI).href;
});
export const maps=(model='gt')=>Promise.all([resource('ripple'),resource('studio'),model==='gt'?loadGT():null]);
function program(gl,vertex,fragment){
  const prog=gl.createProgram();
  for(const [src,type] of [[vertex,gl.VERTEX_SHADER],[fragment,gl.FRAGMENT_SHADER]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(prog,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
  // WebGL stores uniforms on the linked program, across useProgram calls.
  const p={prog,last:Object.create(null)};
  for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_ATTRIBUTES);i++){
    const a=gl.getActiveAttrib(prog,i);p[a.name]=gl.getAttribLocation(prog,a.name)
  }
  for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){
    const a=gl.getActiveUniform(prog,i);p[a.name]=gl.getUniformLocation(prog,a.name)
  }
  gl.useProgram(prog);
  for(const [name,unit] of Object.entries({deck:0,ripple:1,studio:2,signs:3,mirror:4,room:5})){
    if(p[name])gl.uniform1i(p[name],unit);
  }
  if(p.opacity)gl.uniform1f(p.opacity,1);
  return p;
}
function scalar(gl,p,name,value){
  if(p.last[name]===value)return;
  gl.uniform1f(p[name],value);p.last[name]=value;
}
function buffer(gl,data,target=gl.ARRAY_BUFFER,mode=gl.STATIC_DRAW){
  const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,mode);return b;
}
function upload(gl,source){
  if(source.data.length/12>65535)throw Error('mesh too large');
  return {v:buffer(gl,new Float32Array(source.data)),i:buffer(gl,new Uint16Array(source.index),gl.ELEMENT_ARRAY_BUFFER),n:source.index.length};
}
// Door mirrors are rigidly mounted. Their pose relative to the body never
// changes, so build two exact subsets of the original triangles at tune time.
// Moving wheels and the rest of the world are still drawn live.
function mountedCar(gl,source,spec){
  const {data,index}=source,camera=new Camera(),sides={};
  const packed=Array.from(index),codes=new Uint8Array(data.length/12);
  for(const kind of ['left','right']){
    camera.lens({car:{x:0,z:0,a:0},spec},kind,1,SIDE_HEIGHT);
    const planes=camera.planes,start=packed.length;
    for(let i=0;i<codes.length;i++){
      const j=i*12,x=data[j],y=data[j+1],z=data[j+2];
      let code=0;
      for(let k=0;k<24;k+=4){
        if(x*planes[k]+y*planes[k+1]+z*planes[k+2]+planes[k+3]<-.005)code|=1<<(k/4);
      }
      codes[i]=code;
    }
    for(let i=0;i<index.length;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2];
      if(!(codes[a]&codes[b]&codes[c]))packed.push(a,b,c);
    }
    sides[kind]={offset:start*2,n:packed.length-start};
  }
  return {...upload(gl,{data,index:packed}),n:index.length,sides};
}
// Keep the original index order (including coplanar decals). Each run has
// its own conservative 3D bounds so a tiny mirror can skip entire buildings.
function spatial(gl,source,step){
  const item=upload(gl,source),{index,data}=source,ranges=[];
  for(let start=0;start<index.length;start+=step){
    const end=min(start+step,index.length);
    let a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity;
    for(let i=start;i<end;i++){
      const j=index[i]*12,x=data[j],y=data[j+1],z=data[j+2];
      a=min(a,x);b=min(b,y);c=min(c,z);d=max(d,x);e=max(e,y);f=max(f,z);
    }
    ranges.push({start,end,x:(a+d)*.5,y:(b+e)*.5,z:(c+f)*.5,
      w:(d-a)*.5+.005,h:(e-b)*.5+.005,l:(f-c)*.5+.005});
  }
  item.ranges=ranges;
  return item;
}
function baseTexture(gl,image,unit,repeat){
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);return tex;
}
function attrib(gl,loc,n,stride,offset){
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride*4,offset*4);
}
function freeAttrs(gl,n){for(let i=0;i<n;i++)gl.disableVertexAttribArray(i)}
// Unit rings for the original round and squared-off contact shadows.
const outline=[false,true].map(vehicle=>{
  const curve=t=>vehicle?Math.sign(t)*Math.sqrt(abs(t)):t;
  return Array.from({length:17},(_,i)=>[curve(cos(i*Math.PI/8)),curve(sin(i*Math.PI/8))]);
});
class Effects{
  constructor(){
    this.f=new Float32Array(7*6*1280);
    this.centre=[0,0,0];this.ink=[.02,.031,.057,0];this.clear=[.02,.031,.057,0];
    this.ring=Array.from({length:34},()=>[0,0,0]);
    this.patches=new WeakMap();this.serial=0;
  }
  vertex(p,c){
    const a=this.f; let i=this.n;
    a[i++]=p[0];a[i++]=p[1];a[i++]=p[2];
    a[i++]=c[0];a[i++]=c[1];a[i++]=c[2];a[i++]=c[3]; this.n=i;
  }
  quad(a,b,c,d,c0,c1=c0){
    this.vertex(a,c0);this.vertex(b,c0);this.vertex(c,c1);
    this.vertex(a,c0);this.vertex(c,c1);this.vertex(d,c1)
  }
  stroke(a,b,w,c,y=.034){
    const dx=b[0]-a[0],dz=b[1]-a[1],r=w*.5/(Math.hypot(dx,dz)||1),x=dz*r,z=-dx*r;
    this.quad([a[0]-x,y,a[1]-z],[a[0]+x,y,a[1]+z],[b[0]+x,y,b[1]+z],[b[0]-x,y,b[1]-z],c)
  }
  shadow(o,shift,opacity){
    const w=o.type||o.role?o.width*.435:.215,l=o.type||o.role?o.length*.447:.211;
    const c=cos(o.a),s=sin(o.a),height=o.footway?.137:.018;
    const ring=this.ring,shape=outline[+!!o.type],ink=this.ink,centre=this.centre;
    ink[3]=opacity;
    centre[0]=o.x-shift;centre[1]=height;centre[2]=o.z+shift*.58;
    for(let i=0;i<17;i++){
      const j=i*2;
      for(let k=0;k<2;k++){
        const edge=k*.292,dx=shape[i][0]*(w+edge),dz=shape[i][1]*(l+edge);
        const x=o.x+dx*c-dz*s,z=o.z+dx*s+dz*c,t=shift*(1-(x-o.x)/(o.type?3:.49));
        const p=ring[j+k];p[0]=x-t;p[1]=height;p[2]=z+.58*t;
      }
      if(i===0)continue;
      this.vertex(centre,ink);this.vertex(ring[j-2],ink);this.vertex(ring[j],ink);
      this.quad(ring[j-2],ring[j],ring[j+1],ring[j-1],ink,this.clear);
    }
  }
  build(g,time,reduce){
    this.n=0;
    const q=g.car;
    const {bay,paint,dir:entry}=g.route;
    const bright=[.44,1,.87,paint*(.78+(reduce?0:.15*sin(time*2.87)))];
    if(g.contest)for(const slot of g.contest.bays){
      if(slot.owner)continue;
      const b=slot.bay;
      const fighting=g.contest.rivals.some(c=>c.target===slot);
      const color=fighting?[1,.62,.12,.98]:[.37,1,.8,.98];
      for(const d of [-1,1]){
        const x=d*b.half,z=b.halfL;
        this.stroke(at(b,x,z),at(b,x,-z),.096,color);
        this.stroke(at(b,x,z),at(b,x-d*.53,z),.15,color);
      }
    }
    if(g.gate){
      const b=g.gate,ring=[1,.61,.08,1],glow=[1,.46,.03,reduce?.46:.46+.22*sin(time*4)];
      let prev=at(b,b.half,0);
      for(let i=1;i<=40;i++){
        const a=i*Math.PI/20,next=at(b,cos(a)*b.half,sin(a)*b.half);
        this.stroke(prev,next,g.hint?.44:.28,glow,.039);
        this.stroke(prev,next,.104,ring,.044);
        prev=next;
      }
      for(const d of [-1,1])for(const z of [-.35,.15])this.stroke(at(b,d*.52,z+.39),at(b,0,z),.12,ring,.046);
    }else if(g.hint>0){
      const boost=reduce?1:.87+.13*cos(time*7);
      const w=bay.half,l=bay.halfL,amber=[1,.64,.095,boost];
      const points=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([x,z])=>at(bay,x,z));
      this.quad(...points.map(([x,z])=>[x,.041,z]),[1,.57,.035,.36*boost]);
      for(let i=0;i<4;i++)this.stroke(points[i],points[(i+1)%4],.13,amber,.049);
      for(const d of [-1,1])this.stroke(at(bay,d*.54,-.2),at(bay,0,-.88),.167,amber,.052);
    }else if(paint&&!g.contest)for(const side of [-1,1])for(const end of [-1,1]){
      const x=side*bay.half,z=end*bay.halfL;
      this.stroke(at(bay,x,z),at(bay,x,z-.58*end),LINE_WIDTH,bright);
      this.stroke(at(bay,x,z),at(bay,x-.47*side,z),LINE_WIDTH,bright);
    }
    if(!g.ended&&!g.hold&&g.near.d<.66){
      const {from,to}=g.sensor;
      const tint=g.near.d<.23?[1,.14,.06,1]:[1,.64,.09,.97];
      this.stroke(from,to,.17,[...tint.slice(0,3),.28],.059);
      this.stroke(from,to,.063,tint,.06);
    }
    if((g.index===0||g.route.yard&&g.gear===-1)&&!g.ended){
      const dir=g.gear||(g.route.setup?1:entry);
      const {spec}=g,z=-(dir*spec.halfL+spec.arm),w=spec.half;
      // Reuse the prediction on the rear display and when holding still.
      const key=[spec.id,g.index,g.revision,q.x,q.z,q.a,q.trailer?.a,g.steer,dir,Math.floor(g.ambient*6)];
      if(this.prediction&&key.every((k,i)=>k===this.prediction.key[i])){
        this.f.set(this.prediction.lines,this.n);this.n+=this.prediction.lines.length;
      }else{
        const offset=this.n;
        // Integrate from the kingpin, then sample the rear corners in
        // trailer space. A bent semi backs in a different arc from its cab.
        const trailer=q.trailer?.spec;
        const loc=(d,s)=>{
          const p=arc(g.pose,d*dir,g.steer,spec);
          return trailer?at(centre(p,spec).trailer,s*trailer.half,trailer.halfL):at(p,s*w,z);
        };
        for(let k=0;k<18;k++){
          const d=.149+k*.242,p=arc(g.pose,d*dir,g.steer,spec),gap=g.clear(centre(p,spec),g.steer).d;
          const fade=clip((4.27-d)/1.75,.28,1);
          const tint=gap<.19?[1,.35,.21,.94]:[.94,1.,1.,.88*fade];
          for(const s of [-1,1]){
            const a=loc(d,s),b=loc(d+.185,s);
            if(dir===-1)this.stroke(a,b,.085,[.026,.075,.105,.46*fade+.31],.028);
            this.stroke(a,b,.044,tint);
          }
          if(k===3||k===8||k===13||gap<.19){
            const cross=gap<.19?[1,.355,.236,.87]:[.97,.79,.43,.53*fade];
            for(const s of [-1,1])this.stroke(loc(d,s),loc(d,s*.736),.043,cross);
            if(gap<.19){this.stroke(loc(d,-1),loc(d,1),.042,cross);break}
          }
        }
        this.prediction={key,lines:this.f.slice(offset,this.n)};
      }
    }
    const sun=g.route.place.indoor||g.route.light==='night'?0:g.route.light==='dusk'?2.14:.87;
    // A patch can stay in the vertex buffer if it occupied the exact same
    // range last frame. Any change in hints, guide length or draw order moves
    // its offset and automatically invalidates that entry.
    this.serial++;this.dirty=this.n;
    const night=g.route.light==='night';
    for(const o of g.traffic){
      let patch=this.patches.get(o);
      if(patch&&patch.serial===this.serial-1&&patch.offset===this.n&&
        patch.x===o.x&&patch.z===o.z&&patch.a===o.a&&patch.sun===sun&&patch.night===night){
        patch.serial=this.serial;this.n=patch.end;continue;
      }
      if(!patch){patch={};this.patches.set(o,patch)}
      patch.serial=this.serial;patch.offset=this.n;patch.x=o.x;patch.z=o.z;patch.a=o.a;patch.sun=sun;patch.night=night;
      if(sun)this.shadow(o,sun*.51,o.type?.158:.244);
      this.shadow(o,0,o.type?(night?.39:.475):.445);
      this.dirty=patch.end=this.n;
    }
    return this.f.subarray(0,this.n);
  }
}
export class Scene{
  constructor(canvas,art){
    const gl=canvas.getContext('webgl',{alpha:false,depth:true,stencil:false,antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
    if(!gl||gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision<16)throw Error('WebGL unavailable');
    this.canvas=canvas;this.gl=gl;this.cam=new Camera();
    this.lens=new Camera();this.art=art;
    this.pool=new Map();this.parked=[];this.vao=gl.getExtension('OES_vertex_array_object');
    this.multi=gl.getExtension('WEBGL_multi_draw');
    this.counts=new Int32Array(128);this.offsets=new Int32Array(128);
    this.solid=program(gl,shaders.solidVert,shaders.solidFrag);
    this.road=program(gl,shaders.roadVert,shaders.roadFrag);
    this.effect=program(gl,shaders.effectVert,shaders.effectFrag);
    this.gt=art[2];
    // Older WebGL devices can cap a texture at 2048. Keep the full tile set
    // and use the same scale for subsequent plate edits.
    // Constrain texture and framebuffer memory on entry-level portal devices.
    this.compact=(navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4);
    this.atlasScale=Math.min(this.compact?.5:1,gl.getParameter(gl.MAX_TEXTURE_SIZE)/4096);

    this.textures=[null,...art.slice(0,2).map((im,i)=>baseTexture(gl,im,i+1,true))];
    this.people=new Map();

    // Small tiles avoid precision loss when the near plane cuts through
    // the road directly under the driver and the rear camera.
    const tiles=[];
    const pitch=.75;
    for(let j=0;j<27;j++)for(let i=-16;i<16;i++){
      const x=i*pitch,z=-13.5+j*pitch;
      tiles.push(x,z,x+pitch,z,x,z+pitch,x,z+pitch,x+pitch,z,x+pitch,z+pitch);
    }
    this.base=buffer(gl,new Float32Array(tiles));this.verts=tiles.length/2;
    this.driveBase=buffer(gl,new Float32Array([-12,-91,12,-91,-12,6,-12,6,12,-91,12,6]));
    this.studioBase=buffer(gl,new Float32Array([-39,-39,39,-39,-39,39,-39,39,39,-39,39,39]));
    this.fx=new Effects();this.fxV=buffer(gl,this.fx.f.byteLength,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);
    this.probe=gl.createTexture();
    this.fb=gl.createFramebuffer();this.mirror=gl.createTexture();this.depth=gl.createRenderbuffer();
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,this.mirror);
    for(const cap of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,cap,gl.LINEAR);
    for(const cap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,cap,gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);gl.depthFunc(gl.LEQUAL);
    this.maxSurface=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
    this.frames=0;this.isLite=false;
    this.touch=touchDevice();
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  dispose(item){
    if(item){
      if(item.vao)this.vao.deleteVertexArrayOES(item.vao);
      this.gl.deleteBuffer(item.v);this.gl.deleteBuffer(item.i);
    }
  }
  requestModel(custom,wake){
    if(custom.model!=='gt'||this.gt||this.loadingGT)return;
    this.loadingGT=loadGT().then(parts=>{
      if(!parts){this.loadingGT=null;return}
      this.gt=parts;
      if(this.spare?.built.model==='gt')this.spare.built.kit=-1;
      if(this.custom.model==='gt'){
        const current={...this.custom};this.custom.kit=-1;
        this.tune(current);wake();
      }
    });
  }
  tune(custom){
    const gl=this.gl;
    const p=this.solid;
    gl.useProgram(p.prog);
    gl.uniform3fv(p.bodyPaint,rgb(custom.paint));
    gl.uniform3fv(p.seatTint,rgb(parseInt((custom.trim||'#948071').slice(1),16)));
    gl.uniform3fv(p.wheelTint,rgb(parseInt((custom.wheel||'#171d25').slice(1),16)));
    gl.uniform3fv(p.decalTint,rgb([0,0xf5f2e5,0x192636,0xffc64a][custom.sticker]||0));
    // Retain just the last car for A/B comparisons and cancelling a swap.
    // Only meshes change ownership. Paint uniforms and the shared plate
    // atlas always follow the current draft.
    let built=this.custom;
    if(this.hero&&built.model!==custom.model){
      const {hero,hood,tyres,calipers,spec}=this;
      const spare=this.spare;
      this.spare={built,meshes:{hero,hood,tyres,calipers,spec}};
      if(spare?.built.model===custom.model){
        Object.assign(this,spare.meshes);built=spare.built;
      }else{
        if(spare){
          const m=spare.meshes;
          for(const part of [m.hero,m.hood,...m.tyres,...m.calipers])this.dispose(part);
        }
        this.hero=this.hood=this.tyres=this.calipers=null;
      }
    }
    if(!this.hero||built.model!==custom.model||built.kit!==custom.kit||built.sticker!==custom.sticker){
      this.spec=vehicle(custom.model);
      const gt=this.spec.id==='gt'?this.gt&&assembleGT(this.gt,custom):touring(this.spec,custom);
      this.dispose(this.hero);this.hero=mountedCar(gl,gt?gt.body:player(custom),this.spec);
      this.dispose(this.hood);this.hood=upload(gl,gt?gt.hood:fitBody(bonnet(custom.paint,custom.sticker),this.spec));
    }
    if(!this.calipers||built?.model!==custom.model||built?.caliper!==custom.caliper){
      this.calipers?.forEach(m=>this.dispose(m));
      this.calipers=[-1,1].map(s=>upload(gl,fitWheel(caliper(s,parseInt((custom.caliper||'#ef4419').slice(1),16)),this.spec)));
    }
    if(!this.tyres||built?.model!==custom.model||built?.rim!==custom.rim){
      this.tyres?.forEach(m=>this.dispose(m));this.tyres=[-1,1].map(s=>upload(gl,fitWheel(tyre(s,true,custom.rim),this.spec)));
    }
    if(this.textures[3]&&custom.plate&&this.custom?.plate!==custom.plate){
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.textures[3]);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,plateTexture(custom.plate,this.atlasScale));
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    this.custom={...custom};this.force=true;
  }
  labels(route){
    const key=route.race||route;
    if(this.labelKey===key)return;
    const gl=this.gl;
    if(this.textures[3])gl.deleteTexture(this.textures[3]);
    this.textures[3]=baseTexture(gl,atlas(route,this.custom.plate,this.atlasScale),3,false);
    this.labelKey=key;
  }
  preview(route){
    // A showroom needs the plate and badge atlas, but no level meshes,
    // pavement or environment capture. Keep unused samplers complete.
    if(this.textures[3])return;
    this.labels(route);
    const gl=this.gl,cube=gl.TEXTURE_CUBE_MAP;
    const pixel=document.createElement('canvas');pixel.width=pixel.height=1;
    this.textures[0]=baseTexture(gl,pixel,0,false);
    gl.activeTexture(gl.TEXTURE5);gl.bindTexture(cube,this.probe);
    for(let i=0;i<6;i++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(cube,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  }
  layout(route,traffic){
    // Street drivers can change model and paint on restart. Rebuild only
    // those meshes, retaining the street, baked deck and parked-car batches.
    // A contest creates a fresh wrapper for its mutable bay selection. The
    // underlying stage, licence plates and scenery are identical on retry.
    const key=route.race||route;
    if((route.street||route.through)&&this.route===key&&this.drivers!==traffic){
      for(const o of traffic)if(o.cycle){
        this.dispose(this.pool.get(o.plate));
        this.pool.set(o.plate,upload(this.gl,fixedCar(o)));
      }
    }
    this.drivers=traffic;
    if(this.route===key)return;
    const gl=this.gl;
    this.route=key;
    if(route.yard&&this.rig?.spec!==route.spec){
      if(this.rig)for(const m of [this.rig.cab,this.rig.van,...this.rig.wheels])this.dispose(m);
      this.rig=this.loadRig(route);
    }
    for(const mesh of this.pool.values())this.dispose(mesh);
    this.pool.clear();
    for(const mesh of this.parked)this.dispose(mesh);
    this.parked.length=0;
    // Stationary cars share world-space buffers. Each run of visible vehicles
    // needs a single draw, even on WebGL 1 without multi-draw or instancing.
    let batch=new Mesh(),ranges=[];
    const flush=()=>{
      if(!ranges.length)return;
      this.parked.push({...upload(gl,batch),ranges});
      batch=new Mesh();ranges=[];
    };
    for(const [j,o] of route.parked.entries()){
      const body=o.work?route.parkedRig(route.spec,o.color):fixedCar(o);
      if(route.site==='lift'&&j<3)this.pool.set(o.plate,upload(gl,body));
      if(batch.data.length+body.data.length>65535*12)flush();
      const start=batch.index.length;
      for(let k=9;k<body.data.length;k+=12){
        if(body.data[k]===1||body.data[k]===2)body.data[k+1]=-o.wear;
      }
      batch.join(body,o.x,0,o.z,o.a);
      const c=abs(cos(o.a)),s=abs(sin(o.a));
      ranges.push({x:o.x,z:o.z,y:o.work?1.69:1.08,h:o.work?1.73:1.08,w:(o.width*c+o.length*s)*.5+.02,l:(o.length*c+o.width*s)*.5+.02,start,end:batch.index.length});
    }
    flush();
    for(const o of traffic)if(o.type)this.pool.set(o.plate,upload(gl,fixedCar(o)));
    for(const m of [this.props,this.deck,this.roof,this.fittings,this.approach,this.awning])this.dispose(m);
    const scenery=m=>spatial(gl,m,(this.multi?96:336)*3);
    this.awning=null;
    if(route.cover){
      const roof=new Mesh();route.cover.build(roof,route);
      this.awning=upload(gl,roof);
    }
    this.approach=route.lane?scenery(accessRoad(route)):null;
    this.fittings=scenery(streetscape(route));
    this.props=scenery(furniture(route));this.deck=scenery(surroundings(route));this.roof=scenery(overhead(route));
    this.labels(route);
    if(this.textures[0])gl.deleteTexture(this.textures[0]);
    this.textures[0]=baseTexture(gl,pavement(route),0,false);
    this.force=true;
  }
  size(w,h){
    this.w=w;this.h=h;
    const gl=this.gl,cap=this.compact?1.25:1.78,budget=this.compact?800000:1440000;
    const scale=min(devicePixelRatio||1,cap,Math.sqrt(budget/(w*h)),this.maxSurface/max(w,h));
    const W=max(1,Math.round(w*scale)),H=max(1,Math.round(h*scale));
    if(this.W===W&&this.H===H){this.force=true;return}
    if(this.W!==W)this.canvas.width=this.W=W;
    if(this.H!==H)this.canvas.height=this.H=H;
    const f=.413;
    const rw=max(2,Math.round(W*f)),rh=max(2,Math.round(H*f));
    this.force=true;
    if(this.rw===rw&&this.rh===rh)return;
    this.rw=rw;this.rh=rh;
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,this.mirror);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,this.rw,this.rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.mirror,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,this.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,this.rw,this.rh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.depth);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Mirror unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  bindMesh(item,transform){
    const gl=this.gl,p=this.solid;
    if(p.last.model!==transform){gl.uniformMatrix4fv(p.model,false,transform);p.last.model=transform}
    if(this.vao){
      if(item.vao){this.vao.bindVertexArrayOES(item.vao);return}
      item.vao=this.vao.createVertexArrayOES();this.vao.bindVertexArrayOES(item.vao);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,item.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,item.i);
    attrib(gl,p.aPos,3,12,0);attrib(gl,p.aN,3,12,3);attrib(gl,p.aColor,3,12,6);attrib(gl,p.aKind,3,12,9);
  }
  mesh(item,transform=I,side){
    const range=side&&item.sides?.[side];
    if(range?.n===0)return;
    this.bindMesh(item,transform);
    const gl=this.gl;
    gl.drawElements(gl.TRIANGLES,range?range.n:item.n,gl.UNSIGNED_SHORT,range?range.offset:0);
  }
  visible(batch,cam,reflected){
    const gl=this.gl,sign=reflected?-1:1;
    let n=0,end=-1;
    for(const r of batch.ranges){
      if(!cam.sees(r.x,r.z,r.w,r.l,sign*(r.y??1.08),r.h))continue;
      if(end!==r.start){
        if(n===this.counts.length){
          // The remaining span is always safe to draw, even on very dense maps.
          this.counts[n-1]=batch.n-this.offsets[n-1]/2;break;
        }
        this.offsets[n]=r.start*2;this.counts[n++]=0;
      }
      this.counts[n-1]+=r.end-r.start;end=r.end;
    }
    if(!n)return;
    this.bindMesh(batch,I);
    if(n>1&&this.multi)this.multi.multiDrawElementsWEBGL(gl.TRIANGLES,this.counts,0,gl.UNSIGNED_SHORT,this.offsets,0,n);
    else for(let i=0;i<n;i++)gl.drawElements(gl.TRIANGLES,this.counts[i],gl.UNSIGNED_SHORT,this.offsets[i]);
  }
  endMesh(){
    if(this.vao)this.vao.bindVertexArrayOES(null);
    else freeAttrs(this.gl,4);
  }
  common(p,g,cam){
    const gl=this.gl,q=g.car;gl.useProgram(p.prog);
    gl.uniformMatrix4fv(p.vp,false,cam.matrix);
    gl.uniform3fv(p.eye,cam.eye);
    scalar(gl,p,'reverse',g.gear===-1?1:0);scalar(gl,p,'brake',g.brake?1:0);
    if(p.last.frame!==this.frames){
      gl.uniform4f(p.car,q.x,q.z,cos(q.a),sin(q.a));
      const t=q.trailer;
      if(t)gl.uniform4f(p.tow,t.x,t.z,cos(t.a),sin(t.a));
      else gl.uniform4f(p.tow,0,0,0,0);
      if(p.bodySize){
        const b=g.route.bay,roof=g.route.cover;
        gl.uniform4f(p.bodySize,g.spec.half,g.spec.halfL,g.spec.height||1.6,t?1:0);
        gl.uniform4f(p.focus,b.x,b.z,cos(b.a),sin(b.a));
        gl.uniform4f(p.focusSize,b.half,b.halfL,.18,roof?roof.length/2:0);
        if(roof&&!cam.preview)gl.uniform4f(p.awning,roof.x,roof.z,roof.width/2,roof.height-.29);
        else gl.uniform4f(p.awning,0,0,0,0);
      }
      p.last.frame=this.frames;
    }
    if(p.last.spec!==g.spec){
      gl.uniform2f(p.bodyScale,g.spec.sx,g.spec.sz);
      p.last.spec=g.spec;
    }
    // Lighting and surface constants are shared by the windshield, every
    // mirror, front/rear camera and the overhead lens. The studio differs.
    const studio=!!cam.preview,home=!!cam.home;
    if(p.last.stage===this.route&&p.last.studio===studio&&p.last.home===home)return;
    p.last.stage=this.route;p.last.studio=studio;p.last.home=home;
    gl.uniform1f(p.home,Number(home));
    const shop=g.route.place.prop;
    const glow=cam.preview||g.route.place.indoor?0:g.route.light==='night'?1:g.route.light==='dusk'?.46:.14;
    if(shop==='stall')gl.uniform3f(p.shopLight,glow*1.72,glow*.641,glow*.172);
    else if(shop==='bus'||shop==='shop')gl.uniform3f(p.shopLight,glow*.313,glow*.79,glow*.84);
    else gl.uniform3f(p.shopLight,glow*.312,glow*.213,glow*.101);
    gl.uniform1f(p.frontLimit,g.route.place.front??-12.85);
    gl.uniform1f(p.aged,Number(!cam.preview&&g.route.site==='old'));
    gl.uniform1f(p.indoor,Number(cam.preview||!!g.route.place.indoor));
    gl.uniform1f(p.night,Number(!cam.preview&&g.route.light==='night'));
    gl.uniform1f(p.evening,Number(!cam.preview&&g.route.light==='dusk'));
  }
  // Render a single six-sided reflection probe per location. Reuse the
  // mirror framebuffer while it is idle. No readbacks or recursive captures.
  capture(g){
    const gl=this.gl,p=this.solid,cam=new Camera(),b=g.route.bay;
    const size=Math.min(128,2**Math.floor(Math.log2(Math.min(this.rw,this.rh))));
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP,this.probe);
    const cube=gl.TEXTURE_CUBE_MAP,first=gl.TEXTURE_CUBE_MAP_POSITIVE_X;
    for(let i=0;i<6;i++)gl.texImage2D(first+i,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(cube,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(cube,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(cube,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(cube,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);
    gl.viewport(0,0,size,size);gl.scissor(0,0,size,size);
    gl.clearColor(...(g.route.place.indoor?[.19,.23,.27]:g.route.light==='night'?[.046,.08,.13]:g.route.light==='dusk'?[1,.664,.418]:[.63,.802,.949]),1);
    cam.u=cam.v=1;cam.offset=0;
    cam.eye=[b.x,1.16,g.route.street?1.8:-1.05];
    const axes=[
      [[1,0,0],[0,0,-1],[0,-1,0]], [[-1,0,0],[0,0,1],[0,-1,0]],
      [[0,1,0],[1,0,0],[0,0,1]], [[0,-1,0],[1,0,0],[0,0,-1]],
      [[0,0,1],[1,0,0],[0,-1,0]], [[0,0,-1],[-1,0,0],[0,-1,0]]
    ];
    for(let i=0;i<6;i++){
      [cam.front,cam.right,cam.up]=axes[i];
      cam.projection();
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      this.common(p,g,cam);
      scalar(gl,p,'pass',1);scalar(gl,p,'showroom',0);
      scalar(gl,p,'cut',0);scalar(gl,p,'finish',0);scalar(gl,p,'useProbe',0);
      for(const batch of this.parked)this.visible(batch,cam,false);
      this.mesh(this.props);this.mesh(this.deck);this.mesh(this.fittings);if(this.approach)this.mesh(this.approach);
      if(this.awning)this.mesh(this.awning);
      if(this.roof.n)this.mesh(this.roof);
      this.endMesh();
      gl.copyTexSubImage2D(first+i,0,0,0,0,0,size,size);
    }
    gl.generateMipmap(cube);
    gl.texParameteri(cube,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    this.probed=this.route;
  }
  loadRig(route){
    const {cab,van,wheels}=route.build(route.spec),gl=this.gl;
    return {spec:route.spec,cab:upload(gl,cab),van:van&&upload(gl,van),wheels:wheels.map(w=>upload(gl,w))};
  }
  drawRig(g,rig){
    const q=g.car;
    const t=q.trailer,radius=.346*q.spec.wheelScale;
    this.mesh(rig.cab,model(q.x,0,q.z,q.a));
    if(t)this.mesh(rig.van,model(t.x,0,t.z,t.a));
    for(const [i,s] of [[0,-1],[1,1]]){
      for(const zz of [-q.spec.front,q.spec.arm]){
        if(!q.spec.track&&s===1&&zz<0)continue;
        const [x,z]=at(q,s*(zz<0?q.spec.track:q.spec.rearTrack),zz);
        const a=q.a+(zz<0?wheelAngle(g.steer,s,q.spec):0);
        this.mesh(rig.wheels[i],model(x,radius,z,a,-g.travel/radius));
      }
      if(t)for(const dz of [-.46,.46]){
        const [x,z]=at(t,s*.907,t.spec.base-t.spec.hitch+dz);
        this.mesh(rig.wheels[i],model(x,.426,z,t.a,-g.trailerTravel/.425));
      }
    }
  }
  // The depot uses the actual driving meshes. Capture each vehicle once
  // without touching the live camera, selected car or reflection texture.
  portrait(route,canvas){
    const {spec}=route,gl=this.gl,p=this.solid;
    this.portraits??=new Map();
    let pixels=this.portraits.get(spec);
    // Supersample the one-off preview so the print, hubs and roof lines
    // remain readable when CSS scales the card down on narrow screens.
    const factor=this.maxSurface>=960?2:1;
    const w=480*factor,h=232*factor,ctx=canvas.getContext('2d');
    if(!ctx||gl.isContextLost())return;
    if(!pixels){
      const rig=this.loadRig(route),cam=new Camera(),a=spec===tractor?-2.16:-2.29;
      const centreY=({trike:.8,bus:1.36,boxtruck:1.4,tractor:1.64})[spec.id];
      const travel=spec===tractor?midHitch:-spec.arm;
      const car=centre({x:sin(a)*travel,z:-cos(a)*travel,a,trailer:a},spec);
      const g={car,route,spec,gear:0,travel:0,trailerTravel:0,steer:0};
      const tilt=.245,b=cos(tilt),t=sin(tilt);
      cam.preview=true;cam.right=[1,0,0];cam.up=[0,b,-t];cam.front=[0,-t,-b];
      cam.offset=0;cam.u=.268;cam.v=cam.u*h/w;
      let distance=0;
      for(const q of [car,car.trailer].filter(Boolean)){
        for(const i of [-1,1])for(const j of [-1,1])for(const y of [-centreY,centreY]){
          const [x,z]=at(q,i*q.spec.half,j*q.spec.halfL);
          distance=max(distance,max(abs(x)/cam.u,abs(b*y-t*z)/cam.v)*1.035+t*y+b*z);
        }
      }
      cam.eye=[0,centreY+distance*t,distance*b];cam.projection();
      const fb=gl.createFramebuffer(),buffers=[];
      try{
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        for(const [type,slot] of [[gl.RGBA4,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT16,gl.DEPTH_ATTACHMENT]]){
          const r=gl.createRenderbuffer();buffers.push(r);
          gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,type,w,h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,slot,gl.RENDERBUFFER,r);
        }
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return;
        gl.viewport(0,0,w,h);gl.scissor(0,0,w,h);gl.clearColor(0,0,0,0);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        p.last.frame=-1;this.common(p,g,cam);
        for(const [key,value] of Object.entries({pass:1,showroom:1,useProbe:0,cut:0,finish:0}))scalar(gl,p,key,value);
        this.drawRig(g,rig);this.endMesh();
        pixels=ctx.createImageData(w,h);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(pixels.data.buffer));
        this.portraits.set(spec,pixels);
      }finally{
        p.last.frame=-1;p.last.stage=null;
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);
        for(const r of buffers)gl.deleteRenderbuffer(r);
        for(const m of [rig.cab,rig.van,...rig.wheels])this.dispose(m);
      }
    }
    canvas.width=w;canvas.height=h;ctx.putImageData(pixels,0,0);canvas.hidden=false;
  }
  geometry(g,reflected,cam=this.cam){
    const gl=this.gl,q=g.car,p=this.solid;
    gl.bindFramebuffer(gl.FRAMEBUFFER,reflected?this.fb:null);
    const viewport=reflected?[0,0,this.rw,this.rh]:cam.inset?this.inset:[0,0,this.W,this.H];
    gl.viewport(...viewport);
    if(cam.inside&&!reflected)gl.scissor(0,this.lower,this.W,this.H-this.lower);
    else gl.scissor(...viewport);
    gl.clearColor(...(cam.preview?[.314,.359,.406]:g.route.place.indoor?[.11,.131,.154]:g.route.light==='night'?[.075,.112,.187]:g.route.light==='dusk'?[1,.72,.51]:[.609,.809,.955]),1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    this.common(p,g,cam);
    scalar(gl,p,'useProbe',Number(!cam.preview));
    scalar(gl,p,'showroom',Number(!!cam.preview));scalar(gl,p,'pass',reflected?-1:1);scalar(gl,p,'cut',0);scalar(gl,p,'finish',g.route.yard?0:this.custom.finish||0);
    const special=g.route.yard&&!cam.preview&&!cam.workshop;
    if(special){
      // The windshield and bumper lenses sit on the body. Only the
      // two side mirrors and the overhead view can see our own rig.
      if(!cam.inside&&(!cam.inset||['bird','left','right'].includes(cam.kind)))this.drawRig(g,this.rig);
    }else if(cam.inside&&!reflected)this.mesh(this.hood,model(q.x,0,q.z,q.a));
    if(!special&&!cam.inside&&(!cam.inset||['bird','left','right'].includes(cam.kind))){
      this.mesh(this.hero,model(q.x,0,q.z,q.a),cam.kind);
      const {front,arm,track,rearTrack,wheelScale}=this.spec;
      for(const [i,s] of [[0,-1],[1,1]])for(const zz of [-front,arm]){
        const [x,z]=at(q,s*(zz<0?track:rearTrack),zz);
        if(cam.inset&&!cam.sees(x,z,.4,.4,.347,.36))continue;
        const a=q.a+(zz<0?wheelAngle(g.steer,s,this.spec):0);
        this.mesh(this.tyres[i],model(x,.347*wheelScale,z,a,-g.travel/(.346*wheelScale)));
        this.mesh(this.calipers[i],model(x,.347*wheelScale,z,a));
      }
    }
    if(cam.home)this.mesh(this.showroom);
    if(cam.preview){this.endMesh();return}
    // A parked vehicle can block a low chase camera too. Pedestrians
    // remain fully visible, including when they step close to the rig.
    scalar(gl,p,'finish',0);
    scalar(gl,p,'cut',cam.eye[1]>3?1:0);
    for(const batch of this.parked)this.visible(batch,cam,reflected);
    scalar(gl,p,'cut',0);
    const y=reflected?-1.08:1.08;
    g.traffic.forEach((o,i)=>{
      if(o.type){
        const c=abs(o.b.c),s=abs(o.b.s);
        if(!cam.sees(o.x,o.z,c*o.b.hw+s*o.b.hl,s*o.b.hw+c*o.b.hl,y))return;
        const v=vehicle(o.type);
        gl.uniform4f(p.hubs,v.track,.347*v.wheelScale,o.roll,o.steering);
        gl.uniform3f(p.axles,-v.front,v.arm,v.rearTrack);
        scalar(gl,p,'reverse',Number(o.reversing&&o.walking||false));
        scalar(gl,p,'brake',Number(!o.walking||!!o.slowing));
        this.mesh(this.pool.get(o.plate),model(o.x,0,o.z,o.a));
        return;
      }
      const wheels=o.role&&o.role!=='foot'&&o.role!=='runner',run=o.walking&&(o.runs||o.role==='runner');
      if(!cam.sees(o.x,o.z,wheels?1.2:.55,wheels?1.2:.55,y))return;
      const distance=o.steps??o.path;
      const phase=(distance/gaitLength(run)+(o.phase||0))%1;
      const frame=wheels?Math.floor(distance*5)%8:o.gesture??(o.wait&&o.response==='phone'?-1:o.walking?(Math.floor(phase*24)+.5)/2:0);
      const v=run?4:o.variant,key=wheels?o.role+frame:run?320+frame:v*32+frame;
      if(!this.people.has(key)){
        // Uploading an element buffer changes the active VAO's binding.
        this.endMesh();this.people.set(key,upload(gl,wheels?rider(o.role,frame):walker(frame,v,run)));
      }
      this.mesh(this.people.get(key),model(o.x,o.footway?.122:0,o.z,o.a));
    });
    scalar(gl,p,'cut',cam.eye[1]>3?1:0);
    scalar(gl,p,'reverse',0);scalar(gl,p,'brake',0);
    this.visible(this.props,cam,reflected);this.visible(this.deck,cam,reflected);
    this.visible(this.fittings,cam,reflected);
    if(this.approach)this.visible(this.approach,cam,reflected);
    if(this.awning&&cam.eye[1]<=g.route.cover.height)this.mesh(this.awning);
    if(cam.eye[1]<3.4&&this.roof.n){
      this.visible(this.roof,cam,reflected);
      if(g.route.site==='lift')for(const [j,o] of g.route.parked.slice(0,3).entries()){
        const x=[-1,1,2][j]*2.68;
        if(cam.sees(x,2.4,1.16,2.63,3.44,1.1))this.mesh(this.pool.get(o.plate),model(x,2.36,2.4));
      }
    }
    this.endMesh();
  }
  draw(g,dt,time){
    const gl=this.gl,cam=this.cam;
    this.frames++;
    if(cam.workshop)g=Object.assign(Object.create(g),{spec:this.spec,travel:0,steer:0,gear:0,brake:false,
      car:cam.preview?{x:0,z:0,a:0}:{x:g.car.x,z:g.car.z,a:g.car.a,spec:this.spec}});
    if(cam.home){
      if(!this.showroom)this.showroom=upload(gl,showroom());
      g={...g,spec:this.spec,car:{x:0,z:0,a:-2.29+(cam.turn||0)},travel:0,steer:0,gear:0,brake:0};
    }
    if(cam.preview)this.preview(g.route);
    else{
      this.layout(g.route,g.traffic);
      if(this.probed!==this.route)this.capture(g);
    }
    if(cam.inside){
      if(this.touch&&this.h>this.w)cam.look=cam.aim=0;
      const blend=this.reduce?1:1-Math.exp(-dt*17);
      const target=cam.aim||0;
      cam.look=abs(target-cam.look)<1e-6?target:cam.look+(target-cam.look)*blend;
    }
    cam.frame(g,this.w,this.h,dt);
    if(!cam.preview){
      const data=this.fx.build(g,time,this.reduce);
      this.fxCount=data.length/7;
      if(this.fx.dirty){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.fxV);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,this.fx.dirty===data.length?data:data.subarray(0,this.fx.dirty));
      }
    }
    if(cam.preview||g.route.site==='mall')this.geometry(g,true);
    if(cam.inside){
      this.birdPin=null;
      this.views=lenses(this.w,this.h,cam.look||0,cam.feed==='auto'?g.gear<0:cam.feed==='back',cam.workshop,g.spec.id,this.touch);
      // Only the windshield is visible above the opaque dash. All live video
      // cut-outs get their own full resolution passes immediately afterwards.
      this.lower=max(0,Math.floor(this.H*(1-this.views.base/this.h))-3);
      cam.cropBottom(this.lower/this.H);
    }
    this.force=false;
    this.paint(g,cam,time);
    if(cam.inside){
      const sx=this.W/this.w,sy=this.H/this.h;
      for(const [kind,[x,y,w,h]] of this.views.frames){
        this.inset=[Math.floor(x*sx),Math.floor((this.h-y-h)*sy),Math.ceil(w*sx)+1,Math.ceil(h*sy)+1];
        this.lens.lens(g,kind,w,h);
        if(kind==='back'&&this.views.legacy)this.analogue(g,time);
        else this.paint(g,this.lens,time);
        if(kind==='bird'&&g.hint>0){
          const [u,v]=this.lens.project(g.target.x,g.target.z);
          this.birdPin=[x+u,y+v];
        }
      }
    }
  }
  // Render the live rear lens at the sensor's effective resolution.
  // Scale on the GPU. Neither the mirrors nor the main view are filtered.
  analogue(g,time){
    const gl=this.gl,viewport=this.inset,[x,y,w,h]=viewport;
    const width=Math.min(this.spec.id==='van'?112:156,Math.ceil(w*.72)),height=Math.round(width*h/w);
    this.inset=[x,y,width,height];this.paint(g,this.lens,time);this.inset=viewport;
    if(!this.monitor){
      this.monitor=program(gl,shaders.monitorVert,shaders.monitorFrag);
      this.quad=buffer(gl,new Float32Array([-1,-1,1,-1,-1,1,1,1]));
      this.video=gl.createTexture();
    }
    const p=this.monitor;
    gl.useProgram(p.prog);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,this.video);
    if(p.w!==width||p.h!==height){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,width,height,0,gl.RGB,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      gl.uniform1i(p.video,6);gl.uniform1f(p.pixel,1/width);p.w=width;p.h=height;
    }
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,x,y,width,height);
    gl.viewport(...viewport);gl.scissor(...viewport);gl.disable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);attrib(gl,p.xy,2,2,0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);freeAttrs(gl,1);gl.enable(gl.DEPTH_TEST);
  }
  paint(g,cam,time){
    const gl=this.gl;
    this.geometry(g,false,cam);
    const p=this.road;this.common(p,g,cam);
    if(!cam.inset){
      if(p.last.width!==this.W||p.last.height!==this.H){
        gl.uniform2f(p.resolution,this.W,this.H);
        p.last.width=this.W;p.last.height=this.H;
      }
      scalar(gl,p,'shine',Number(cam.preview||g.route.site==='mall'));
      scalar(gl,p,'street',Number(!!g.route.street));
      const bay=g.route.bay;
      if(p.last.bay!==bay){
        gl.uniform4f(p.bay,bay.x,bay.z,cos(bay.a),sin(bay.a));
        gl.uniform2f(p.bounds,bay.half,bay.halfL);
        p.last.bay=bay;
      }
      scalar(gl,p,'settled',g.fit.inside?1:g.route.paint*.12);
      scalar(gl,p,'preview',Number(!!cam.preview));
    }
    scalar(gl,p,'rear',cam.inset?1:0);
    const extended=cam.preview||g.route.street||g.route.lane;
    gl.bindBuffer(gl.ARRAY_BUFFER,extended?g.route.lane&&!cam.preview?this.driveBase:this.studioBase:this.base);attrib(gl,p.xz,2,2,0);
    gl.drawArrays(gl.TRIANGLES,0,extended?6:this.verts);freeAttrs(gl,1);
    if(!cam.preview&&this.awning&&cam.eye[1]>g.route.cover.height){
      // Draw the whole overhead sheet after the ground. Its colour fades
      // evenly, while solid posts and the shadow remain on the road.
      const solid=this.solid;
      gl.useProgram(solid.prog);scalar(gl,solid,'cut',0);
      scalar(gl,solid,'opacity',cam.top||cam.kind==='bird'?.058:.123);
      gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      this.mesh(this.awning);this.endMesh();
      gl.disable(gl.BLEND);gl.depthMask(true);scalar(gl,solid,'opacity',1);
    }
    if(cam.preview||cam.inset&&!['front','back','bird'].includes(cam.kind))return;
    const fx=this.effect;
    gl.useProgram(fx.prog);gl.uniformMatrix4fv(fx.vp,false,cam.matrix);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.fxV);
    attrib(gl,fx.position,3,7,0);attrib(gl,fx.tint,4,7,3);
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES,0,this.fxCount);
    gl.disable(gl.BLEND);gl.depthMask(true);freeAttrs(gl,2);
  }
}
