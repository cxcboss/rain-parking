// Compact player editions. Geometry, cameras, audio and the rear-axle solver
// share a single immutable specification. Speeds are for parking, in m/s.
function car(id,name,style,paint,rim,width,length,eye,lock,accel,forward,reverse,creep,braking,
             drive,idle,horn,chord,radar,pulse){
  const sx=width/1.886,sz=length/4.402,base=2.64*sz,maxSteer=lock*Math.PI/180;
  return Object.freeze({id,name,style,paint,rim,width,length,eye,half:width/2,halfL:length/2,
    track:.791*sx,arm:1.292*sz,base,front:1.348*sz,sx,sz,maxSteer,
    radius:base/Math.tan(maxSteer),accel,forward,reverse,creep,braking,
    realAccel:2.26*(accel/1.55),realForward:forward*(3.14/1.86),realReverse:reverse*1.5,
    drive,idle,horn,chord,radar,pulse});
}
export const cars=[
  car('gt','大米 SU7','电动跑车',0x13969a,0,1.886,4.402,1.184,32,1.55,1.86,1.50,.52,1,'ev',86,1,1.24,794,0),
  car('mini','五铃 MINI','微型电车',0xf19a67,3,1.68,3.54,1.29,35,1.68,1.73,1.34,.42,.96,'ev',136,1.36,0,1150,1),
  car('coupe','宝时捷 911','双门跑车',0xb9182e,1,1.90,4.31,1.11,30,2.04,2.34,1.72,.63,1.19,'flat6',45,1.11,1.49,936,2),
  car('sedan','丰甜 卡罗拉','家用轿车',0x8da4ba,0,1.79,4.37,1.24,34,1.39,1.80,1.44,.50,1.02,'four',28,.97,1.19,842,0),
  car('rally','大从 GTI','拉力掀背',0x2661bc,2,1.78,3.98,1.25,33,1.87,2.13,1.59,.58,1.13,'turbo',34,1.16,1.32,1018,1),
  car('wagon','奥弟 A6','旅行车',0x255845,0,1.83,4.58,1.23,34,1.51,1.96,1.47,.54,1.04,'five',36,.93,1.26,727,2),
  car('suv','理享 L6','增程 SUV',0xdecab0,1,1.89,4.51,1.42,32,1.43,1.91,1.41,.51,1.06,'ev',101,.90,1.33,892,1),
  car('trail','陆虎 卫士','硬派越野',0xa99a67,1,1.92,4.54,1.52,29,1.25,1.69,1.29,.48,.94,'v8',49,.79,1.22,683,2),
  car('pickup','福得 F150','双排皮卡',0xce5924,1,1.91,4.74,1.45,31,1.18,1.78,1.31,.57,.91,'diesel',24,.74,1.39,629,0),
  car('taxi','大从 桑塔纳','巡游出租',0xf7b227,0,1.80,4.46,1.25,35,1.47,1.84,1.43,.56,.99,'four',32,1.22,1.12,1106,2),
  car('mpv','腾狮 D9','短轴商务',0x493f58,0,1.91,4.72,1.48,32,1.31,1.76,1.36,.46,.97,'ev',71,.88,1.19,765,1),
  car('van','五铃 荣光','短轴货运',0xe8e8da,3,1.86,4.63,1.62,31,1.12,1.62,1.24,.44,.89,'diesel',27,.84,0,584,2)
];
export const vehicles=Object.freeze(Object.fromEntries(cars.map(v=>[v.id,v])));
export const vehicle=id=>Object.hasOwn(vehicles,id)?vehicles[id]:vehicles.gt;
