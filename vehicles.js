import {say} from './language.js';
// All dimensions in mm, ordered length, width, height, wheelbase, front track, rear track.
// One scene scale across the fleet, calibrated to the original 2.64-unit GT
// wheelbase. Controls, integrator and authored paths stay in scene units.
export const METRES=3/2.64;
export const centimetres=d=>Math.ceil(d*METRES*100-1e-8);
function car(id,name,style,paint,rim,dimensions,eye,lock,accel,forward,reverse,braking,
             drive,idle,horn,chord,radar,pulse){
  const mm=dimensions.slice(0,4);
  const [length,width,height,base,frontWidth,rearWidth]=dimensions.map(v=>v/(1000*METRES));
  const sx=width/1.886,sz=length/4.402,track=frontWidth/2,rearTrack=rearWidth/2;
  // Keep the authored axle split where overhangs aren't published.
  const overhang={modely:896,wagon:938,pickup:950}[id];
  const front=overhang?length/2-overhang/(1000*METRES):base*(1.348/2.64),arm=base-front;
  const wheelScale=Math.min(1.04,sz*1.04,Math.max(.70,height/1.43));
  // Trim the visual tyre section to the rounded shoulders of the mesh.
  const tyreWidth=Math.min(wheelScale,(width*.977-Math.max(frontWidth,rearWidth))/.228);
  // Ackermann, front axle only. Radius is measured at the outer front
  // wheel centre, including its track offset from the bicycle trajectory.
  const maxSteer=lock*Math.PI/180,rearRadius=base/Math.tan(maxSteer);
  const radius=METRES*Math.hypot(base,rearRadius+track);
  return Object.freeze({id,name,style,paint,rim,mm:Object.freeze(mm),width,length,height,
    eye:Math.min(eye,height-.115),half:width/2,halfL:length/2,
    track,rearTrack,arm,base,front,sx,sz,maxSteer,wheelScale,tyreWidth,
    radius,accel,forward,reverse,braking,
    audioAccel:2.26*(accel/1.55),
    drive,idle,horn,chord,radar,pulse});
}
export const cars=[
  car('gt',say('大米 SU7','Ling GT'),say('电动跑车','Electric GT'),0x13969a,0,[4997,1963,1460,3000,1693,1682],1.184,32,1.55,1.86,1.50,1,'ev',86,1,1.24,794,0),
  car('mini',say('五铃 MINI 五代','Pip Five'),say('微型电车','City EV'),0xf19a67,3,[3268,1520,1575,2190,1282,1290],1.29,34,1.68,1.73,1.34,.96,'ev',136,1.36,0,1150,1),
  car('coupe',say('宝时捷 911','Falcon RS'),say('双门跑车','Sports coupe'),0xb9182e,1,[4542,1852,1302,2450,1597,1551],1.11,30,2.04,2.34,1.72,1.19,'flat6',45,1.11,1.49,936,2),
  car('sedan',say('丰田螺 卡罗拉','Clover S'),say('家用轿车','Family sedan'),0x8da4ba,0,[4710,1780,1435,2750,1531,1535],1.24,32.5,1.39,1.80,1.44,1.02,'four',28,.97,1.19,842,0),
  car('rally',say('大粽 GTI','Pepper GT'),say('拉力掀背','Hot hatch'),0x2661bc,2,[4289,1788,1468,2631,1534,1511],1.25,31.5,1.87,2.13,1.59,1.13,'turbo',34,1.16,1.32,1018,1),
  car('wagon',say('奥利 A6 Avant','Alto Tour'),say('旅行车','Wagon'),0x255845,0,[4999,1875,1472,2923,1626,1610],1.23,31.5,1.51,1.96,1.47,1.04,'five',36,.93,1.26,727,2),
  car('suv',say('理箱 新 L6','Summit 6'),say('增程 SUV','Hybrid SUV'),0xdecab0,1,[4935,1960,1735,2920,1696,1704],1.42,32,1.43,1.91,1.41,1.06,'ev',101,.90,1.33,892,1),
  car('trail',say('路猫 卫士 90','Lynx 90'),say('硬派越野','Off-roader'),0xa99a67,1,[4583,2008,1974,2587,1704,1700],1.52,30.5,1.25,1.69,1.29,.94,'v8',49,.79,1.22,683,2),
  car('pickup',say('福气 F150','Bison XL'),say('单排皮卡','Pickup'),0xce5924,1,[5319,2029,1915,3119,1725,1735],1.45,31,1.18,1.78,1.31,.91,'diesel',24,.74,1.39,629,0),
  car('taxi',say('大众脸 朗逸 Pro','Metro Cab'),say('巡游出租','Taxi'),0xf7b227,0,[4720,1806,1482,2688,1540,1513],1.25,33,1.47,1.84,1.43,.99,'four',32,1.22,1.12,1106,2),
  car('mpv',say('腾座 D9','Regent 9'),say('纯电商务','Electric MPV'),0x493f58,0,[5250,1960,1900,3110,1675,1675],1.48,32,1.31,1.76,1.36,.97,'ev',71,.88,1.19,765,1),
  car('van',say('五菱角 荣光 S','Parcel S'),say('微型货运','Cargo van'),0xe8e8da,3,[4135,1625,1870,2700,1386,1408],1.62,34,1.12,1.62,1.24,.89,'diesel',27,.84,0,584,2),
  car('modely',say('特能拉 Model Y','Orbit Y'),say('电动轿跑 SUV','Coupe SUV'),0x637589,3,[4797,1920,1624,2890,1636,1636],1.39,32,1.78,2.04,1.53,1.06,'ev',113,1.07,1.31,889,1),
  car('pseven',say('大鹏 全新 P7','Swift 7'),say('电动溜背轿跑','EV fastback'),0xbaa9d3,2,[5017,1970,1427,3008,1682,1682],1.16,32,1.83,2.21,1.58,1.09,'ev',128,1.14,1.38,963,2),
  car('dolphin',say('比亚蒂 海豚','Fin EV'),say('电动两厢车','EV hatchback'),0x64c9b9,1,[4280,1770,1570,2700,1530,1530],1.31,33.5,1.62,1.85,1.46,.98,'ev',152,1.29,1.45,1118,0),
  car('pocket',say('小橙 豆丁','Peel E'),say('复古电车','Retro EV'),0xf4d187,3,[3640,1640,1580,2380,1420,1424],1.30,35,1.58,1.71,1.33,.95,'ev',144,1.34,1.16,1194,1),
  car('cross',say('山雀 X3','Finch X3'),say('跨界休旅','Crossover'),0x94aca1,1,[4460,1840,1630,2660,1580,1588],1.36,32,1.49,1.92,1.49,1.05,'turbo',31,1.03,1.44,815,2),
  car('sport',say('长风 S','Zephyr S'),say('长车头双门','Grand tourer'),0x702e39,2,[4760,1940,1340,2800,1660,1640],1.13,31,1.97,2.26,1.67,1.15,'v8',42,.82,1.32,749,1)
];
export const vehicles=Object.freeze(Object.fromEntries(cars.map(v=>[v.id,v])));
export const vehicle=id=>Object.hasOwn(vehicles,id)?vehicles[id]:vehicles.gt;
