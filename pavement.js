import {say} from './language.js';
import {LINE_WIDTH,PI,planters,rnd} from './lot.js';

// Shared metres-to-texels transform for the ground shader and Canvas recovery.
export function pavement(route){
  const canvas=document.createElement('canvas'),size=route.lane?1024:2048,k=size/25.6;
  canvas.width=size;canvas.height=route.lane?4096:size;
  const c=canvas.getContext('2d',{alpha:false}),random=rnd(662+Number(route.number)*193);
  c.setTransform(k,0,0,k,12.8*k,(route.lane?90.8:14)*k);
  const {site,bay,paint,place}=route,mall=site==='mall',old=site==='old',lift=site==='lift',curb=site==='curb';
  const white=old?'#e0d9ba':'#fffdf0',yellow='#f4b939',asphalt=place.key==='garden'?'#817f75':place.key==='quay'?'#72787b':'#65666a';
  const rect=(x,z,w,l,color)=>{c.fillStyle=color;c.fillRect(x,z,w,l)};
  const local=(q,draw)=>{c.save();c.translate(q.x,q.z);c.rotate(q.a||0);draw();c.restore()};
  function line(x,z,u,v,w,color){
    c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.moveTo(x,z);c.lineTo(u,v);c.stroke();
  }
  function label(text,x,z,h,color=white){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
    c.font='bold '+Math.round(h*k)+'px "Arial", "PingFang SC", sans-serif';
    c.save();c.scale(1/k,1/k);c.fillText(text,x*k,z*k);c.restore();
  }
  function arrow(x,z,s,color){
    c.save();c.translate(x,z);c.scale(s,s);c.fillStyle=color;c.beginPath();
    for(const [u,v] of [[0,-.69],[.42,-.02],[.112,-.12],[.112,.55],[-.112,.55],[-.112,-.12],[-.42,-.02]])c.lineTo(u,v);
    c.closePath();c.fill();c.restore();
  }
  rect(-13,-14,26,26,mall?'#959fa0':old?'#96928a':lift?'#797f81':asphalt);
  if(mall&&!route.uturn&&!route.course){
    rect(-12,-.52,24,6.5,place.floor);rect(-12,-13,24,5.62,place.floor);
    for(const z of [-7.19,-.77])line(-12,z,12,z,.11,yellow);

  }
  if(lift){
    rect(-12,-.5,24,6.43,place.floor);
    for(let i=-4;i<=4;i++){
      const x=i*2.68;
      rect(x-1.26,-.31,2.52,5.72,'#979d9b');
      for(const s of [-1,1])rect(x+s*.792-.215,-.28,.43,5.69,'#474f52');
      for(let j=0;j<23;j++)line(x-1.26,j*.24,x+1.26,j*.24,.037,'#46556183');
    }
  }
  if(site==='lot'){
    for(let j=-5;j<=5;j++){
      line(-12,2*j,12,2*j,.013,'#28251850');
      line(2*j,-13,2*j,6,.014,'#28251850');
    }
    if(place.prop==='garden')for(let j=0;j<450;j++){
      const x=(random()-.5)*22,z=(random()-.5)*17-3.5;
      if(Math.abs(x)>8||z< -8||z>3)line(x,z,x+random()*.13,z+random()*.08,.049,j%2?'#b6a541':'#746332');
    }
  }
  if(curb){
    for(const z of [-2.23,-2.07])line(-12,z,12,z,.086,yellow);
    for(let x=-11;x<12;x+=3.52)rect(x,-5.18,1.97,.1,white);
    rect(-12,5.52,24,.09,yellow);
    line(-12,place.front+.12,12,place.front+.12,.054,'#353c46');
    for(let i=0;i<15;i++){
      const x=route.bay.a<0?8.28:-8.28;
      if(place.prop==='bus'||place.key==='block')rect(x,place.front+.46+i*.532,2.39,.263,white);
    }
  }
  // Permanent markings, expansion joints and patches use their own random
  // stream. Worn bay corners don't move when decorative details are revised.
  const wear=rnd(18827+Number(route.number));
  if(!route.uturn&&!curb){
    if(mall||lift){
      const zone=place.zone.split(' ')[0];
      for(const s of [-1,1]){
        const x=8.76*s;
        if(mall){
          rect(x-.784,-6.914,1.58,6.256,place.floor);
          for(let i=0;i<9;i++)rect(x-.718,-6.72+i*.698,1.436,.369,'#f9f2dcbc');
          for(const t of [-1,1])rect(x+t*.808-.03,-6.95,.06,6.328,white);
          for(const z of [-7.19,-.77])rect(x-1,z-.073,2,.163,white);
        }
        local({x:s*4.048,z:-3.923,a:s*PI*.5},()=>{
          if(lift)label(say('低速慢行','SLOW'),0,.134,.351,yellow);
          else{
            rect(-.77,-.464,1.541,1.032,place.floor);
            label(zone,0,-.098,.355);label(say('限 速  5','MAX 5'),0,.351,.234);
          }
        });
      }
      for(const x of [-6.95,-2.8,2.8,6.95]){
        line(x,-7.117,x,-.865,.021,'#252e3852');
        line(x+.025,-7.117,x+.025,-.865,.012,'#ffffff61');
        for(const z of [-6.935,-.98]){
          rect(x-.135,z-.068,.27,.136,'#40494b');
          rect(x-.082,z-.045,.165,.09,'#fce39a');
        }
      }
    }
    for(const z of [-7.225,-.656]){
      for(let k=0;k<11;k++){
        const x=-10.965+k*2;
        rect(x,z-.054,1.974,.117,'#323839be');
        for(let j=0;j<19;j++)rect(x+.026+.101*j,z-.042,.045,.091,'#9b9e9d');
      }
    }
  }
  if(curb){
    // Reflective cat's eyes and short traces of patched tarmac.
    for(let i=-5;i<=5;i++){
      rect(i*2.33-.093,-2.202,.186,.109,'#382f23');
      rect(i*2.33-.061,-2.186,.122,.077,'#ffd571');
    }
    for(const z of [-4.98,-3.154,-1.338,.335])for(let i=0;i<6;i++){
      const u=wear()*4-12+i*4;
      line(u,z,u+1.72,z+.024,.076+wear()*.17,'#131a2118');
    }
    for(const z of [5.646,place.front+.211]){
      for(let j=0;j<200;j++){
        const x=wear()*24-12,d=z+wear()*.34-.13;
        line(x,d,x+wear()*.085,d+wear()*.038,.025+wear()*.041,['#8b6839','#996433','#d29745','#564d4b'][j%4]);
      }
    }
  }
  if(old||curb){
    for(let j=0;j<(old?8:4);j++)local({x:wear()*17-8.5,z:-6.87+wear()*6,a:wear()*.12},()=>{
      const w=1.02+wear()*1.473,h=.461+wear()*.972;
      rect(0,0,w,h,old?'#4b3a2452':'#29242547');
      for(const v of [0,h])for(let k=0;k<w;k+=.06)rect(k,v,.075,.013+wear()*.037,'#14161457');
      for(let k=0;k<108;k++)rect(w*wear(),h*wear(),.042,.019,k%3?'#eee8d337':'#30272159');
    });
  }
  if(site==='lot'){
    // Porous pavers, a planted verge and pedestrian approaches.
    const park=place.prop==='garden';
    for(let j=-11;j<12;j++)for(let i=0;i<6;i++){
      const x=j+(i%2)*.5;
      rect(x,-6.983+i,1,1,i%2?'#23272208':'#ffeed909');
      line(x,-6.983+i,x,-5.983+i,.017,'#14181736');
    }
    for(const side of [-1,1]){
      const x=8.113*side;
      rect(x-.648,-7.12,1.296,6.36,park?'#426749cb':'#b778329a');
      for(let k=0;k<10;k++)rect(x-.553,-7.002+k*.625,1.106,.286,'#ede9d9ca');
      for(const d of [-1,1])rect(x+d*.637,-7.151,.043,6.46,white);
      if(park)for(let j=0;j<12;j++){
        const u=side*(9.716+wear()*.83),v=-6.639+wear()*6;
        c.fillStyle='#35513631';c.beginPath();c.ellipse(u,v,.47,.16,.92,0,2*PI);c.fill();
      }
    }
  }
  for(const [x,z] of [...route.posts,...route.fixtures.filter(o=>o.kind==='post'||o.kind==='hydrant').map(o=>[o.x,o.z])]){
    local({x,z},()=>{
      rect(-.541,-.574,1.082,1.148,'#363a3cb3');
      for(const s of [-1,1]){
        for(let j=0;j<4;j++)line(-.494+j*.262,.521*s,-.342+j*.262,.365*s,.092,yellow);
        line(.531*s,-.567,.531*s,.567,.051,yellow);
      }
    });
  }
  // Access covers, patches and inset trench drains, under the markings.
  if(curb||site==='lot'||old){
    const covers=curb?[[-6.38,2.08],[4.62,place.front+1.34]]:old?[[-4.6,-2.2],[6.86,-5.46]]:[[6.86,-2.58]];
    for(const [x,z] of covers)local({x,z,a:.47},()=>{
      for(const [r,color] of [[.443,'#47464151'],[.399,'#43464a'],[.368,'#777874'],[.347,'#373c3e'],[.325,'#575959']]){
        c.beginPath();c.arc(0,0,r,0,2*PI);c.fillStyle=color;c.fill();
      }
      for(let k=-4;k<=4;k++)for(let j=-4;j<=4;j++)if(k*k+j*j<19){
        rect(k*.061-.019,j*.061-.019,.038,.038,'#393a39');
        rect(k*.061-.019,j*.061-.019,.038,.011,'#919187');
      }
      for(const t of [-1,1])rect(.211*t-.027,-.039,.054,.078,'#242829');
    });
    if(curb)for(const x of [-9.07,-2.17,5.43,10.62])for(const z of [5.27,place.front+.29]){
      rect(x-.473,z-.194,.946,.388,'#3b3d3c');
      for(let j=-5;j<=5;j++)rect(x+.081*j-.012,z-.166,.024,.332,'#87867e');
    }
  }
  if(route.lane){
    rect(-13,-91,26,78,asphalt);
    const random=rnd(792+Number(route.number));
    for(let i=0;i<780;i++){
      const x=random()*23-11.5,z=-14-random()*74;
      rect(x,z,.06+random()*.2,.025+random()*.14,i%2?'#88878834':'#28252622');
    }
    for(const s of [-1,1]){
      line(11.18*s,place.front,11.18*s,-12.72,.12,yellow);
      for(let z=place.front+2;z< -12;z+=7){
        rect(10.87*s-.15,z,.31,.82,'#34383a');
        for(let i=0;i<8;i++)rect(10.87*s-.14,z+i*.1,.29,.033,'#a4a09a');
      }
    }
    const waypoints=[...route.lane,[0,-10,4.6]];
    for(const [i,[x,z,half]] of route.lane.entries()){
      const [u,v]=waypoints[i+1],start=i?z:z+5;
      for(const s of [-1,1]){
        const edge=x+half*s;
        line(edge,start-2.8,edge,start+2.8,.12,yellow);
        for(let j=0;j<4;j++)line(edge,start-2.84-j*.42,edge+s*(j+1)*.47,start-2.84,.099,yellow);
      }
      const heading=Math.atan2(u-x,start-v);
      local({x:x+(u-x)*.24,z:start+(v-start)*.29,a:heading},()=>arrow(0,0,1.61,white));
      if(i===0)local({x,z:start-1.66,a:PI},()=>label(say('入口','IN'),0,0,.57));
      else local({x,z:start-.58,a:PI},()=>label(i%2?say('慢 行','SLOW'):'P  ↑',0,0,.68));
    }
    for(const o of route.actors)if(o.crossing){
      for(let k=-9;k<=9;k++)rect(k*.82-.23,o.z-1.02,.46,2.04,'#eee9d9');
      line(-7.88,o.z-1.91,7.88,o.z-1.91,.18,white);
    }
    for(const o of route.parked)if(o.roadside){
      c.lineWidth=.08;c.strokeStyle=white;c.strokeRect(o.x-2.6,o.z-1.26,5.2,2.52);
    }
  }
  function zebra(path){
    const d=Math.hypot(path.x-path.toX,path.z-path.toZ);
    local(path,()=>{
      for(let j=.33;j<d;j+=.76)rect(-.71,-j,1.42,.31,'#efe7cb80');
    });
  }
  for(const o of route.actors)if(o.crosswalk)zebra(o);
  if(route.course){
    if(route.repark)local(bay,()=>{
      for(let x=-4.98;x<5;x+=.57)line(x,2.82,x+.31,3.17,.12,yellow);
    });
    for(const car of route.parked)local(car,()=>{
      const w=car.width/2+.12,l=car.length/2+.09;
      for(const s of [-1,1])for(const d of [-1,1]){
        line(s*w,d*l,s*w,d*(l-.76),.065,white);
        line(s*w,d*l,s*(w-.45),d*l,.065,white);
      }
    });
    for(const bar of route.fixtures)if(bar.kind==='rail')local(bar,()=>{
      for(let j=-bar.length/2+.13;j<bar.length/2-.1;j+=.5)line(-.28,j-.12,.28,j+.12,.085,yellow);
    });
  }else if(route.yard){
    for(const p of route.parked)local(p,()=>{
      const x=p.width*.5+.2,z=p.length*.5+.23;
      for(const side of [-1,1]){
        line(side*x,-z,side*x,z,.07,white);
        line(side*x,-z,side*(x-.4),-z,.07,white);
      }
    });
    const path=route.actors.find(p=>!p.patrol&&p.role==='foot');
    if(path)zebra(path);
    if(route.turnLock){
      const z=route.junction;
      for(const side of [-1,1]){
        for(let j=z-7;j>place.front;j-=2.65)line(side*3.7,j,side*3.7,j-1.48,.12,white);
        line(side*4.3,z-8,side*10.7,z-8,.19,white);
      }
    }
    local(bay,()=>{
      for(const side of [-1,1]){
        const x=side*(bay.half+.36);
        for(let z=-bay.halfL;z<bay.halfL;z+=.74)line(x,z,x+.57*side,z+.49,.16,yellow);
        for(let j=0;j<5;j++){
          const z=route.dir*(bay.halfL+.5+j*1.19);
          line(side*bay.half,z,side*bay.half,z+.62,.08,white);
        }
      }
    });
    if(bay.halfL>4)local(bay,()=>label(place.title,0,-3.48,.47,yellow));
  }else if(route.race){
    const x=route.lane?0:route.start.x;
    for(const d of [-1,1]){
      local({x:6.8*d,z:d<0?-5.57:-5.96,a:-d*PI/2},()=>arrow(0,0,1.1,white));
      line(d*5.54,-12.8,d*5.54,-9.15,.09,yellow);
    }
    local({x,z:-8.35,a:PI},()=>{arrow(0,0,1.1,white);label(say('入 口','IN'),0,1.25,.46)});
    for(const o of route.parked){
      if(o.roadside)continue;
      c.strokeStyle=white;c.lineWidth=.08;c.strokeRect(o.x-1.22,-.05,2.44,5.27);
    }
  }else if(route.pullIn){
    for(const o of route.parked)if(o.z<0){
      c.strokeStyle=white;c.lineWidth=LINE_WIDTH;
      c.strokeRect(o.x-1.04,-12.77,2.08,4.77);
    }
    for(const o of route.fixtures)if(o.kind==='rail'||o.kind==='island'){
      local(o,()=>{
        c.strokeStyle=yellow;c.lineWidth=.085;
        c.strokeRect(-o.width/2-.16,-o.length/2-.16,o.width+.32,o.length+.32);
      });
    }
    if(route.city)label(say('HEAD IN ONLY','HEAD IN ONLY'),bay.x,-.98,.42,yellow);
  }else if(!route.uturn){
    for(const x of [-5.8,5.8])local({x,z:curb?-.4:-3.93,a:curb?bay.a:PI/2},()=>arrow(0,0,1.38,white));
    if(!curb)for(let j=-3;j<=3;j++){
      const x=j*3.14;
      for(const side of [-1,1]){
        const edge=x+side*1.22;
        line(edge,-12.8,edge,-7.48,LINE_WIDTH,white);
        line(edge-.18,-7.48,edge+.18,-7.48,LINE_WIDTH,white);
      }
      // Clearance strips between pairs of columns in the opposite row.
      if(j<3)for(let z=-12.64;z< -7.89;z+=.56)line(x+1.26,z,x+1.88,z+.36,.072,white);
    }
  }else{
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const z=-12.75+2.94*i;
      line(4.64*s,z,10.42*s,z,.08,white);line(4.64*s,z-.25,4.64*s,z+.25,.08,white);
    }
    local({x:0,z:-3.13,a:PI},()=>label(say('减 速 慢 行','SLOW'),0,0,.65,yellow));
    local({x:0,z:-6,a:PI},()=>arrow(0,0,1.44,white));
  }
  const signedAngle=bay.a>PI/2?bay.a-PI:bay.a;
  // Work in the stall's cross-section. An oblique row has a longer pitch
  // along X than its perpendicular width. Kerbside stalls advance by length.
  if(!route.race&&!route.yard&&!route.course)for(const s of [-1,1]){
    const cross=curb?1:Math.cos(signedAngle);
    let start=curb?bay.halfL:bay.half;
    const centres=route.parked.filter(o=>o.z>0&&s*(o.x-bay.x)>0)
      .map(o=>Math.abs(o.x-bay.x)*cross);
    for(let j=1;j<=5;j++){
      const w=curb?bay.half:lift?1.21:1.23,l=curb?2.72:2.65;
      const half=curb?l:w;
      let centre=start+half;
      if(lift)centre=j*2.68;
      else{
        const car=centres.find(d=>d>centre+.18&&d<centre+1.68);
        if(car)centre=car;
      }
      const gap=centre-half-start;
      start=centre+half;
      const x=bay.x+s*centre/cross;
      if(Math.abs(x)>12.8)break;
      if(route.fixtures.some(o=>o.feature&&o.z>0&&Math.abs(x-o.x)<o.width/2+1.01))continue;
      local({x,z:bay.z,a:signedAngle},()=>{
        c.globalAlpha=old?.48:curb?.63:.9;
        if(!curb){
          for(const side of gap>.05?[-s,s]:[s]){
            const edge=w*side;
            line(edge,-l,edge,l,LINE_WIDTH,white);
            line(edge-.2,-l,edge+.2,-l,LINE_WIDTH,white);
          }
          if(gap>.4&&signedAngle===0)for(let z=-l+.14;z<l-.4;z+=.54){
            line(-s*(w+.06),z,-s*(w+gap-.06),z+.36,.064,white);
          }
          line(-w,l,w,l,.07,white);
        }else if(paint){
          c.strokeStyle=white;c.lineWidth=LINE_WIDTH;c.strokeRect(-w,-l,w*2,l*2);
        }
        if(!curb||paint){
          c.rotate(route.dir===1?PI:0);
          label(route.mark[0]+String(100+Number(route.number)+s*j).padStart(3,'0'),0,route.dir*(l-.4),.44);
        }
      });
    }
  }
  for(const car of route.parked)if(car.parallel){
    const x=car.x-3.03,z=car.z-1.264;
    rect(x-.18,-12.8,6.427,5.44,place.floor);
    c.lineWidth=.08;c.strokeStyle=white;c.strokeRect(x,z,6.03,2.557);
    for(let j=0;j<13;j++)line(x+.405*j,-9.738,x+.405*j+.762,-8.83,.106,yellow);
    label(say('装 卸 区','LOADING'),car.x,-8.24,.471,white);
  }
  for(const o of route.fixtures)if(o.feature)local(o,()=>{
    const w=o.width/2+.14,l=o.length/2;
    rect(-w,-l,2*w,2*l+.32,'#495154');
    for(let i=-w;i<w-.25;i+=.334)line(i,l,i+.219,l+.302,.117,yellow);
    if(o.feature==='cart')label(say('还 车 区','CARTS'),0,l+.581,.268,yellow);
  });
  if(!curb&&!route.uturn&&place.prop!=='garden'){
    for(const x of [-9.72,9.72])for(let j=0;j<8;j++){
      const z=-6.58+j*.68;
      rect(x-.138,z,.276,.66,'#333b3f');
      for(let k=0;k<8;k++)rect(x-.135,z+.042+k*.08,.27,.029,'#818886');
    }
  }
  for(const target of route.bays||[bay])local(target,()=>{
    const w=target.half,l=target.halfL;
    if(route.race){
      rect(-w,-l,w*2,l*2,'#206861');
      rect(-w,l-.83,w*2,.83,'#134842');
    }
    if(lift){
      rect(-w,-l,w*2,l*2,'#adb3b2');
      for(let i=-l;i<l;i+=.109)line(-w,i,w,i,.023,'#525860');
      for(const s of [-1,1]){
        rect(s*.75-.25,-l,.5,2*l,'#343b40');
        for(let i=-l;i<l-.15;i+=.28)line(s*w,i,s*(w-.15),i+.14,.116,yellow);
      }
    }
    if(paint){
      c.globalAlpha=paint;
      const stripe=(x1,z1,x2,z2)=>{
        for(let j=0;j<24;j++){
          if(paint<1&&random()>paint+.37)continue;
          const a=j/24,b=(j+1.02)/24;
          line(x1+(x2-x1)*a,z1+(z2-z1)*a,x1+(x2-x1)*b,z1+(z2-z1)*b,LINE_WIDTH,lift?yellow:white);
        }
      };
      for(const s of [-1,1]){
        stripe(s*w,-l,s*w,l);stripe(-w,s*l,w,s*l);
        line(s*w-.26,route.dir*l,s*w+.26,route.dir*l,LINE_WIDTH,white);
      }
      c.globalAlpha=Math.max(.52,paint);
      arrow(0,route.spec?.id==='trike'?-.65:-.85,route.spec?.id==='trike'?.68:1.08,white);
      label(say(route.city?'FRONT':'车头方向','FRONT'),0,.28,.38);
      label(target.mark||route.mark,0,route.dir*(l-.48),lift?.36:.52);
    }else{
      for(const end of [-1,1])for(const side of [-1,1]){
        const x=side*(w-.055),z=end*(l-.055);
        rect(x-.09,z-.09,.18,.18,'#292e36');rect(x-.055,z-.055,.11,.11,yellow);
      }
      arrow(0,-.5,.76,'#d1c395');label(route.mark,0,.52,.45,'#d1c395');
    }
  });
  // Expansion joints, old patches, tyre scuffs and flaking paint.
  if(old||mall)for(let i=-3;i<=3;i++){
    line(i*4.33,-14,i*4.33,6,.014,'#202c322e');line(-12,i*4.33,12,i*4.33,.014,'#202c322e');
  }
  for(let j=0;j<(old?155:34);j++){
    const x=random()*24-12,z=random()*19-13;
    c.beginPath();c.arc(x,z,2+random()*4,j%6,j%6+random()*.71);c.lineWidth=.03+random()*.145;
    c.strokeStyle=old?'#2a1b1021':'#1f222819';c.stroke();
    if(old){
      let u=x,v=z;
      for(let i=0;i<12;i++){
        const a=u+random()*.39,b=v+random()*.5-.25;
        line(u,v,a,b,.014,'#392d2159');u=a;v=b;
      }
    }
  }
  for(let i=0;i<(old?9600:2800);i++)rect(random()*24-12,random()*19-13,random()*.08,random()*.046,i%2?'#13171132':'#f3eed02c');
  // Tyres leave paired arcs where drivers repeatedly wind on lock.
  if(!curb)for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=side*(3.58+wear()*.79),z= -1.01+wear()*2.81;
    for(const t of [-1,1]){
      const r=Math.abs(x)+.743*t;
      for(const p of [-1,0,1]){
        c.beginPath();c.arc(x,z,r+.073*p,side>0?3.189:4.758,side>0?4.726:6.208);
        c.strokeStyle=old?'#251e1923':'#14213210';c.lineWidth=.046;c.stroke();
      }
    }
  }
  // Directional shadows of static objects are baked once with the markings.
  if(!route.place.indoor&&route.light!=='night'){
    const long=route.light==='dusk';
    const dx=long?-1.63:-.67,dz=long?.953:.38;
    // Dappled plane-tree shade follows the sun across the park boundary.
    if(place.prop==='garden'||curb){
      const leaves=rnd(353);
      for(const s of [-1,1])for(let i=0;i<6;i++){
        if(curb&&i>0&&i<5)continue;
        const x=(i-2.5)*4.9+dx*3.68,z=(s===1?5.98:place.front??-13)+s*(curb?2.51:3.41)+dz*3.68;
        for(let j=0;j<112;j++){
          const a=leaves()*2*PI,r=2.56*Math.sqrt(leaves());
          c.beginPath();c.arc(x+Math.cos(a)*r*1.28,z+Math.sin(a)*r,.117+leaves()*.528,0,2*PI);
          c.fillStyle='#1b262d12';c.fill();
        }
      }
    }
    for(const o of [...route.parked,...route.fixtures,...route.posts.map(([x,z])=>({x,z,width:.48,length:.48}))]){
      const h=o.work?route.spec.height:o.upright?route.cover.height:o.type==='van'?2.06:o.type==='mini'?1.45:o.kind==='stop'?o.height:o.kind==='pole'?.8:o.kind==='cart'?1.09:1.62;
      c.fillStyle=o.type?(long?'#19173011':'#12253810'):(long?'#1917301b':'#1225381b');
      for(let k=1;k<=4;k++)local({...o,x:o.x+dx*h*k*.21,z:o.z+dz*h*k*.21},()=>{
        c.beginPath();c.roundRect(-o.width*.44,-o.length*.45,o.width*.88,o.length*.90,.21);c.fill();
      });
    }
  }
  if(!route.place.indoor&&route.light!=='night'){
    const leaves=rnd(5901+Number(route.number));
    for(const s of [-1,1])for(const x of [-10,10]){
      const z=s>0?4.26:(place.front??-13)+1.87;
      for(let j=0;j<320;j++){
        const a=leaves()*2*PI,r=4.1*Math.sqrt(leaves());
        c.beginPath();c.ellipse(x+r*Math.cos(a),z+r*Math.sin(a),.067+leaves()*.382,.048+leaves()*.171,a*.5,0,2*PI);
        c.fillStyle='#11251d20';c.fill();
      }
    }
  }
  if(route.cover)local(route.cover,()=>{
    const {width:w,length:l}=route.cover;
    for(const t of [.52,.32,.18,.07,0])rect(-(w+t)/2,-(l+t)/2,w+t,l+t,'#0c172411');
  });
  function shadow(q,w,l){
    local(q,()=>{
      const layers=q.type?[[.56,.055],[.31,.105],[.08,.205],[-.16,.33]]:[[.58,.09],[.32,.19],[.08,.41],[-.16,.62]];
      for(const [inflate,alpha] of layers){
        c.fillStyle='rgba(9,14,20,'+alpha+')';c.beginPath();
        const a=w+inflate,b=l+inflate;
        if(a<=0||b<=0)continue;
        if(c.roundRect)c.roundRect(-a/2,-b/2,a,b,Math.min(.34,a/2,b/2));else c.rect(-a/2,-b/2,a,b);
        c.fill();
      }
    });
  }
  for(const obj of [...route.parked,...route.fixtures])shadow(obj,obj.width,obj.length);
  for(const [x,z] of route.posts)shadow({x,z},.63,.79);
  for(const [x,z] of route.cones)shadow({x,z},.42,.42);
  if(!route.street&&!route.uturn&&!route.race&&!route.through)for(const [x,z] of planters)shadow({x,z},1.3,3.97);
  return canvas;
}
