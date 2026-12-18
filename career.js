import {say} from './language.js';
import {ROUTES,STAGES,PLAYABLE} from './levels.js';
import {groupSize} from './freight.js';
import {vehicle} from './vehicles.js';
import {PASS_SCORE} from './lot.js';

// Ownership is earned only in the new career. Legacy scores, including
// those earned on replaced layouts, stay available as personal records.
export const rules={
  sedan:[0],mini:[2],taxi:[4,'curb',2],van:[6],pocket:[7],dolphin:[9],rally:[12,'front',3],
  wagon:[16,'turn',3],modely:[20],suv:[25],cross:[28],trail:[30,'turn',6],pickup:[36,'curb',8],
  mpv:[42],gt:[48,'gold',15],pseven:[55,'gold',22],sport:[60,'gold',27],coupe:[65,'gold',32]
};
const labels={curb:say('侧方','Street'),turn:say('调头','U-turn'),front:say('车头','Front'),gold:say('金牌','Gold')};
export const products={
  finish:[[3,899],[4,1299]],
  charm:[[5,19],[6,39],[7,59]],
  wrap:[[1,69],[2,119],[3,159]],
  light:[[6,199],[7,299]],
  inlay:[[1,239],[2,399],[3,499],[4,699]]
};
export const valueFor=points=>points>=60?10+Math.floor((Math.min(100,points)-60)/2):0;
function dayIndex(date){
  return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
}
const pools=[r=>r.pullIn,r=>r.street,r=>r.uturn].map(test=>ROUTES.flatMap((r,i)=>test(r)?[i]:[]));
export function challenges(date=new Date()){
  const day=dayIndex(date);
  return pools.map((pool,i)=>pool[(day+i*3)%pool.length]);
}
export function career(read,save,now=()=>new Date()){
  let data,records,cleared;
  // Both pre-career save modes count for level access. Keep isolated
  // personal bests, but never let one bypass a gap in the campaign.
  const bestKey=(i,mode='classic')=>mode+(i<60?'.best.':'.daily.best.')+i;
  const bestScore=i=>Math.max(records[i]||0,data.scores[i]||0);
  function advance(){
    while(cleared<ROUTES.length&&bestScore(cleared)>=PASS_SCORE)cleared++;
  }
  function reload(){
    let v;
    try{v=JSON.parse(read('career.v1','{}'))}catch{}
    // Before the extension, depot scores followed 80 daily and 15 race slots.
    if(v&&typeof v==='object'&&!v.dailyCount){
      for(const key of ['scores','paid'])v[key]=Object.fromEntries(
        Object.entries(v[key]||{}).map(([i,n])=>[+i>=95?+i+20:i,n]));
    }
    const scores={};
    for(const [i,n] of Object.entries(v?.scores||{})){
      if(Number.isInteger(n)&&n>=PASS_SCORE&&n<=(PLAYABLE[i]?.yard?100:103)&&PLAYABLE[i]&&!PLAYABLE[i].race)scores[i]=n;
    }
    data={dailyCount:ROUTES.length,converted:v?.converted===true,lessons:(v?.lessons|0)&3,scores,paid:v?.paid&&typeof v.paid==='object'?v.paid:{},owned:Array.isArray(v?.owned)?v.owned:[],coins:Number.isSafeInteger(v?.coins)?Math.max(0,v.coins):0,
      day:v?.day,bonuses:Array.isArray(v?.bonuses)?v.bonuses:[]};
    const readBest=key=>{
      const n=Number(read(key,'0'));
      return Number.isInteger(n)&&n>=PASS_SCORE&&n<=103?n:0;
    };
    records=ROUTES.map((r,i)=>Math.max(readBest(bestKey(i)),readBest(bestKey(i,'real'))));
    cleared=0;advance();
  }
  reload();
  const persist=()=>save('career.v1',JSON.stringify(data));
  // Reimburse one best per daily stop, without reissuing cars or letting
  // a replay earn the same money twice. Commit marker and balance together.
  function convert(played=false){
    if(data.converted)return;
    let coins=0,count=0;
    for(const [i,score] of records.entries()){
      if(!ROUTES[i]||!Number.isFinite(score)||score<60)continue;
      const prior=data.paid[i]||0,amount=valueFor(score);
      coins+=Math.max(0,amount-prior);data.paid[i]=Math.max(prior,amount);count++;
    }
    data.coins+=coins;data.converted=true;persist();
    if(count||played)return {coins,count};
  }
  function counts(){
    const n={clear:0,gold:0,front:0,turn:0,curb:0};
    for(const [i,score] of Object.entries(data.scores)){
      const r=ROUTES[i];if(!r)continue;
      n.clear++;
      if(score>=90)n.gold++;
      if(r.dir===1)n.front++;
      if(r.uturn)n.turn++;
      if(r.street)n.curb++;
    }
    return n;
  }
  function lock(id,n=counts()){
    if(!Object.hasOwn(rules,id))return say('未开放','Locked');
    const [target,kind,alt]=rules[id];
    if(n.clear>=target||n[kind]>=alt)return '';
    const base=say('通关 ','Clear ')+n.clear+'/'+target;
    return base+(kind?say(' 或 ',' or ')+labels[kind]+' '+n[kind]+'/'+alt:'');
  }
  function freightLock(i){
    if(!PLAYABLE[i]?.yard)return say('未开放','Locked');
    const slot=i-STAGES.length;
    const first=i-slot%groupSize;
    for(let k=first;k<i;k++)if(!data.scores[k])
      return say('先过 '+PLAYABLE[k].mark,'Clear '+PLAYABLE[k].mark);
    return '';
  }
  function canPlay(i){
    return Number.isInteger(i)&&i>=0&&(i<ROUTES.length?i<=cleared:!freightLock(i));
  }
  function resume(i){
    // Resume the extension for a player saved at the old finale.
    if(i===79&&cleared===80)return cleared;
    return ROUTES[i]&&canPlay(i)?i:Math.min(cleared,ROUTES.length-1);
  }
  function price(k,v){
    if(data.owned.includes(k+v))return 0;
    return products[k]?.find(([i])=>i===v)?.[1]||0;
  }
  const cost=config=>Object.keys(products).reduce((sum,k)=>sum+price(k,config[k]),0);
  function purchase(config){
    const bill=cost(config);
    if(config.charm===8&&data.lessons!==3||lock(config.model)||bill>data.coins)return false;
    if(bill){
      for(const key of Object.keys(products))if(price(key,config[key]))data.owned.push(key+config[key]);
      data.coins-=bill;persist();
    }
    return true;
  }
  function daily(){
    const date=now(),day=dayIndex(date);
    return {day,indices:challenges(date),done:day===data.day?data.bonuses:[]};
  }
  function record(i,score,extra=0,clean=false){
    if(!canPlay(i)||!Number.isInteger(score)||!Number.isInteger(extra)||extra<0||extra>3||
      score-extra>100||score-extra<PASS_SCORE||(PLAYABLE[i].yard&&extra))return null;
    const old=data.scores[i]||0,prior=counts(),{day,indices,done}=daily();
    const bonus=score>=85&&indices.includes(i)&&!done.includes(i)?5:0;
    const payment=valueFor(score-extra)+extra;
    const paid=Number(data.paid[i])||0;
    const earned=Math.max(0,payment-paid)+bonus;
    data.paid[i]=Math.max(payment,paid);
    if(bonus){data.day=day;data.bonuses=[...done,i]}
    const before=data.lessons;
    if(clean&&i<2)data.lessons|=1<<i;
    const best=bestScore(i);
    data.coins+=earned;data.scores[i]=Math.max(old,score);advance();persist();
    if(ROUTES[i]&&score>best){
      records[i]=score;save(bestKey(i),score);
    }
    const after=counts();
    const unlocked=Object.keys(rules).filter(id=>lock(id,prior)&&!lock(id,after)).map(id=>vehicle(id).name);
    if(!old&&PLAYABLE[i].yard&&(i-STAGES.length)%groupSize!==groupSize-1)unlocked.push(PLAYABLE[i+1].name);
    return {first:!old,key:before!==3&&data.lessons===3,earned,bonus,unlocked,gold:old<90&&score>=90&&!!ROUTES[i]};
  }
  function next(){
    const n=counts(),id=Object.keys(rules).find(id=>lock(id,n));
    return id?say('再过 '+(rules[id][0]-n.clear)+' 关得 ','In '+(rules[id][0]-n.clear)+' clears · ')+vehicle(id).name:'';
  }
  return {reload,convert,counts,next,lock,freightLock,canPlay,resume,bestScore,price,cost,purchase,daily,record,
    get key(){return data.lessons===3},best:i=>data.scores[i]||0,get coins(){return data.coins},
    get model(){const id=read('vehicle','sedan');return lock(id)?'sedan':id}};
}
