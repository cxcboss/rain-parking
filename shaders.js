// All values are display-referred. Mobile WebGL 1, single depth layer,
// authored directional lighting + clearcoat environment + planar reflection.
export const solidVert=`
precision highp float;
attribute vec3 aPos, aN, aColor;
attribute vec3 aKind;
uniform mat4 vp;
uniform mat3 model;
uniform vec3 origin,eye;
uniform float pass;
varying vec3 P,N,C,K;
void main(){
  vec3 p=model*aPos+origin;
  P=p; N=model*aN; C=aColor; K=aKind;
  gl_Position=vp*vec4(p.x,pass*p.y,p.z,1.0);
}`;
export const solidFrag=`
precision highp float;
uniform sampler2D studio,city,ripple;
uniform vec3 eye;
uniform vec4 car;
uniform float pass,cut,brake,reverse,opacity;
varying vec3 P,N,C,K;
vec2 bodyFrame(vec2 p) {vec2 d=p-car.xy;return vec2(dot(d,car.zw),dot(d,vec2(-car.w,car.z)));}
vec3 reflections(vec3 r,float blur){
  vec2 uv=vec2(atan(r.x,-r.z)*.15915494+.5,.5+asin(clamp(r.y,-1.,1.))*.3183099);
  return texture2D(studio,uv,blur).rgb;
}
void main(){
  if(P.y<-.03&&K.x<8.5)discard;
  vec3 camera=eye*vec3(1.,pass,1.);
  // For tall foreground structures use a footprint cutaway. Depth testing
  // remains enabled: the full side of an approaching obstacle stays visible.
  if(cut>.5 && pass>.5 && P.y>.09){
    vec2 land=eye.xz+(P.xz-eye.xz)*(eye.y/max(.05,eye.y-P.y));
    vec2 f=abs(bodyFrame(land));
    if(f.x<1.08 && f.y<2.34)discard;
  }
  vec3 n=normalize(N),vv=camera-P;
  float d=length(vv);vec3 v=vv/max(d,.001);
  vec3 r=reflect(-v,n);
  float kind=K.x, facing=clamp(dot(n,v),0.,1.);
  float rim=(1.-facing)*(1.-facing);
  float sky=n.y*.37+.61;
  vec3 shade=vec3(.90,.986,1.08)*sky;
  vec3 key=normalize(vec3(3.6,6.,-2.1));
  shade+=vec3(.33,.21,.095)*max(0.,dot(n,key));
  float soffit=1.-smoothstep(.0,5.,abs(P.z+7.4));
  shade+=vec3(.32,.22,.096)*soffit*clamp(n.y+.66,0.,1.);
  float occlusion=.48+.52*smoothstep(-.075,.54,P.y);
  vec3 col=C*shade*occlusion;
  if(kind>.5 && kind<3.5){
    vec3 env=reflections(r,kind>1.5?.38:1.03);
    float glint=pow(max(0.,dot(r,key)),72.);
    float band=pow(max(0.,dot(r,normalize(vec3(-.26,.67,.72)))),32.);
    vec3 lamp=vec3(1.,.94,.80)*glint+vec3(.56,.79,1.)*band;
    if(kind<1.5){
      // A thin clearcoat over pigmented metal. No baked camera-facing highlight.
      col=C*min(shade,vec3(1.06))*occlusion;
      col*=.705+.067*smoothstep(-.05,.93,n.y);
      col+=env*(.176+.32*rim)+lamp*.27+vec3(.065,.095,.104)*rim;
      col+=max(env-.57,vec3(0.))*.34;
      col=col/(1.+max(col-.75,vec3(0.))*.70);
    }else if(kind<2.5){
      float canopy=smoothstep(.58,.99,r.y);
      float strip=exp(-pow(abs((r.x+.27*r.z+.09)*6.8),2.));
      col=C*.32+env*(.42+.26*rim)+lamp*.22;
      vec2 uv=K.yz*vec2(47.,41.);
      vec2 cell=floor(uv);
      float seed=fract(sin(dot(cell,vec2(37.3,97.4)))*3721.);
      vec2 center=vec2(fract(seed*13.7),fract(seed*41.3))*.66+.17;
      float bead=length((fract(uv)-center)*vec2(1.,.71));
      float sparkle=(1.-smoothstep(.035,.155,bead))*step(.72,seed);
      col+=sparkle*vec3(.18,.23,.26);
      col+=max(env-.62,vec3(0.))*.47+vec3(.11,.162,.211)*canopy*strip;
    }else col=C*(.126+.12*sky)+env*.74+lamp*.63;
  }else if(kind>3.5 && kind<4.5){
    col+=vec3(.038,.051,.066)*rim;
  }else if(kind>4.5 && kind<8.5){
    if(kind<5.5)col=C*1.08;
    else if(kind<6.5)col=C*1.34;
    else if(kind<7.5)col=C*mix(.33,1.32,reverse);
    else col=mix(vec3(1.0,.095,.132),vec3(1.45,.38,.31),brake);
  }else if(kind>8.5 && kind<9.5){
    col=texture2D(city,K.yz).rgb*C*1.17;
  }else if(kind>9.5 && kind<10.5){
    vec2 uv=vec2(P.x+P.z,P.y+P.z*.08);
    vec3 t=texture2D(ripple,uv*.12).rgb;
    col*=.78+.29*t.z+.24*(t.x-.5);
    col+=vec3(.032,.05,.072)*rim;
  }else if(kind>11.5){
    col+=reflections(r,1.7)*.147+vec3(.05)*rim;
  }
  float fog=.47*smoothstep(12.,52.,d);
  if(P.y<.135) col*=.76;
  gl_FragColor=vec4(mix(col,vec3(.102,.188,.277),fog),opacity);
}`;
export const roadVert=`
precision highp float;
attribute vec2 xz;
uniform mat4 vp;
varying vec2 world;
void main(){
  world=xz; gl_Position=vp*vec4(xz.x,0.,xz.y,1.);
}`;
export const roadFrag=`
precision highp float;
varying vec2 world;
uniform sampler2D deck,ripple,mirror;
uniform vec3 eye;
uniform vec4 car;
uniform vec2 resolution;
uniform float reverse,brake,time,settled,rear;
uniform vec4 bay;
uniform vec2 bounds;
vec2 bodyFrame(vec2 p){vec2 d=p-car.xy;return vec2(dot(d,car.zw),dot(d,vec2(-car.w,car.z)));}
float sq(float x){return x*x;}
void main(){
  vec2 uv=(world+vec2(12.8,14.))/25.6;
  vec3 base=texture2D(deck,uv).rgb;
  vec3 tex=texture2D(ripple,world*.124).rgb;
  vec3 grain=texture2D(ripple,world*.637+vec2(.12,.11)).rgb;
  vec3 view=normalize(eye-vec3(world.x,0.,world.y));
  float wet=smoothstep(.40,.775,tex.z+.11*(grain.z-.5));
  vec2 noise=(tex.xy-.5)*.47+(grain.xy-.5)*.81;
  vec2 screen=gl_FragCoord.xy/resolution;
  vec2 distortion=noise*vec2(.035,.127)*mix(1.,.22,wet);
  distortion.y+=.0024*sin(time*1.24+tex.y*18.+world.x*6.);
  vec3 ref=texture2D(mirror,clamp(screen+distortion,.001,.999)).rgb;
  if(rear>.5)ref=vec3(.098,.192,.24);
  float fres=1.-view.y;
  float dry=.117+.29*fres;
  float gloss=mix(dry,.47+fres*.27,wet);
  float paint=smoothstep(.29,.64,base.g);
  vec3 road=base*(1.-.31*wet)+vec3(.017,.029,.043)*(grain.z-.21);
  road=mix(road,ref,gloss*(1.-paint*.74));
  road+=max(ref-.35,vec3(0.))*gloss*.87;
  road+=vec3(.022,.040,.062)*wet;
  vec2 off=world-bay.xy;
  vec2 spot=abs(vec2(dot(off,bay.zw),dot(off,vec2(-bay.w,bay.z))));
  float tgt=step(spot.x,bounds.x)*step(spot.y,bounds.y);
  road+=tgt*settled*vec3(.024,.135,.056);
  vec2 loc=bodyFrame(world);
  // Vehicle contact shadow, tyre occlusion and moving light pools.
  vec2 edge=max(abs(loc)-vec2(.78,1.89),vec2(0.));
  float ao=exp(-dot(edge,edge)*4.4);
  float wheel=exp(-27.*sq(abs(loc.x)-.797)-11.*sq(abs(loc.y+.025)-1.32));
  road*=1.-.87*ao;
  road*=1.-.70*wheel;
  float f=-loc.y-1.96;
  float frontGate=smoothstep(-.18,.42,f)*(1.-smoothstep(2.,8.95,f));
  float src=abs(loc.x)-.635;
  float cone=exp(-sq(src/(.33+max(f,0.)*.265)));
  road+=frontGate*(.48+.42*cone)*(.47+.56*grain.z)*vec3(.34,.42,.51)*exp(-sq(loc.x/(1.26+max(f,0.)*.31)));
  float b=loc.y-2.06;
  float rearGate=smoothstep(-.14,.38,b)*(1.-smoothstep(.33,2.82,b));
  float tailLight=rearGate*exp(-sq(src/(.34+.204*max(0.,b))))*(.68+.61*tex.z);
  road+=tailLight*mix(vec3(.27,.021,.013),vec3(.72,.057,.037),brake);
  road+=rearGate*exp(-sq(loc.x/1.24))*reverse*vec3(.156,.209,.234);
  road=mix(road,base,paint*.67);
  gl_FragColor=vec4(road,1.);
}`;
export const effectVert=`
precision highp float;
attribute vec3 position;
attribute vec4 tint;
uniform mat4 vp;
varying vec4 rgba;
void main(){gl_Position=vp*vec4(position,1.);rgba=tint;}`;
export const effectFrag=`
precision mediump float;
varying vec4 rgba;
void main(){gl_FragColor=rgba;}`;

