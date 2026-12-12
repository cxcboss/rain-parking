// Starting at the gate, unwind the first turn through centre, then straighten.
const straight=[[1,0,7230],[0,0,1400]];
const shift=(s,a,last)=>[[1,s,a],[1,-s,a+150],[1,0,last],[0,0,1400]];
export const races=[
  straight,straight,shift(1,1450,4300),straight,shift(-1,1650,3970),
  shift(-1,1720,3850),shift(-1,1150,4820),shift(1,1410,4360),
  shift(1,1330,4500),shift(-1,1380,4420)
];
