// A single glyph atlas for signs, number plates and decals. Each cell is 4:1.
export function plateTexture(value,scale=1){
  const canvas=document.createElement('canvas');canvas.width=512*scale;canvas.height=128*scale;
  const c=canvas.getContext('2d'),ev=value.length===8;
  c.scale(scale,scale);
  c.fillStyle=ev?'#78d59e':'#1754b4';c.fillRect(0,0,512,128);
  c.strokeStyle=c.fillStyle=ev?'#102a24':'#ffffff';c.lineWidth=4;c.strokeRect(8,8,496,112);
  c.font='bold 94px Arial, "PingFang SC", sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(value.length>2?value.slice(0,2)+'·'+value.slice(2):value,256,69,464);
  return canvas;
}
export function atlas(route,plate,scale=1){
  const canvas=document.createElement('canvas');canvas.width=2048*scale;canvas.height=4096*scale;
  const c=canvas.getContext('2d'),bg='#192731',white='#fffdf5';
  c.scale(scale,scale);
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
  printDistrict(c,route,tile,color);
  return canvas;
}
export function sign(m,n,x,y,z,w,h,a=0){
  const u=(n%4)/4,v=Math.floor(n/4)/32;
  const dx=Math.cos(a)*w/2,dz=Math.sin(a)*w/2;
  m.quad([x-dx,y+h/2,z-dz],[x+dx,y+h/2,z+dz],[x+dx,y-h/2,z+dz],[x-dx,y-h/2,z-dz],
    0xffffff,11,[-Math.sin(a),0,Math.cos(a)],[u+.003,v+.001,u+.247,v+.03025]);
}

// The second sheet uses the same draw call as the plates. Print different
// material at each venue rather than repeating a single district billboard.
function printDistrict(c,r,tile,accent){
  const pale='#f7f4e8',ink='#142330',blue='#146386',red='#a62e21',gold='#ffca50';
  const {key,label,zone}=r.place;
  const tokens=[
    ['先缴费 · 后出场',ink,pale],['停车缴费',accent,pale],['空位  016  ↗',ink,'#76ffab'],
    ['充电车位', '#16675d',pale],['检修中',gold,ink],['高压危险',gold,ink],
    ['禁止堆物',red,pale],['24h 自助取件','#f59c30',ink],['文明停车',blue,pale],
    ['当心夹手',red,pale],['按层取车',ink,gold],['空车请入库',ink,'#8bff86'],
    ['禁止烟火',red,pale],['出口通道 →','#185549',pale],['VIP  ·  会员',ink,gold],['B1  电梯厅',accent,pale],
    ['社区公告',red,pale],['北门  ·  2号楼','#305650',pale],['今日特价',red,pale],
    ['老周快修',ink,gold],['设备间',blue,pale],['江滨绿道','#225131',pale],['便民服务',blue,pale],
    ['末班船 21:30',ink,gold],['小满速运','#147477',pale],['现做煎饼',red,pale],['冰粉凉虾','#116c66',pale],
    ['生煎馄饨',ink,pale],['糖炒栗子','#8b4026',gold],['小碗烤肉',red,pale],['手打柠檬茶','#356831',pale],['老冰棍',blue,pale],
    ['打包取餐 ↗','#673408',gold],['夜间急诊','#992322',pale],['无障碍电梯',blue,pale],['潮汐剧场','#113256','#7de6ff'],
    ['1–6 厅  ↑',ink,gold],['临时装卸区',gold,ink],['严禁占道',red,pale],['车到请招手',blue,pale],
    ['沿江路  218',blue,pale],['候车区',blue,pale],['限停 3 分钟',red,pale],['防洪通道',blue,pale],
    ['青山公园','#2a5940',pale],['门口请勿停车',red,pale],['小区慢行','#942117',pale],['梧桐路站',blue,pale],
    ['L I N G',ink,pale],['N U O',ink,pale],['F A L C O N',ink,pale],['Y U N',ink,pale],
    ['R S','#971e21',pale],['V O Y A G E',ink,pale],['L A N',ink,pale],['4 × 4',ink,gold],
    ['W I L D',ink,pale],['沪  ·  出租',blue,pale],['L U N A',ink,pale],['小 满 速 运',ink,pale]
  ];
  for(const [j,[title,bg,fg]] of tokens.entries())tile(64+j,title,bg,fg,j>=48?80:75);
  const services={plaza:65,food:96,cinema:100,fresh:82,aquarium:99,flats:81,repair:83,
    cargo:101,pipes:84,lift:74,tower:97,depot:88,garden:85,quay:87,market:92,block:110,station:111,store:86,express:106};
  tile(124,label,accent,pale,78);
  const [text,bg,fg]=tokens[services[key]-64];
  tile(125,text,bg,fg);
  tile(126,zone+'  /  '+r.number,accent,pale,92);
  tile(127,'',ink);
  // Illuminated call panel. The number is visible even in the cabin mirror.
  c.save();c.translate(1536,3968);
  c.fillStyle='#ff9952';c.font='bold 93px monospace';c.fillText('↑   B1',250,69);
  c.restore();
  const cell=(id,draw)=>{
    c.save();c.translate(id%4*512,Math.floor(id/4)*128);
    c.beginPath();c.rect(0,0,512,128);c.clip();draw();c.restore();
  };
  cell(80,()=>{
    c.fillStyle='#e9d2ac';c.fillRect(0,0,512,128);
    for(let k=0;k<7;k++){
      c.save();c.translate(8+k*72,10+k%3*4);c.rotate((k%4-2)*.031);
      c.fillStyle=[pale,'#f6e581','#d6ebfa'][k%3];c.fillRect(0,0,62,99);
      c.fillStyle=red;c.fillRect(6,8,51,5);
      c.fillStyle='#595853';for(let i=0;i<9;i++)c.fillRect(7,24+i*7,46-(i*k)%16,2);
      c.strokeStyle=red;c.lineWidth=1.5;c.beginPath();c.arc(42,78,11,0,Math.PI*2);c.stroke();c.restore();
    }
  });
  cell(104,()=>{
    c.fillStyle='#ede6d6';c.fillRect(0,0,512,128);
    for(let k=0;k<4;k++){
      c.fillStyle=['#0f90a1','#ab352e',blue,'#558339'][k];c.fillRect(14,12+k*28,478,5);
      for(let j=0;j<13;j++){
        c.fillStyle='#164356';c.beginPath();c.arc(21+j*38,16+k*28,6,0,Math.PI*2);c.fill();
        c.fillStyle='#fff';c.beginPath();c.arc(21+j*38,16+k*28,4,0,Math.PI*2);c.fill();
        c.fillStyle='#725d4b';c.fillRect(13+j*38,25+k*28,21,4);
      }
    }
  });
}
