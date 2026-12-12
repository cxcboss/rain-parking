import * as shaders from './shaders.js';
import {bonnet,coach,tyre,fixedCar} from './mesh.js';
import {deck,pier,towers,awning,furniture} from './district.js';
import {compact,compactWheel,lightweightDeck,smallAwning} from './stream.js';
import {Camera,awningOpacity} from './camera.js';
import {pavement} from './pavement.js';
import {TAU,CAR,posts,abs,min,max,sin,cos,arc,centre,at,clip,rnd} from './lot.js';
const I=[1,0,0,0,1,0,0,0,1];
const ZERO=[0,0,0];
const model=(yaw,spin=0)=>{
  const c=cos(yaw),s=sin(yaw),p=cos(spin),q=sin(spin);
  return [c,0,s,-s*q,p,c*q,-s*p,-q,c*p];
};
const resource=(name)=>new Promise((ok,fail)=>{
  const t=new Image();t.onload=()=>ok(t);t.onerror=()=>fail(new Error(name));t.src=new URL(name+'.webp',import.meta.url).href;
});
export const maps=()=>Promise.all(['deck','ripple','studio','city'].map(resource));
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
function insetProgram(gl){
  // A driver that rejects this optional copy shader can still draw directly.
  try{return program(gl,shaders.insetVert,shaders.insetFrag)}
  catch(error){console.warn('后视镜使用直绘',error);return false}
}
const rearWidth=(w,h)=>min(w*.72,max(156,h*.52),380);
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
    const rand=rnd(2135);
    this.rain=Array.from({length:285},()=>[rand()-.5,rand()-.5,rand(),.72+rand()*.52,rand()]);
    this.rings=Array.from({length:36},()=>[rand()-.5,rand()-.5,rand(),rand()]);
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
  build(g,cam,time,low,reduce){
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
      const key=[g.index,q.x,q.z,q.a,g.steer,dir];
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
    if(!reduce){
      const rx=cam.right[0],rz=cam.right[2];
      const count=low?145:280;
      for(let i=0;i<count;i++){
        const [u,v,start,k,a]=this.rain[i];
        const phase=(time*k*1.28+start)%1,h=7*(1-phase),dx=.0095*rx,dz=.0095*rz,l=.11+.159*a;
        const x=16*(u-Math.round(u-q.x/16))+phase*.82,z=19*(v-Math.round(v-q.z/19))-phase*.25;
        this.quad([x-dx,h,z-dz],[x+dx,h,z+dz],[x-.055+dx,h+l,z+.021+dz],[x-.055-dx,h+l,z+.021-dz],[.74,.86,.95,.186+.126*a],[.71,.85,.94,.034])
      }
      if(!low)for(const [u,v,start,k] of this.rings){
        const x=15*(u-Math.round(u-q.x/15)),z=15*(v-Math.round(v-q.z/15)),t=(time*(1.23+k)+start)%1;
        if(t>.57)continue;
        const r=.037+.227*t, c=[.69,.82,.91,.22*(1.-t/.57)];
        for(let j=0;j<9;j++){
          const a=j*TAU/9,b=(j+1)*TAU/9;
          this.stroke([x+sin(a)*r,z+cos(a)*r],[x+sin(b)*r,z+cos(b)*r],.012,c,.016)
        }
      }
    }
    return this.f.subarray(0,this.n);
  }
}
export class Scene{
  constructor(canvas,art){
    const gl=canvas.getContext('webgl',{alpha:false,depth:true,stencil:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
    if(!gl||gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision<16)throw Error('WebGL unavailable');
    this.canvas=canvas;this.gl=gl;this.cam=new Camera();
    this.back=new Camera();this.back.rear=true;this.art=art;
    this.pool=new Map();
    this.rich=program(gl,shaders.solidVert,shaders.solidFrag);
    this.light=program(gl,shaders.lightVert,shaders.lightFrag);
    this.solid=this.rich;
    this.road=program(gl,shaders.roadVert,shaders.roadFrag);
    this.effect=program(gl,shaders.effectVert,shaders.effectFrag);
    this.textures=art.map((im,i)=>baseTexture(gl,im,i,i!==0));
    const get=m=>upload(gl,m);
    const color=0xe77d22;
    this.deck=get(deck());this.sky=get(towers());this.hero=get(coach(color));this.hood=get(bonnet(color));
    this.awning=get(awning());this.smallAwning=get(smallAwning());
    this.roadside=get(lightweightDeck());this.smallHero=get(compact(color,0,true));
    this.smallTyres=[get(compactWheel(-1)),get(compactWheel(1))];
    this.tyres=[get(tyre(-1)),get(tyre(1))];
    this.posts=posts.map(([x,z],i)=>({x,z,glmesh:get(pier(x,z,i))}));
    // Small tiles avoid precision loss when the near plane cuts through
    // the road directly under the driver and the rear camera.
    const tiles=[];
    const pitch=.75;
    for(let j=0;j<27;j++)for(let i=-16;i<16;i++){
      const x=i*pitch,z=-13.5+j*pitch;
      tiles.push(x,z,x+pitch,z,x,z+pitch,x,z+pitch,x+pitch,z,x+pitch,z+pitch);
    }
    this.base=buffer(gl,new Float32Array(tiles));this.verts=tiles.length/2;
    this.fx=new Effects();this.fxV=buffer(gl,this.fx.f.byteLength,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);
    this.fb=gl.createFramebuffer();this.mirror=gl.createTexture();this.depth=gl.createRenderbuffer();
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,this.mirror);
    for(const cap of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,cap,gl.LINEAR);
    for(const cap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,cap,gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);gl.depthFunc(gl.LEQUAL);
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    // With the renderer name withheld we cannot assume GPU throughput.
    // Keep the light geometry and reflections; never drop into 2D just
    // because identification is unavailable.
    const renderer=info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
    this.swiftShader=/swiftshader/i.test(renderer);
    this.compact=!renderer||this.swiftShader||/llvmpipe|softpipe|software rasterizer|microsoft basic render|^webkit webgl$/i.test(renderer);
    this.maxSurface=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
    if(this.compact)this.insetProgram=insetProgram(gl);
    // Start SwiftShader at its sustained budget before allocating either surface.
    // A hidden renderer name alone does not identify software rendering.
    this.quality=this.swiftShader?-1:this.compact?0:1;this.frames=0;this.deltas=[];this.isLite=false;
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  layout(route){
    if(this.route===route)return;
    const gl=this.gl;
    this.route=route;
    this.parked=route.parked.map(o=>{
      const key=o.type+o.color;
      if(!this.pool.has(key)){
        const small=compact(o.color,o.type==='suv'||o.type==='van'?1:0);
        this.pool.set(key,{glmesh:upload(gl,fixedCar(o)),small:upload(gl,fixedCar(o,small))});
      }
      return {...o,pos:[o.x,0,o.z],mat:model(o.a),...this.pool.get(key)};
    });
    if(this.props){gl.deleteBuffer(this.props.v);gl.deleteBuffer(this.props.i)}
    this.props=upload(gl,furniture(route));
    gl.deleteTexture(this.textures[0]);
    this.textures[0]=baseTexture(gl,pavement(this.art[0],route),0,false);
    this.force=true;
  }
  size(w,h,adapt=false){
    this.w=w;this.h=h;
    const gl=this.gl,cap=this.quality===1?1.78:this.quality===0?1.14:this.quality===-1?.84:.73;
    const middle=this.compact?395000:569000;
    const budget=this.quality===1?1440000:this.quality===0?middle:this.quality===-1?306000:208000;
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
  }
  geometry(g,reflected,cam=this.cam,target=null){
    const gl=this.gl,q=g.car;
    const fast=this.compact||this.quality<0||reflected||cam.rear, p=this.solid=fast?this.light:this.rich;
    gl.bindFramebuffer(gl.FRAMEBUFFER,reflected?this.fb:target);
    const w=reflected?this.rw:this.W,h=reflected?this.rh:this.H;
    const viewport=target?[0,0,this.inset[2],this.inset[3]]:cam.rear?this.inset:[0,0,w,h];
    gl.viewport(...viewport);gl.scissor(...viewport);
    gl.clearColor(.125,.224,.329,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    // Cabin.draw covers at least the bottom 32.5% with opaque trim.
    // Keep the full projection and reflection, cutting only hidden fragments.
    if(cam.inside&&!reflected&&fast){
      const hidden=Math.floor(h*.30);
      gl.scissor(0,hidden,w,h-hidden);
    }
    this.common(p,g,cam);gl.uniform1i(p.studio,2);gl.uniform1i(p.city,3);
    gl.uniform1f(p.pass,reflected?-1:1);gl.uniform1f(p.cut,0);gl.uniform1f(p.opacity,1);
    if(cam.inside&&!reflected)this.mesh(this.hood,[q.x,0,q.z],model(q.a));
    if(!cam.inside&&!cam.rear)this.mesh(reflected||this.quality===-2?this.smallHero:this.hero,[q.x,0,q.z],model(q.a));
    if(!cam.inside&&!cam.rear&&!reflected){
      for(const [i,s] of [[0,-1],[1,1]])for(const zz of [-1.348,1.292]){
        const [x,z]=at(q,s*.791,zz);
        this.mesh((fast?this.smallTyres:this.tyres)[i],[x,.347,z],model(q.a+(zz<0?g.steer:0),-g.travel/.346));
      }
    }
    gl.uniform1f(p.cut,cam.inside||cam.rear?0:1);
    for(const obj of this.parked)if(cam.sees(obj.x,obj.z,2.65,2.65)){
      const close=(obj.x-q.x)**2+(obj.z-q.z)**2<48;
      this.mesh(reflected||cam.rear||!close||this.quality===-2?obj.small:obj.glmesh,obj.pos,obj.mat);
    }
    this.mesh(this.props);
    for(const obj of this.posts)if(cam.sees(obj.x,obj.z,1.,1.5))this.mesh(obj.glmesh);
    this.mesh(fast?this.roadside:this.deck);
    gl.uniform1f(p.cut,0);
    if(!reflected)this.mesh(this.sky);
    // Fade the complete overhead assembly before any beam can sit between
    // the camera and the vehicle. The collision-bearing piers remain solid.
    const opacity=reflected||cam.inside||cam.rear?1:awningOpacity(q,cam);
    if(opacity>.003){
      if(opacity<1){
        gl.uniform1f(p.opacity,opacity);gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      }
      this.mesh(fast?this.smallAwning:this.awning);
      if(opacity<1)gl.disable(gl.BLEND);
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
    if(this.force||!cam.inside)this.rearStamp=null;
    cam.frame(g,this.w,this.h,dt);
    // The reflection pass has no rain, ripple animation or projected lights.
    // Reuse it at rest. The main pass still animates water and falling rain.
    const view=cam.matrix;
    const moved=!this.reflectedView||view.some((n,i)=>abs(n-this.reflectedView[i])>.0001);
    const lights=Number(g.gear===-1)+2*Number(g.brake);
    if(this.force||this.reflectedLights!==lights||moved&&
      (this.quality===1||this.frames%(this.quality===0?2:3)===0)){
      this.geometry(g,true);this.force=false;
      this.reflectedView??=new Float32Array(16);
      this.reflectedView.set(view);this.reflectedLights=lights;
    }
    this.paint(g,cam,time);
    if(cam.inside){
      const reversing=g.gear===-1;
      const w=reversing?rearWidth(this.w,this.h):min(this.w*.62,max(156,this.h*.44),380);
      const h=Math.min(w*.411,this.h*.198);
      const y=Math.max(60,Math.min(82,this.h*.115));
      this.mirrorRect=[(this.w-w)/2,y,w,h];
      const sx=this.W/this.w,sy=this.H/this.h;
      this.inset=[Math.round((this.w-w)*.5*sx),Math.round((this.h-y-h)*sy),Math.round(w*sx),Math.round(h*sy)];
      this.back.frame(g,w,h,dt);
      this.rearView(g,time);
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
  rearView(g,time){
    // While moving or steering, draw directly without an extra blit.
    const turning=this.rearSteer!==undefined&&g.steer!==this.rearSteer;
    this.rearSteer=g.steer;
    if(g.speed||turning||g.ended||(!this.compact&&this.quality>=0)||this.rearUnavailable){
      this.rearStamp=null;
      return this.paint(g,this.back,time);
    }
    const gl=this.gl,[,,w,h]=this.inset,q=g.car;
    if(!w||!h)return;
    if(!this.rearBuffer){
      this.insetProgram??=insetProgram(gl);
      if(!this.insetProgram){this.rearUnavailable=true;return this.paint(g,this.back,time)}
      this.rearBuffer={fb:gl.createFramebuffer(),depth:gl.createRenderbuffer(),tex:gl.createTexture(),
        quad:buffer(gl,new Float32Array([0,0,1,0,0,1,1,1])),w:0,h:0};
      if(!this.rearBuffer.fb||!this.rearBuffer.depth||!this.rearBuffer.tex||!this.rearBuffer.quad){
        this.rearUnavailable=true;return this.paint(g,this.back,time);
      }
    }
    const b=this.rearBuffer,p=this.insetProgram;
    gl.activeTexture(gl.TEXTURE0+5);gl.bindTexture(gl.TEXTURE_2D,b.tex);
    // Retain the largest backing across gear changes and adaptive downscales.
    if(w>b.w||h>b.h){
      const wide=rearWidth(this.w,this.h);
      b.w=max(w,b.w,Math.round(wide*this.W/this.w));
      b.h=max(h,b.h,Math.round(min(wide*.411,this.h*.198)*this.H/this.h));
      for(const cap of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,cap,gl.LINEAR);
      for(const cap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,cap,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,b.w,b.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,b.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,b.tex,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,b.depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,b.w,b.h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,b.depth);
      this.rearUnavailable=gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      if(this.rearUnavailable)return this.paint(g,this.back,time);
    }
    // Rear paint has no animated rain or reflection. Refresh on the first
    // frame after 200 ms at rest, immediately on changes to lights or guides.
    const stamp=[g.route,q.x,q.z,q.a,g.steer,g.gear,g.brake,g.strikes,g.fit.inside,w,h];
    if(!this.rearStamp||stamp.some((n,i)=>n!==this.rearStamp[i])||time<this.rearTime||time-this.rearTime>=.2){
      this.paint(g,this.back,time,b.fb);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      this.rearStamp=stamp;this.rearTime=time;
    }
    gl.viewport(...this.inset);gl.scissor(...this.inset);
    gl.useProgram(p.prog);gl.uniform1i(p.rearImage,5);gl.uniform2f(p.extent,w/b.w,h/b.h);
    gl.bindBuffer(gl.ARRAY_BUFFER,b.quad);attrib(gl,p.corner,2,2,0);
    gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.DEPTH_TEST);
    freeAttrs(gl,1);
  }
  paint(g,cam,time,target=null){
    const gl=this.gl;
    this.geometry(g,false,cam,target);
    const p=this.road;this.common(p,g,cam);gl.uniform1i(p.deck,0);gl.uniform1i(p.mirror,4);
    gl.uniform2f(p.resolution,this.W,this.H);gl.uniform1f(p.time,time);
    gl.uniform1f(p.rear,cam.rear?1:0);
    const bay=g.route.bay;
    gl.uniform4f(p.bay,bay.x,bay.z,cos(bay.a),sin(bay.a));
    gl.uniform2f(p.bounds,bay.half,bay.halfL);
    gl.uniform1f(p.settled,g.fit.inside?1:g.route.paint*.12);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.base);attrib(gl,p.xz,2,2,0);
    gl.drawArrays(gl.TRIANGLES,0,this.verts);freeAttrs(gl,1);
    const fx=this.effect,data=this.fx.build(g,cam,time,this.quality<0,cam.rear||this.reduce);
    gl.useProgram(fx.prog);gl.uniformMatrix4fv(fx.vp,false,cam.matrix);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.fxV);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
    attrib(gl,fx.position,3,7,0);attrib(gl,fx.tint,4,7,3);
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES,0,data.length/7);
    gl.disable(gl.BLEND);gl.depthMask(true);freeAttrs(gl,2);
  }
}
