import {RAD,abs,max,min,hypot,clip,mix,sin,cos,wrap,at} from './lot.js';
import {dot,sub,mul} from './mesh.js';

export class Camera{
  constructor(){this.mode=0;this.initial=true;this.matrix=new Float32Array(16);this.planes=new Float32Array(24)}
  get top(){return this.mode===2}
  get inside(){return this.mode===1}
  lens(g,kind,w,h){
    const q=g.car,side=kind==='left'?-1:kind==='right'?1:0;
    this.kind=kind;this.w=w;this.h=h;this.inset=true;
    this.rear=kind!=='bird'&&kind!=='front';
    const mirror=kind==='mirror',bird=kind==='bird';
    const {spec}=g;
    // The digital rear mirror and reversing camera follow the trailer,
    // while both wing mirrors stay bolted to the tractor.
    const work=!!spec.seat,tail=work&&this.rear&&!side?(q.trailer||q):q;
    const [x,z]=work?at(tail,side*(spec.half+.135),bird?0:side?spec.seat[1]-.24:
      this.rear?tail.spec.halfL+.025:-spec.halfL-.025):
      at(q,side*.937*spec.sx,(bird?0:side?-.69:mirror?.76:this.rear?2.166:-2.166)*spec.sz);
    const a=tail.a+(this.rear?Math.PI:0)-side*(work?.177:.22),s=sin(a),c=cos(a);
    const angle=bird?Math.PI/2:side?(work?.39:.27):mirror?(work?.223:.119):work?.68:.59,p=sin(angle),b=cos(angle);
    const rearHeight=q.trailer?2.71:spec.height*.81;
    this.eye=[x,bird?9.3:work?(side?spec.eye:mirror?rearHeight:this.rear?rearHeight*.79:spec.eye*.58):
      side?spec.eye-.157:mirror?spec.eye+.116:.82,z];
    this.right=[c,0,s];this.up=[s*p,b,-c*p];this.front=[s*b,-p,-c*b];
    this.v=bird?.516:side?(work?spec.id==='trike'?.545:.691:.385):mirror?.227:.745;this.u=this.v*w/h;
    if(bird&&work){
      // Include the complete swept combination, even at full articulation.
      let left=0,right=0,near=0,far=0;
      const bodies=q.trailer?[q,q.trailer]:[q];
      if(g.hint>0){bodies.push(g.route.bay);if(g.gate)bodies.push(g.gate)}
      for(const body of bodies){
        const size=body.spec||body;
        const dx=body.x-q.x,dz=body.z-q.z,u=dx*c+dz*s,v=dz*c-dx*s;
        const ca=abs(cos(body.a-a)),sa=abs(sin(body.a-a)),pad=body.spec?.5:.15;
        const du=size.half*ca+size.halfL*sa+pad,dv=size.half*sa+size.halfL*ca+pad;
        left=min(left,u-du);right=max(right,u+du);near=min(near,v-dv);far=max(far,v+dv);
      }
      const [cx,cz]=at(q,(left+right)/2,(near+far)/2);
      this.eye=[cx,(q.trailer?3.32:spec.height)+max((right-left)*.57/this.u,(far-near)*.57/this.v,6),cz];
    }else if(bird&&g.hint>0){
      // Expand the live overhead lens to include both bumpers and the goal,
      // even when it is behind a wall of cars in the driver's view.
      let left=0,right=0,near=0,far=0;
      for(const b of g.gate?[g.gate,g.route.bay]:[g.route.bay]){
        const dx=b.x-q.x,dz=b.z-q.z,u=dx*c+dz*s,v=dz*c-dx*s;
        left=min(left,u);right=max(right,u);near=min(near,v);far=max(far,v);
      }
      const [cx,cz]=at(q,(left+right)/2,(near+far)/2);
      const required=max(((right-left)*.5+3.12)/this.u,((far-near)*.5+3.12)/this.v);
      this.eye=[cx,max(this.eye[1],required),cz];
    }
    this.offset=0;this.projection();
  }
  frame(g,w,h,dt){
    this.w=w;this.h=h;
    const q=g.car, r=w/h, wide=r>1.05;
    if(this.home){
      // Keep the centre of the car on the open side of the menu.
      const portrait=r<1.08,p=.052,b=Math.sqrt(1-p*p);
      this.right=[1,0,0];this.up=[0,b,-p];this.front=[0,-p,-b];
      this.u=portrait?.377:Math.max(.507,r*.25);
      this.v=this.u/r;
      this.offset=portrait?.063:-.087;
      const distance=7+(this.dolly||0)+max(0,g.spec.length-4.41)*1.4+max(0,g.spec.eye-1.28)*1.35;
      this.eye=[0,.678+max(0,g.spec.eye-1.18)*.58+distance*p,distance*b];
      this.projection();return;
    }
    if(g.route.yard&&!this.inside&&!this.preview&&!this.workshop){
      // Frame both bodies and the docking rails, even when folded.
      const t=q.trailer||q,bay=g.target||g.route.bay;
      const a=this.top?0:t.a+wrap(q.a-t.a)*.26+(wide?.31:.14)+(this.jobOrbit||0),c=cos(a),s=sin(a);
      const tilt=(this.top?88:46)*RAD,p=sin(tilt),b=cos(tilt);
      this.right=[c,0,s];this.up=[s*p,b,-c*p];this.front=[s*b,-p,-c*b];
      this.offset=wide?.015:.123;this.v=.6;this.u=this.v*r;
      const look=g.hint?.5:Math.min(.34,3.65/Math.max(1,hypot(bay.x-q.x,bay.z-q.z))),target=[mix((q.x+t.x)/2,bay.x,look),.7,mix((q.z+t.z)/2,bay.z,look)];
      let distance=q.trailer?(wide?13.6:16):Math.max(8.1,g.spec.length*1.48);
      for(const body of g.hint&&g.gate?[q,t,bay,g.route.bay]:[q,t,bay])for(const i of [-1,1])for(const j of [-1,1]){
        const spec=body.spec||body,[x,z]=at(body,i*spec.half,j*spec.halfL);
        for(const y of [0,body.spec?(q.spec.id==='trike'?1.6:3.28):0]){
          const v=sub([x,y,z],target);
          const up=dot(v,this.up),top=wide?.75:.71,bottom=wide?.72:.54;
          const need=max(abs(dot(v,this.right))/(.88*this.u),up/(this.v*(top-this.offset)),-up/(this.v*(bottom+this.offset)))-dot(v,this.front);
          distance=max(distance,need);
        }
      }
      this.eye=sub(target,mul(this.front,distance));this.initial=false;this.projection();return;
    }
    const BAY=g.target||g.route.bay,dx=BAY.x-q.x,dz=BAY.z-q.z;
    const range=hypot(dx,dz);
    // Do not bob the chase camera every time someone passes a stationary car.
    const near=g.near.obj?.role||g.near.obj?.kind==='person'||g.near.obj?.kind==='car'&&g.route.street?
      0:1-clip((g.near.d-.15)/1.05);
    const reverse=(g.gate?g.route.firstGear:g.route.dir)===-1;
    const bearing=wrap(Math.atan2(dx,-dz)-q.a-(reverse?Math.PI:0));
    const t=clip((range-.9)/3.5);
    const keep=clip((Math.PI-abs(bearing))/(Math.PI-1.3));
    const attn=t*clip(1-(range-7)*.28)*keep*keep*(3-2*keep);
    const entryAngle=!reverse&&g.index===0?.28:0;
    const yaw=this.top||g.contest?q.a:q.a+(clip(bearing,-.65,.65)*.94+entryAngle)*attn;
    if(this.inside||this.preview){
      const look=this.look||0;
      if(this.preview){
        const a=q.a+this.orbit,s=sin(a),c=cos(a),p=this.elevation??.203,b=Math.sqrt(1-p*p);
        this.right=[c,0,s];this.up=[s*p,b,-c*p];this.front=[s*b,-p,-c*b];
        this.v=.244;this.u=this.v*r;this.offset=0;
        this.eye=sub([q.x,.654+max(0,g.spec.eye-1.18)*.6,q.z],mul(this.front,max(6.66,2.85/this.u)*max(.91,g.spec.sz)/(this.zoom||1)));
      }else{
        const seat=g.spec.seat;
        const [x,z]=seat?at(q,seat[0]+look*.106,seat[1]):at(q,(-.335+look*.106)*g.spec.sx,.095*g.spec.sz);
        const a=q.a+look*1.17,s=sin(a),c=cos(a),p=seat?.224:.148,b=Math.sqrt(1-p*p);
        this.eye=[x,g.spec.eye,z];this.right=[c,0,s];this.up=[s*p,b,-c*p];this.front=[s*b,-p,-c*b];
        this.u=clip(r*.662,.64,1.38);this.v=clip(this.u/r,.51,1.02);this.offset=seat?.115:.16;
      }
      this.initial=false;this.projection();return;
    }
    const approach=this.initial?1:1-Math.exp(-dt*7.25);
    this.yaw=this.initial?yaw:this.yaw+wrap(yaw-this.yaw)*approach;
    const arrival=this.arrival||0;
    const angle=this.yaw+arrival*(g.route.bay.x>q.x?-.24:.24);
    const s=sin(angle),c=cos(angle);
    let tilt=(wide?46:37.5)+(wide?11:13.5)*(1-t)+14*near;
    // Lift the sight line over a pier behind the car, including the light
    // arm extending from its cap. Never spin to face the opposite direction.
    for(const [x,z] of g.route.posts){
      const dx=x-q.x,dz=z-q.z,back=dz*c-dx*s,side=abs(dx*c+dz*s);
      const k=clip((2.75-side)/1.27)*clip((back-.55)/1.22);
      const safe=min(reverse?71:55,Math.atan2(3.12,back-2.9)/RAD+4);
      tilt+=max(0,safe-tilt)*k*k*(3-2*k);
    }
    for(const group of [g.route.parked,g.traffic])for(const o of group){
      if(!o.type)continue;
      const dx=o.x-q.x,dz=o.z-q.z,back=dz*c-dx*s,side=abs(dx*c+dz*s);
      const risk=clip((3.4-side)/1.3)*clip((back-.86)/1.35)*clip((8-back)/3);
      tilt+=max(0,(o.type==='van'?74:65)-tilt)*risk;
    }
    tilt=(this.top?79:mix(tilt,71,arrival))*RAD;
    this.tilt=this.initial?tilt:mix(this.tilt,tilt,approach);
    const p=sin(this.tilt),b=cos(this.tilt);
    this.right=[c,0,s];this.up=[s*p,b,-c*p];this.front=[s*b,-p,-c*b];
    const locating=g.hint>0;
    const streetView=g.route.lane?clip((-q.z-8)/9):0;
    const ahead=g.route.uturn?clip((range-6)/7)*.185:0;
    const centring=locating?.48:g.contest?.46*clip((1.6-q.z)/5.4)*(1-streetView):Math.max(ahead,(reverse?.33:.31)*attn);
    const target=[mix(q.x,g.contest&&!g.hint?0:BAY.x,centring),.36,mix(q.z,BAY.z,centring)];
    if(streetView&&!locating){
      const lead=streetView*(3.3+clip(g.speed/6)*1.62);
      target[0]+=lead*s;target[2]-=lead*c;
    }
    const tv=wide?.59:.65, th=max(.311,tv*r);
    this.v=tv; this.u=th;
    const offset=wide?(reverse?.075:-.10):(reverse?.17:.032); this.offset=offset;
    let dist=wide?9.65:8.30+1.13*attn;
    if(this.top)dist+=.73;
    // Enforce a safe projection of the car, the active bay and the stopping zone.
    const ensure=(pos,left,right,bottom,top,strength)=>{
      const rel=sub(pos,target),x=dot(this.right,rel),y=dot(this.up,rel),z=dot(this.front,rel);
      const need=max(x/(th*right),-x/(th*left),y/(tv*(top-offset)),-y/(tv*(offset+bottom)))-z;
      dist=max(dist,mix(dist,need,strength))
    };
    for(const x of [-1,1])for(const z of [-1,1]){
      const pp=at(q,x*1.04,z*2.24);
      ensure([pp[0],.15,pp[1]],.88,.88,wide?.87:.56,wide?.8:.72,1);
      if(attn>.01||locating){
        const [bx,bz]=at(BAY,BAY.half*x,BAY.halfL*z);
        if(locating&&g.gate){
          const b=g.route.bay,[ux,uz]=at(b,b.half*x,b.halfL*z);
          ensure([ux,0,uz],.85,.85,.75,.6,1);
        }
        if(locating)ensure([bx,0,bz],.82,.82,wide?.79:.57,wide?.65:.62,1);
        else ensure([bx,0,bz],.98,.98,wide?.94:.62,.79,attn*(wide?.74:.76));
      }
    }
    if(g.contest&&!g.hint)for(const b of g.route.bays)
      for(const side of [-1,1])ensure([b.x+side*b.half,0,b.z+1.8],.9,.9,.76,.77,clip((-q.z+1.5)/5)*(1-streetView));
    dist+=arrival*3.2;
    this.d=this.initial?dist:mix(this.d,dist,approach);
    this.eye=sub(target,mul(this.front,this.d));this.initial=false;
    this.projection();
  }
  projection(){
    const tv=this.v,th=this.rear?-this.u:this.u,offset=this.offset;
    const m=this.matrix,nearClip=this.eye[1]>3?1.15:this.preview?.72:.16,farClip=150,A=(farClip+nearClip)/(farClip-nearClip),B=-2*farClip*nearClip/(farClip-nearClip);
    for(let i=0;i<4;i++){
      let vx=i===3?-dot(this.eye,this.right):this.right[i];
      const vy=i===3?-dot(this.eye,this.up):this.up[i];
      const vz=i===3?-dot(this.eye,this.front):this.front[i];
      if(this.home)vx+=vz*th*(this.w/this.h>=1.08?.314:.046);
      m[i*4]=vx/th;m[i*4+1]=vy/tv+vz*offset;m[i*4+2]=vz*A+(i===3?B:0);m[i*4+3]=vz;
    }
    // Six unnormalised clip planes. Test vehicle bounds, including roof and
    // bumpers, against the camera actually used for each mirror or inset.
    for(let axis=0;axis<3;axis++)for(let k=0;k<4;k++){
      this.planes[axis*8+k]=m[4*k+3]+m[k*4+axis];
      this.planes[axis*8+4+k]=m[4*k+3]-m[k*4+axis];
    }
  }
  cropBottom(fraction){
    // Replace the bottom plane with y >= (2*fraction-1)*w in clip space.
    for(let k=0;k<4;k++)this.planes[8+k]-=2*fraction*this.matrix[4*k+3];
  }
  project(x,z,y=0){
    const m=this.matrix,div=m[3]*x+m[7]*y+m[11]*z+m[15];
    return [(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/div)*this.w*.5,
      (1-(m[1]*x+m[5]*y+m[9]*z+m[13])/div)*this.h*.5,div];
  }
  sees(x,z,w,l,y=1.08,h=1.1){
    const p=this.planes;
    for(let i=0;i<24;i+=4){
      if(p[i]*x+p[i+1]*y+p[i+2]*z+p[i+3]+abs(p[i])*w+abs(p[i+1])*h+abs(p[i+2])*l<0)return false;
    }
    return true;
  }
}
