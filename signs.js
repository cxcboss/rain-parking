// A single glyph atlas for signs, number plates and decals. Each cell is 4:1.
export function atlas(route){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d'),bg='#192731',white='#fffdf5';
  const color='#'+route.place.accent.toString(16).padStart(6,'0');
  function tile(n,text,fill=bg,ink=white,size=84){
    const x=n%4*512,y=Math.floor(n/4)*128;
    c.fillStyle=fill;c.fillRect(x,y,512,128);c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+size+'px Arial, "PingFang SC", sans-serif';c.fillText(text,x+256,y+69,474);
  }
  for(let i=0;i<25;i++){
    const ev=i%3===0;
    tile(i,'沪'+['A','B','D','F'][i%4]+'·'+(ev?'D':'')+(i?18015+3197*i:52186),ev?'#69da93':'#1548b3',ev?'#09261d':white,101);
  }
  tile(25,'← 出口  EXIT',bg,'#fff6c7');tile(26,route.place.zone+'   '+route.mark,color);
  tile(27,'消 火 栓','#ce2c28');tile(28,'电梯厅  ↑',bg);
  tile(29,'限高 2.1 m','#f3be3d',bg);tile(30,'P  收费泊位','#205192');
  tile(31,'禁止跨线','#eaa421',bg);tile(32,'江南面馆','#932520');tile(33,'好邻便利','#21756c');
  tile(34,'鲜 果 坊','#465e27');tile(35,'沿 江 路','#21559c');tile(36,'社区药房','#197664');
  tile(37,'请勿占用通道','#934335');tile(38,'B1   商场入口   →',bg);
  tile(39,'限重 2000 kg','#fbcc46',bg);
  tile(40,'TAXI','#ffdb48',bg);tile(41,'P  南区停车场','#1d6450');
  tile(42,'夜 市  ·  入口','#99332b');tile(43,'慢   行','#eeab32',bg);
  tile(44,'07   SPORT',white,bg,104);
  tile(45,'CITY  CLUB','#21344b','#ffe79e');
  tile(46,'临时停车','#ffe1ac','#923314');
  return canvas;
}
export function sign(m,n,x,y,z,w,h,a=0){
  const u=(n%4)/4,v=Math.floor(n/4)/16;
  const dx=Math.cos(a)*w/2,dz=Math.sin(a)*w/2;
  m.quad([x-dx,y+h/2,z-dz],[x+dx,y+h/2,z+dz],[x+dx,y-h/2,z+dz],[x-dx,y-h/2,z-dz],
    0xffffff,11,[-Math.sin(a),0,Math.cos(a)],[u+.003,v+.002,u+.247,v+.0605]);
}
