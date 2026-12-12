import {Mesh,M} from './mesh.js';
import {rnd} from './lot.js';

// Rooftop at sunset. The skyline, parapet, ceiling and car are all rendered
// into the floor reflection as well as the primary camera.
export function showroom(){
  const m=new Mesh(),random=rnd(271),slate=0x20272e,alloy=0x828789,amber=0xffac53;
  const box=(...args)=>m.block(...args);
  const pane=(x,y,z,w,h,col)=>m.quad([x-w*.5,y,z],[x+w*.5,y,z],[x+w*.5,y+h,z],[x-w*.5,y+h,z],col,M.CITY,[0,0,1]);
  m.quad([-64,-3,-66],[64,-3,-66],[64,68,-66],[-64,68,-66],0xffffff,M.SKY,[0,0,1]);
  // Several planes of lit windows. Keep distant lights in the same batch.
  for(let j=0;j<3;j++){
    const z=-56+j*13;
    for(let x=-35;x<34;){
      const w=.68+random()*1.72,h=(.68+random()**2*6.57)*(1-j*.31);
      const color=[0x9b7c77,0x6f5a5e,0x413e48][j];
      box(x,h*.5,z,w,h,.98,color,M.CITY);
      box(x,h+.182,z,w*.72,.365,.78,color,M.CITY);
      if(random()<.4){
        box(x+.17,h+.468,z,.042,.74,.034,color,M.CITY);
        box(x+.17,h+.836,z,.062,.049,.051,amber,M.LIT);
      }
      for(let floor=0;floor<h-.23;floor+=.283){
        for(let k=0;k<4;k++)if(random()<.48)pane(x+w*(k-1.5)*.22,floor+.119,z+.519,w*.15,.078,
          random()>.72?0xffd399:0xb89375);
      }
      x+=w+.094+random()*.321;
    }
  }
  // Spire, stepped office tower and a suspension bridge beyond the parapet.
  const steel=0x534753;
  box(10.54,1.917,-38,2.16,3.834,1.83,steel,M.CITY);
  for(let i=0;i<12;i++)box(10.54+i*.022,4.06+i*.509,-38,2.16-i*.094,.514,1.83,steel,M.CITY);
  for(let i=0;i<12;i++){
    const x=10.54+i*.022,w=2.16-i*.094;
    for(let j=0;j<6;j++){
      pane(x+w*(j-2.5)*.144,4+i*.509,-37.078,w*.112,.24,
        random()<.201?0xffc27c:0x796169);
    }
  }
  box(10.84,10.521,-38,.18,1.38,.15,steel,M.CITY);
  box(10.84,11.24,-38,.086,.092,.095,amber,M.LIT);
  for(const x of [-2.13,9.19]){
    box(x,2.147,-23,.223,4.296,.273,0x3b3643,M.CITY);
    for(let j=-5;j<=5;j++)m.tube([x,3.92,-23],[x+j*.98,.94,-23],.021,0x5d4a4e,M.CITY,4,.02,false);
  }
  box(6.41,.949,-23,24,.178,.41,0x493b43,M.CITY);
  for(let j=-12;j<13;j++)box(j*1.1,1.133,-23,.082,.057,.064,amber,M.LIT);
  // Open side of the deck, black steel guardrails, warm edge lights.
  box(0,.234,-8,32,.468,.38,0x323335,M.CONCRETE);
  for(let j=-8;j<=8;j++){
    box(2*j,.681,-8,.062,.625,.066,slate);
    if(j%2===0)box(2*j,.327,-7.804,.57,.034,.039,amber,M.LIT);
  }
  for(const y of [.58,.742,.991])box(0,y,-8,32,.043,.043,slate);
  // Receding structural grid with linear roof lights.
  const garage=new Mesh();
  garage.block(-8,3.49,-3.31,20.3,.31,18,0x252a30,M.CONCRETE);
  garage.block(-10,1.712,-8.41,19,3.51,.37,0x171f26,M.CONCRETE);
  for(let i=0;i<6;i++){
    const x=-1.048-i*3.63;
    garage.block(x,3.212,-2.14,.38,.412,14.8,0x252c33,M.CONCRETE);
    garage.block(x,1.673,-4.93,.892,3.35,.984,0x434449,M.CONCRETE);
    garage.block(x,.68,-4.93,.922,1.36,1.009,0xc46418,M.MAT);
    garage.block(x,.165,-4.93,.95,.33,1.028,0x202427);
    garage.block(x,1.483,-4.93,.927,.074,1.012,0xe7ac55);
    for(const s of [-1,1])garage.block(x+s*.416,.521,-4.393,.065,1.042,.052,0x262527);
    for(let j=0;j<3;j++){
      const z=-5.72+j*4.38;
      garage.block(x-1.42,3.15,z,.203,.13,3.78,0x333d47);
      garage.block(x-1.42,3.077,z,.135,.037,3.71,0xffe5bc,M.LIT);
    }
    for(let j=0;j<2;j++)garage.tube([x+.517+j*.17,3.191,-8],[x+.517+j*.17,3.191,6],.057,0x722a1f,M.MAT,8);
  }
  garage.block(2.08,3.294,-3.31,.19,.435,18,0x252729);
  garage.block(2.161,3.078,-3.31,.049,.036,18,amber,M.LIT);
  m.join(garage,-1.48,0,-.46,-.22);
  return m;
}
