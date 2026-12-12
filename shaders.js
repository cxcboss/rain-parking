// All values are display-referred. Mobile WebGL 1, single depth layer,
// dry daylight, garage lights and clearcoat reflections.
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
uniform sampler2D studio,signs,ripple;
uniform float finish,indoor,evening,night;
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
    // Trim the wall on the camera side when looking into a garage from outside.
    if(indoor>.5&&eye.y>3.45&&P.y>.36&&(
       (eye.z< -12.85&&P.z< -12.48)||(eye.z>5.82&&P.z>5.46)||
       (abs(eye.x)>11.5&&P.x*sign(eye.x)>11.14)))discard;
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
  vec3 shade=vec3(.97,1.,1.025)*(sky+.11);
  vec3 key=normalize(vec3(3.6,6.,-2.1));
  shade+=vec3(.33,.21,.095)*max(0.,dot(n,key));
  float soffit=1.-smoothstep(.0,5.,abs(P.z+7.4));
  shade+=vec3(.32,.22,.096)*soffit*clamp(n.y+.66,0.,1.);
  float occlusion=.48+.52*smoothstep(-.075,.54,P.y);
  vec3 col=C*shade*occlusion;
  vec3 dusk=mix(vec3(1.),vec3(1.12,.817,.64),evening);
  vec3 ambient=mix(dusk,vec3(.45,.54,.69),night);
  float pool=pow(max(0.,.5+.25*cos(P.x*1.37)+.25*cos(P.z*1.57)),3.);
  ambient+=pool*(night*.33+indoor*.12);
  if(kind>.5 && kind<3.5){
    float satin=step(1.5,finish);
    float pearl=step(.5,finish)-satin;
    vec3 env=reflections(r,kind>1.5?.38:.72+satin*2.6);
    float lampLine=abs(fract((r.z+.22*r.x)*2.2)-.5);
    env+=indoor*vec3(.55,.59,.61)*(1.-smoothstep(.015,.052,lampLine))*smoothstep(.18,.75,r.y);
    env+=vec3(.11,.142,.167)*max(0.,r.y)*(1.-indoor);
    float glint=pow(max(0.,dot(r,key)),72.);
    float band=pow(max(0.,dot(r,normalize(vec3(-.26,.67,.72)))),32.);
    vec3 lamp=vec3(1.,.94,.80)*glint+vec3(.56,.79,1.)*band;
    if(kind<1.5){
      // A thin clearcoat over pigmented metal. No baked camera-facing highlight.
      float fresnel=.042+.958*rim*rim*(1.-facing);
      float stripe=abs(dot(r,vec3(.165,.883,-.44))-.24);
      float softbox=(1.-smoothstep(.018,.065+.21*satin,stripe))*smoothstep(-.1,.24,r.y);
      float rough=1.-satin*.68;
      vec3 pigment=C*(.66+.18*max(0.,dot(n,key)))+pearl*rim*vec3(.02,.085,.14);
      col=pigment*min(shade,vec3(1.08))*occlusion;
      col+=env*(.098+.32*fresnel+.078*rim)*rough+lamp*(.34-.17*satin);
      col+=vec3(.87,.94,1.)*softbox*(.075+.185*fresnel)*rough;
      col+=max(env-.56,vec3(0.))*(.39+.24*pearl)*rough;
      col+=C*pow(max(0.,dot(r,key)),9.)*(.22+.17*pearl);
      col=col/(1.+max(col-.77,vec3(0.))*.78);
    }else if(kind<2.5){
      float canopy=smoothstep(.58,.99,r.y);
      float strip=exp(-pow(abs((r.x+.27*r.z+.09)*6.8),2.));
      col=C*.32+env*(.42+.26*rim)+lamp*.22;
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
    col=C;
  }else if(kind>9.5 && kind<10.5){
    vec2 uv=vec2(P.x+P.z,P.y+P.z*.08);
    vec3 t=texture2D(ripple,uv*.12).rgb;
    col*=.78+.29*t.z+.24*(t.x-.5);
    col+=vec3(.032,.05,.072)*rim;
  }else if(kind>10.5&&kind<11.5){
    col=texture2D(signs,K.yz).rgb;
  }else if(kind>11.5){
    col+=reflections(r,1.7)*.147+vec3(.05)*rim;
  }
  if(kind<4.5||kind>8.5&&abs(kind-11.)>.5){
    float wear=max(0.,-K.y);
    if(wear>.0&&kind>.5&&kind<2.5){
      float dust=texture2D(ripple,(P.xz+P.y*.46)*.47).z;
      col=mix(col,vec3(.58,.48,.383)*shade,wear*(.31+.58*(1.-smoothstep(.18,1.06,P.y)))*min(1.,dust*1.5));
    }
    vec2 local=bodyFrame(P.xz);
    float beam=(1.-smoothstep(1.,7.,length(local)))*(1.-smoothstep(.95,3.25,abs(local.x)))*step(local.y,-1.8);
    col*=ambient+night*beam*.5;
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
uniform float street,reverse,brake,settled,rear,night,indoor,evening,shine,preview;
uniform vec4 bay;
uniform vec2 bounds;
vec2 bodyFrame(vec2 p){vec2 d=p-car.xy;return vec2(dot(d,car.zw),dot(d,vec2(-car.w,car.z)));}
float sq(float x){return x*x;}
void main(){
  if(preview<.5&&(world.y< -12.85||world.y>5.82||(street<.5&&abs(world.x)>11.5)))discard;
  vec2 uv=(world+vec2(12.8,14.))/25.6;
  if(street>.5&&abs(world.x)>11.5)uv.x=(mod(world.x,3.52)+5.76+12.8)/25.6;
  vec3 base=texture2D(deck,uv).rgb;
  vec3 tex=texture2D(ripple,world*.124).rgb;
  vec3 grain=texture2D(ripple,world*.637+vec2(.12,.11)).rgb;
  vec3 view=normalize(eye-vec3(world.x,0.,world.y));
  float polished=shine*(1.-rear);
  vec2 noise=(tex.xy-.5)*.47+(grain.xy-.5)*.81;
  vec3 ref=polished>.5?texture2D(mirror,clamp(gl_FragCoord.xy/resolution+noise*.017,.001,.999)).rgb:vec3(0.);
  float paint=smoothstep(.67,.96,base.g);
  vec3 road=base*(.87+tex.z*.135+grain.z*.126);
  road+=vec3(.065)*(grain.x-.52);
  road*=mix(vec3(1.),vec3(1.16,.829,.633),evening);
  road*=mix(vec3(1.),vec3(.385,.454,.56),night);
  float pool=pow(max(0.,.5+.25*cos(world.x*1.37)+.25*cos(world.y*1.57)),3.);
  road+=base*pool*(night*.4+indoor*.14);
  road=mix(road,ref,(.085+.15*(1.-view.y))*polished*(1.-paint*.8));
  road+=max(ref-.57,vec3(0.))*.15*polished;
  vec2 off=world-bay.xy;
  vec2 spot=abs(vec2(dot(off,bay.zw),dot(off,vec2(-bay.w,bay.z))));
  float tgt=step(spot.x,bounds.x)*step(spot.y,bounds.y);
  road+=tgt*settled*vec3(.024,.135,.056);
  vec2 loc=bodyFrame(world);
  // Vehicle contact shadow, tyre occlusion and moving light pools.
  vec2 edge=max(abs(loc)-vec2(.78,1.89),vec2(0.));
  float ao=exp(-dot(edge,edge)*4.4);
  float wheel=exp(-27.*sq(abs(loc.x)-.797)-11.*sq(abs(loc.y+.025)-1.32));
  if(preview>.5){
    float d=length(loc);
    road=vec3(.157,.178,.207);
    if(d<3.25)road=vec3(.37,.405,.43);
    if(abs(d-3.22)<.026||abs(d-3.14)<.009)road=vec3(.87,.73,.49);
  }
  road*=1.-.87*ao;
  road*=1.-.70*wheel;
  if(preview>.5){gl_FragColor=vec4(road,1.);return;}
  float f=-loc.y-1.96;
  float frontGate=smoothstep(-.18,.42,f)*(1.-smoothstep(2.,8.95,f));
  float src=abs(loc.x)-.635;
  float cone=exp(-sq(src/(.33+max(f,0.)*.265)));
  road+=(.12+.86*night+.38*indoor)*frontGate*(.48+.42*cone)*(.47+.56*grain.z)*vec3(.34,.42,.51)*exp(-sq(loc.x/(1.26+max(f,0.)*.31)));
  float b=loc.y-2.06;
  float rearGate=smoothstep(-.14,.38,b)*(1.-smoothstep(.33,2.82,b));
  float tailLight=rearGate*exp(-sq(src/(.34+.204*max(0.,b))))*(.68+.61*tex.z);
  road+=tailLight*mix(vec3(.27,.021,.013),vec3(.72,.057,.037),brake);
  road+=rearGate*exp(-sq(loc.x/1.24))*reverse*vec3(.156,.209,.234);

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