// Pixel-for-pixel copy of the live rear view, without a CPU readback.
export const insetVert=`
attribute vec2 corner;
uniform vec2 extent;
varying vec2 uv;
void main(){uv=corner*extent;gl_Position=vec4(corner*2.-1.,0.,1.);}`;
export const insetFrag=`
precision highp float;
uniform sampler2D rearImage;
varying vec2 uv;
void main(){gl_FragColor=texture2D(rearImage,uv);}`;

// The reduced shader shifts lighting to the vertex stage. It keeps the same
// geometry projection and per-fragment wet-road reflection coordinates.
export const lightVert=`
precision highp float;
attribute vec3 aPos,aN,aColor,aKind;
uniform mat4 vp;
uniform mat3 model;
uniform vec3 origin,eye;
uniform vec4 car;
uniform float pass,brake,reverse,cut;
varying vec3 lit,env;
varying vec2 mask;
void main(){
  vec3 p=model*aPos+origin;
  vec3 v=normalize(eye*vec3(1.,pass,1.)-p),n=model*aN;
  vec3 r=reflect(-v,n);
  float k=aKind.x;
  float rim=1.-clamp(dot(n,v),0.,1.);
  float diffuse=.58+.37*n.y;
  float key=max(dot(n,vec3(.49,.811,-.29)),0.);
  vec3 color=aColor*(diffuse*vec3(.89,1.,1.08)+key*vec3(.32,.21,.095));
  color*=.52+.48*smoothstep(-.07,.47,p.y);
  float shine=0.;
  if(k>.5&&k<3.5){
    shine=k<1.5?.22+.21*rim:.41+.15*rim;
    color=k<1.5?color*.742:aColor*.26;
    color+=vec3(.21,.25,.29)*pow(max(dot(r,vec3(-.24,.673,.697)),0.),22.);
  }else if(k>4.5&&k<8.5){
    color=aColor*1.06;
    if(k>7.5)color=mix(vec3(1.,.071,.13),vec3(1.14,.35,.29),brake);
    else if(k>6.5)color=aColor*mix(.34,1.3,reverse);
  }else if(k>8.5&&k<9.5)color=vec3(.115,.19,.28);
  float u=atan(r.x,-r.z)*.15915494+.5;
  env=vec3(u,r.y*.44+.49,shine);
  if(k>8.5&&k<9.5)env=vec3(aKind.yz,-1.);
  lit=color;
  vec2 land=eye.xz+(p.xz-eye.xz)*(eye.y/max(.05,eye.y-p.y))-car.xy;
  mask=(pass>.5&&cut>.5)?vec2(dot(land,car.zw),dot(land,vec2(-car.w,car.z))):vec2(10.);
  gl_Position=vp*vec4(p.x,pass*p.y,p.z,1.);
}`;
export const lightFrag=`
precision mediump float;
uniform sampler2D studio;
uniform sampler2D city;
uniform float opacity;
varying vec3 lit,env;
varying vec2 mask;
void main(){
  if(abs(mask.x)<1.08&&abs(mask.y)<2.34)discard;
  vec3 c=lit;
  if(env.z>.001)c+=texture2D(studio,env.xy).rgb*env.z;
  if(env.z<-.5)c=texture2D(city,env.xy).rgb*.65+vec3(.037,.063,.092);
  gl_FragColor=vec4(c,opacity);
}`;

