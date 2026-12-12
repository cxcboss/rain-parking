import {fleet} from './levels.js';
import {bodyWidth,CAR,PI,TAU,abs,max,min,sin,cos,hypot,clip,mix} from './lot.js';
export const M={MAT:0,PAINT:1,GLASS:2,CHROME:3,RUBBER:4,LIT:5,HEAD:6,REV:7,STOP:8,CITY:9,CONCRETE:10,PRISM:11,TRIM:12};
export const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const norm=a=>mul(a,1/(hypot(...a)||1));
export const rgb=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
const U=[0,1,0],V=[1,0,0],D=[0,0,1];
const signNormal=(n,ref)=>ref&&dot(n,ref)<0?mul(n,-1):n;
export class Mesh{
  constructor(){this.data=[];this.index=[]}
  v(p,n,c,m,u=0,v=0){
    const i=this.data.length/12;
    this.data.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m,u,v);return i;
  }
  quad(a,b,c,d,color,mat=0,ref=null,uv=[0,0,1,1]){
    const n=signNormal(norm(cross(sub(b,a),sub(d,a))),ref),col=rgb(color);
    const k=this.v(a,n,col,mat,uv[0],uv[1]);
    this.v(b,n,col,mat,uv[2],uv[1]); this.v(c,n,col,mat,uv[2],uv[3]); this.v(d,n,col,mat,uv[0],uv[3]);
    this.index.push(k,k+1,k+2,k,k+2,k+3);
  }
  // Parametric surface with shared, interpolated normals. Ref is an outward
  // direction, or a function for a curved surface crossing multiple quadrants.
  surf(nx,ny,point,col,mat,ref){
    const base=this.data.length/12, w=nx+1,pts=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)pts.push(point(i/nx,j/ny,i,j));
    const color=rgb(col);
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const k=i+j*w,p=pts[k],dx=sub(pts[i<nx?k+1:k],pts[i?k-1:k]),dy=sub(pts[j<ny?k+w:k],pts[j?k-w:k]);
      const n=signNormal(norm(cross(dx,dy)),typeof ref==='function'?ref(i/nx,j/ny,p):ref);
      this.v(p,n,color,mat,i/nx,j/ny);
      if(i&&j){const a=base+k-w-1;this.index.push(a,a+1,a+w+1,a,a+w+1,a+w)}
    }
  }
  block(x,y,z,w,h,l,col,mat=0,a=0){
    const c=cos(a),s=sin(a);
    const t=(i,j,k)=>[x+(i*w*c-k*l*s)*.5,y+j*h*.5,z+(i*w*s+k*l*c)*.5];
    for(const d of [-1,1]){
      this.quad(t(-1,-1,d),t(1,-1,d),t(1,1,d),t(-1,1,d),col,mat,[-s*d,0,c*d]);
      this.quad(t(d,-1,-1),t(d,-1,1),t(d,1,1),t(d,1,-1),col,mat,[c*d,0,s*d]);
      this.quad(t(-1,d,-1),t(1,d,-1),t(1,d,1),t(-1,d,1),col,mat,[0,d,0]);
    }
  }
  tube(from,to,r,col,mat=0,n=8,r1=r,cap=true){
    const dir=norm(sub(to,from)),x=norm(cross(dir,abs(dir[1])>.85?D:U)),y=cross(dir,x);
    const radial=t=>plus(mul(x,cos(t*TAU)),mul(y,sin(t*TAU)));
    const p=(t,b)=>plus(b?to:from,mul(radial(t),b?r1:r));
    this.surf(n,1,p,col,mat,radial);
    if(cap)for(const b of [0,1]){
      const c=rgb(col),normal=mul(dir,b?1:-1),base=this.v(b?to:from,normal,c,mat);
      for(let i=0;i<=n;i++){
        this.v(p(i/n,b),normal,c,mat);
        if(i)this.index.push(base,base+i,base+i+1)
      }
    }
  }
  join(mesh,x=0,y=0,z=0,a=0){
    const c=cos(a),s=sin(a),o=this.data.length/12,d=mesh.data;
    for(let i=0;i<d.length;i+=12){
      this.data.push(x+c*d[i]-s*d[i+2],y+d[i+1],z+s*d[i]+c*d[i+2],c*d[i+3]-s*d[i+5],d[i+4],s*d[i+3]+c*d[i+5],...d.slice(i+6,i+12));
    }
    for(const i of mesh.index)this.index.push(i+o);
  }
}
const profile=[
 // z, half width, shoulder, arch of hood/roof, glass half width
 [-2.178,.666,.648,.676,.50],[-2.126,.78,.689,.716,.609],[-1.972,.851,.734,.753,.66],
 [-1.69,.893,.779,.802,.692],[-1.37,.905,.795,.823,.706],[-1.067,.90,.792,.865,.723],
 [-.957,.893,.795,.904,.739],[-.617,.884,.80,1.157,.698],[-.32,.879,.814,1.347,.661],
 [-.117,.878,.818,1.422,.649],[.20,.883,.831,1.452,.646],[.55,.889,.855,1.443,.644],
 [.785,.893,.876,1.405,.651],[1.023,.902,.895,1.322,.673],[1.285,.912,.908,1.19,.703],
 [1.523,.908,.910,1.064,.719],[1.716,.895,.902,.974,.717],[1.93,.871,.89,.937,.694],
 [2.085,.828,.88,.917,.673],[2.152,.751,.855,.895,.622],[2.18,.672,.83,.871,.584]
];
const wheelZ=[-1.348,1.292];
function sample(z,suv=0){
  const i=profile.findIndex(p=>p[0]>=z), k=i<0?profile.length-1:max(1,i), a=profile[k-1],b=profile[k];
  const t=clip((z-a[0])/(b[0]-a[0]));
  const w=mix(a[1],b[1],t), h=mix(a[2],b[2],t), roof=mix(a[3],b[3],t), top=mix(a[4],b[4],t);
  const ext=suv*(clip((z+1.04)/.8)*clip((2.17-z)/.25));
  return [w,h+ext*.067,roof+ext*(.12+clip(z-.70)*.31),top+ext*.037];
}
const rubber=0x151e27,black=0x0e1720,chrome=0xc7d0d9,glass=0x152431;
export function coach(paint=0xe69b39,suv=0,hero=true){
  const m=new Mesh(),n=hero?44:22,band=hero?9:5;
  const lower=z=>{
    const d=min(...wheelZ.map(v=>abs(z-v)));
    return d<.39?.335+Math.sqrt(.39**2-d*d):d<.422?mix(.335,.19,(d-.39)/.032):.19;
  };
  const zs=[...profile.map(p=>p[0]),...wheelZ.flatMap(z=>{
    const count=hero?16:8;
    return [z-.424,...Array.from({length:count+1},(_,i)=>z-.39*cos(PI*i/count)),z+.424]
  })].sort((a,b)=>a-b);
  // Undertray and wheel well liners.
  m.block(0,.356,0,1.45,.39,4.05,black,M.RUBBER);
  for(const side of [-1,1]){
    const normal=[side,0,0];
    const flank=(z,f)=>{
      const [w,h]=sample(z,suv), y=mix(lower(z),h,f);
      const sculpture=Math.sin(PI*f)*.012-Math.pow(1-f,3)*.052+.014*Math.exp(-((f-.84)**2)/.007);
      return [(w+sculpture)*side,y,z];
    };
    m.surf(zs.length-1,band,(u,v,i)=>flank(zs[i],v),paint,M.PAINT,normal);
    const rocker=(lo,hi)=>m.surf(3,2,(u,v)=>{
      const z=mix(lo,hi,u),[w]=sample(z,suv);
      return [side*(w-.071+v*.037),.124+.109*v,z]
    },0x2b353e,M.TRIM,normal);
    rocker(-2.14,-1.76);rocker(-.947,.89);rocker(1.699,2.143);
    for(const z0 of wheelZ){
      m.surf(hero?22:10,2,(u,v)=>{
        const z=z0-cos(u*PI)*(.39+.018*v);
        return [side*(sample(z,suv)[0]-.022+.021*v),.332+sin(u*PI)*(.39+.018*v),z];
      },suv?0x2a343b:paint,suv?M.TRIM:M.PAINT,normal);
      m.surf(hero?16:8,1,(u,v)=>[side*(.70+.14*v),.33+.378*sin(PI*u),z0-.39*cos(PI*u)],black,M.RUBBER,normal);
    }
    function sideTop(z,t,add=0){
      const [w,h,roof,top]=sample(z,suv), edge=roof-(roof-h)*.093-.012;
      return [side*(mix(w,top,t)+.025*sin(t*PI)+add),mix(h,edge,t)+.021*sin(t*PI),z]
    }
    m.surf(zs.length-1,hero?5:3,(u,t,i)=>sideTop(zs[i],t),paint,M.PAINT,(u,t)=>[side*(1-t*.62),t,0]);
    const zStart=-.878,zEnd=suv?1.775:1.343;
    function glazing(u,t,add=.009){
      const z=mix(zStart,zEnd,u),shrink=clip(min(u,1-u)*15,.03,1);
      const f=.505+(t-.5)*shrink*.76;
      return sideTop(z,f,add)
    }
    m.surf(hero?24:12,hero?3:2,(u,v)=>glazing(u,v),glass,M.GLASS,normal);
    for(const edge of [0,1]){
      m.surf(hero?25:10,1,(u,v)=>glazing(u,edge+(v-.5)*.038,.012),edge?black:0x9caaad,edge?M.TRIM:M.CHROME,normal);
    }
    m.surf(1,3,(u,v)=>glazing(.475+.045*u,v,.016),0x0e141a,M.TRIM,normal);
    {
      // Recessed door seams and flush handles.
      for(const z of [-.865,.226,.926]){
        const top=z>.8?1:.948;
        m.surf(1,6,(u,v)=>{
          const p=flank(z+.016*u+.04*sin(PI*v),top*v);p[0]+=.005*side;return p;
        },0x221d1c,M.MAT,normal);
      }
      for(const z of [.05,.737])m.block(side*.901,.749,z,.019,.029,.16,0x685238,M.TRIM);
      m.tube([side*.818,.937,-.671],[side*.895,.988,-.67],.024,black,M.TRIM,5);
      m.surf(10,5,(u,v)=>[side*(.881+.061*cos(u*TAU)*sin(v*PI)),1.014+.05*cos(v*PI),-.655+.115*sin(u*TAU)*sin(v*PI)],paint,M.PAINT,(u,v)=>[side*cos(u*TAU),cos(v*PI),sin(u*TAU)]);
      m.block(side*.894,1.016,-.591,.07,.048,.024,glass,M.GLASS);
    }

    // Wrap-around tail and running lights, sitting in actual dark housings.
    for(const [start,end,y,lum,mat] of [[-2.139,-1.76,.728,0xe5f4ff,M.HEAD],[1.785,2.145,.777,0xff2731,M.STOP]]){
      for(const layer of [0,1]){
        m.surf(5,1,(u,v)=>{
          const z=mix(start,end,u), [w,h]=sample(z,suv), a=z<0?h-.056:y+.05*(1-u);
          return [side*(w+.014+layer*.005),a+(v-.5)*(layer?.028:.086),z]
        },layer&&hero?lum:layer?(y>.74?0x862027:0xb5bfcc):black,layer&&hero?mat:M.TRIM,normal);
      }
    }
  }
  function cap(z,u,rise=0){
    const [,h,roof,w]=sample(z,suv);
    return [u*w,roof-(.093*(roof-h)+.012)*u*u+rise,z]
  }
  m.surf(hero?12:6,profile.length-1,(u,v,i,j)=>cap(profile[j][0],u*2-1),paint,M.PAINT,U);
  const endGlass=suv?2.061:1.612;
  for(const [a,b,width] of [[-.964,-.125,.936],[.023,.708,.855],[.827,endGlass,.918]]){
    const zs=[a,...profile.filter(p=>p[0]>a&&p[0]<b).map(p=>p[0]),b];
    m.surf(hero?10:5,zs.length-1,(u,v,i,j)=>{
      const z=zs[j], f=1-.039*(abs(v-.5)*2)**6;
      return cap(z,(u*2-1)*width*f,.009)
    },glass,M.GLASS,U);
    if(hero&&a>.8){
      for(let i=1;i<8;i++){
        const z=mix(a,b,i/8);
        m.surf(5,1,(u,v)=>cap(z+v*.004,(u*2-1)*.832,.013),0x343f45,M.TRIM,U);
      }
    }
  }
  {
    // Flush hood and trunk gaps follow the curved skins.
    for(const s of [-1,1]){
      for(const [z0,z1] of [[-2.1,-1.01],[1.647,2.098]]){
        m.surf(1,12,(u,v)=>cap(mix(z0,z1,v),s*(.861+.023*u-.075*v),.007),black,M.MAT,U);
      }
      for(const z of [-1.01,1.647])
        m.surf(10,1,(u,v)=>cap(z+.014*v,s*u*.82,.007),black,M.MAT,U);
      m.surf(1,10,(u,v)=>cap(-.085+.89*v,s*(.95+.022*u),.009),black,M.MAT,U);
    }
    // Hood creases and rear lip.
    for(const side of [-1,1])m.surf(2,9,(u,v)=>cap(-2.08+v*1.061,side*(.72+.104*v+.041*u),.01*sin(v*PI)),paint,M.PAINT,U);
    m.surf(13,2,(u,v)=>cap(2.026+.05*v,1.071*(2*u-1),.012+.023*v),paint,M.PAINT,U);
    m.surf(6,1,(u,v)=>cap(.844+v*.028,(u-.5)*.63,.016),hero?0xff2431:0x841b26,hero?M.STOP:M.MAT,U);
  }
  for(const end of [-1,1]){
    const front=end<0, normal=[0,0,end],w0=front?.68:.675;
    const face=(x,y,lift=0)=>[x,y,end*(2.178+lift-.02*(x/.76)**4-.037*max(0,.35-y))];
    m.surf(10,5,(u,v)=>{
      const x=(2*u-1)*w0*(.98+.035*sin(PI*v));
      return face(x,mix(.166,front?.676:.871,v));
    },paint,M.PAINT,normal);
    m.surf(10,1,(u,v)=>face((u*2-1)*(.725-v*.08),.126+.138*v,.009),black,M.TRIM,normal);
    m.surf(8,1,(u,v)=>face((2*u-1)*(.554+.03*v),front?.232+.172*v:.353+.161*v,.011),black,M.TRIM,normal);
    m.surf(2,1,(u,v)=>face((u*2-1)*.209,(front?.302:.429)+(v-.5)*.099,.016),hero?0xced4c5:0x728996,M.MAT,normal);
    for(const side of [-1,1]){
      if(hero)for(let i=0;i<3;i++)m.block(side*(.31+i*.10),.167,end*2.166,.013,.092,.04,0x5a6367,M.TRIM);
      for(const layer of [0,1]){
        m.surf(9,1,(u,v)=>{
          const x=side*mix(front?.31:.0,.767,u), y=(front?.57:.756)+.034*u*u;
          return face(x,y+(v-.5)*(layer?(front?.044:.058):.119),layer?.022:.015)
        },layer?(front?0xdff5ff:hero?0xff222c:0x962735):black,layer&&hero?(front?M.HEAD:M.STOP):M.TRIM,normal);
      }
      if(hero){
        for(let j=0;j<4;j++){
          const pos=.377+j*.085;
          m.surf(2,1,(u,v)=>face(side*(pos+.058*u), (front?.512:.702)+.012*j+.032*v,.021),front?0xcce3ff:0xe4212d,front?M.HEAD:M.STOP,normal);
        }
        // Projector lenses, lamp dividers and lower intake.
        if(front){
          m.tube([side*.57,.585,-2.151],[side*.57,.585,-2.19],.046,0xdcf7ff,M.HEAD,12);
          for(let j=0;j<4;j++)m.block(side*(.263+j*.064),.33,-2.182,.019,.13,.016,0x444b4e,M.CHROME);
        }
        if(!front)m.surf(2,1,(u,v)=>face(side*(.44+.16*u),.643+.037*v,.013),0xebffff,M.REV,normal);
        m.surf(3,1,(u,v)=>face(side*(.48+.182*u),.278+.021*v,.013),front?0xc9eaff:0xcd2028,front?M.HEAD:M.STOP,normal);
      }
    }
  }
  return m;
}
export function tyre(side,hero=true){
  const m=new Mesh(), n=hero?24:12;
  const point=(x,r,t)=>[side*x,r*cos(t*TAU),r*sin(t*TAU)];
  const section=hero?[[-.106,.27],[-.105,.312],[-.082,.340],[-.032,.345],[.04,.345],[.083,.34],[.103,.318],[.108,.278],[.103,.238]]:[[-.10,.286],[-.07,.345],[.078,.345],[.109,.295],[.105,.205]];
  m.surf(n,section.length-1,(u,v,i,j)=>point(...section[j],u),0x20252a,M.RUBBER,(u,v)=>[side*(v-.47)*2,cos(u*TAU),sin(u*TAU)]);
  m.tube([side*.058,0,0],[side*.096,0,0],.242,0x394247,M.TRIM,n,.242,true);
  m.surf(n,1,(u,v)=>point(.109,.219+v*.023,u),chrome,M.CHROME,[side,0,0]);
  for(let k=0;k<(hero?10:5);k++){
    const ang=k/(hero?10:5);
    m.quad(point(.113,.054,ang-.06),point(.113,.222,ang-.011),point(.113,.222,ang+.021),point(.113,.054,ang+.015),k%2&&hero?0x89969d:chrome,M.CHROME,[side,0,0]);
  }
  if(hero){
    m.tube([side*.105,0,0],[side*.121,0,0],.071,0x596267,M.CHROME,12,.062,true);
    for(let i=0;i<5;i++){
      const t=i*TAU/5;
      m.tube([side*.118,.044*cos(t),.044*sin(t)],[side*.125,.044*cos(t),.044*sin(t)],.009,black,M.MAT,6);
    }
    m.surf(n,1,(u,v)=>point(.103,.152+v*.041,u),0x858b8c,M.MAT,[side,0,0]);
    for(const x of [-.04,0,.04])m.surf(18,1,(u,v)=>point(x+v*.007,.347,u),0x090d13,M.RUBBER,(u,v)=>[0,cos(u*TAU),sin(u*TAU)]);
  }
  return m;
}
// Secondary cars share a chassis. Reshape each glasshouse and roof by station,
// then fit equipment, glazing and wheelbase to the physical dimensions.
export function fixedCar({type,color},small=null){
  const suv=type==='suv',van=type==='van',sport=type==='coupe';
  const m=small||coach(color,suv||van?1:0,false),d=m.data;
  const stations=van?[
    [-2.18,.8],[-1.15,.99],[-.64,1.90],[-.32,2.08],[1.93,2.08],[2.085,2.0],[2.18,1.81]
  ]:suv?[
    [-2.18,.73],[-1.05,.94],[-.21,1.59],[.18,1.67],[1.50,1.66],[1.86,1.54],[2.18,1.02]
  ]:sport?[
    [-2.18,.55],[-1.05,.72],[-.10,1.114],[.41,1.152],[1.34,.878],[2.18,.797]
  ]:null;
  if(stations)for(let i=0;i<d.length;i+=12){
    const z=d[i+2],y=d[i+1],k=d[i+9];
    const idx=max(1,stations.findIndex(p=>p[0]>=min(2.18,z))),a=stations[idx-1],b=stations[idx];
    const roof=mix(a[1],b[1],clip((z-a[0])/(b[0]-a[0])));
    const [,belt,old]=sample(z,suv||van?1:0);
    const bottom=sport?.33:.62;
    const weight=clip((y-bottom)/(old-bottom));
    d[i+1]+=weight*(roof-old);
    if(van){
      if(y>belt&&abs(d[i])<.83)d[i]+=Math.sign(d[i])*.135*clip((y-belt)/max(.1,old-belt));
      if(z>-.16&&k===M.GLASS){
        d[i+9]=M.PAINT;
        [d[i+6],d[i+7],d[i+8]]=rgb(color);
      }
    }
  }
  // Model-specific fascias and moving-light signatures, no marque badges.
  for(const side of [-1,1]){
    if(van){
      m.block(side*.527,.677,-2.174,.297,.14,.026,black,M.TRIM);
      m.block(side*.527,.686,-2.19,.249,.055,.009,0xadc5cd,M.CHROME);
    }else if(suv){
      m.block(side*.55,.371,-2.174,.148,.175,.028,black,M.TRIM);
      m.block(side*.55,.416,-2.19,.084,.042,.01,0xc9d2cf,M.CHROME);
      m.block(side*.482,.734,2.172,.185,.091,.014,0x881d29,M.MAT);
    }else if(sport){
      for(let n=0;n<3;n++)m.block(side*(.42+n*.10),.63,2.17,.048,.083,.018,0xb82e23,M.MAT);
    }
  }
  if(van||suv){
    m.block(0,.538,-2.18,.725,.151,.019,black,M.TRIM);
    for(let i=-4;i<=4;i++)m.block(i*.076,.54,-2.193,.018,.126,.01,0x909ba0,M.CHROME);
  }
  if(van){
    // A closed cargo compartment, split rear doors, latches and rubbing strips.
    m.block(0,1.404,.855,1.658,1.19,2.44,color,M.PAINT);
    for(let i=-2;i<=2;i++)m.block(i*.22,2.083,.884,.024,.022,1.99,color,M.PAINT);
    for(const s of [-1,1]){
      m.block(s*.864,1.42,.88,.025,.865,1.86,0x65717b,M.TRIM);
      m.block(s*.88,1.42,.88,.012,.827,1.82,color,M.PAINT);
      m.block(s*.899,.96,.88,.022,.122,1.93,0x346274,M.MAT);
      m.block(s*.887,1.33,.135,.018,.045,.19,black,M.TRIM);
      m.block(s*.393,1.32,2.156,.754,1.29,.055,color,M.PAINT);
      m.block(s*.4,1.46,2.186,.65,.53,.012,glass,M.GLASS);
      m.block(s*.756,1.02,2.16,.065,.47,.06,0xb42b26,M.MAT);
      m.block(s*.227,1.03,2.187,.16,.044,.012,black,M.RUBBER);
    }
  }else if(suv){
    for(const side of [-1,1]){
      m.tube([side*.56,1.665,-.02],[side*.56,1.665,1.54],.031,chrome,M.CHROME,6);
      m.block(side*.566,1.622,.748,.043,.061,1.45,black,M.TRIM);
      m.block(side*.897,.23,0,.065,.176,1.81,black,M.RUBBER);
    }
    m.block(0,1.612,1.61,1.411,.061,.32,color,M.PAINT);
  }else if(sport){
    for(const s of [-1,1]){
      m.block(s*.57,.859,1.944,.06,.177,.09,black,M.TRIM);
      m.block(s*.878,.23,.05,.112,.116,1.64,black,M.TRIM);
      m.quad([s*.915,.27,.16],[s*.919,.51,.57],[s*.92,.528,.83],[s*.915,.28,.739],black,M.TRIM,[s,0,0]);
      for(let j=0;j<2;j++)m.tube([s*(.48+j*.115),.213,2.1],[s*(.48+j*.115),.213,2.189],.046,chrome,M.CHROME,9);
    }
    m.block(0,.96,1.94,1.69,.044,.173,black,M.TRIM);
    for(let j=0;j<6;j++)m.block(0,1.018-j*.035,.966+j*.116,1.06,.025,.056,black,M.TRIM);
  }
  if(small){
    m.block(0,.303,0,1.452,.34,4.02,black,M.RUBBER);
    for(const side of [-1,1])for(const zz of wheelZ)
      m.tube([side*.671,.344,zz],[side*.909,.344,zz],.343,rubber,M.RUBBER,10,.338,false);
  }else for(const side of [-1,1]){
    const t=tyre(side,false);
    for(const zz of wheelZ)m.join(t,side*.791,.346,zz);
  }
  const sx=fleet[type].width/(2*CAR.half),sz=fleet[type].length/(2*CAR.halfL);
  for(let i=0;i<d.length;i+=12){
    const w=bodyWidth(d[i+2]);
    d[i]=clip(d[i],-w,w)*sx;d[i+2]*=sz;
  }
  return m;
}

export function bonnet(color){
  const m=new Mesh();
  const p=(u,v)=>{
    const z=-2.11+1.71*v,[width,h,y]=sample(min(-1.03,z));
    return [width*u,y-(y-h)*u*u,z];
  };
  m.surf(18,12,(u,v)=>p(u*2-1,v),color,M.PAINT,U);
  for(const side of [-1,1]){
    m.surf(1,12,(u,v)=>{
      const q=p(side*(.74+.10*v+.018*u),v);
      q[1]+=.003;return q;
    },black,M.TRIM,U);
  }
  return m;
}
