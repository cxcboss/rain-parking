// One location per chapter beat. Replacement islands occupy real stall space.
// Each floor plan specifies the side of the approach and how far it reaches.
const venues={
  runway:  ['星港航站楼','T3  到达层','旅客接驳区',0x146087,'#376c8d','runway'],
  alpine:  ['松岭滑雪场','缆车下站','雪具租赁',0xd05031,'#6d8599','alpine'],
  wind:    ['海岬风电港','海上风场','检修车道',0x10878e,'#387687','wind'],
  tea:     ['南湾茶园','春茶工坊','新茶上市',0x648427,'#68734c','tea'],
  circuit: ['赤沙赛车场','维修通道','进站限速',0xcd332b,'#964637','circuit'],
  summit:  ['云顶天文台','观测平台','夜间观星',0x6756ab,'#565887','summit'],
  estate:  ['桂花里小区','北门  社区服务','礼让邻里',0x16706a,'#467472','bikes'],
  campus:  ['青禾学园','文体中心','放学慢行',0xbd6626,'#a47843','garden'],
  parcel:  ['云仓驿站','快递转运中心','装卸区慢行',0x2869a3,'#41668b','cargo'],
  hotel:   ['金桂饭店','宴会厅','喜宴  三楼',0x9b3133,'#873a37','lobby'],
  games:   ['城南球场','主场看台','决赛日',0x2965ac,'#416080','bus'],
  arcade:  ['骑楼老街','早茶铺','虾饺  烧卖',0x94592e,'#79604d','stall'],
  subway:  ['地铁换乘站','地铁 2 号线','换乘停车',0x1662a0,'#406687','lobby'],
  expo:    ['科创会展馆','新能源车展','试驾请预约',0x514391,'#50547b','cinema'],
  bath:    ['街坊浴场','北街澡堂','浴室入口',0x1d8897,'#447a85','pipes'],
  workshop:['红砖创意园','设计工坊','周末市集',0xb35439,'#945b4d','repair'],
  doctors: ['中心医院','急诊接送区','救护通道',0x147767,'#256964','lobby'],
  orchid:  ['花鸟市场','盆栽批发','当心仙人掌',0xa53c6d,'#784f70','garden'],
  bookstore:['山海书城','地下书店','借书还书',0x995925,'#956853','lobby'],
  museum:  ['市美术馆','常设展厅','展厅  1F',0x472f67,'#68567b','aquarium'],
  hotelLift:['云栖酒店','自动泊车区','取车请刷卡',0xa17033,'#865834','controls'],
  movies:  ['春熙剧院','音乐剧场','演出中',0x9d3624,'#895245','cinema'],
  port:    ['渡口渔市','海鲜交易区','鲜鱼到港',0x257090,'#406580','quay'],
  plaza:    ['云阶广场','购物中心','来都来了',0x007866,'#30716b','lobby'],
  food:     ['五楼食集','美食广场','等位 108 桌',0xca5126,'#995640','cart'],
  cinema:   ['星河影城','今晚首映','车位消失术',0x68569b,'#59537f','cinema'],
  fresh:    ['邻里生鲜','生鲜超市','购物车归还处',0x518334,'#537756','cart'],
  aquarium: ['蓝湾水族馆','海底隧道','水母慢半拍',0x247eac,'#346988','aquarium'],
  flats:    ['梧桐新村','3 栋 2 单元','严禁堆物',0x48736c,'#65685f','bikes'],
  repair:   ['老周汽修','钣金喷漆','补漆请排队',0xa64e34,'#735b47','repair'],
  cargo:    ['轻纺仓库','仓储区','小心轻放',0x9a712f,'#766351','cargo'],
  pipes:    ['老厂房','泵房重地','阀门常开',0x3c697d,'#526066','pipes'],
  lift:     ['立体车库','升降横移','车内禁止留人',0xeaaa25,'#767f81','controls'],
  tower:    ['医院车库','门诊楼','门诊电梯',0x0d8683,'#52716f','lobby'],
  depot:    ['物流园','装卸平台','今天不搬砖',0x355b78,'#546779','cargo'],
  garden:   ['滨湖公园','游客中心','草坪在睡觉',0x3f793d,'#537963','garden'],
  quay:     ['江畔码头','轮渡入口','末班船 21:30',0x176278,'#426475','quay'],
  market:   ['河西夜市','烟火夜市','烤串不烤驾照',0xb62b23,'#894733','stall'],
  block:    ['街坊里','生煎铺','趁热吃',0x1b7761,'#647172','bikes'],
  station:  ['公交站旁','梧桐路站','末班 23:00',0x216e96,'#526773','bus'],
  store:    ['便民商街','叁点便利','24 小时营业',0x007973,'#327770','shop'],
  express:  ['车站南广场','落客区','即停即走',0x216a8d,'#656974','bus']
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
