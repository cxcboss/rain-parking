import {atlas} from './signs.js';
import {lenses} from './cabin.js';
import * as shaders from './shaders.js';
import {bonnet,player,tyre,fixedCar,walker} from './mesh.js';
import {surroundings,overhead,furniture} from './district.js';
import {compact} from './stream.js';
import {Camera} from './camera.js';
import {pavement} from './pavement.js';
import {CAR,abs,min,max,sin,cos,arc,centre,at,clip} from './lot.js';
const I=[1,0,0,0,1,0,0,0,1];
const ZERO=[0,0,0];
const model=(yaw,spin=0)=>{
  const c=cos(yaw),s=sin(yaw),p=cos(spin),q=sin(spin);
  return [c,0,s,-s*q,p,c*q,-s*p,-q,c*p];
};
const resource=(name)=>new Promise((ok,fail)=>{
  const t=new Image();t.onload=()=>ok(t);t.onerror=()=>fail(new Error(name));t.src=new URL(name+'.webp',import.meta.url).href;
});
export const maps=()=>Promise.all(['ripple','studio'].map(resource));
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
  build(g,cam,time,reduce){
    this.n=0;
    const q=g.car;
    const {bay,paint,dir:entry}=g.route;
    const bright=[.44,1,.87,paint*(.78+(reduce?0:.15*sin(time*2.87)))];
    if(paint)for(const side of [-1,1])for(const end of [-1,1]){
      const x=side*bay.half,z=end*bay.halfL;
      this.stroke(at(bay,x,z),at(bay,x,z-.58*end),.112,bright);
      this.stroke(at(bay,x,z),at(bay,x-.47*side,z),.112,bright);
    }
    if(!g.ended){
      const dir=g.gear||(g.route.setup?1:entry);
      const z=-(dir*CAR.halfL+CAR.arm),w=CAR.half;
      // Reuse the prediction on the rear display and when holding still.
      const key=[g.index,g.revision,q.x,q.z,q.a,g.steer,dir];
      if(this.prediction&&key.every((k,i)=>k===this.prediction.key[i])){
        this.f.set(this.prediction.lines,this.n);this.n+=this.prediction.lines.length;
      }else{
        const offset=this.n;
        const loc=(ds,s)=>at(arc(g.pose,ds*dir,g.steer),s*w,z);
        for(let k=0;k<18;k++){
          const d=.149+k*.242,p=arc(g.pose,d*dir,g.steer),gap=g.clear(centre(p),g.steer).d;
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
    for(const o of g.traffic){
      const w=o.type?o.width/2:.26,l=o.type?o.length/2:.25;
      for(const d of [.042,.136]){
        const point=(x,z)=>{const [u,v]=at(o,x*(w+d),z*(l+d));return [u,.018,v]};
        if(o.type)this.quad(point(-1,-1),point(-1,1),point(1,1),point(1,-1),[.025,.04,.04,.31]);
        else for(let j=0;j<12;j++){
          const a=j*Math.PI/6,b=(j+1)*Math.PI/6;
          this.quad(point(0,0),point(cos(a),sin(a)),point(cos(b),sin(b)),point(0,0),[.025,.04,.04,.24]);
        }
      }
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
    this.pool=new Map();
    this.solid=program(gl,shaders.solidVert,shaders.solidFrag);
    this.road=program(gl,shaders.roadVert,shaders.roadFrag);
    this.effect=program(gl,shaders.effectVert,shaders.effectFrag);
    this.textures=[null,...art.map((im,i)=>baseTexture(gl,im,i+1,true))];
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
    this.studioBase=buffer(gl,new Float32Array([-39,-39,39,-39,-39,39,-39,39,39,-39,39,39]));
    this.fx=new Effects();this.fxV=buffer(gl,this.fx.f.byteLength,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);
    this.fb=gl.createFramebuffer();this.mirror=gl.createTexture();this.depth=gl.createRenderbuffer();
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,this.mirror);
    for(const cap of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,cap,gl.LINEAR);
    for(const cap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,cap,gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);gl.depthFunc(gl.LEQUAL);
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    // Start conservatively on anonymous or software GPUs.
    const renderer=info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
    this.swiftShader=/swiftshader/i.test(renderer);
    this.compact=!renderer||this.swiftShader||/llvmpipe|softpipe|software rasterizer|microsoft basic render|^webkit webgl$/i.test(renderer);
    this.maxSurface=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);

    // Start SwiftShader at its sustained budget before allocating either surface.
    // A hidden renderer name alone does not identify software rendering.
    this.quality=this.swiftShader?-1:this.compact?0:1;this.frames=0;this.deltas=[];this.isLite=false;
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  dispose(item){
    if(item){this.gl.deleteBuffer(item.v);this.gl.deleteBuffer(item.i)}
  }
  tune(custom){
    const gl=this.gl;
    if(this.custom?.paint!==custom.paint||this.custom?.kit!==custom.kit||this.custom?.sticker!==custom.sticker){
      this.dispose(this.hero);this.dispose(this.hood);
      this.hero=upload(gl,player(custom));this.hood=upload(gl,bonnet(custom.paint,custom.sticker));
    }
    if(this.custom?.rim!==custom.rim){
      this.tyres?.forEach(m=>this.dispose(m));this.tyres=[-1,1].map(s=>upload(gl,tyre(s,true,custom.rim)));
    }
    this.custom={...custom};this.force=true;
  }
  layout(route){
    if(this.route===route)return;
    const gl=this.gl;
    this.route=route;
    for(const {glmesh,small} of this.pool.values()){this.dispose(glmesh);this.dispose(small)}
    this.pool.clear();
    for(const o of [...route.parked,...route.actors]){
      if(!o.type)continue;
      const small=compact(o.color,Number(['suv','van','trail','mini','mpv'].includes(o.type)));
      this.pool.set(o.plate,{glmesh:upload(gl,fixedCar(o)),small:upload(gl,fixedCar(o,small))});
    }
    for(const m of [this.props,this.deck,this.roof])this.dispose(m);
    this.props=upload(gl,furniture(route));this.deck=upload(gl,surroundings(route));this.roof=upload(gl,overhead(route));
    for(const [unit,source] of [[0,pavement(route)],[3,atlas(route)]]){
      if(this.textures[unit])gl.deleteTexture(this.textures[unit]);
      this.textures[unit]=baseTexture(gl,source,unit,false);
    }
    this.force=true;
  }
  size(w,h,adapt=false){
    this.w=w;this.h=h;
    const gl=this.gl,cap=this.quality===1?1.78:this.quality===0?1.14:this.quality===-1?.84:.73;
    const middle=this.compact?395000:569000;
    const budget=this.quality===1?1440000:this.quality===0?middle:this.quality===-1?513000:375000;
    const scale=min(devicePixelRatio||1,cap,Math.sqrt(budget/(w*h)),this.maxSurface/max(w,h));
    const W=max(1,Math.round(w*scale)),H=max(1,Math.round(h*scale));
    if(this.W===W&&this.H===H&&this.surfaceQuality===this.quality){this.force=true;return}
    this.surfaceQuality=this.quality;
    if(this.W!==W)this.canvas.width=this.W=W;
    if(this.H!==H)this.canvas.height=this.H=H;
    this.syncSurface=!adapt;
    const f=this.quality===-2?.25:this.quality<0?.32:.413;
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
  mesh(item,pos=ZERO,rotation=I){
    const gl=this.gl,p=this.solid;
    gl.uniform3fv(p.origin,pos);gl.uniformMatrix3fv(p.model,false,rotation);
    gl.bindBuffer(gl.ARRAY_BUFFER,item.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,item.i);
    attrib(gl,p.aPos,3,12,0);attrib(gl,p.aN,3,12,3);attrib(gl,p.aColor,3,12,6);attrib(gl,p.aKind,3,12,9);
    gl.drawElements(gl.TRIANGLES,item.n,gl.UNSIGNED_SHORT,0);
  }
  common(p,g,cam){
    const gl=this.gl,q=g.car;gl.useProgram(p.prog);
    gl.uniformMatrix4fv(p.vp,false,cam.matrix);
    gl.uniform4f(p.car,q.x,q.z,cos(q.a),sin(q.a));gl.uniform3fv(p.eye,cam.eye);
    gl.uniform1f(p.reverse,g.gear===-1?1:0);gl.uniform1f(p.brake,g.brake?1:0);
    gl.uniform1i(p.ripple,1);
    gl.uniform1f(p.indoor,Number(cam.preview||!!g.route.place.indoor));
    gl.uniform1f(p.night,Number(!cam.preview&&g.route.light==='night'));
    gl.uniform1f(p.evening,Number(!cam.preview&&g.route.light==='dusk'));
  }
  geometry(g,reflected,cam=this.cam){
    const gl=this.gl,q=g.car,p=this.solid;
    gl.bindFramebuffer(gl.FRAMEBUFFER,reflected?this.fb:null);
    const viewport=reflected?[0,0,this.rw,this.rh]:cam.inset?this.inset:[0,0,this.W,this.H];
    gl.viewport(...viewport);gl.scissor(...viewport);
    gl.clearColor(...(cam.preview?[.157,.178,.207]:g.route.place.indoor?[.11,.131,.154]:g.route.light==='night'?[.075,.112,.187]:g.route.light==='dusk'?[1,.72,.51]:[.609,.809,.955]),1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    this.common(p,g,cam);gl.uniform1i(p.studio,2);gl.uniform1i(p.signs,3);
    gl.uniform1f(p.pass,reflected?-1:1);gl.uniform1f(p.cut,0);gl.uniform1f(p.opacity,1);gl.uniform1f(p.wear,0);
    if(cam.inside&&!reflected)this.mesh(this.hood,[q.x,0,q.z],model(q.a));
    if(!cam.inside&&(!cam.inset||['bird','left','right'].includes(cam.kind))){
      this.mesh(this.hero,[q.x,0,q.z],model(q.a));
      if(!reflected)for(const [i,s] of [[0,-1],[1,1]])for(const zz of [-1.348,1.292]){
        const [x,z]=at(q,s*.791,zz);
        this.mesh(this.tyres[i],[x,.347,z],model(q.a+(zz<0?g.steer:0),-g.travel/.346));
      }
    }
    if(cam.preview){freeAttrs(gl,4);return}
    gl.uniform1f(p.cut,cam.eye[1]>3?1:0);
    const vehicle=o=>{
      if(!cam.sees(o.x,o.z,2.65,2.65))return;
      const obj=this.pool.get(o.plate),close=(o.x-q.x)**2+(o.z-q.z)**2<56;
      gl.uniform1f(p.wear,o.wear||0);
      this.mesh(reflected||cam.inset||!close?obj.small:obj.glmesh,[o.x,0,o.z],model(o.a));
    };
    g.route.parked.forEach(vehicle);
    g.traffic.forEach((o,i)=>{
      if(o.type)return vehicle(o);
      if(!cam.sees(o.x,o.z,1,1))return;
      const frame=o.wait?-1:o.walking?Math.floor(o.path*8)%12:0,v=(i+g.index)%4,key=v*20+frame;
      if(!this.people.has(key))this.people.set(key,upload(gl,walker(frame,v)));
      gl.uniform1f(p.wear,0);this.mesh(this.people.get(key),[o.x,0,o.z],model(o.a));
    });
    gl.uniform1f(p.wear,0);
    this.mesh(this.props);this.mesh(this.deck);
    if(cam.eye[1]<3.4&&this.roof.n){
      this.mesh(this.roof);
      if(g.route.site==='lift')for(const [j,o] of g.route.parked.slice(0,3).entries()){
        this.mesh(this.pool.get(o.plate).small,[[-1,1,2][j]*2.68,2.36,2.4],model(0));
      }
    }
    freeAttrs(gl,4);
  }
  draw(g,dt,time){
    const gl=this.gl,cam=this.cam;
    this.frames++;
    if(this.firstFenceSlow){
      this.firstFenceSlow=false;this.quality=-1;this.size(this.w,this.h,true);
    }
    if(this.frames>5&&this.quality>-2&&dt>0&&dt<.55){
      this.deltas.push(dt);
      if(this.deltas.length>=12){
        const median=this.deltas.sort((a,b)=>a-b)[6];
        this.deltas.length=0;
        if(median>.085||this.quality>-1&&median>.039){
          this.quality=median>.085?-2:this.quality-1;
          this.size(this.w,this.h,true);
        }
      }
    }
    this.layout(g.route);
    if(cam.inside){
      const blend=this.reduce?1:1-Math.exp(-dt*17);
      cam.look+=((cam.aim||0)-cam.look)*blend;
    }
    cam.frame(g,this.w,this.h,dt);
    if(!cam.preview&&g.route.site==='mall'&&this.quality>=0&&(this.force||this.frames%2===0))this.geometry(g,true);
    this.force=false;
    this.paint(g,cam,time);
    if(cam.inside){
      this.views=lenses(this.w,this.h,cam.look||0,cam.feed==='auto'?g.gear<0:cam.feed==='back',cam.workshop);
      const sx=this.W/this.w,sy=this.H/this.h;
      for(const [kind,[x,y,w,h]] of this.views.frames){
        this.inset=[Math.floor(x*sx),Math.floor((this.h-y-h)*sy),Math.ceil(w*sx)+1,Math.ceil(h*sy)+1];
        this.lens.lens(g,kind,w,h);this.paint(g,this.lens,time);
      }
    }
    if(this.syncSurface){
      this.syncSurface=false;
      // Orientation handling paints a new viewport into the same visible
      // backing. Submit it without blocking touch on a GPU readback.
      // SwiftShader already starts below the grade that uses this probe.
      if(this.swiftShader||this.frames>2){gl.flush();return}
      // Read one pixel only during the startup loader to gauge the first
      // presentation cost. The pixel is neither retained nor inspected.
      const start=performance.now();
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      if(this.frames===1&&this.quality===1&&performance.now()-start>180)this.firstFenceSlow=true;
    }
  }
  paint(g,cam,time){
    const gl=this.gl;
    this.geometry(g,false,cam);
    const p=this.road;this.common(p,g,cam);gl.uniform1i(p.deck,0);gl.uniform1i(p.mirror,4);
    gl.uniform2f(p.resolution,this.W,this.H);gl.uniform1f(p.shine,Number(g.route.site==='mall'&&this.quality>=0));
    gl.uniform1f(p.rear,cam.inset?1:0);
    const bay=g.route.bay;
    gl.uniform4f(p.bay,bay.x,bay.z,cos(bay.a),sin(bay.a));
    gl.uniform2f(p.bounds,bay.half,bay.halfL);
    gl.uniform1f(p.settled,g.fit.inside?1:g.route.paint*.12);
    gl.uniform1f(p.preview,Number(!!cam.preview));
    gl.bindBuffer(gl.ARRAY_BUFFER,cam.preview?this.studioBase:this.base);attrib(gl,p.xz,2,2,0);
    gl.drawArrays(gl.TRIANGLES,0,cam.preview?6:this.verts);freeAttrs(gl,1);
    if(cam.preview||cam.inset&&!['front','back','bird'].includes(cam.kind))return;
    const fx=this.effect,data=this.fx.build(g,cam,time,cam.inset||this.reduce);
    gl.useProgram(fx.prog);gl.uniformMatrix4fv(fx.vp,false,cam.matrix);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.fxV);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
    attrib(gl,fx.position,3,7,0);attrib(gl,fx.tint,4,7,3);
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES,0,data.length/7);
    gl.disable(gl.BLEND);gl.depthMask(true);freeAttrs(gl,2);
  }
}
