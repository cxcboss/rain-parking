import {RAD,abs,max,min,hypot,clip,mix,sin,cos,wrap,BAY,at,posts} from './lot.js';
import {dot,sub,mul} from './mesh.js';
export const awningOpacity=(q,cam)=>clip(min(q.z+5.02,cam.eye[2]+6.85)/1.26);
export class Camera{
  constructor(){this.top=false;this.initial=true;this.matrix=new Float32Array(16)}
  frame(g,w,h,dt){
    this.w=w;this.h=h;
    const q=g.car, r=w/h, wide=r>1.05;
    const t=clip((BAY.z-q.z-.9)/3.5), near=1-clip((g.near.d-.15)/1.05);
    const range=hypot(q.x,q.z-BAY.z), bearing=wrap(Math.atan2(q.x,BAY.z-q.z)-q.a);
    // Let the target fade to zero on both sides of the backwards branch cut.
    // This also avoids widening the lens when driving well away from 07.
    const keep=clip((Math.PI-abs(bearing))/(Math.PI-1.3));
    const attn=t*clip(1-(range-7)*.28)*keep*keep*(3-2*keep);
    const dif=clip(bearing,-.65,.65);
    // The car's front stays up. Reverse never flips the chase camera.
    const yaw=q.a+dif*.991*attn;
    const approach=this.initial?1:1-Math.exp(-dt*7.25);
    this.yaw=this.initial?yaw:this.yaw+wrap(yaw-this.yaw)*approach;
    const s=sin(this.yaw),c=cos(this.yaw);
    let tilt=(wide?49:37.5)+(wide?11:13.5)*(1-t)+14*near;
    // Lift the sight line over a pier behind the car, including the light
    // arm extending from its cap. Never spin to face the opposite direction.
    for(const [x,z] of posts){
      const dx=x-q.x,dz=z-q.z,back=dz*c-dx*s,side=abs(dx*c+dz*s);
      const k=clip((2.75-side)/1.27)*clip((back-.55)/1.22);
      const safe=min(80,Math.atan2(3.12,back-2.9)/RAD+4);
      tilt+=max(0,safe-tilt)*k*k*(3-2*k);
    }
    tilt=(this.top?79:tilt)*RAD;
    this.tilt=this.initial?tilt:mix(this.tilt,tilt,approach);
    const p=sin(this.tilt),b=cos(this.tilt);
    this.right=[c,0,s];this.up=[s*p,b,-c*p];this.front=[s*b,-p,-c*b];
    const centring=.265*attn;
    const target=[mix(q.x,BAY.x,centring),.36,mix(q.z,BAY.z,centring)];
    const tv=wide?.59:.65, th=max(.311,tv*r);
    this.v=tv; this.u=th;
    const offset=wide?-.015:.102; this.offset=offset;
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
      if(attn>.01){
        ensure([1.55*x,0,BAY.z+2.09*z],.98,.98,wide?.94:.71,.77,attn*.51);
      }
    }
    this.d=this.initial?dist:mix(this.d,dist,approach);
    this.eye=sub(target,mul(this.front,this.d));this.initial=false;
    const m=this.matrix,nearClip=.16,farClip=97,A=(farClip+nearClip)/(farClip-nearClip),B=-2*farClip*nearClip/(farClip-nearClip);
    for(let i=0;i<4;i++){
      const vx=i===3?-dot(this.eye,this.right):this.right[i];
      const vy=i===3?-dot(this.eye,this.up):this.up[i];
      const vz=i===3?-dot(this.eye,this.front):this.front[i];
      m[i*4]=vx/th;m[i*4+1]=vy/tv+vz*offset;m[i*4+2]=vz*A+(i===3?B:0);m[i*4+3]=vz;
    }
  }
  project(x,z,y=0){
    const m=this.matrix,div=m[3]*x+m[7]*y+m[11]*z+m[15];
    return [(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/div)*this.w*.5,
      (1-(m[1]*x+m[5]*y+m[9]*z+m[13])/div)*this.h*.5,div];
  }
  sees(x,z,w,l){
    const rel=sub([x,.74,z],this.eye), dist=dot(rel,this.front);
    const extX=abs(this.right[0])*w+abs(this.right[2])*l;
    return dist>-.15 && abs(dot(rel,this.right))<extX+(dist+2)*this.u && abs(dot(rel,this.up)+this.offset*this.v*dist)<2.6+(dist+2)*this.v;
  }
}

