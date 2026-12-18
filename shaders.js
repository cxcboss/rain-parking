// All values are display-referred. Mobile WebGL 1, single depth layer,
// dry daylight, garage lights and clearcoat reflections.
export const solidVert=`
precision highp float;
attribute vec3 aPos, aN, aColor;
attribute vec3 aKind;
uniform mat4 vp,model;
uniform vec3 eye,bodyPaint,seatTint,wheelTint,decalTint;
uniform float pass;
uniform vec4 hubs; // half track, tyre radius, roll, steering
uniform vec3 axles; // front z, rear z, rear half track
varying vec3 P,N,C,K;
void main(){
  vec3 pos=aPos,normal=aN;
  C=aColor; K=aKind;
  if(abs(aKind.y)>=3.5 && aKind.x<4.5){
    float side=sign(aKind.y);
    bool front=abs(aKind.y)<4.5;
    vec3 hub=vec3(side*(front?hubs.x:axles.z),hubs.y,front?axles.x:axles.y);
    vec3 local=pos-hub;
    float t=hubs.z,ct=cos(t),st=sin(t);
    mat2 roll=mat2(ct,st,-st,ct);
    local.yz=roll*local.yz;
    normal.yz=roll*normal.yz;
    if(front){
      float tanA=tan(hubs.w);
      float a=atan(tanA/(1.-side*hubs.x*tanA/(axles.y-axles.x)));
      mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
      local.xz=turn*local.xz;
      normal.xz=turn*normal.xz;
    }
    pos=hub+local;
    K.y=0.;
  }
  vec3 p=(model*vec4(pos,1.)).xyz;
  P=p; N=(model*vec4(normal,0.)).xyz;
  // Only custom body panels use the live colour. Keep trim and mirrors intact.
  if(aKind.x==15.){C=bodyPaint;K.x=1.;}
  if(aKind.x==16.)K.x=2.;
  if(aKind.x==17.){C=seatTint*.60;K.x=0.;}
  if(aKind.x==18.){C=wheelTint;K.x=0.;}
  if(aKind.x==19.){C=decalTint;K.x=0.;}
  gl_Position=vp*vec4(p.x,pass*p.y,p.z,1.0);
  // Reserve a couple of depth-buffer steps for thin painted sign faces.
  if(aKind.x==11.)gl_Position.z-=gl_Position.w*.00000038;
}`;
// Local practical lighting shared by car paint, pedestrians and asphalt.
const practical=`
uniform vec3 shopLight;
uniform float frontLimit,home,aged;
float ceilingPool(vec2 p){
  vec2 q=vec2(p.x*1.34256,(p.y+3.6)*1.570796);
  vec2 falloff=.5+.5*cos(q);
  float a=falloff.x*falloff.y;
  return a*(.61+.39*a);
}
vec3 sunset(vec3 dir){
  float h=clamp(dir.y*2.47,0.,1.);
  vec3 sky=mix(vec3(1.,.53,.281),vec3(.243,.339,.47),pow(h,.78));
  float dist=length(dir.xy-vec2(.15,.137));
  float banks=sin(dir.x*14.+dir.y*83.)+.55*sin(dir.y*156.-dir.x*23.)+.32*cos(dir.y*218.+dir.x*47.);
  sky+=vec3(.118,.082,.047)*smoothstep(.35,1.98,banks)*smoothstep(.04,.24,dir.y)*(1.-smoothstep(.28,.59,dir.y));
  sky+=vec3(.535,.266,.044)*exp(-7.41*dist);
  sky+=vec3(.96,.62,.425)*(1.-smoothstep(.03,.031,dist));
  return sky;
}
vec3 streetLight(vec2 p){
  float lamp=clamp(1.-.268*min(abs(p.y-6.82),abs(p.y-frontLimit+1.24)),0.,1.);
  float foot=.63+.37*cos(p.x*1.864-.99);
  return shopLight*lamp*lamp*foot;
}
`;
export const solidFrag=`
precision highp float;
uniform sampler2D studio,signs,ripple;
uniform samplerCube room;
uniform float useProbe;
${practical}
uniform float showroom,finish,indoor,evening,night;
uniform vec3 eye;
uniform vec4 car,tow;
uniform vec2 bodyScale;
uniform float pass,cut,brake,reverse,opacity;
uniform vec4 bodySize,focus,awning;
varying vec3 P,N,C,K;
uniform vec4 focusSize;
// Exact projected support of an oriented box. In the ground plane the
// sightline from a roof to the road is a segment: test both box axes
// plus the axis normal to the segment. Only the foreground fades.
vec2 localFrame(vec2 p,vec4 body){
  return vec2(dot(p,body.zw),dot(p,vec2(-body.w,body.z)));
}
float clearance(vec2 land,vec2 slope,vec4 body,vec3 size){
  vec2 halfLine=localFrame(slope,body)*(.5*min(size.z,P.y));
  vec2 centre=localFrame(land-body.xy,body)-halfLine;
  vec2 dist=abs(centre)-abs(halfLine)-size.xy;
  vec2 normal=vec2(-halfLine.y,halfLine.x)/max(.001,length(halfLine));
  float side=abs(dot(centre,normal))-dot(size.xy,abs(normal));
  return max(max(dist.x,dist.y),side);
}
vec2 bodyFrame(vec2 p) {vec2 d=p-car.xy;return vec2(dot(d,car.zw),dot(d,vec2(-car.w,car.z)))/bodyScale;}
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
    if(eye.y>3.45&&P.y>.36&&(
       (eye.z<frontLimit&&P.z<frontLimit+.37)||(eye.z>5.82&&P.z>5.46)||
       (indoor>.5&&abs(eye.x)>11.5&&P.x*sign(eye.x)>11.14)))discard;
    if(eye.y>P.y&&P.y>.31){
      vec2 slope=(P.xz-eye.xz)/max(.05,eye.y-P.y);
      vec2 land=P.xz+slope*P.y;
      float edge=clearance(land,slope,car,bodySize.xyz);
      if(bodySize.w>.5)edge=min(edge,clearance(land,slope,tow,vec3(1.11,4.6,3.33)));
      if(P.y>1.66&&focusSize.x>0.)edge=min(edge,clearance(land,slope,focus,focusSize.xyz));
      // Screen-door transition avoids alpha sorting and retains the base
      // of every physical obstruction as a contact cue.
      float grain=fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984)));
      if(edge<.116+.47*grain)discard;
    }
  }
  vec3 n=N*inversesqrt(max(dot(N,N),.000001)),vv=camera-P;
  if(K.x>13.5){
    gl_FragColor=vec4(sunset(normalize(-vv)),1.);return;
  }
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
  float occlusion=.57+.43*smoothstep(-.075,.51,P.y);
  vec3 col=C*shade*occlusion;
  vec3 dusk=mix(vec3(1.),vec3(1.12,.817,.64),evening);
  vec3 ambient=mix(dusk,vec3(.45,.54,.69),night);
  float pool=ceilingPool(P.xz);
  vec3 spill=streetLight(P.xz);
  ambient+=pool*(night*.33+indoor*.12)+spill;
  if(indoor>.5&&showroom<.5){
    ambient*=.78+.17*smoothstep(.0,2.,P.y)+.16*pool;
    ambient*=mix(vec3(1.),vec3(1.036,.95,.821),aged);
  }
  if(kind>.5 && kind<3.5){
    float satin=step(1.5,finish)-step(2.5,finish);
    float pearl=step(.5,finish)-satin;
    // Two ceiling softboxes and one long side window reflected by the
    // clear coat. Keep the same horizon as the camera circles the vehicle.
    float blur=(kind>1.5?.004:.012)+.061*satin+.026*smoothstep(5.,20.,d);
    vec3 box=abs(r);
    float keyPanel=(1.-smoothstep(.116,.141+blur,abs(box.x-.49)))*smoothstep(.26,.4,r.y);
    float panelEnd=(1.-smoothstep(.68,.75,box.z));
    float sash=(1.-smoothstep(.021,.045+blur,abs(r.y-.175-.074*r.z)))*smoothstep(.3,.68,box.x);
    float edgeLight=(1.-smoothstep(.013,.032+blur,abs(box.x-.74)))*smoothstep(.09,.25,r.y);
    float backdrop=smoothstep(-.18,.36,r.y);
    vec3 env=mix(vec3(.088,.11,.144),vec3(.50,.604,.714),backdrop);
    env*=.50+.39*smoothstep(.32,.9,r.y)+.25*smoothstep(.1,.58,box.z);
    env+=vec3(.64,.67,.72)*(keyPanel*panelEnd+.79*sash+.58*edgeLight);
    env+=vec3(.69,.62,.5)*pow(max(0.,dot(r,normalize(vec3(-.15,.47,-.96)))),17.);
    env+=vec3(.24,.268,.31)*(1.-smoothstep(-.52,-.08,r.y));
    if(showroom<.5){
      vec3 real=reflections(r,3.2+1.6*satin);
      env=mix(env,min(real,vec3(.59)),.21);
      if(useProbe>.5){
        vec3 surroundings=textureCube(room,r,.75+1.6*satin).rgb;
        float skyMix=smoothstep(-.36,.12,r.y);
        env=mix(env,surroundings*(1.+.37*skyMix),(.28+.18*step(1.5,kind))*skyMix);
        env+=max(vec3(0.),surroundings-.69)*.54;
      }
      float line=abs(fract((r.z+.24*r.x)*1.88)-.5);
      env+=indoor*vec3(.535,.61,.68)*(1.-smoothstep(.016,.046+blur,line))*smoothstep(.23,.76,r.y);
      env+=vec3(.112,.142,.165)*max(0.,r.y)*(1.-indoor);
    }
    float glint=pow(max(0.,dot(r,key)),120.);
    float band=pow(max(0.,dot(r,normalize(vec3(-.26,.67,.72)))),42.);
    vec3 lamp=vec3(1.,.94,.80)*glint+vec3(.56,.79,1.)*band;
    if(home>.5){
      float sunlight=smoothstep(-.078,.056,r.y)*(1.-smoothstep(.15,.28,r.y));
      // The low parapet shields the bumper from the sunset. Retain the
      // rim on the shoulder without a second pair of lights by the plate.
      float opening=smoothstep(.46,.83,P.y);
      env+=opening*vec3(1.,.53,.24)*sunlight*(.4+.55*smoothstep(-.1,.8,r.x));
      env+=opening*vec3(1.,.57,.28)*pow(max(0.,dot(r,normalize(vec3(.13,.137,-1.)))),46.);
      if(kind>1.5&&kind<2.5){
        float canopy=1.-smoothstep(.0,.044,abs(r.x-.18-.28*r.z));
        env+=vec3(.48,.55,.64)*canopy*smoothstep(.17,.62,r.y);
      }
    }
    env+=spill*(.35+.35*rim);
    if(kind<1.5){
      float fresnel=.04+.96*rim*rim*(1.-facing);
      float rough=1.-satin*.69;
      if(showroom>.5){
        float occluded=1.-smoothstep(.35,.79,P.y);
        env*=1.-.33*occluded;
        lamp*=1.-.62*occluded;
      }
      float sun=clamp(.48+.47*n.y+.22*dot(n,key),.12,1.);
      vec3 pigment=C*(.37+.49*sun+.14*rim)+pearl*rim*vec3(.02,.085,.14);
      if(finish>2.5){
        vec3 tint=finish<3.5?mix(vec3(.73,.24,.045),vec3(1.,.81,.31),rim):
          mix(vec3(.031,.48,.51),vec3(.65,.093,.58),smoothstep(.07,.72,rim));
        pigment=mix(pigment,tint*(.4+.55*sun),.85);
      }
      col=pigment*occlusion*(.77+.46*backdrop);
      col+=env*(.12+.36*fresnel+.11*rim)*rough+lamp*(.32-.16*satin);
      col+=max(env-.51,vec3(0.))*(.37+.25*pearl)*rough;
      col+=C*pow(max(0.,dot(r,key)),9.)*(.18+.17*pearl);
      if(d<8.){
        vec2 metalUV=vec2(P.x+P.z*.44,P.y+.39*P.z);
        float flake=texture2D(ripple,metalUV*3.3).x-.49;
        col+=flake*(.064+.08*pearl)*(1.-satin)*sun*(1.-smoothstep(3.6,8.,d));
      }
      col=col/(1.+max(col-.79,vec3(0.))*.83);
    }else if(kind<2.5){
      // Carbon tint with a soft sky band and glancing-angle reflections.
      float horizon=smoothstep(-.12,.14,r.y);
      col=vec3(.013,.022,.032)+C*.052+env*(.105+.19*rim+.044*horizon);
      col+=vec3(.014,.026,.036)*horizon+lamp*(.078-.043*showroom);
      col+=max(env-.58,vec3(0.))*.18;
    }else col=C*(.31+.18*sky)+env*.63+lamp*.53;
  }else if(kind>3.5 && kind<4.5){
    col+=vec3(.038,.051,.066)*rim;
  }else if(kind>4.5 && kind<8.5){
    if(kind<5.5)col=C*1.08;
    else if(kind<6.5)col=C*1.34;
    else if(kind<7.5)col=C*mix(.33,1.32,reverse);
    else col=mix(C,vec3(1.45,.38,.31),brake);
  }else if(kind>8.5 && kind<9.5){
    col=C;
  }else if(kind>9.5 && kind<10.5){
    vec2 uv=abs(n.y)>.56?P.xz:vec2(P.x+P.z,P.y);
    vec3 t=texture2D(ripple,uv*.12).rgb;
    col*=.78+.29*t.z+.24*(t.x-.5);
    col+=vec3(.032,.05,.072)*rim;
    if(aged>.5&&abs(n.y)<.48){
      float damp=texture2D(ripple,uv*vec2(.648,.077)).z;
      float bloom=smoothstep(.46,.75,damp+.125*(t.x-.5));
      float chip=smoothstep(.675,.769,t.z*.62+.38*texture2D(ripple,uv*.847).x);
      col*=1.-.48*bloom*(.61+.39*cos(P.y*1.63));
      col=mix(col,vec3(.302,.265,.211)*shade,chip*.78);
    }
    if(indoor<.5&&n.y>.8&&P.y<.185){
      vec2 tile=abs(fract(P.xz*vec2(1.57,2.41))-.5);
      col*=.76+.21*smoothstep(.004,.028,.5-max(tile.x,tile.y));
      col*=.66+.28*smoothstep(.0,1.86,min(abs(P.z-7.5),abs(P.z-frontLimit+1.7)));
    }
  }else if(kind>10.5&&kind<11.5){
    col=texture2D(signs,K.yz).rgb;
  }else if(kind>12.5){
    vec3 wave=texture2D(ripple,P.xz*vec2(.071,.96)).rgb;
    col=C*(.62+.63*wave.z)+vec3(.185,.227,.273)*rim;
    col+=vec3(.84,.684,.38)*smoothstep(.681,.85,wave.x)*(.14+.86*evening);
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
    float beam=(1.-smoothstep(1.,7.,length(local)))*(1.-smoothstep(.95,3.25,abs(local.x)))*(1.-smoothstep(-2.05,-1.69,local.y));
    col*=ambient+night*beam*.5;
  }
  float fog=.47*smoothstep(12.,52.,d);
  if(home>.5){
    fog=0.;
    if(abs(kind-9.)<.1){
      float haze=.43*smoothstep(18.,69.,d);
      col=mix(col,sunset(normalize(-vv)),haze);
    }else if(kind<4.5){
      col*=vec3(1.06,1.01,.972);
      col+=vec3(.885,.411,.084)*pow(max(0.,dot(n,normalize(vec3(.4,.63,-.72)))),3.)*(.159+.432*rim);
    }
    if(P.x< -2.1||P.z< -3.){
      float shadow=smoothstep(-6.,1.,P.x);
      col*=.32+.68*shadow;
    }
  }
  if(awning.z>0.&&P.y<awning.w){
    vec2 roof=abs(localFrame(P.xz-awning.xy,focus));
    float edge=max(roof.x-awning.z,roof.y-focusSize.w);
    col*=1.-(.24-night*.12)*(1.-smoothstep(-.27,.36,edge));
  }
  col*=.76+.24*smoothstep(.11,.16,P.y);
  float alpha=opacity;
  gl_FragColor=vec4(mix(col,vec3(.102,.188,.277),fog),alpha);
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
uniform vec4 car,tow;
uniform vec2 bodyScale;
uniform vec2 resolution;
${practical}
uniform float street,reverse,brake,settled,rear,night,indoor,evening,shine,preview;
uniform vec4 bay;
uniform vec2 bounds;
vec2 bodyFrame(vec2 p){vec2 d=p-car.xy;return vec2(dot(d,car.zw),dot(d,vec2(-car.w,car.z)))/bodyScale;}
float sq(float x){return x*x;}
void main(){
  if(preview<.5&&(world.y<frontLimit||world.y>5.82||(street<.5&&abs(world.x)>11.5)))discard;
  vec2 uv=(world+vec2(12.8,14.))/25.6;
  if(frontLimit < -20.)uv.y=(world.y+90.8)/102.4;
  if(street>.5&&abs(world.x)>11.5)uv.x=(mod(world.x,3.52)+5.76+12.8)/25.6;
  vec3 base=texture2D(deck,uv).rgb;
  // Repeating the whole parking deck also tiled each parked car's shadow.
  if(street>.5&&abs(world.x)>11.5){
    float dash=step(mod(world.x,3.52),1.97)*step(abs(world.y+5.13),.05);
    base=mix(vec3(.394,.399,.408),vec3(.95),dash);
    if(abs(abs(world.y+2.15)-.08)<.043||abs(world.y-5.55)<.046)base=vec3(.95,.72,.22);
  }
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
  float pool=ceilingPool(world);
  road+=base*pool*(night*.38+indoor*.23);
  if(indoor>.5){
    road*=mix(vec3(.917,.935,.944),vec3(.869,.807,.715),aged);
    vec2 lightPoint=world+(eye.xz-world)*3.12/(eye.y+3.12)+noise*.137;
    vec2 stripe=abs(fract((lightPoint+vec2(0.,3.6))/vec2(4.68,4.)+.5)-.5);
    float patch=(1.-smoothstep(.23,.39,stripe.x))*(1.-smoothstep(.018,.124,stripe.y));
    road+=vec3(.112,.126,.144)*patch*polished*(1.-view.y*.71);
  }
  road+=streetLight(world)*(.458+.22*tex.z);
  if(indoor>.5){
    float edge=min(11.5-abs(world.x),min(world.y-frontLimit,5.82-world.y));
    road*=.60+.37*smoothstep(.0,1.51,edge);
  }
  road=mix(road,ref,(.085+.15*(1.-view.y))*polished*(1.-paint*.8));
  road+=max(ref-.57,vec3(0.))*.15*polished;
  vec2 off=world-bay.xy;
  vec2 spot=abs(vec2(dot(off,bay.zw),dot(off,vec2(-bay.w,bay.z))));
  float tgt=step(spot.x,bounds.x)*step(spot.y,bounds.y);
  road+=tgt*settled*vec3(.024,.135,.056);
  vec2 loc=bodyFrame(world);
  // Vehicle contact shadow, tyre occlusion and moving light pools.
  vec2 edge=max(abs(loc)-vec2(.78,1.89),vec2(0.));
  // A soft body shadow with a much smaller tyre contact core. Keep the
  // floor material legible when the low sun overlaps the contact patch.
  float ao=exp(-dot(edge,edge)*5.1);
  float wheel=exp(-38.*sq(abs(loc.x)-.797)-14.*sq(abs(loc.y+.025)-1.32));
  bool towing=dot(tow.zw,tow.zw)>.5;
  vec2 tail=loc;
  if(towing){
    vec2 delta=world-tow.xy;
    tail=vec2(dot(delta,tow.zw),dot(delta,vec2(-tow.w,tow.z)));
    vec2 over=max(abs(tail)-vec2(.986,4.39),vec2(0.));
    ao=max(ao,exp(-dot(over,over)*4.6));
    wheel=max(wheel,exp(-39.*sq(abs(tail.x)-.907)-14.*sq(abs(tail.y-2.98)-.46)));
  }
  if(home>.5){
    vec2 line=abs(fract((world+vec2(1.75,.31))/3.6)-.5);
    float lit=smoothstep(-2.,2.,world.x-.33*world.y);
    float shinePath=exp(-sq((world.x-1.12+.108*world.y)/1.74));
    vec3 epoxy=mix(vec3(.104,.129,.15),vec3(.418,.332,.275),lit);
    epoxy+=vec3(.36,.156,.057)*shinePath;
    epoxy*=.73+.24*tex.z+.19*grain.z;
    epoxy+=vec3(.05)*(grain.y-.42);
    if(min(line.x,line.y)<.0016)epoxy*=.58;
    float stripe=abs(abs(loc.x)-1.493);
    if(stripe<.051&&abs(loc.y)<2.86)epoxy+=vec3(.215,.163,.112);
    if(abs(loc.y+2.86)<.048&&abs(loc.x)<1.77)epoxy+=vec3(.215,.163,.112);
    vec2 pos=gl_FragCoord.xy/resolution+noise*.014;
    vec3 reflected=texture2D(mirror,pos).rgb*.2;
    for(int i=1;i<=5;i++){
      vec2 delta=vec2(.0008,.0027)*float(i);
      reflected+=(texture2D(mirror,pos+delta).rgb+texture2D(mirror,pos-delta).rgb)*.08;
    }
    road=mix(epoxy,reflected,.37+.19*lit);
    road*=.66+.34*lit;
    road*=1.-.65*ao;
    road*=1.-.49*wheel;
    gl_FragColor=vec4(road,1.);return;
  }
  if(preview>.5){
    float d=length(loc);
    float cyc=smoothstep(3.2,14.5,d);
    float back=.72+.20*exp(-sq((d-3.8)*.42));
    vec3 stage=vec3(.64,.676,.706)*back;
    stage+=vec3(.145,.137,.117)*exp(-.10*sq(loc.x-2.9)-.03*sq(loc.y+1.));
    stage+=(grain.z-.5)*.018+(tex.z-.5)*.031;
    road=mix(stage,vec3(.314,.359,.406),cyc);
    float fall=exp(-1.4*sq(max(0.,d-1.75)));
    vec2 pos=gl_FragCoord.xy/resolution+noise*.005;
    vec3 reflected=texture2D(mirror,pos).rgb*.24;
    for(int i=1;i<=4;i++){
      vec2 delta=vec2(.00084,.0023)*float(i);
      reflected+=(texture2D(mirror,pos+delta).rgb+texture2D(mirror,pos-delta).rgb)*.095;
    }
    road+=(reflected-vec3(.314,.359,.406))*(.29*fall);
    ao*=.90;
  }
  if(preview<.5&&indoor<.5&&night<.5){
    vec2 shifted=bodyFrame(world+vec2(.52,-.30)*(1.+1.43*evening));
    vec2 ext=max(abs(shifted)-vec2(.68,1.67),vec2(0.));
    float castShape=exp(-dot(ext,ext)*4.7);
    if(towing){
      vec2 v=vec2(.86,-.49)*(1.+1.43*evening);
      vec2 shadow=tail+vec2(dot(v,tow.zw),dot(v,vec2(-tow.w,tow.z)));
      vec2 spill=max(abs(shadow)-vec2(.99,4.36),vec2(0.));
      castShape=max(castShape,exp(-dot(spill,spill)*4.7));
    }
    road*=1.-.21*castShape;
  }
  road*=1.-(.59-.09*night)*ao;
  road*=1.-.46*wheel;
  if(preview>.5){gl_FragColor=vec4(road,1.);return;}
  float f=-loc.y-1.96;
  float frontGate=smoothstep(-.18,.42,f)*(1.-smoothstep(2.,8.95,f));
  float src=abs(loc.x)-.635;
  float cone=exp(-sq(src/(.33+max(f,0.)*.265)));
  road+=(.12+.86*night+.38*indoor)*frontGate*(.48+.42*cone)*(.47+.56*grain.z)*vec3(.34,.42,.51)*exp(-sq(loc.x/(1.26+max(f,0.)*.31)));
  if(towing)src=abs(tail.x)-.842;
  float b=tail.y-(towing?4.54:2.06);
  float rearGate=smoothstep(-.14,.38,b)*(1.-smoothstep(.33,2.82,b));
  float tailLight=rearGate*exp(-sq(src/(.34+.204*max(0.,b))))*(.68+.61*tex.z);
  road+=tailLight*mix(vec3(.27,.021,.013),vec3(.72,.057,.037),brake);
  road+=rearGate*exp(-sq(tail.x/1.24))*reverse*vec3(.156,.209,.234);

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


export const monitorVert=`attribute vec2 xy;
varying vec2 uv;
void main(){
  uv=.5+.5*xy;
  gl_Position=vec4(xy,0.,1.);
}`;
export const monitorFrag=`precision mediump float;
uniform sampler2D video;
uniform float pixel;
varying vec2 uv;
void main(){
  vec2 dx=vec2(pixel,0.);
  vec3 c=texture2D(video,uv).rgb*.5+
    (texture2D(video,uv+dx).rgb+texture2D(video,uv-dx).rgb)*.25;
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(c,vec3(l),.34)*vec3(.91,.97,.94)+.038;
  gl_FragColor=vec4(c*(.978+.022*cos(uv.y*344.)),1.);
}`;
