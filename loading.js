import {Mesh,M} from './mesh.js';
import {sign} from './signs.js';
const steel=0x354759,edge=0xacb9ba,warm=0xffcc70,dark=0x192936;

export function canopy(m,r,columns=false){
  const {x,z,a,width:w,length:l,height:h}=r.cover,roof=new Mesh();
  const fabric=r.group===0,color=[0xce5732,0x2c7290,0x228062,0x265072][r.group];
  for(const post of r.fixtures)if(post.upright){
    if(columns){
      m.block(post.x,h/2,post.z,.181,h,.2,steel,M.TRIM,a);
      m.block(post.x,.136,post.z,.28,.272,.28,edge,M.CONCRETE,a);
      for(let j=0;j<5;j++)m.block(post.x,.32+.131*j,post.z,.19,.13,.21,j%2?0xeab629:dark,M.MAT,a);
      continue;
    }
    const dz=(post.z-z)*Math.cos(a)-(post.x-x)*Math.sin(a);
    const u=(post.x-x)*Math.cos(a)+(post.z-z)*Math.sin(a);
    const arm=Math.sign(u);
    roof.block(0,h-.137,dz,w,.166,.135,steel);
    roof.tube([u,h-.61,dz],[u-.74*arm,h-.135,dz],.062,edge,M.TRIM,5);
  }
  if(columns)return;
  const n=fabric?12:Math.ceil(w/.237);
  if(fabric){
    for(let j=0;j<n;j++){
      const tint=j%2?0xfaf2d7:color;
      roof.surf(1,10,(u,v)=>[(j+u)*w/n-w/2,h+.36*Math.sin(Math.PI*v),l*(v-.5)],tint,M.MAT,[0,1,0]);
      for(const s of [-1,1])roof.block((j+.5)*w/n-w/2,h-.083,s*l/2,w/n,.197,.04,tint);
    }
  }else{
    roof.block(0,h,0,w,.132,l,0x86999e);
    for(let j=0;j<n;j++)roof.block((j+.5)*w/n-w/2,h+.075,0,.046,.037,l,edge,M.TRIM);
    for(const s of [-1,1]){
      roof.block(s*w*.5,h,0,.091,.313,l,color);
      roof.block(0,h,s*l/2,w,.303,.121,color);
      for(let j=-4;j<=4;j++)roof.block(j*w*.105,h-.074,s*(l/2+.067),w*.08,.063,.017,j%2?warm:edge);
    }
  }
  for(const s of [-1,1]){
    roof.block(0,h-.18,s*(l/2+.08),1.41,.426,.087,dark);
    sign(roof,123,0,h-.18,s*(l/2+.129),1.32,.368,s<0?Math.PI:0);
    roof.block(s*w*.24,h-.24,0,.141,.064,l*.6,0xfef4d8,M.LIT);
  }
  m.join(roof,x,0,z,a);
}

export function warehouse(m,r,z,s){
  const b=new Mesh(),accent=r.place.accent;
  b.block(0,4.48,-2.25,36,9,4.2,0x627a8b,M.CONCRETE);
  b.block(0,6.64,-.1,36,3.95,.24,edge);
  for(let i=-57;i<=57;i++)b.block(i*.31,6.67,.044,.057,3.84,.092,0x899da7,M.TRIM);
  b.block(0,8.63,0,36,.26,.46,accent);
  for(let i=-2;i<=2;i++){
    const x=i*6.41;
    b.block(x,2.45,.03,5.54,4.95,.45,dark);
    for(let j=0;j<19;j++)b.block(x,.39+.233*j,.252,4.99,.219,.06,i%2?0x8fa2a8:0x567886);
    for(let j=-2;j<=2;j++)b.block(x+j*.92,2.28,.29,.7,.276,.08,0x1c3444,M.GLASS);
    for(const d of [-1,1]){
      b.block(x+d*2.61,1.06,.32,.21,1.97,.25,0xe0b32e);
      for(let j=0;j<4;j++)b.block(x+d*2.61,.48+.421*j,.33,.221,.16,.259,dark);
      b.block(x+d*1.46,5.16,.235,1.11,.089,.39,0xffeaba,M.LIT);
    }
    sign(b,i%2?101:53,x,5.94,.128,3.3,.78);
  }
  m.join(b,0,0,z+s*2.27,s>0?Math.PI:0);
}
