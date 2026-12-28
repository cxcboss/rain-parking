import {say} from './language.js';
import {el,backButton} from './controls.js';
import {ROUTES,STAGES} from './levels.js';
import {YARDS} from './freight.js';

// Derived entirely from personal bests. Older careers qualify on first load.
const badges=[
  [say('初次入库','First park'),say('通过一个日常车位','Finish a campaign level'),1,'#27bcb1'],
  [say('侧方高手','Curb expert'),say('日常第 6 关拿到 90 分','Score 90 on level 6'),90,'#3499ea'],
  [say('十全十美','Perfect ten'),say('10 个车位拿到 100 分','Score 100+ in 10 spots'),10,'#ee9230'],
  [say('四车全能','All-rounder'),say('四种特种车各通过一关','Park all four special vehicles'),4,'#9473ec'],
  [say('港口老师傅','Dock master'),say('通过全部 20 关半挂挑战','Finish all 20 semi jobs'),20,'#ef6251'],
  [say('百关车王','Century club'),say('通过 100 个日常车位','Finish all 100 campaign levels'),100,'#db9a30']
];
export function personalBests(progress){
  const daily=ROUTES.map((_,i)=>progress.best(i));
  const jobs=YARDS.map((_,i)=>progress.best(STAGES.length+i));
  const sum=scores=>scores.reduce((acc,x)=>acc+x,0);
  const clear=daily.filter(Boolean).length;
  const perfect=daily.concat(jobs).filter(score=>score>=100).length;
  const groups=new Set(YARDS.filter((job,i)=>jobs[i]).map(job=>job.group)).size;
  const ports=YARDS.filter((job,i)=>jobs[i]&&job.spec.id==='tractor').length;
  return {daily:sum(daily),jobs:sum(jobs),perfect,
    values:[clear,daily[5],perfect,groups,ports,clear].map((v,i)=>Math.min(v,badges[i][2]))};
}
export function records(progress){
  const panel=el('records');
  backButton('recordHead','closeRecords',()=>panel.close());
  const label=say('个人战绩','Driver stats');
  el('driverStats').setAttribute('aria-label',label);
  el('recordTitle').textContent=label;
  el('driverStats').addEventListener('click',()=>{
    const {daily,jobs,perfect,values}=personalBests(progress);
    const summary=el('totals'),awards=el('badges');
    summary.replaceChildren();awards.replaceChildren();
    for(const [name,value] of [[say('总分','Total'),daily+jobs],[say('小车闯关','Campaign'),daily],[say('特殊关卡','Special'),jobs],['100+',perfect]]){
      const cell=document.createElement('div');
      cell.innerHTML='<b>'+value+'</b>'+name;
      summary.append(cell);
    }
    badges.forEach(([title,detail,max],i)=>{
      const row=document.createElement('li'),won=values[i]===max;
      row.innerHTML='<canvas width="128" height="128" aria-hidden="true"></canvas><div><b>'+title+'</b><small>'+detail+'</small></div><strong>'+values[i]+' / '+max+'</strong>';
      row.classList.toggle('won',won);
      emblem(row.firstChild.getContext('2d'),i,2,2,124,won);
      awards.append(row);
    });
    panel.showModal();
  });
  return panel;
}
function emblem(c,i,x,y,size,earned=true){
 c.save();c.translate(x,y);c.scale(size/100,size/100);
 const color=earned?badges[i][3]:'#5a6471',white=earned?'#fff9e8':'#bcc5d0',ink='#102132';
 const fill=(d,s)=>{c.fillStyle=s;c.fill(new Path2D(d))};
 const rim=(d,s,w)=>{c.strokeStyle=s;c.lineWidth=w;c.stroke(new Path2D(d))};
 const dot=(x,y,r,s)=>{c.fillStyle=s;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()};
 c.lineJoin=c.lineCap='round';
 const base='M50 1 L90 17 Q96 20 96 28 L92 70 Q91 77 83 81 L55 97 Q50 100 45 97 L17 81 Q9 77 8 70 L4 28 Q4 20 10 17 Z';
 const paint=c.createLinearGradient(0,2,0,99);
 for(const [stop,s] of [[0,white],[.38,color],[.66,color],[1,ink]])paint.addColorStop(stop,s);
 fill(base,paint);rim(base,ink,2);
 const face='M50 9 L89 25 L85 71 L50 91 L15 71 L11 25 Z';
 fill(face,ink);rim(face,white,1);
 fill('M12 26 L50 10 L87 26 L85 39 L14 61 Z','#ffffff13');
 fill('M36 75 L50 79 L64 75 L50 84 Z',color);
 if(i===0){
  fill('M32 28 Q32 23 37 23 H54 A17 17 0 0 1 54 57 H44 V70 H32 Z',white);
  fill('M44 34 H54 A6 6 0 0 1 54 46 H44 Z',ink);
  rim('M52 63 L60 70 L74 54',color,5);
 }else if(i===1){
  rim('M25 32 V25 H75 V32 M25 58 V65 H75 V58',color,4);
  fill('M26 45 L35 43 L44 34 H61 L68 43 L76 46 V55 H25 Z',white);
  fill('M42 43 L47 37 H57 L62 43 Z',ink);
  for(const x of [36,66]){dot(x,54,6,ink);dot(x,54,3.6,white)}
 }else if(i===2){
  fill('M50 17 L60 34 L80 37 L65 52 L68 72 L50 63 L31 72 L35 52 L20 37 L40 34 Z',color);
  rim('M39 41 L43 38 V54 M52 42 Q52 37 57 37 Q62 37 62 42 V50 Q62 55 57 55 Q52 55 52 50 Z',white,3.8);
 }else if(i===3){
  for(let k=0;k<4;k++){
   c.save();c.translate(50,46);c.rotate(k*Math.PI/2);
   fill('M-10 -25 L0 -30 L10 -25 V-12 L0 -6 L-10 -12 Z',k%2?white:color);
   rim('M0 -22 V-15 M-4 -19 L0 -23 L4 -19',ink,2.5);c.restore();
  }
 }else if(i===4){
  fill('M18 29 H55 V53 H18 Z',white);
  fill('M58 35 H69 L80 46 V56 H58 Z',color);
  fill('M62 39 H67 L74 47 H62 Z',ink);
  for(const x of [25,33,41,49])rim('M'+x+' 34 v13',color,2);
  rim('M21 55 H78',white,3);
  for(const x of [26,38,53,72]){dot(x,57,6.9,ink);dot(x,57,4.5,white);dot(x,57,2,ink)}
 }else{
  fill('M30 33 L19 23 L22 42 H78 L81 23 L66 33 L50 17 Z',color);
  rim('M25 52 L30 48 V68',white,4.4);
  for(const x of [46,67]){
   c.save();c.translate(x,48);rim('M-6 6 Q-6 0 0 0 Q6 0 6 6 V14 Q6 20 0 20 Q-6 20 -6 14 Z',white,4);c.restore();
  }
 }
 c.restore();
}
