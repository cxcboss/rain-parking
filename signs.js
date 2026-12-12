// A single glyph atlas for signs, number plates and decals. Each cell is 4:1.
export function plateTexture(value){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const c=canvas.getContext('2d'),ev=value.length===8;
  c.fillStyle=ev?'#78d59e':'#1754b4';c.fillRect(0,0,512,128);
  c.strokeStyle=c.fillStyle=ev?'#102a24':'#ffffff';c.lineWidth=4;c.strokeRect(8,8,496,112);
  c.font='bold 94px Arial, "PingFang SC", sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(value.length>2?value.slice(0,2)+'·'+value.slice(2):value,256,69,464);
  return canvas;
}
export function atlas(route,plate){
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
  if(plate)c.drawImage(plateTexture(plate),0,0);
  tile(48,'早点铺','#8e4427');tile(49,'便民超市','#266650');
  tile(50,'修车洗车','#19497d');tile(51,'兰州拉面','#ac3216');
  tile(52,'L  I  N  G   G  T','#152328','#dde9ed',74);
  tile(53,route.place.title,color,white,85);
  tile(54,route.place.line,'#1b2936','#ffdf9e',74);
  tile(55,'就停五分钟','#fde4a1','#5f2418',91);
  tile(56,'车里没钱','#fff2d0','#24272c',88);
  tile(57,['面包会有的','专业搬家','一车的希望','豆浆配送'][Number(route.number)%4],'#186064','#fffad3',77);
  tile(58,'阿强烤串','#a72715','#ffecad');
  tile(59,'时令鲜果','#186354','#fff3a2');
  tile(63,'T R A I L','#111c22','#e5eae5');
  tile(60,'非机动车停放处',color,'#ffefbd',68);
  // Printed wall murals share the plate atlas, including their illustrations.
  tile(61,'','#171524');tile(62,'','#00395d');
  for(const cell of [61,62]){
    const cinema=cell===61;
    c.save();c.translate((cell%4)*512,1920);
    c.beginPath();c.rect(0,0,512,128);c.clip();
    function ellipse(x,y,w,h,col){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
    }
    if(cinema){
      ellipse(395,69,131,49,'#e78832');
      for(let j=0;j<11;j++){
        c.fillStyle='#171524';c.fillRect(233,67+j*5,288,1+j*.26);
      }
      for(let i=0;i<33;i++){
        c.fillStyle=i%2?'#723248':'#512843';
        c.fillRect(i*17,126-(i*17)%32,18,41);
      }
      c.fillStyle='#ffc563';
    }else{
      for(let j=0;j<31;j++){
        const x=210+(j*137)%288,y=7+(j*59)%105;
        ellipse(x,y,13,2.7,'#38a5c0');
        c.fillStyle='#53cae1';c.beginPath();c.moveTo(x+8,y);c.lineTo(x+21,y-3);c.lineTo(x+21,y+3);c.fill();
      }
      ellipse(298,67,119,15,'#19688c');
      ellipse(251,72,61,7,'#74d9e5');
      c.fillStyle='#c3f9fe';
    }
    c.textAlign='left';c.font='bold 78px "PingFang SC",sans-serif';c.scale(1,.46);
    c.fillText(cinema?'车位':'蓝湾',24,79);
    c.font='bold 54px "PingFang SC",sans-serif';c.fillText(cinema?'消失术':'水族馆',28,157);
    c.restore();
  }
  tile(47,'此路不通',bg,'#ffbf42');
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
