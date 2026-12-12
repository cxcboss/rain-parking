// [pedal, steering, hold in milliseconds], release the controls between moves.
// Positive steering turns the front wheels right. Use only real player inputs.
export const paths=[
  [[1,0,3580]],
  [[-1,0,3960]],
  [[-1,1,2680],[-1,0,1580]],
  [[1,1,1960],[1,0,2540]],
  [[-1,-1,3200],[-1,0,1750]],
  [[-1,1,2460],[0,0,700],[-1,-1,2460]],
  [[-1,1,2120],[-1,0,2230]],
  [[1,-1,1680],[0,0,700],[1,1,1680],[1,0,2400]],
  [[-1,1,2490],[0,0,700],[-1,-1,2490],[0,0,700],[1,0,660]],
  [[1,0,1380],[0,0,700],[-1,-1,3790],[-1,0,2020]],
  [[1,1,7580],[1,0,1820]],
  [[1,0,2400],[0,0,700],[1,-1,1550],[0,0,700],[1,1,1550],[1,0,2100]],
  [[-1,1,1820],[0,0,700],[-1,-1,1820],[-1,0,2030]],
  [[-1,1,2680],[-1,0,1580]],
  [[-1,-1,4750],[-1,0,1480]],
  [[1,1,7580],[1,0,1820]],
  [[-1,-1,2460],[0,0,700],[-1,1,2460],[0,0,700],[1,0,630]],
  [[1,0,1430],[0,0,700],[-1,1,3960],[-1,0,2000]],
  [[1,1,7580],[1,0,500],[0,0,900],[-1,0,6680]],
  [[1,1,1630],[0,0,700],[-1,-1,2980],[0,0,750],[1,1,960],[0,0,800],[-1,-1,1630],[-1,0,2130]]
];
export const needsHorn=i=>[1,3,17,19].includes(i);
export function sequence(index){
  const list=paths[index],moves=[];
  if(index===3)moves.push([0,0,4100]);
  if(index===1)moves.push([0,0,1800]);
  for(const [drive,steer,ms] of list){
    if(steer&&(!moves.length||!moves.at(-1)[0]))moves.push([0,steer,540]);
    if(index===11&&steer===-1)moves.push([0,steer,25,true]);
    if(!drive||ms<4000||![14,15].includes(index))moves.push([drive,steer,ms]);
    else {const first=index===15?5650:4000;moves.push([drive,steer,first],[drive,steer,ms-first,true])}
  }
  return [...moves,[0,0,1300]];
}
