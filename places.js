import {say} from './language.js';
// One location per chapter beat. Replacement islands occupy real stall space.
// Each floor plan specifies the side of the approach and how far it reaches.
const venues={
  runway:  [say('星港航站楼','Skyport'),say('T3  到达层','T3 Arrivals'),say('旅客接驳区','Pick-up only'),0x146087,'#376c8d','runway'],
  alpine:  [say('松岭滑雪场','Pine Ridge'),say('缆车下站','Base Station'),say('雪具租赁','Ski Rentals'),0xd05031,'#6d8599','alpine'],
  wind:    [say('海岬风电港','Cape Harbor'),say('海上风场','Wind Farm'),say('检修车道','Service Lane'),0x10878e,'#387687','wind'],
  tea:     [say('南湾茶园','South Bay Tea'),say('春茶工坊','Tea House'),say('新茶上市','First Flush'),0x648427,'#68734c','tea'],
  circuit: [say('赤沙赛车场','Red Sands'),say('维修通道','Pit Lane'),say('进站限速','Speed Limit'),0xcd332b,'#964637','circuit'],
  summit:  [say('云顶天文台','Star Peak'),say('观测平台','Observatory'),say('夜间观星','Night Tours'),0x6756ab,'#565887','summit'],
  estate:  [say('桂花里小区','Laurel Court'),say('北门  社区服务','North Gate'),say('礼让邻里','Yield to Residents'),0x16706a,'#467472','bikes'],
  campus:  [say('青禾学园','Oakwood School'),say('文体中心','Gymnasium'),say('放学慢行','School Zone'),0xbd6626,'#a47843','garden'],
  parcel:  [say('云仓驿站','Cloud Depot'),say('快递转运中心','Parcel Hub'),say('装卸区慢行','Slow • Loading'),0x2869a3,'#41668b','cargo'],
  hotel:   [say('金桂饭店','Golden Laurel'),say('宴会厅','Ballroom'),say('喜宴  三楼','Wedding • L3'),0x9b3133,'#873a37','lobby'],
  games:   [say('城南球场','South Stadium'),say('主场看台','Home Stand'),say('决赛日','Finals Night'),0x2965ac,'#416080','bus'],
  arcade:  [say('骑楼老街','Old Town'),say('早茶铺','Tea House'),say('虾饺  烧卖','Dim Sum'),0x94592e,'#79604d','stall'],
  subway:  [say('地铁换乘站','Metro Station'),say('地铁 2 号线','Metro Line 2'),say('换乘停车','Park & Ride'),0x1662a0,'#406687','lobby'],
  expo:    [say('科创会展馆','Expo Center'),say('新能源车展','EV Expo'),say('试驾请预约','Book a Test Drive'),0x514391,'#50547b','cinema'],
  bath:    [say('街坊浴场','North Baths'),say('北街澡堂','Bathhouse'),say('浴室入口','Baths →'),0x1d8897,'#447a85','pipes'],
  workshop:[say('红砖创意园','Brickworks'),say('设计工坊','Art Studios'),say('周末市集','Weekend Market'),0xb35439,'#945b4d','repair'],
  doctors: [say('中心医院','City Hospital'),say('急诊接送区','ER Drop-off'),say('救护通道','Ambulances Only'),0x147767,'#256964','lobby'],
  orchid:  [say('花鸟市场','Flower Market'),say('盆栽批发','Plant Nursery'),say('当心仙人掌','Mind the Spikes'),0xa53c6d,'#784f70','garden'],
  bookstore:[say('山海书城','Summit Books'),say('地下书店','Book Cellar'),say('借书还书','Returns'),0x995925,'#956853','lobby'],
  museum:  [say('市美术馆','City Gallery'),say('常设展厅','Main Exhibit'),say('展厅  1F','Gallery • L1'),0x472f67,'#68567b','aquarium'],
  hotelLift:[say('云栖酒店','Cloud Hotel'),say('自动泊车区','Auto Park'),say('取车请刷卡','Tap to Collect'),0xa17033,'#865834','controls'],
  movies:  [say('春熙剧院','Spring Theater'),say('音乐剧场','Music Hall'),say('演出中','Show in Progress'),0x9d3624,'#895245','cinema'],
  port:    [say('渡口渔市','Fish Pier'),say('海鲜交易区','Fish Market'),say('鲜鱼到港','Fresh Catch'),0x257090,'#406580','quay'],
  plaza:    [say('云阶广场','Skyline Mall'),say('购物中心','Shopping Center'),say('来都来了','Treat Yourself'),0x007866,'#30716b','lobby'],
  food:     [say('五楼食集','Food Hall'),say('美食广场','Food Court'),say('等位 108 桌','108 Tables Ahead'),0xca5126,'#995640','cart'],
  cinema:   [say('星河影城','Galaxy Cinema'),say('今晚首映','Premiere'),say('车位消失术','Gone in One Spot'),0x68569b,'#59537f','cinema'],
  fresh:    [say('邻里生鲜','Fresh Mart'),say('生鲜超市','Groceries'),say('购物车归还处','Cart Return'),0x518334,'#537756','cart'],
  aquarium: [say('蓝湾水族馆','Blue Bay'),say('海底隧道','Ocean Tunnel'),say('水母慢半拍','Jellyfish Ahead'),0x247eac,'#346988','aquarium'],
  flats:    [say('梧桐新村','Maple Court'),say('3 栋 2 单元','Block 3 • Unit 2'),say('严禁堆物','Keep Clear'),0x48736c,'#65685f','bikes'],
  repair:   [say('老周汽修','Joe’s Garage'),say('钣金喷漆','Body Shop'),say('补漆请排队','Dents? Join the Line'),0xa64e34,'#735b47','repair'],
  cargo:    [say('轻纺仓库','Mill Warehouse'),say('仓储区','Storage'),say('小心轻放','Handle with Care'),0x9a712f,'#766351','cargo'],
  pipes:    [say('老厂房','Old Mill'),say('泵房重地','Pump Room'),say('阀门常开','Keep Valve Open'),0x3c697d,'#526066','pipes'],
  lift:     [say('立体车库','Park Stack'),say('升降横移','Car Lift'),say('车内禁止留人','Exit Vehicle'),0xeaaa25,'#767f81','controls'],
  tower:    [say('医院车库','Clinic Garage'),say('门诊楼','Outpatient'),say('门诊电梯','Clinic Elevator'),0x0d8683,'#52716f','lobby'],
  depot:    [say('物流园','Freight Park'),say('装卸平台','Loading Dock'),say('今天不搬砖','Off the Clock'),0x355b78,'#546779','cargo'],
  garden:   [say('滨湖公园','Lakeside Park'),say('游客中心','Visitor Center'),say('草坪在睡觉','Let the Grass Nap'),0x3f793d,'#537963','garden'],
  quay:     [say('江畔码头','River Pier'),say('轮渡入口','Ferry Terminal'),say('末班船 21:30','Last Ferry 9:30 PM'),0x176278,'#426475','quay'],
  market:   [say('河西夜市','Night Market'),say('烟火夜市','Street Eats'),say('烤串不烤驾照','Grill Meat, Not Tires'),0xb62b23,'#894733','stall'],
  block:    [say('街坊里','The Block'),say('生煎铺','Dumplings'),say('趁热吃','Best Served Hot'),0x1b7761,'#647172','bikes'],
  station:  [say('公交站旁','Bus Stop'),say('梧桐路站','Maple St'),say('末班 23:00','Last Bus 11 PM'),0x216e96,'#526773','bus'],
  store:    [say('便民商街','Market Street'),say('叁点便利','Corner Store'),say('24 小时营业','Open 24 Hours'),0x007973,'#327770','shop'],
  express:  [say('车站南广场','South Station'),say('落客区','Drop-off'),say('即停即走','No Waiting'),0x216a8d,'#656974','bus']
};
const chapters=[
  'plaza food garden quay cinema block repair pipes market lift',
  'depot cargo aquarium tower garden flats station fresh quay depot',
  'fresh quay workshop orchid cargo market flats arcade museum lift',
  'parcel expo store repair bath food hotelLift block movies flats',
  'port station depot subway cargo aquarium express campus fresh games',
  'hotelLift doctors bath bookstore flats tower arcade cinema workshop flats'
].join(' ').split(' ');
const palette=[0xd8d8d4,0x423b48,0x376384,0x9caeb1,0x7d1b2e,0xeae0d2,0x454b56,0x577168,0xb38460,0x95b9bb,0x9eac8e,0xc7becf];
export function arrange(i,route,parked,fixtures,site){
  const key=route.race?.venue||route.venue||chapters[i],n=i+1;
  const [label,title,line,accent,floor,prop]=venues[key];
  const place={...site,label,title,line,accent,floor,prop,key};
  for(const [j,car] of parked.entries()){
    if(car.type!=='taxi'&&(j>1||i%2))car.color=palette[(i*5+j*7+Math.floor(i/3))%palette.length];
    if(car.type==='taxi')car.color=[0xffcf50,0x56bdb9,0x398272][(n+j)%3];
    if(car.type==='van'&&car.wear>.45)car.wear=.98;
  }
  if(route.race)return place;
  if(route.site==='curb'){
    place.front=-(5.82+[.23,1.46,2.75][n%3]);
    return place;
  }
  const side=[1,-1,-1,1][n%4];
  // Horizontal dead-end rows must remain packed to preserve the turn.
  if(route.uturn){
    // Leave the turn-in and all three bays at the end intact. Stagger the
    // outside row in the turning aisle to make the available pockets readable.
    const inset=[.19,.81,.33,.56];
    for(const car of parked)if(car.z<0){
      const slot=Math.round((car.z+11.28)/2.94);
      const direction=Math.sign(car.x);
      const shift=inset[(slot+n+(direction<0?2:0))%4];
      car.x+=direction*shift;
      if(slot>0&&slot<3&&shift>.4)car.a+=direction*(slot===1?.103:-.086);
    }
    // Service bays against the blind end, out of the turning circle.
    const left=route.bay[0]>0;
    fixtures.push({kind:'island',feature:prop,x:left?-10.43:10.43,z:2.61,width:1.76,length:4.67,a:Math.PI});
    return place;
  }
  function island(row,x,feature,count=1){
    const rowCars=parked.filter(o=>row*o.z>0&&Math.abs(o.x)>2.94&&Math.abs(Math.sin(o.a))<.037&&
      (row>0?Math.abs(o.x)>5.1:o.z< -9.38)).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x));
    const a=rowCars[0];
    if(!a||Math.abs(a.x-x)>3.45)return;
    const b=count>1&&rowCars.find(o=>o!==a&&Math.abs(o.x-a.x)<3.36&&Math.abs(o.z-a.z)<.24);
    const center=b?(b.x+a.x)/2:a.x;
    const width=(b?Math.abs(b.x-a.x):0)+Math.min(a.width,b?b.width:2)-.16;
    const depth=Math.min(a.length,b?b.length:5.1)-.32;
    const length=depth*[1,.78,.91][(n+(row>0?1:0))%3];
    const z=a.z+row*(depth-length)*.5;
    fixtures.push({kind:'island',feature,x:center,z,width,length,a:row<0?0:Math.PI});
    for(const car of [a,b])if(car)parked.splice(parked.indexOf(car),1);
  }
  // On long approaches break up the opposite row with a hall or loading dock.
  const pair=!!route.venue||[2,3,5,7,12,14,15,21,23,25,27,29,30,32,37,39,40,41,44,48,49,51,53,54,58,59].includes(n);
  island(-1,side*(pair?4.81:3.26),prop,pair?2:1);
  if(route.venue||n%3!==1||n===1){
    const near=route.venue?prop:route.site==='mall'?'cart':route.site==='old'?(n%2?'cargo':'bikes'):route.site==='lift'?'controls':prop;
    island(1,-side*6.31,near,n%4===1?2:1);
  }
  if(n%4===3||n%5===0)island(-1,-side*6.4,route.site==='mall'?'lobby':prop,n%5===0?2:1);
  // Rotate the two outer stalls into a single parallel loading bay.
  // This opens a deep pocket next to the facing row on alternate sites.
  if([21,23,24,29,32,37,39,41,44,48,51,53,54,58].includes(n)){
    for(const dir of [-side,side]){
      const pair=parked.filter(o=>o.z< -9.48&&o.x*dir>5.9);
      if(pair.length!==2)continue;
      const [car,other]=pair.sort((a,b)=>a.length-b.length);
      parked.splice(parked.indexOf(other),1);
      Object.assign(car,{x:7.84*dir,z:-11.16,a:Math.PI/2*dir,parallel:true});
      break;
    }
  }
  return place;
}
