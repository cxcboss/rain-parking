import {say} from './language.js';
import {clip} from './lot.js';

export const SIDE_HEIGHT=.51;

// Display scale, centre mirror width, door mirror width, mount style.
// The last two analogue units have only a reversing camera.
const cabins={
  modely:[.97,1.01,1.09],pseven:[.93,.96,1.02],dolphin:[.87,.98,1.04],
  gt:[1,1,1],mini:[.79,.89,.96],coupe:[.81,.88,.93,1],sedan:[.78,.96,1,1],
  rally:[.83,.93,.98,1],wagon:[.94,1.02,1.04],suv:[1,1.06,1.12],
  trail:[.87,1.05,1.16,1],pickup:[.92,1.07,1.18,1],mpv:[.99,1.08,1.11],
  taxi:[.73,.94,.95,2],van:[.66,.88,1.19,2]
};
// CSS pixels. The compositor and WebGL use exactly the same cut-outs.
export function lenses(w,h,look,reversing,workshop=false,id='gt',fixed=false){
  const [size,inner,outer,mount=0]=cabins[id]||cabins.gt;
  const legacy=mount===2;
  const portrait=fixed&&h>w;
  if(fixed)look=0;
  const wide=w/h>1.14,short=h<460,base=h*(wide?.623:portrait?.465:.504);
  const mw=portrait?w*.31:fixed?Math.min(w*.213,h*.41)*inner:Math.min(w*.365,Math.max(119,h*.32),290)*inner,mh=mw*(legacy?.302:.267);
  const mx=w*.5-look*w*.29;
  // Reserve the left horn and the right PRD column on short phones.
  const center=wide?w*(w<545?.52:w<620?.542:.563):w*.5;
  const full=Math.min(h*(wide?.301:workshop?.175:portrait?.16:.208),w*(wide?.15:.378));
  const sh=full*size,sw=sh*(legacy?1.59:2.18),sx=center-sw/2;
  const sy=(wide?h*.653:base+h*.024)+(full-sh)*.5;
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
  return {base,frames,sx,sy,sw,sh,wide,mount,legacy,video,fixed};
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
  if(style===3){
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
export class Cabin{
  constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d')}
  draw(scene,g,time){
    const {w,h,views,custom}=scene,{frames,sh}=views,c=this.c;
    const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(1980000/(w*h)));
    const pw=Math.round(w*scale),ph=Math.round(h*scale);
    const look=scene.cam.look||0,feed=views.video,mirror=frames[0][1];
    const stable=this.canvas.width===pw&&this.canvas.height===ph&&
      this.w===w&&this.h===h&&this.custom===custom&&this.feed===feed&&this.look===look&&this.sh===sh;
    // The mirrors are holes in the fascia. Their video stays live when we
    // leave the dashboard intact and restore only the pendant's footprint.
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
      this.fascia(scene,look);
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
    // Stitched dash, recessed full-width vent and continuous interior trim.
    c.fillStyle=ink;c.fillRect(0,base,w,h-base);
    const bend=w*.44-look*w*.23;
    path(c,'#34383c',0,base,bend,base-h*.036,w,base,w,base+h*.074,bend,base+h*.046,0,base+h*.074);
    path(c,chrome,0,base+h*.074,bend,base+h*.046,w,base+h*.074,w,base+h*.078,bend,base+h*.05,0,base+h*.078);
    path(c,custom.trim,0,base+h*.114,bend,base+h*.093,w,base+h*.114,w,base+h*.206,bend,base+h*.164,0,base+h*.206);
    path(c,'#11182055',0,base+h*.18,bend,base+h*.155,w,base+h*.18,w,base+h*.21,bend,base+h*.179,0,base+h*.21);
    // Double stitching, horizontal vent blades and an inset satin trim.
    c.save();
    function trimLine(y,drop,col,width){
      c.beginPath();c.moveTo(0,base+h*y);c.lineTo(bend,base+h*(y-drop));c.lineTo(w,base+h*y);
      c.strokeStyle=col;c.lineWidth=width;c.stroke();
    }
    for(const y of [.085,.096,.107])trimLine(y,.025,'#343a40',1.26);
    const ambient=['','#68dbff','#c3a1ff','#ffb265','#72f5bf','#ff668e'][custom.light];
    trimLine(.116,.021,ambient||'#e2ddd599',ambient?3:1.8);
    trimLine(.192,.035,'#0d141ba8',1.5);
    c.setLineDash([3,3]);
    for(const y of [.052,.058])trimLine(y,.029,'#a6a9a886',.91);
    c.restore();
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
    for(const [kind,[x,y,a,b]] of frames){
      const side=kind==='left'||kind==='right',center=kind==='mirror';
      const r=side?b*(views.mount?.24:.37):center?Math.min(b*(views.legacy?.21:.36),16):4;
      if(side&&!views.fixed){
        const u=kind==='left'?x+a*.72:x+a*.28;
        path(c,ink,u-8,y+b*.7,u+9,y+b*.7,u+23,base+6,u-24,base+6);
      }
      if(side||center){
        rounded(c,x-7,y-7,a+14,b+14,r+6,side?edge:'#545860');
        rounded(c,x-5,y-5,a+10,b+10,r+4,ink);
        if(center)rounded(c,x+a*.5-2,y+b+1,4,2,1,'#70ceb2');
      }
      c.save();rounded(c,x,y,a,b,r,ink);c.clip();c.clearRect(x,y,a,b);c.restore();
      if(kind==='front'||kind==='back'||kind==='bird'){
        const text=kind==='bird'?'360°':kind==='front'?say('前视','Front'):say('后视','Rear');
        rounded(c,x+4,y+4,36,18,5,'#0d1119cf');
        c.fillStyle='#fff';c.font='500 12px sans-serif';c.textAlign='center';c.fillText(text,x+22,y+17);
      }
    }
  }
}
