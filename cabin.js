import {interior,workTrim} from './interiors.js';
import {METRES} from './vehicles.js';
import {say} from './language.js';
import {clip} from './lot.js';

export const SIDE_HEIGHT=.51;

// Display scale, centre mirror width, door mirror width, mount style.
// The last two analogue units have only a reversing camera.
const cabins={
  tractor:[1.02,1.06,1,1],boxtruck:[.94,1,1,1],bus:[.99,1.08,1,1],trike:[.8,.91,1,1],
  pocket:[.76,.87,.93],cross:[.89,.97,1.08,1],sport:[.82,.91,.97,1],
  modely:[.97,1.01,1.09],pseven:[.93,.96,1.02],dolphin:[.87,.98,1.04],
  gt:[1,1,1],mini:[.79,.89,.96],coupe:[.81,.88,.93,1],sedan:[.78,.96,1,1],
  rally:[.83,.93,.98,1],wagon:[.94,1.02,1.04],suv:[1,1.06,1.12],
  trail:[.87,1.05,1.16,1],pickup:[.92,1.07,1.18,1],mpv:[.99,1.08,1.11],
  taxi:[.73,.94,.95,2],van:[.66,.88,1.19,2]
};
// CSS pixels. The compositor and WebGL use exactly the same cut-outs.
export function lenses(w,h,look,reversing,workshop=false,id='gt',fixed=false){
  const [size,inner,outer,mount=0]=cabins[id]||cabins.gt;
  const legacy=mount===2,work=workTrim[id],tall=work&&id!=='trike';
  const portrait=fixed&&h>w;
  if(fixed)look=0;
  const wide=w/h>1.14,short=h<460,base=h*(wide?.623:portrait?.465:.504);
  const mw=portrait?w*.31:fixed?Math.min(w*.213,h*.41)*inner:Math.min(w*.365,Math.max(119,h*.32),290)*inner,mh=mw*(legacy?.302:.267);
  const mx=w*.5-(work?0:look*w*.29);
  // Reserve the left horn and the right PRD column on short phones.
  const center=wide?w*(w<545?.52:w<620?.542:.563):w*.5;
  const full=Math.min(h*(wide?.301:workshop?.175:portrait?.16:.208),w*(wide?.15:.378));
  const sh=full*size,sw=sh*(legacy?1.59:2.18),sx=center-sw/2;
  const nominal=(wide?h*.653:base+h*.024)+(full-sh)*.5;
  const sy=wide&&!workshop&&!legacy?Math.min(h-sh-48,nominal):nominal;
  const sideWidth=portrait?Math.min(w*.24*outer,w*.259):
    Math.max(52,Math.min(w*.166*outer,h*.34*outer,(w-mw-222)/2));
  const mirrorY=portrait?Math.max(98,h*.132):fixed?14+Math.max(0,(sideWidth*SIDE_HEIGHT-mh)/2):
    short?12:Math.max(64,Math.min(h*.098,76));
  const mirror=[mx-mw/2,mirrorY,mw,mh];
  const bird=[sx,sy,sh*.65,sh],feed=[sx+sh*.65+3,sy,sw-sh*.65-3,sh];
  const frames=[['mirror',mirror]];
  const video=legacy?reversing||workshop?'back':'radio':reversing?'back':'front';
  if(!legacy)frames.push(['bird',bird],[video,feed]);
  else if(video==='back')frames.push(['back',[sx,sy,sw,sh]]);
  for(const side of [-1,1]){
    if(work){
      const ratio=tall?1.73:1.12;
      const top=wide?Math.min(h*.29,short?67:112):Math.max(100,h*.202);
      const width=Math.min(w*(wide?.106:.179),(base-top-12)/ratio,132);
      const offset=wide?Math.min(w*(fixed?.178:.16),184):Math.max(10,w*.032);
      frames.push([side<0?'left':'right',[side<0?offset:w-offset-width,top,width,width*ratio]]);
      continue;
    }
    if(fixed){
      const width=sideWidth;
      const offset=portrait?w*.029:Math.max(91,(w-mw-2*width)/2-Math.max(20,w*.056));
      const x=side<0?offset:w-offset-width;
      frames.push([side<0?'left':'right',[x,mirror[1]+(mh-width*SIDE_HEIGHT)*.5,width,width*SIDE_HEIGHT]]);
      continue;
    }
    const facing=side*look;
    if((!wide&&facing<.08)||facing<-.24)continue;
    const width=Math.min(w*(wide?.129:.36),h*.33)*outer*(1+.51*facing);
    const x=side<0?0:w-width;
    frames.push([side<0?'left':'right',[x-side*(w*.025+w*.143*facing),Math.min(base*(short?.62:.65),base-width*SIDE_HEIGHT-8),width,width*SIDE_HEIGHT]]);
  }
  return {base,frames,sx,sy,sw,sh,wide,mount,legacy,video,fixed,work};
}
const ink='#101317',edge='#303338',chrome='#9da4ab';
function path(c,color,...pts){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fillStyle=color;c.fill();
}
function rounded(c,x,y,w,h,r,fill){
  c.beginPath();
  if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
  c.fillStyle=fill;c.fill();
}
function pendant(c,x,y,len,style,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  c.fillStyle=ink;c.fillRect(-1,0,2,len);
  c.fillStyle='#cd9759';c.fillRect(-1.8,len*.49,3.6,5);
  rounded(c,-2.8,len*.66,5.6,6,2.75,'#723726');
  c.translate(0,len);c.scale(len/80,len/80);
  if(style===8){
    rounded(c,-3,-5,6,18,2,'#ffd77a');rounded(c,-12,9,24,29,7,'#ffbd51');
    rounded(c,-10,11,20,25,6,'#172533');rounded(c,-4,15,8,10,3,'#ffe9ad');
    rounded(c,-3,30,6,2,1,'#ebb255');
  }else if(style===7){
    rounded(c,-17,0,34,34,17,'#f3efe4');rounded(c,-16,7,32,20,10,'#3a596c');
    rounded(c,-12,10,18,5,3,'#b7ecfa');rounded(c,4,28,18,5,2,'#e05230');
  }else if(style===6){
    path(c,'#eb6239',2,14,19,2,16,15,21,25);rounded(c,-17,3,29,24,12,'#f8902d');
    rounded(c,-11,9,7,7,3.5,'#fff');rounded(c,-10,10,4,4,2,ink);rounded(c,-6,25,9,9,4,'#ffce64');
  }else if(style===5){
    rounded(c,-16,0,32,32,16,'#ffe674');rounded(c,-13,3,26,26,13,'#ffaf17');
    for(let i=0;i<4;i++){c.save();c.translate(0,16);c.rotate(i*.785);c.fillStyle='#fff9c4';c.fillRect(-1,-13,2,26);c.restore()}
    rounded(c,0,-5,14,7,3,'#78cd78');
  }else if(style===3){
    rounded(c,-14,-3,28,29,12,'#ef7c25');
    for(const dx of [-7,0,7])rounded(c,dx-2,-2,4,26,2,'#ffc55a');
    for(const y of [-6,24])rounded(c,-7,y,14,4,2,'#86382b');
    rounded(c,-2,28,4,10,1,'#d24228');
  }else if(style===4){
    rounded(c,-11,-5,22,39,6,'#955633');rounded(c,-9,-3,18,35,4,'#286758');
    c.fillStyle='#ffdea1';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText(say('平','GO'),0,12);c.fillText(say('安','SAFE'),0,27);
  }else if(style===1){
    path(c,'#922119',0,-4,-15,11,0,26,15,11);
    path(c,'#e84228',0,-1,-12,11,0,23,12,11);
    c.fillStyle='#ffe596';c.textAlign='center';c.font='bold 13px sans-serif';c.fillText(say('福','★'),0,15);
    for(let i=-2;i<=2;i++){c.fillStyle=i%2?'#f29223':'#bd2924';c.fillRect(i*1.6,25,1.6,15-Math.abs(i))}
  }else{
    path(c,'#f9e3b5',-14,-4,-4,3,6,3,14,-4,14,19,-14,19);
    rounded(c,-15,3,30,23,10,'#fff3de');
    rounded(c,-9,10,4,5,2,ink);rounded(c,5,10,4,5,2,ink);
    rounded(c,-3,15,6,3,1,'#d6705b');rounded(c,-9,24,18,4,2,'#b52c27');
    rounded(c,-4,27,8,8,4,'#ffc74b');
  }
  c.restore();
}
// Redraw only the small opaque instrument panel when the readout changes.
// The live mirror and camera cut-outs must stay transparent.
function gauges(c,scene,speed,gear){
  const {w,h,views:v,custom}=scene,{sx,sy,sw,sh,base}=v;
  const {accent,cluster}=interior(custom.model);
  const central=cluster==='center';
  const lower=h>w&&!scene.cam.workshop&&!v.legacy;
  const available=lower?w*.5-42:sx-(v.mount?Math.max(16,sh*.22):8)-9;
  const width=Math.min(available,w*.29,h*.38,370);
  if(width<39)return;
  const x=lower?w*.5-36-width*.5:central?sx+sw/2:Math.min(sx-width/2-(v.mount?Math.max(16,sh*.22):8)-4,w*.205);
  const height=Math.min(width*.46,h*.136);
  const y=lower?sy+sh+height*.5+16:central?sy+sh+(scene.cam.workshop?9:47)+height*.32:base+height*.56;
  c.save();c.translate(x,y);c.scale(width/200,height/88);
  const panel=(r,col)=>{rounded(c,-100,-44,200,88,r,'#505961');rounded(c,-98,-42,196,84,r-1,col)};
  function label(value,x,y,size,color='#f5f7f8'){
    c.fillStyle=color;c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillText(value,x,y);
  }
  function dial(x,y,r,fraction,hot=false){
    c.save();c.translate(x,y);c.scale(r/36,r/36);
    for(const [radius,color] of [[36,hot?accent:'#9ba6ad'],[34,'#12191f'],[31,'#263039']]){
      c.fillStyle=color;c.beginPath();c.arc(0,0,radius,0,6.29);c.fill();
    }
    c.rotate(-2.2);
    for(let i=0;i<=24;i++){
      c.fillStyle=i>20?'#ff6457':i%3?'#84909a':'#faffff';
      c.fillRect(-.86,-30,1.72,i%3?3:6);if(i<24)c.rotate(4.4/24);
    }
    c.rotate((fraction-1)*4.4);rounded(c,-1.65,-27,3.3,32,1,hot?'#ff5a3a':accent);
    rounded(c,-4,-4,8,8,4,'#ced3d9');c.restore();
  }
  const speedRatio=Math.min(.96,speed/13);
  if(central||cluster==='strip'){
    rounded(c,-94,-26,188,52,10,'#798087');rounded(c,-92,-24,184,48,8,central?'#eaeef0':'#101b27');
    const ink=central?'#243646':'#eefbff';
    label(gear,-70,10,28,central?ink:accent);label(speed,-16,12,34,ink);label('km/h',22,10,13,ink);
    for(let k=0;k<6;k++){c.fillStyle=central?'#389979':accent;c.fillRect(47+k*5,-6,3,12)}
  }else if(['wide','panorama','pod'].includes(cluster)){
    panel(cluster==='pod'?42:10,'#101923');
    for(const s of [-1,1]){
      c.lineWidth=5;c.beginPath();c.strokeStyle=accent;
      if(cluster==='panorama')rounded(c,57*s-28,-3,56,6,3,accent);
      else {c.arc(58*s,0,28,s>0?-1:2.12,s>0?1:4.13);c.stroke()}
      label(s<0?gear:'km/h',s*55,5,s<0?22:13,accent);
    }
    label(speed,0,15,42);
  }else{
    panel(cluster==='meter'?8:32,'#0f151c');
    const count={five:5,four:4,three:3,arch:1}[cluster]||2;
    if(count%2){
      if(count===5)for(const s of [-1,1])dial(s*77,2,18,.54);
      if(count>1)for(const s of [-1,1])dial(s*(count===5?44:60),0,count===5?24:31,s<0?.21+speedRatio*.6:speedRatio);
      dial(0,0,38,speedRatio,true);label(speed,0,21,18);label(gear,76,33,16,accent);
    }else{
      for(const s of [-1,1]){
        dial(s*59,count===4?10:0,count===4?28:35,s<0?.14+.52*speedRatio:speedRatio,s<0);
        if(count===4)dial(s*34,-24,13,.68);
      }
      label(gear,0,-12,18,accent);label(speed,0,16,26);label('km/h',0,31,12,accent);
      if(cluster==='meter')label('TAXI',-58,18,11,accent);
    }
  }
  c.restore();
}
function dashboard(c,scene){
  const {custom,w,h,views:{base,sw,sx,sy,sh,mount}}=scene;
  const {vent,accent,cluster}=interior(custom.model);
  const edge=sx+sw+(mount?Math.max(16,sh*.22):8)+6;
  const room=w-edge-9;
  const y=base+h*.092;
  const r=Math.min(room*.19,h*.043,32);
  if(room<32)return;
  if(vent==='jet'){
    for(const f of [.26,.74]){
      const x=edge+room*f;
      for(const [s,color] of [[1,'#a5b1b5'],[.88,'#131d25'],[.72,accent],[.63,'#18232b']])rounded(c,x-r*s,y-r*s,2*r*s,2*r*s,r*s,color);
      for(const v of [-.28,0,.28])rounded(c,x-r*.55,y+r*v,r*1.1,1,1,'#939c9d');
    }
  }else{
    const tall=vent==='square'||vent==='bolt',height=r*(tall?2:vent==='blade'?.5:1.2);
    const width=room*(tall?.57:.95),x=edge+(room-width)*.75;
    rounded(c,x-2,y-height*.5-2,width+4,height+4,6,'#798389');
    rounded(c,x,y-height*.5,width,height,5,'#091116');
    const n=tall?6:vent==='blade'?2:4;
    for(let i=1;i<n;i++)rounded(c,x+2,y-height*.5+i*height/n,width-4,1,1,'#485460');
    rounded(c,x+width*.42,y-1,width*.16,2.5,1,accent);
    if(vent==='bolt')for(const f of [.05,.95])for(const d of [-1,1])rounded(c,x+width*f-1.5,y+d*height*.37-1.5,3,3,1.5,'#ced6d9');
  }
  if(h>w&&!scene.cam.workshop&&!scene.views.legacy){
    const mid=w*.5+36,k=Math.min(21,(w*.5-48)*.18),cy=sy+sh+38;
    for(const u of [1,3.6]){
      const x=mid+k*u;
      rounded(c,x-k,cy-k,2*k,2*k,k,'#838b91');
      rounded(c,x-k+1.5,cy-k+1.5,2*k-3,2*k-3,k-1.5,'#131a21');
      rounded(c,x-1,cy-k+1,2,k*.58,1,u===1?accent:'#ed5e43');
    }
    return;
  }
  if(cluster==='center')return;
  // A separate bank of tactile controls under the video for older cars.
  const mid=sx+sw/2,bottom=sy+sh+(scene.cam.workshop||scene.views.legacy?(mount?18:12):48),k=Math.min(sw*.105,h*.029);
  if(mount){
    rounded(c,mid-sw*.46,bottom,sw*.92,k*2.8,8,'#242c33');
    for(const u of [-1,0,1]){
      const x=mid+u*sw*.305;
      rounded(c,x-k,bottom+.38*k,2*k,2*k,k,'#80888b');
      rounded(c,x-k+1.5,bottom+.38*k+1.5,2*k-3,2*k-3,k-1.5,'#10181e');
      rounded(c,x-1,bottom+.45*k,2,k*.58,1,u===1?'#ff725d':accent);
    }
  }else{
    rounded(c,mid-sw*.39,bottom,sw*.78,k*.72,4,'#31393f');
    for(let j=-2;j<=2;j++)rounded(c,mid+sw*.155*j-3,bottom+.3*k,6,2,1,j?accent:'#ed5e43');
  }
}
// A continuous curved cowl, with a raised hood over analogue instruments.
// Curves share the centre stack's actual dimensions on rotated screens.
function moulding(c,scene,look){
  const {custom,w,h,views:{base,sx,sy,sw,sh,mount}}=scene;
  const {cluster,accent,vent}=interior(custom.model);
  const sport=['five','three'].includes(cluster)||custom.model==='rally';
  const hood=['twin','arch','four','meter','three','five','pod'].includes(cluster);
  const vertical=vent==='bolt'||cluster==='meter';
  const wave=vent==='jet'||cluster==='wide';
  const deep=custom.model==='mpv'||cluster==='panorama';
  const center=sx+sw/2,crest=sx*.49-look*w*.1;
  const gradient=(x,y,u,v,...colors)=>{
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
  };
  c.save();
  const above=base-h*(hood?.053:.019);
  const dash=gradient(0,above,0,base+h*.26,'#555c62','#30353b','#20232a','#0e1319','#050a10');
  c.beginPath();c.moveTo(0,base);
  c.bezierCurveTo(crest*.65,above,crest,above,center,base-h*.019);
  c.quadraticCurveTo(w*.85,base-h*.038,w,base);
  c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fillStyle=dash;c.fill();
  // Dash shoulder, shadowed air slot, metallic trim, and lower upholstery.
  function seam(offset){
    const y=base+h*offset;
    c.beginPath();c.moveTo(-2,y);
    if(vertical){
      c.lineTo(sx*.8,y);c.lineTo(sx,y-h*.026);c.lineTo(sx+sw,y-h*.026);c.lineTo(sx+sw*1.14,y);c.lineTo(w+2,y);
    }else if(wave){
      c.bezierCurveTo(crest,y-h*.064,center*.65,y+h*.079,center,y+h*.012);
      c.bezierCurveTo(center*1.3,y-h*.06,w*.8,y+h*.062,w+2,y-h*.031);
    }else if(deep||sport){
      c.bezierCurveTo(crest,y-h*.043,center*.58,y+h*.054,center,y+h*(sport?.09:.055));
      c.bezierCurveTo(center*1.5,y+h*.083,w*.74,y-h*.062,w+2,y-h*.045);
    }else{
      c.quadraticCurveTo(w*.38-look*w*.15,y-h*(hood?.082:.032),w+2,y-h*.014);
    }
  }
  function line(offset,color,width){
    seam(offset);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function band(offset,color){
    seam(offset);c.lineTo(w+2,h);c.lineTo(-2,h);c.closePath();c.fillStyle=color;c.fill();
  }
  band(.069,'#080d12');
  for(const y of [.08,.092,.104])line(y,'#353b41',1.35);
  const chrome=gradient(0,0,w,0,'#6b737c','#e4e7e8','#687079','#d8dfe3','#777d80');
  line(.069,chrome,2);
  const panels=[custom.trim,'#a1aab2','#844525','#272e35','#191934'];
  band(.114,panels[custom.inlay||0]);
  if(custom.inlay===4){
    for(let i=0;i<11;i++){
      c.setLineDash([1.45+i%2,25+i*3.8]);c.lineDashOffset=i*13.77;
      line(.124+i*.005,i%2?'#a99dff':'#fff3d7',1.35);
    }
  }else if(custom.inlay){
    for(let i=0;i<16;i++){
      if(custom.inlay===3){c.setLineDash([5,4]);c.lineDashOffset=i*2}
      line(.119+i*.004,i%2?'#ffffff33':'#00000033',1);
    }
  }
  c.setLineDash([]);
  band(.114,gradient(0,base+h*.057,0,base+h*.217,'#ffffff68','#ffffff08','#00000082'));
  const light=['','#68dbff','#c3a1ff','#ffb265','#72f5bf','#ff668e',
    gradient(0,0,w,0,'#ffb631','#ff7041','#f83c8c'),gradient(0,0,w,0,'#29ffc6','#5caaff','#bb84ff')][custom.light];
  if(light){
    c.globalAlpha=.18;line(.117,light,12);c.globalAlpha=.35;line(.117,light,6);c.globalAlpha=1;
  }
  line(.116,light||chrome,light?2.7:1.6);
  band(.185,gradient(0,base+h*.14,0,h,'#101319','#20272d','#070b0e'));
  line(.185,'#0b0d11',2.5);line(.187,'#59616b',1);
  c.setLineDash([3,3]);line(.055,'#b4bdc599',1);line(.063,'#b4bdc589',1);c.setLineDash([]);
  if(hood&&(w>h||scene.cam.workshop||scene.views.legacy)){
    const ww=Math.min(w*.32,sx,h*.45),cx=Math.min(w*.205,sx-ww*.5);
    c.beginPath();c.moveTo(cx-ww*.58,base+h*.118);
    c.bezierCurveTo(cx-ww*.51,base-h*.063,cx+ww*.35,base-h*.072,cx+ww*.61,base+h*.064);
    c.lineTo(cx+ww*.48,base+h*.139);c.lineTo(cx-ww*.44,base+h*.139);
    c.fillStyle=gradient(0,base-h*.034,0,base+h*.128,'#535960','#141920','#070a10');c.fill();
    c.lineWidth=1.1;c.strokeStyle='#7c8791';c.stroke();
  }
  const end=sy+sh+15;
  if(mount||deep||sport){
    const a=sw*.6,b=sw*(sport?.31:deep?.58:.46);
    c.beginPath();c.moveTo(center-a,sy+sh*.4);c.lineTo(center+a,sy+sh*.4);
    c.bezierCurveTo(center+a,end,center+b,end+sh*.68,center+b,h);
    c.lineTo(center-b,h);c.bezierCurveTo(center-b,end+sh*.68,center-a,end,center-a,sy+sh*.4);
    c.fillStyle=gradient(center-a,0,center+a,0,'#686e74','#171d24','#242a30','#12171e','#727981');
    c.fill();c.strokeStyle=chrome;c.lineWidth=sport?2.6:1.3;c.stroke();
    const top=end+Math.min(sw*.105,h*.029)*3.6;
    rounded(c,center-sw*.32,top,sw*.64,sh*.23,6,'#080d11');
    rounded(c,center-sw*.23,top+4,sw*.46,1,1,accent);
  }
  c.restore();
}
export class Cabin{
  constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d')}
  draw(scene,g,time){
    if(scene.views.work)scene={w:scene.w,h:scene.h,views:scene.views,cam:scene.cam,
      reduce:scene.reduce,custom:scene.views.work};
    const {w,h,views,custom}=scene,{frames,sh}=views,c=this.c;
    const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(1980000/(w*h)));
    const pw=Math.round(w*scale),ph=Math.round(h*scale);
    const look=scene.cam.look||0,feed=views.video,mirror=frames[0][1];
    const stable=this.canvas.width===pw&&this.canvas.height===ph&&
      this.w===w&&this.h===h&&this.custom===custom&&this.feed===feed&&this.look===look&&this.sh===sh;
    // The mirrors are holes in the fascia. Their video stays live when we
    // leave the dashboard intact and restore only the pendant's footprint.
    const speed=scene.cam.workshop?0:Math.round(Math.abs(g.speed)*3.6*METRES);
    const gear=scene.cam.workshop?'P':g.gear===-1?'R':g.gear===1?'D':'P';
    if(stable&&(this.speed!==speed||this.gear!==gear)){
      c.setTransform(pw/w,0,0,ph/h,0,0);gauges(c,scene,speed,gear);
    }
    // Only the bezel needs repainting as the trailer swings. Keep the live
    // bird's-eye video and the driver's forward view unobstructed.
    const fold=g.car.trailer?Math.round(g.fit.fold*180/Math.PI):null;
    if(stable&&fold!==null&&fold!==this.fold)this.hitch(views,fold,pw/w,ph/h);
    this.fold=fold;
    this.gear=gear;this.speed=speed;
    if(stable&&(!custom.charm||scene.reduce))return;
    const len=clip(h*.104,36,84),x=mirror[0]+mirror[2]*.89,y=mirror[1]+mirror[3]+4;
    if(stable&&this.patch){
      const {canvas,left,top}=this.patch;
      c.setTransform(1,0,0,1,0,0);
      c.clearRect(left,top,canvas.width,canvas.height);
      c.drawImage(canvas,left,top);
    }else{
      this.w=w;this.h=h;this.custom=custom;this.look=look;this.feed=feed;this.sh=sh;
      if(this.canvas.width!==pw||this.canvas.height!==ph){this.canvas.width=pw;this.canvas.height=ph}
      c.setTransform(pw/w,0,0,ph/h,0,0);c.clearRect(0,0,w,h);
      this.fascia(scene,look);gauges(c,scene,speed,gear);
      if(fold!==null)this.hitch(views,fold,pw/w,ph/h);
      this.patch=null;
      if(custom.charm&&!scene.reduce&&look===(scene.cam.aim||0)){
        const canvas=this.tile??=document.createElement('canvas');
        const left=Math.floor((x-len)*pw/w)-2,top=Math.floor(y*ph/h)-3;
        canvas.width=Math.ceil(2*len*pw/w)+4;canvas.height=Math.ceil(1.6*len*ph/h)+6;
        canvas.getContext('2d').drawImage(this.canvas,-left,-top);
        this.patch={canvas,left,top};
      }
    }
    if(custom.charm){
      const ang=scene.reduce?0:Math.sin(time*4.2)*.056-clip(g.steer*g.speed*.23,-.38,.38);
      c.setTransform(pw/w,0,0,ph/h,0,0);
      pendant(c,x,y,len,custom.charm,ang);
    }
  }
  hitch({sx,sy,sh},fold,x,y){
    const c=this.c,w=sh*.65;
    c.save();c.setTransform(x,0,0,y,0,0);
    c.fillStyle='#12171e';c.fillRect(sx,sy-17,w,16);
    c.font='bold 12px system-ui';c.textAlign='center';
    c.fillStyle=fold>=52?'#ff866a':fold>=36?'#ffca76':'#a1f6df';
    c.fillText(say('折角 ','Hitch ')+fold+'°',sx+w*.5,sy-5,w-2);
    c.restore();
  }
  fascia(scene,look){
    const {w,h,views,custom}=scene,{base,frames,sx,sy,sw,sh}=views,c=this.c;
    for(const s of [-1,1]){
      c.save();if(s>0){c.translate(w,0);c.scale(-1,1)}
      const dx=Math.max(0,s*look*w*.52);
      path(c,edge,w*.014+dx,base,w*.139+dx,0,w*.054+dx,0,dx-w*.029,base);
      path(c,ink,dx,base,w*.083+dx,0,w*.024+dx,0,dx-w*.03,base);
      path(c,chrome,dx+w*.014,base,w*.134+dx,0,w*.137+dx,0,dx+w*.019,base);
      c.restore();
    }
    path(c,ink,0,0,w,0,w,h*.077,w*.84,h*.04,w*.16,h*.04,0,h*.077);
    moulding(c,scene,look);
    dashboard(c,scene);
    if(views.work&&w-sx-sw>350){
      const {accent}=interior(custom.model);
      const info=({tractor:'4×2   ·   AIR',boxtruck:'4×2   ·   BOX',bus:'CITY   ·   EV',trike:'ECO   ·   3W'})[custom.model];
      const x=sx+sw+(w-138-sx-sw)*.5;
      rounded(c,x-sw*.15,base+h*.071,sw*.30,sh*.25,4,ink);
      c.fillStyle=accent;c.font='bold '+Math.min(14,sh*.105)+'px monospace';c.textAlign='center';
      c.fillText(info,x,base+h*.071+sh*.16);
    }
    const [,mirror]=frames[0];
    c.fillStyle=ink;c.fillRect(mirror[0]+mirror[2]/2-7,0,14,mirror[1]+6);
    if(views.mount){
      const pad=Math.max(16,sh*.22);
      rounded(c,sx-pad,sy-13,sw+pad*2,sh+26,11,edge);
      rounded(c,sx-pad+2,sy-11,sw+pad*2-4,sh+22,9,ink);
      for(const side of [-1,1]){
        const x=side<0?sx-pad*.64:sx+sw+pad*.64;
        for(let j=0;j<3;j++)rounded(c,x-pad*.18,sy+sh*(.1+.17*j),pad*.36,sh*.115,2,edge);
        const r=pad*.233;
        rounded(c,x-r,sy+sh*.79-r,r*2,r*2,r,chrome);
        rounded(c,x-r+1,sy+sh*.79-r+1,r*2-2,r*2-2,r-1,edge);
      }
      if(views.video==='radio'){
        rounded(c,sx,sy,sw,sh,4,'#1d251f');
        c.textAlign='center';c.fillStyle='#efaf62';c.font='bold '+Math.round(sh*.245)+'px monospace';
        c.fillText('FM  98.7',sx+sw/2,sy+sh*.5);
        for(let j=0;j<29;j++)c.fillRect(sx+sw*(.13+j*.026),sy+sh*.67,1,sh*(j%4?.05:.1));
      }
    }else rounded(c,sx-8,sy-8,sw+16,sh+16,10,chrome);
    if(!views.mount)rounded(c,sx-7,sy-7,sw+14,sh+14,9,ink);
    // Put camera legends on the bezel, never on the actual video.
    if(!views.legacy){
      const strip=sy-16;
      rounded(c,sx-5,strip-2,sw+10,20,5,'#12171e');
      c.font='600 '+Math.min(12,sh*.185)+'px system-ui';c.textAlign='center';
      c.fillStyle='#bdcbd6';c.fillText('360°',sx+sh*.325,strip+11);
      c.fillText(views.video==='front'?say('前视','Front'):say('后视','Rear'),sx+sw*.65,strip+11);
    }
    for(const [kind,[x,y,a,b]] of frames){
      const side=kind==='left'||kind==='right',center=kind==='mirror';
      const r=side?views.work?a*.125:b*(views.mount?.24:.37):center?Math.min(b*(views.legacy?.21:.36),16):4;
      if(side&&views.work){
        const anchor=kind==='left'?x-5:x+a+5;
        for(const h of [.16,.81]){
          c.fillStyle=ink;c.fillRect(kind==='left'?0:anchor,y+h*b,kind==='left'?anchor:w-anchor,6);
          c.fillStyle='#586570';c.fillRect(kind==='left'?0:anchor,y+h*b,kind==='left'?anchor:w-anchor,1.6);
        }
      }else if(side&&!views.fixed){
        const u=kind==='left'?x+a*.72:x+a*.28;
        path(c,ink,u-8,y+b*.7,u+9,y+b*.7,u+23,base+6,u-24,base+6);
      }
      if(side||center){
        rounded(c,x-7,y-7,a+14,b+14,r+6,side?edge:'#545860');
        rounded(c,x-5,y-5,a+10,b+10,r+4,ink);
        if(center)rounded(c,x+a*.5-2,y+b+1,4,2,1,'#70ceb2');
      }
      c.save();rounded(c,x,y,a,b,r,ink);c.clip();c.clearRect(x,y,a,b);c.restore();
    }
  }
}
