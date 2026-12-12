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
  [[1,0,1380],[0,0,700],[-1,-1,3790],[-1,0,2020]]
];
export function sequence(index){
  const list=paths[index],moves=[];
  for(const [drive,steer,ms] of list){
    if(steer&&(!moves.length||!moves.at(-1)[0]))moves.push([0,steer,540]);
    moves.push([drive,steer,ms]);
  }
  return [...moves,[0,0,1300]];
}
