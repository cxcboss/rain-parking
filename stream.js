// Mobile cost controls. Both meshes below use the same footprint and
// projection as the hero surface. No flat sprites replace 3D cars.
import {Mesh,M} from './mesh.js';
import {PI,TAU,cos,sin,abs,mix,max,min,clip,LOT,cones,planters} from './lot.js';
const ink=0x12202c,trim=0x394953,rubber=0x1b2228,steel=0x8e9ba4;
const profiles=[
 [-2.18,.69,.666,.681,.6],[-1.98,.85,.73,.77,.71],[-1.29,.91,.792,.838,.74],
 [-.96,.89,.802,.896,.74],[-.46,.88,.813,1.259,.69],[-.098,.88,.824,1.414,.648],
 [.278,.883,.844,1.45,.653],[.65,.892,.867,1.43,.652],[.87,.91,.88,1.384,.656],
 [1.29,.912,.894,1.188,.688],[1.59,.9,.91,1.029,.72],[1.94,.874,.877,.941,.684],
 [2.13,.79,.873,.908,.631],[2.18,.68,.835,.875,.601]
];
export function compact(color,suv=0,player=false){
  const m=new Mesh(),pr=profiles.map(([z,w,h,r,b])=>[z,w,h+suv*.05,r+suv*clip((z+1)*1.22)*clip((2.08-z)/.25)*(.154+.25*clip(z-.56)),b+suv*.043]);
  const top=(i,x,off=0)=>{
    const [z,w,h,r,b]=pr[i];return [x*b,r-((r-h)*.103+.014)*x*x+off,z]
  };
  const ns=pr.length-1;
  for(const side of [-1,1]){
    const nf=[side,0,0];
    const flank=(i,v)=>{
      const [z,w,h]=pr[i];
      return [(w-(1-v)**3*.067+.007*sin(v*PI))*side,mix(.16,h,v),z]
    }
    m.surf(ns,player?3:2,(u,v,i)=>flank(i,v),color,M.PAINT,nf);
    m.surf(ns,2,(u,v,i)=>{
      const base=flank(i,1),up=top(i,side);
      return [mix(base[0],up[0],v)+side*.028*sin(v*PI),mix(base[1],up[1],v)+.022*sin(v*PI),up[2]]
    },color,M.PAINT,(u,v)=>[side*(1-v*.49),v,0]);
    const first=3,last=suv?11:9;
    const glass=(i,f,dx=0)=>{
      const [z,w,h,r,b]=pr[i],v=mix(.13,.911,f),p=top(i,side);
      return [side*(mix(w,b,v)+.028*sin(v*PI)+.012+dx),mix(h,p[1],v)+.023*sin(v*PI),z];
    };
    m.surf(last-first,2,(u,v,i)=>glass(first+i,v),ink,M.GLASS,nf);
    for(const i of [5]){
      const x=glass(i,0,.006),y=glass(i,1,.006);
      m.quad(x,[x[0],x[1],x[2]+.087],[y[0],y[1],y[2]+.087],y,0x09121c,M.TRIM,nf);
    }
    for(const z of [-1.348,1.292]){
      const c=side*.916;
      m.surf(10,1,(u,v)=>[side*(.91+.004*v),.348+(.322+.059*v)*sin(PI*u),z+(.322+.059*v)*cos(PI*u)],ink,M.RUBBER,nf);
      if(!player){
        const disk=(t,r,d)=>[c+d*side,.337+r*sin(t*TAU),z+r*cos(t*TAU)];
        m.surf(10,1,(u,v)=>disk(u,.34*v,0),rubber,M.RUBBER,nf);
        m.surf(10,1,(u,v)=>disk(u,.20+.034*v,.005),steel,M.CHROME,nf);
        for(let j=0;j<6;j++)m.quad(disk(j/6-.09,.036,.009),disk(j/6-.025,.22,.009),disk(j/6+.018,.22,.009),disk(j/6,.036,.009),steel,M.TRIM,nf);
      }
    }
    if(player){
      m.surf(8,4,(u,v)=>[side*(.881+.061*cos(TAU*u)*sin(v*PI)),1.014+.05*cos(v*PI),-.655+.115*sin(TAU*u)*sin(v*PI)],color,M.PAINT,(u,v)=>[side*cos(u*TAU),cos(v*PI),sin(u*TAU)]);
      m.block(side*.895,1.01,-.588,.075,.048,.023,ink,M.GLASS);
      m.block(side*.91,.718,-.114,.013,.034,.179,trim,M.TRIM);
      m.block(side*.91,.744,.75,.013,.034,.15,trim,M.TRIM);
    }
  }
  m.surf(player?7:4,ns,(u,v,i,j)=>top(j,u*2-1),color,M.PAINT,[0,1,0]);
  for(const [a,b,w] of [[3,5,.937],[5,7,.862],[8,suv?11:10,.92]]){
    m.surf(player?7:4,b-a,(u,v,i,j)=>top(a+j,(u*2-1)*w,.012),ink,M.GLASS,[0,1,0]);
  }
  if(player){
    m.surf(8,1,(u,v)=>[.71*(u*2-1),.945+.021*v-.015*(2*u-1)**2,1.96+v*.044],color,M.PAINT,[0,1,0]);
    m.surf(5,1,(u,v)=>[.46*(u-.5),1.401-.015*v,.869+.022*v],0xee2633,M.STOP,[0,1,0]);
  }
  for(const sign of [-1,1]){
    const rear=sign>0,dir=[0,0,sign];
    const face=(x,y,d=0)=>[x,y,sign*(2.177+d-.023*(x/.81)**4)];
    m.surf(4,2,(u,v)=>face((u*2-1)*.709,mix(.141,rear?.879:.676,v)),color,M.PAINT,dir);
    m.surf(4,1,(u,v)=>face((u*2-1)*.669,.14+.146*v,.007),rubber,M.RUBBER,dir);
    m.surf(2,1,(u,v)=>face((u*2-1)*.46,.34+v*.146,.009),ink,M.TRIM,dir);
    m.surf(2,1,(u,v)=>face((u*2-1)*.209,.376+v*.088,.013),0x83959d,M.MAT,dir);
    for(const side of [-1,1]){
      for(const layer of [0,1])m.surf(3,1,(u,v)=>face(mix(rear?0:.321,.719,u)*side,(rear?.744:.586)+.04*u+(v-.5)*(layer?.052:.111),.012+.007*layer),!layer?ink:rear?(player?0xff3036:0x8e272c):0xcbd6dd,layer&&player?(rear?M.STOP:M.HEAD):M.TRIM,dir);
      if(player&&rear)m.surf(1,1,(u,v)=>face(side*(.43+.17*u),.632+.042*v,.01),0xebffff,M.REV,dir);
    }
  }
  return m;
}
export function compactWheel(side){
  const m=new Mesh(),c=side*.129;
  const point=(t,r,d)=>[c+d*side,r*cos(t*TAU),r*sin(t*TAU)];
  m.tube([side*.027,0,0],[c,0,0],.339,rubber,M.RUBBER,12,.336,true);
  m.surf(12,1,(u,v)=>point(u,.188+v*.042,.005),steel,M.CHROME,[side,0,0]);
  for(let i=0;i<6;i++)m.quad(point(i/6-.07,.014,.009),point(i/6-.03,.201,.009),point(i/6+.02,.201,.009),point(i/6+.03,.014,.009),steel,M.CHROME,[side,0,0]);
  return m;
}
export function lightweightDeck(){
  const m=new Mesh();
  const slab=(x,z,w,l)=>{
    m.block(x,.48,z,w,.96,l,0x627785,M.CONCRETE);
    m.block(x,.978,z,w+.026,.044,l+.027,0x9eafb8,M.TRIM);
    m.block(x,.37,z,w+.018,.173,l+.023,trim,M.TRIM);
  };
  slab(0,LOT.rear+.2,23.7,.4);slab(0,LOT.front-.2,23.7,.4);
  for(const s of [-1,1]){
    slab(s*(LOT.x+.2),-3.5,.4,19.12);
    m.block(s*10.85,.30,-4.1,1.25,.60,3.9,0x697c84,M.CONCRETE);
    m.block(s*10.85,.62,-4.1,1.10,.10,3.68,0x1b3932,M.MAT);
    for(let i=0;i<18;i++){
      const x=s*10.85+(i%2?-.23:.23),z=-5.72+Math.floor(i/2)*.39,h=.93+.263*(.5+.5*sin(i*17));
      m.tube([x,.645,z],[x+.04,h,z],.306,i%3?0x4c7159:0x70835b,M.MAT,5,.09,false);
    }
  }
  for(const [x,z] of cones){
    m.block(x,.04,z,.388,.08,.388,ink,M.RUBBER);
    m.tube([x,.076,z],[x,.558,z],.167,0xf26a1e,M.MAT,6,.024,false);
    m.tube([x,.25,z],[x,.333,z],.121,0xf5eed2,M.LIT,6,.094,false)
  }
  for(let j=-3;j<=3;j++){
    const x=j*3.18;
    for(const s of [-1,1])m.block(x+s*.71,.061,5.69,.78,.122,.207,rubber,M.RUBBER);
  }
  return m;
}
export function smallAwning(){
  const m=new Mesh();
  for(let j=-3;j<=3;j++)m.block(j*3.18,3.128,-7.067,1.953,.059,.18,0xffc987,M.LIT);
  for(const z of [-7.27,-9.78,-12.51]){
    m.block(0,3.32,z,22.9,.33,.303,0x536974,M.CONCRETE);
    m.block(0,3.486,z,22.9,.045,.388,0x9fafb0,M.CHROME)
  }
  for(const x of [-8.01,0,8.01])m.block(x,3.455,-9.93,.28,.278,5.94,trim,M.TRIM);
  return m;
}

