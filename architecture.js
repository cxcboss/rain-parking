// Facades use the wall's local coordinates. Thin details are individual
// quads, so even the longest commercial street fits a single 16-bit batch.
import {M} from './mesh.js';
const steel=0x54616a,ink=0x1c2a34,brass=0xd2ae72,porcelain=0xeedfc4;
function panel(m,x,y,z,w,h,color,kind=M.MAT){
  const a=x-w*.5,b=x+w*.5,c=y-h*.5,d=y+h*.5;
  m.quad([a,c,z],[b,c,z],[b,d,z],[a,d,z],color,kind);
}

export function serviceWall(m,r,w){
  const old=r.site==='old',lift=r.site==='lift';
  if(old){
    for(const y of [3.22,3.37]){
      m.tube([-w/2,y,.32],[w/2,y,.32],.055,y<3.3?0x8e4531:0x575952,M.MAT,8);
      for(let i=-5;i<=5;i++)m.block(i*1.73,y,.31,.071,.158,.21,0x463f36);
    }
  }else if(!lift){
    m.block(0,3.43,.24,w,.22,.12,ink);
    m.block(0,3.34,.304,w,.031,.021,0xffd497,M.LIT);
    for(let i=-7;i<=7;i++)panel(m,i*1.36,2.335,.206,.012,2,0x656c6c);
  }
  for(const s of [-1,1]){
    const x=8.47*s;
    if(old){
      // Meters and discoloured enamel service boxes, on exposed conduit.
      m.block(x,1.57,.297,.92,1.13,.185,0x515751);
      for(const t of [-1,1]){
        const u=x+.212*t;
        m.tube([u,2.12,.294],[u,3.17,.294],.027,0x413f35,M.MAT,6);
        panel(m,u,1.58,.396,.404,1.069,0xabb1a1);
        panel(m,u,1.78,.402,.264,.212,ink);
        panel(m,u,1.8,.407,.198,.078,0xa3b784);
        panel(m,u+.076,1.72,.409,.037,.022,0xff642c,M.LIT);
        for(let j=0;j<5;j++)panel(m,u,1.17+j*.04,.404,.239,.018,steel);
      }
      m.block(6.16*s,.74,.238,1.49,.68,.052,ink);
      for(let i=0;i<7;i++)m.block(6.16*s,.487+i*.083,.28,1.44,.037,.082,0x798783);
    }else if(lift){
      for(const u of [x,4.48*s]){
        m.block(u,1.78,.286,.255,3.56,.16,steel);
        m.block(u,1.78,.378,.156,3.56,.044,ink);
        for(const t of [-1,1])m.block(u+t*.072,1.78,.416,.025,3.56,.052,0xc4ccca,M.CHROME);
        for(let i=0;i<18;i++)panel(m,u,.14+.188*i,.406,.084,.066,0x73828c);
        m.block(u,2.77,.418,.31,.39,.154,r.place.accent);
        for(const y of [2.65,2.89])for(const t of [-1,1])
          m.tube([u+t*.096,y,.49],[u+t*.096,y,.52],.029,ink,M.MAT,6);
      }
      m.block(s*6.45,3.39,.276,4.27,.24,.156,steel);
      for(let j=0;j<13;j++){
        const u=4.52+j*.304;
        m.quad([s*u,3.28,.361],[s*(u+.15),3.28,.361],[s*(u+.31),3.5,.361],[s*(u+.16),3.5,.361],0xffbb39,M.MAT,[0,0,1]);
      }
    }else{
      // Recessed aluminium fin walls and vertical lobby sconces.
      m.block(x,1.79,.256,.86,3.25,.105,ink);
      for(let i=-3;i<=3;i++)m.block(x+i*.11,1.78,.322,.036,3.23,.087,brass,M.TRIM);
      m.block(x,2.02,.373,.138,1.97,.063,ink);
      m.block(x,2.02,.408,.083,1.881,.019,0xffdcaa,M.LIT);
      panel(m,6.3*s,.484,.231,3.46,.026,porcelain);
      for(let i=0;i<3;i++){
        const u=(5.6+i*.48)*s;
        for(const d of [-1,1])m.quad([u,.838,.236],[u+.227*s,.838+.233*d,.236],
          [u+.349*s,.838+.233*d,.236],[u+.122*s,.838,.236],porcelain,M.MAT,[0,0,1]);
      }
    }
  }
}

export function windows(m,j,night,retail){
  const lit=night?M.LIT:M.MAT;
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const x=1.4*s,y=5.14+i*3;
    // Exterior compressor, louvres, window mullion and balcony rail.
    panel(m,x,y+.33,.108,1.78,.037,0xd5d6c7);
    panel(m,s*2,y-.54,.551,.673,.435,0x666861);
    for(let k=-2;k<=2;k++)panel(m,s*2,y-.54+k*.076,.557,.658,.031,0xb3b3a8);
    if((j+i)%3===0){
      m.block(x,y-.124,.461,1.91,.049,.061,steel);
      for(let k=-4;k<=4;k++)panel(m,x+.21*k,y-.47,.47,.026,.68,steel);
    }
  }
  if(!retail)return;
  for(const s of [-1,1]){
    const x=1.975*s;
    panel(m,x,1.31,.176,1.21,2.09,0x6a5140);
    for(let i=0;i<4;i++){
      const y=.46+i*.44;
      panel(m,x,y,.195,1.21,.059,0xd8bd97,lit);
      for(let k=0;k<5;k++){
        const h=.194+((k+j+i)%3)*.053;
        panel(m,x-.45+.227*k,y+.03+h*.5,.191,.17,h,
          [0xcc713c,0xb9986b,0x688473,0x883e2d,0xc7c2af][(j+i*2+k)%5],lit);
      }
    }
    m.block(.096*s,1.18,.254,.031,.57,.059,brass,M.CHROME);
    panel(m,.672*s,1.68,.176,.943,.085,0xe5d0a7);
    panel(m,.672*s,1.55,.176,.943,.042,0xe5d0a7);
  }
  m.block(0,2.475,.435,5.35,.037,.126,0xffdcac,M.LIT);
  for(const x of [-2.79,2.79])m.block(x,1.22,.233,.144,2.43,.211,ink);
}

export function sprinklers(m,h,z){
  for(let j=-2;j<=2;j++){
    const x=4.68*j;
    for(const d of [-1,1]){
      const u=x+d*1.396;
      m.block(u,h-.366,z+.564,.044,.443,.039,steel);
      m.block(u,h-.549,z+.58,.08,.047,.512,steel);
    }
    m.tube([x,h-.46,z+.71],[x,h-.688,z+.71],.031,brass,M.MAT,6,.061);
    m.block(x,h-.67,z+.71,.151,.022,.151,0xac4632);
  }
}
