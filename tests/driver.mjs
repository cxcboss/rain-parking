// The reference inputs were recorded in the GT. Only seed tests that
// replay them or rely on that particular model in the workshop.
export function veteran(){
  if(!localStorage.getItem('citypark.v2.career.v1')){
    localStorage.setItem('citypark.v2.career.v1',JSON.stringify({converted:true,scores:Object.fromEntries(Array.from({length:48},(_,i)=>[i,96]))}));
    localStorage.setItem('citypark.v2.vehicle','gt');
  }
}
