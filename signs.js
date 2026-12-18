import {fleetPrint} from './livery.js';
import {say} from './language.js';
import {cars} from './vehicles.js';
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
function districtText(route){
  return route.city?(_,english)=>english:say;
}
export function atlas(route,plate,scale=1){
  const text=districtText(route);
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
    tile(i,text('沪','P')+['A','B','D','F'][i%4]+'·'+(ev?'D':'')+(i?18015+3197*i:52186),ev?'#69da93':'#1548b3',ev?'#09261d':white,101);
  }
  if(plate)c.drawImage(plateTexture(plate),0,0);
  tile(48,text('早点铺','Sunny Deli'),'#8e4427');tile(49,text('便民超市','Mini Mart'),'#266650');
  tile(50,text('修车洗车','Auto Wash'),'#19497d');tile(51,text('兰州拉面','Noodle Bar'),'#ac3216');
  tile(52,cars[0].name,'#152328','#dde9ed',74);
  tile(53,route.place.title,color,white,85);
  tile(54,route.place.line,'#1b2936','#ffdf9e',74);
  tile(55,text('就停五分钟','Back in 5'),'#fde4a1','#5f2418',91);
  tile(56,text('车里没钱','No Cash Inside'),'#fff2d0','#24272c',88);
  tile(57,[text('面包会有的','On a Roll'),text('专业搬家','We Move You'),text('一车的希望','Precious Cargo'),text('豆浆配送','Milk Run')][Number(route.number)%4],'#186064','#fffad3',77);
  tile(58,text('阿强烤串','Ray’s BBQ'),'#a72715','#ffecad');
  tile(59,text('时令鲜果','Fresh Fruit'),'#186354','#fff3a2');
  tile(63,'T R A I L','#111c22','#e5eae5');
  tile(60,text('非机动车停放处','Bike Parking'),color,'#ffefbd',68);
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
    c.fillText(cinema?text('车位','Now'):text('蓝湾','Blue Bay'),24,79,198);
    c.font='bold 54px "PingFang SC",sans-serif';c.fillText(cinema?text('消失术','Showing'):text('水族馆','Aquarium'),28,157,198);
    c.restore();
  }
  tile(47,text('慢行  礼让行人','Yield to Pedestrians'),bg,'#ffbf42');
  tile(25,text('← 出口  EXIT','← EXIT'),bg,'#fff6c7');tile(26,route.place.zone+'   '+route.mark,color);
  tile(27,text('消 火 栓','FIRE HOSE'),'#ce2c28');tile(28,text('电梯厅  ↑','Elevator ↑'),bg);
  tile(29,text('限高 2.1 m','Max 2.1 m'),'#f3be3d',bg);tile(30,text('P  收费泊位','P • Pay Here'),'#205192');
  tile(31,text('禁止跨线','Stay in Lines'),'#eaa421',bg);tile(32,text('江南面馆','Noodle House'),'#932520');tile(33,text('好邻便利','Quick Mart'),'#21756c');
  tile(34,text('鲜 果 坊','Orchard'),'#465e27');tile(35,text('沿 江 路','River Rd'),'#21559c');tile(36,text('社区药房','Pharmacy'),'#197664');
  tile(37,text('请勿占用通道','Keep Clear'),'#934335');tile(38,text('B1   商场入口   →','B1  Mall →'),bg);
  tile(39,text('限重 2000 kg','Max 2000 kg'),'#fbcc46',bg);
  tile(40,'TAXI','#ffdb48',bg);tile(41,text('P  南区停车场','P  South Lot'),'#1d6450');
  tile(42,text('夜 市  ·  入口','Night Market →'),'#99332b');tile(43,text('慢   行','SLOW'),'#eeab32',bg);
  tile(44,'07   SPORT',white,bg,104);
  tile(45,'CITY  CLUB','#21344b','#ffe79e');
  tile(46,text('临时停车','Back in 5'),'#ffe1ac','#923314');
  printDistrict(c,route,tile,color);
  fleetPrint(c,tile,route);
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
  const textOf=districtText(r);
  const tokens=[
    [textOf('先缴费 · 后出场','Pay Before Exit'),ink,pale],[textOf('停车缴费','Pay Station'),accent,pale],[textOf('空位  016  ↗','016 Open ↗'),ink,'#76ffab'],
    [textOf('充电车位','EV Charging'), '#16675d',pale],[textOf('检修中','Out of Order'),gold,ink],[textOf('高压危险','High Voltage'),gold,ink],
    [textOf('禁止堆物','Keep Clear'),red,pale],[textOf('24h 自助取件','24h Lockers'),'#f59c30',ink],[textOf('文明停车','Park in Bay'),blue,pale],
    [textOf('当心夹手','Pinch Point'),red,pale],[textOf('按层取车','Select Level'),ink,gold],[textOf('空车请入库','Drive In'),ink,'#8bff86'],
    [textOf('禁止烟火','No Smoking'),red,pale],[textOf('出口通道 →','Exit →'),'#185549',pale],[textOf('VIP  ·  会员','Members Only'),ink,gold],[textOf('B1  电梯厅','B1 Elevator'),accent,pale],
    [textOf('社区公告','Notices'),red,pale],[textOf('北门  ·  2号楼','North Gate • B2'),'#305650',pale],[textOf('今日特价','Today’s Deals'),red,pale],
    [textOf('老周快修','Joe’s Auto'),ink,gold],[textOf('设备间','Utility Room'),blue,pale],[textOf('江滨绿道','River Trail'),'#225131',pale],[textOf('便民服务','Help Desk'),blue,pale],
    [textOf('末班船 21:30','Last Ferry 9:30 PM'),ink,gold],[textOf('小满速运','Zip Express'),'#147477',pale],[textOf('现做煎饼','Hot Crepes'),red,pale],[textOf('冰粉凉虾','Ice Jelly'),'#116c66',pale],
    [textOf('生煎馄饨','Dumplings'),ink,pale],[textOf('糖炒栗子','Chestnuts'),'#8b4026',gold],[textOf('小碗烤肉','BBQ Bowls'),red,pale],[textOf('手打柠檬茶','Lemon Tea'),'#356831',pale],[textOf('老冰棍','Ice Pops'),blue,pale],
    [textOf('打包取餐 ↗','Pick-up ↗'),'#673408',gold],[textOf('夜间急诊','Emergency'),'#992322',pale],[textOf('无障碍电梯','Accessible Lift'),blue,pale],[textOf('潮汐剧场','Tide Theater'),'#113256','#7de6ff'],
    [textOf('1–6 厅  ↑','Screens 1–6 ↑'),ink,gold],[textOf('临时装卸区','Loading Only'),gold,ink],[textOf('严禁占道','Keep Clear'),red,pale],[textOf('车到请招手','Flag to Stop'),blue,pale],
    [textOf('沿江路  218','218 River Rd'),blue,pale],[textOf('候车区','Waiting Area'),blue,pale],[textOf('限停 3 分钟','3 Min Limit'),red,pale],[textOf('防洪通道','Flood Route'),blue,pale],
    [textOf('青山公园','Hill Park'),'#2a5940',pale],[textOf('门口请勿停车','No Parking'),red,pale],[textOf('小区慢行','Drive Slowly'),'#942117',pale],[textOf('梧桐路站','Maple St'),blue,pale],

  ];
  for(const [j,[title,bg,fg]] of tokens.entries())tile(64+j,title,bg,fg,75);
  const services={plaza:65,food:96,cinema:100,fresh:82,aquarium:99,flats:81,repair:83,
    cargo:101,pipes:84,lift:74,tower:97,depot:88,garden:85,quay:87,market:92,block:110,station:111,store:86,express:106};
  tile(124,label,accent,pale,78);
  const [text,bg,fg]=tokens[services[key]-64]||[r.place.line,accent,pale];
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
