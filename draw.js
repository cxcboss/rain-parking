import {streetscape} from './streetscape.js';
import {loadGT,assembleGT} from './grandtour.js';
import {atlas,plateTexture} from './signs.js';
import {lenses} from './cabin.js';
import * as shaders from './shaders.js';
import {Mesh,rgb,bonnet,player,touring,tyre,caliper,fixedCar,walker} from './mesh.js';
import {surroundings,overhead,furniture} from './district.js';
import {showroom} from './showroom.js';
import {Camera} from './camera.js';
import {pavement} from './pavement.js';
import {vehicle} from './vehicles.js';
import {LINE_WIDTH,abs,min,max,sin,cos,arc,centre,at,clip,wheelAngle} from './lot.js';
const I=[1,0,0,0,1,0,0,0,1];
const ZERO=[0,0,0];
const model=(yaw,spin=0)=>{
  const c=cos(yaw),s=sin(yaw),p=cos(spin),q=sin(spin);
  return [c,0,s,-s*q,p,c*q,-s*p,-q,c*p];
};
const resource=(name)=>new Promise((ok,fail)=>{
  const t=new Image();t.onload=()=>ok(t);t.onerror=()=>fail(new Error(name));t.src=new URL(name+'.webp',import.meta.url).href;
});
export const maps=()=>Promise.all([resource('ripple'),resource('studio'),loadGT()]);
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
  const p={prog};
  for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_ATTRIBUTES);i++){
    const a=gl.getActiveAttrib(prog,i);p[a.name]=gl.getAttribLocation(prog,a.name)
  }
  for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){
    const a=gl.getActiveUniform(prog,i);p[a.name]=gl.getUniformLocation(prog,a.name)
  }
  return p;
}
function buffer(gl,data,target=gl.ARRAY_BUFFER,mode=gl.STATIC_DRAW){
  const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,mode);return b;
}
function upload(gl,source){
  if(source.data.length/12>65535)throw Error('mesh too large');
  return {v:buffer(gl,new Float32Array(source.data)),i:buffer(gl,new Uint16Array(source.index),gl.ELEMENT_ARRAY_BUFFER),n:source.index.length};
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
class Effects{
  constructor(){
    this.f=new Float32Array(7*6*1280);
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
    if(g.hint>0){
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
    if(g.index===0&&!g.ended){
      const dir=g.gear||(g.route.setup?1:entry);
      const {spec}=g,z=-(dir*spec.halfL+spec.arm),w=spec.half;
      // Reuse the prediction on the rear display and when holding still.
      const key=[spec.id,g.index,g.revision,q.x,q.z,q.a,g.steer,dir];
      if(this.prediction&&key.every((k,i)=>k===this.prediction.key[i])){
        this.f.set(this.prediction.lines,this.n);this.n+=this.prediction.lines.length;
      }else{
        const offset=this.n;
        const loc=(ds,s)=>at(arc(g.pose,ds*dir,g.steer,spec),s*w,z);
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
    for(const o of g.traffic){
      // Vertex alpha feathers the contact patch, including inside the mirrors.
      const w=o.type?o.width*.435:.215,l=o.type?o.length*.447:.211;
      const patch=(shift,opacity)=>{
        const inside=[.02,.031,.057,opacity],outside=[.02,.031,.057,0];
        const point=(a,edge)=>{
          const f=t=>o.type?Math.sign(t)*Math.sqrt(Math.abs(t)):t;
          const dx=f(cos(a))*(w+edge),dz=f(sin(a))*(l+edge);
          const [x,z]=at(o,dx,dz);
          const scale=shift*(1-(x-o.x)/(o.type?3:.49));
          return [x-scale,o.footway?.137:.018,z+.58*scale];
        };
        const centre=[o.x-shift,o.footway?.137:.018,o.z+shift*.58];
        let prev=point(0,0),outer=point(0,.292);
        for(let i=1;i<=16;i++){
          const a=i*Math.PI/8,next=point(a,0),b=point(a,.292);
          this.vertex(centre,inside);this.vertex(prev,inside);this.vertex(next,inside);
          this.quad(prev,next,b,outer,inside,outside);
          prev=next;outer=b;
        }
      };
      if(sun)patch(sun*.51,o.type?.158:.244);
      patch(0,o.type?(g.route.light==='night'?.39:.475):.445);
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
    this.solid=program(gl,shaders.solidVert,shaders.solidFrag);
    this.road=program(gl,shaders.roadVert,shaders.roadFrag);
    this.effect=program(gl,shaders.effectVert,shaders.effectFrag);
    this.gt=art[2];
    // Older WebGL devices can cap a texture at 2048. Keep the full tile set
    // and use the same scale for subsequent plate edits.
    this.atlasScale=Math.min(1,gl.getParameter(gl.MAX_TEXTURE_SIZE)/4096);

    this.textures=[null,...art.slice(0,2).map((im,i)=>baseTexture(gl,im,i+1,true))];
    this.people=new Map();
    this.calipers=[-1,1].map(s=>upload(gl,caliper(s)));
    // Small tiles avoid precision loss when the near plane cuts through
    // the road directly under the driver and the rear camera.
    const tiles=[];
    const pitch=.75;
    for(let j=0;j<27;j++)for(let i=-16;i<16;i++){
      const x=i*pitch,z=-13.5+j*pitch;
      tiles.push(x,z,x+pitch,z,x,z+pitch,x,z+pitch,x+pitch,z,x+pitch,z+pitch);
    }
    this.base=buffer(gl,new Float32Array(tiles));this.verts=tiles.length/2;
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
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  dispose(item){
    if(item){
      if(item.vao)this.vao.deleteVertexArrayOES(item.vao);
      this.gl.deleteBuffer(item.v);this.gl.deleteBuffer(item.i);
    }
  }
  tune(custom){
    const gl=this.gl;
    const p=this.solid;
    gl.useProgram(p.prog);
    gl.uniform3fv(p.bodyPaint,rgb(custom.paint));
    gl.uniform3fv(p.seatTint,rgb(parseInt((custom.trim||'#948071').slice(1),16)));
    gl.uniform3fv(p.wheelTint,rgb(parseInt((custom.wheel||'#171d25').slice(1),16)));
    gl.uniform3fv(p.decalTint,rgb([0,0xf5f2e5,0x192636,0xffc64a][custom.sticker]||0));
    if(!this.hero||this.custom.model!==custom.model||this.custom.kit!==custom.kit||this.custom.sticker!==custom.sticker){
      this.spec=vehicle(custom.model);
      const gt=this.spec.id==='gt'?this.gt&&assembleGT(this.gt,custom):touring(this.spec,custom);
      this.dispose(this.glass);
      const glass=gt&&(gt.glass||this.gt.glass);
      this.glass=glass&&upload(gl,glass);
      this.dispose(this.hero);this.hero=upload(gl,gt?gt.body:player(custom));
      this.dispose(this.hood);this.hood=upload(gl,gt?gt.hood:bonnet(custom.paint,custom.sticker));
    }
    if(this.custom?.rim!==custom.rim){
      this.tyres?.forEach(m=>this.dispose(m));this.tyres=[-1,1].map(s=>upload(gl,tyre(s,true,custom.rim)));
    }
    if(this.textures[3]&&custom.plate&&this.custom?.plate!==custom.plate){
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.textures[3]);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,plateTexture(custom.plate,this.atlasScale));
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    this.custom={...custom};this.force=true;
  }
  layout(route,traffic){
    // Street drivers can change model and paint on restart. Rebuild only
    // those meshes, retaining the street, baked deck and parked-car batches.
    if(route.street&&this.route===route&&this.drivers!==traffic){
      for(const o of traffic)if(o.cycle){
        this.dispose(this.pool.get(o.plate));
        this.pool.set(o.plate,upload(this.gl,fixedCar(o)));
      }
    }
    this.drivers=traffic;
    if(this.route===route)return;
    const gl=this.gl;
    this.route=route;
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
      const body=fixedCar(o);
      if(route.site==='lift'&&j<3)this.pool.set(o.plate,upload(gl,body));
      if(batch.data.length+body.data.length>65535*12)flush();
      const start=batch.index.length;
      for(let k=9;k<body.data.length;k+=12){
        if(body.data[k]===1||body.data[k]===2)body.data[k+1]=-o.wear;
      }
      batch.join(body,o.x,0,o.z,o.a);
      const c=abs(cos(o.a)),s=abs(sin(o.a));
      ranges.push({x:o.x,z:o.z,w:(o.width*c+o.length*s)*.5+.02,l:(o.length*c+o.width*s)*.5+.02,start,end:batch.index.length});
    }
    flush();
    for(const o of traffic)if(o.type)this.pool.set(o.plate,upload(gl,fixedCar(o)));
    for(const m of [this.props,this.deck,this.roof,this.fittings])this.dispose(m);
    this.fittings=upload(gl,streetscape(route));
    this.props=upload(gl,furniture(route));this.deck=upload(gl,surroundings(route));this.roof=upload(gl,overhead(route));
    for(const [unit,source] of [[0,pavement(route)],[3,atlas(route,this.custom.plate,this.atlasScale)]]){
      if(this.textures[unit])gl.deleteTexture(this.textures[unit]);
      this.textures[unit]=baseTexture(gl,source,unit,false);
    }
    this.force=true;
  }
  size(w,h){
    this.w=w;this.h=h;
    const gl=this.gl,cap=1.78,budget=1440000;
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
  bindMesh(item,pos,rotation){
    const gl=this.gl,p=this.solid;
    gl.uniform3fv(p.origin,pos);gl.uniformMatrix3fv(p.model,false,rotation);
    if(this.vao){
      if(item.vao){this.vao.bindVertexArrayOES(item.vao);return}
      item.vao=this.vao.createVertexArrayOES();this.vao.bindVertexArrayOES(item.vao);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,item.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,item.i);
    attrib(gl,p.aPos,3,12,0);attrib(gl,p.aN,3,12,3);attrib(gl,p.aColor,3,12,6);attrib(gl,p.aKind,3,12,9);
  }
  mesh(item,pos=ZERO,rotation=I){
    this.bindMesh(item,pos,rotation);
    const gl=this.gl;
    gl.drawElements(gl.TRIANGLES,item.n,gl.UNSIGNED_SHORT,0);
  }
  drawParked(batch,cam,reflected){
    const gl=this.gl;
    let from=-1,end=0,bound=false;
    for(const r of batch.ranges){
      if(cam.sees(r.x,r.z,r.w,r.l,reflected?-1.08:1.08)){
        if(!bound){this.bindMesh(batch,ZERO,I);bound=true}
        if(from<0)from=r.start;
        end=r.end;
      }else if(from>=0){
        gl.drawElements(gl.TRIANGLES,end-from,gl.UNSIGNED_SHORT,from*2);from=-1;
      }
    }
    if(from>=0)gl.drawElements(gl.TRIANGLES,end-from,gl.UNSIGNED_SHORT,from*2);
  }
  endMesh(){
    if(this.vao)this.vao.bindVertexArrayOES(null);
    else freeAttrs(this.gl,4);
  }
  common(p,g,cam){
    const gl=this.gl,q=g.car;gl.useProgram(p.prog);
    gl.uniformMatrix4fv(p.vp,false,cam.matrix);
    gl.uniform2f(p.bodyScale,this.spec.sx,this.spec.sz);
    gl.uniform4f(p.car,q.x,q.z,cos(q.a),sin(q.a));gl.uniform3fv(p.eye,cam.eye);
    gl.uniform1f(p.reverse,g.gear===-1?1:0);gl.uniform1f(p.brake,g.brake?1:0);
    gl.uniform1i(p.ripple,1);
    gl.uniform1f(p.home,Number(!!cam.home));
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
      gl.uniform1i(p.studio,2);gl.uniform1i(p.signs,3);gl.uniform1i(p.room,5);
      gl.uniform1f(p.pass,1);gl.uniform1f(p.showroom,0);gl.uniform1f(p.opacity,1);
      gl.uniform1f(p.cut,0);gl.uniform1f(p.finish,0);gl.uniform1f(p.useProbe,0);
      for(const batch of this.parked)this.drawParked(batch,cam,false);
      this.mesh(this.props);this.mesh(this.deck);this.mesh(this.fittings);
      if(this.roof.n)this.mesh(this.roof);
      this.endMesh();
      gl.copyTexSubImage2D(first+i,0,0,0,0,0,size,size);
    }
    gl.generateMipmap(cube);
    gl.texParameteri(cube,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    this.probed=g.route;
  }
  geometry(g,reflected,cam=this.cam){
    const gl=this.gl,q=g.car,p=this.solid;
    gl.bindFramebuffer(gl.FRAMEBUFFER,reflected?this.fb:null);
    const viewport=reflected?[0,0,this.rw,this.rh]:cam.inset?this.inset:[0,0,this.W,this.H];
    gl.viewport(...viewport);gl.scissor(...viewport);
    gl.clearColor(...(cam.preview?[.314,.359,.406]:g.route.place.indoor?[.11,.131,.154]:g.route.light==='night'?[.075,.112,.187]:g.route.light==='dusk'?[1,.72,.51]:[.609,.809,.955]),1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    this.common(p,g,cam);gl.uniform1i(p.studio,2);gl.uniform1i(p.signs,3);
    gl.uniform1i(p.room,5);gl.uniform1f(p.useProbe,Number(!cam.preview));
    gl.uniform1f(p.showroom,Number(!!cam.preview));gl.uniform1f(p.pass,reflected?-1:1);gl.uniform1f(p.cut,0);gl.uniform1f(p.opacity,1);gl.uniform1f(p.finish,this.custom.finish||0);
    if(cam.inside&&!reflected)this.mesh(this.hood,[q.x,0,q.z],model(q.a));
    if(!cam.inside&&(!cam.inset||['bird','left','right'].includes(cam.kind))){
      this.mesh(this.hero,[q.x,0,q.z],model(q.a));
      const {front,arm,track}=this.spec;
      for(const [i,s] of [[0,-1],[1,1]])for(const zz of [-front,arm]){
        const [x,z]=at(q,s*track,zz);
        const a=q.a+(zz<0?wheelAngle(g.steer,s,this.spec):0);
        this.mesh(this.tyres[i],[x,.347,z],model(a,-g.travel/.346));
        this.mesh(this.calipers[i],[x,.347,z],model(a));
      }
    }
    if(cam.home)this.mesh(this.showroom);
    if(this.glass&&!cam.inside&&(!cam.inset||['bird','left','right'].includes(cam.kind))){
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      this.mesh(this.glass,[q.x,0,q.z],model(q.a));
      gl.disable(gl.BLEND);
    }
    if(cam.preview){this.endMesh();return}
    // Occlusion cuts apply only to structures. Keep vehicles and people intact.
    gl.uniform1f(p.finish,0);
    for(const batch of this.parked)this.drawParked(batch,cam,reflected);
    const y=reflected?-1.08:1.08;
    g.traffic.forEach((o,i)=>{
      if(o.type){
        const c=abs(o.b.c),s=abs(o.b.s);
        if(!cam.sees(o.x,o.z,c*o.b.hw+s*o.b.hl,s*o.b.hw+c*o.b.hl,y))return;
        gl.uniform4f(p.hubs,o.width/1.886,o.length/4.402,o.roll,o.steering);
        gl.uniform1f(p.reverse,Number(o.reversing&&o.walking||false));
        gl.uniform1f(p.brake,Number(!o.walking||!!o.slowing));
        this.mesh(this.pool.get(o.plate),[o.x,0,o.z],model(o.a));
        return;
      }
      if(!cam.sees(o.x,o.z,.55,.55,y))return;
      const frame=o.wait&&o.response==='phone'?-1:o.walking?Math.floor(o.path*8)%12:0,v=o.variant,key=v*20+frame;
      if(!this.people.has(key)){
        // Uploading an element buffer changes the active VAO's binding.
        this.endMesh();this.people.set(key,upload(gl,walker(frame,v)));
      }
      this.mesh(this.people.get(key),[o.x,o.footway?.122:0,o.z],model(o.a));
    });
    gl.uniform1f(p.cut,cam.eye[1]>3?1:0);
    gl.uniform1f(p.reverse,0);gl.uniform1f(p.brake,0);
    this.mesh(this.props);this.mesh(this.deck);this.mesh(this.fittings);
    if(cam.eye[1]<3.4&&this.roof.n){
      this.mesh(this.roof);
      if(g.route.site==='lift')for(const [j,o] of g.route.parked.slice(0,3).entries()){
        this.mesh(this.pool.get(o.plate),[[-1,1,2][j]*2.68,2.36,2.4],model(0));
      }
    }
    this.endMesh();
  }
  draw(g,dt,time){
    const gl=this.gl,cam=this.cam;
    this.frames++;
    if(cam.workshop)g=Object.assign(Object.create(g),{spec:this.spec,travel:0,steer:0,gear:0,brake:false});
    if(cam.home){
      if(!this.showroom)this.showroom=upload(gl,showroom());
      g={...g,car:{x:0,z:0,a:-2.29+(cam.turn||0)},travel:0,steer:0,gear:0,brake:0};
    }
    this.layout(g.route,g.traffic);
    if(this.probed!==g.route)this.capture(g);
    if(cam.inside){
      const blend=this.reduce?1:1-Math.exp(-dt*17);
      cam.look+=((cam.aim||0)-cam.look)*blend;
    }
    cam.frame(g,this.w,this.h,dt);
    if(!cam.preview){
      const data=this.fx.build(g,time,this.reduce);
      this.fxCount=data.length/7;
      gl.bindBuffer(gl.ARRAY_BUFFER,this.fxV);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
    }
    if(cam.preview||g.route.site==='mall')this.geometry(g,true);
    this.force=false;
    this.paint(g,cam,time);
    if(cam.inside){
      this.views=lenses(this.w,this.h,cam.look||0,cam.feed==='auto'?g.gear<0:cam.feed==='back',cam.workshop);
      const sx=this.W/this.w,sy=this.H/this.h;
      for(const [kind,[x,y,w,h]] of this.views.frames){
        this.inset=[Math.floor(x*sx),Math.floor((this.h-y-h)*sy),Math.ceil(w*sx)+1,Math.ceil(h*sy)+1];
        this.lens.lens(g,kind,w,h);this.paint(g,this.lens,time);
        if(kind==='bird'&&g.hint>0){
          const [u,v]=this.lens.project(g.route.bay.x,g.route.bay.z);
          this.birdPin=[x+u,y+v];
        }
      }
    }
  }
  paint(g,cam,time){
    const gl=this.gl;
    this.geometry(g,false,cam);
    const p=this.road;this.common(p,g,cam);gl.uniform1i(p.deck,0);gl.uniform1i(p.mirror,4);
    gl.uniform2f(p.resolution,this.W,this.H);gl.uniform1f(p.shine,Number(cam.preview||g.route.site==='mall'));
    gl.uniform1f(p.rear,cam.inset?1:0);gl.uniform1f(p.street,Number(g.route.street));
    const bay=g.route.bay;
    gl.uniform4f(p.bay,bay.x,bay.z,cos(bay.a),sin(bay.a));
    gl.uniform2f(p.bounds,bay.half,bay.halfL);
    gl.uniform1f(p.settled,g.fit.inside?1:g.route.paint*.12);
    gl.uniform1f(p.preview,Number(!!cam.preview));
    const extended=cam.preview||g.route.street;
    gl.bindBuffer(gl.ARRAY_BUFFER,extended?this.studioBase:this.base);attrib(gl,p.xz,2,2,0);
    gl.drawArrays(gl.TRIANGLES,0,extended?6:this.verts);freeAttrs(gl,1);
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
