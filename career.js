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
// Rotate a warm-up, street parking and a manoeuvring puzzle independently.
// Trial cars are loaners. A late-stage trial must never bridge a campaign gap.
const pools=[[3,4,8,15,23,31,35],[6,9,17,22,28,33,38],[11,16,24,29,32,45,63,82]];
const loans=[['rally','modely','dolphin','sport','sedan'],['mini','van','taxi','wagon','pocket','cross'],['pseven','coupe','suv','mpv']];
export function challenges(date=new Date()){
  const day=dayIndex(date);
  return pools.map((pool,i)=>pool[(day+i*3)%pool.length]-1);
}
const streakPrize=days=>Math.min(30,10+(days-1)*5);
export function career(read,save,now=()=>new Date(),carPrices={}){
  let data,records,cleared;
  // Both pre-career save modes count for level access. Keep isolated
  // personal bests, but never let one bypass a gap in the campaign.
  const bestKey=(i,mode='classic')=>mode+(i<60?'.best.':'.daily.best.')+i;
  const bestScore=i=>Math.max(records[i]||0,data.scores[i]||0);
  function advance(){
    // A verified assist opens the next route but never supplies a personal score.
    while(cleared<ROUTES.length&&(bestScore(cleared)>=PASS_SCORE||data.assists?.includes(cleared)))cleared++;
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
      day:v?.day,fullDay:v?.fullDay,streak:Math.max(0,v?.streak|0),
      stops:Array.isArray(v?.stops)?v.stops:[],bonuses:Array.isArray(v?.bonuses)?v.bonuses:[]};
    if(Array.isArray(v?.assists))data.assists=[...new Set(v.assists.filter(i=>Number.isInteger(i)&&i>=0&&PLAYABLE[i]&&!PLAYABLE[i].race))];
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
    if(n.clear>=target||n[kind]>=alt||data.owned.includes('car:'+id))return '';
    const base=say('通关 ','Clear ')+n.clear+'/'+target;
    return base+(kind?say(' 或 ',' or ')+labels[kind]+' '+n[kind]+'/'+alt:'');
  }
  function freightLock(i){
    if(!PLAYABLE[i]?.yard)return say('未开放','Locked');
    const slot=i-STAGES.length;
    const first=i-slot%groupSize;
    for(let k=first;k<i;k++)if(!data.scores[k]&&!data.assists?.includes(k))
      return say('先过 '+PLAYABLE[k].mark,say('','Clear ')+PLAYABLE[k].mark);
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
  // Platforms may offer an early unlock without removing the free career route.
  const carPrice=id=>lock(id)&&Object.hasOwn(carPrices,id)?carPrices[id]:0;
  const cost=config=>Object.keys(products).reduce((sum,k)=>sum+price(k,config[k]),carPrice(config.model));
  function purchase(config){
    const bill=cost(config);
    if(config.charm===8&&data.lessons!==3||lock(config.model)&&!carPrice(config.model)||bill>data.coins)return false;
    if(bill){
      if(carPrice(config.model))data.owned.push('car:'+config.model);
      for(const key of Object.keys(products))if(price(key,config[key]))data.owned.push(key+config[key]);
      data.coins-=bill;persist();
    }
    return true;
  }
  function daily(){
    const date=now(),day=dayIndex(date);
    const indices=challenges(date);
    const models=loans.map((row,i)=>row[(day+i)%row.length]);
    const done=day===data.day?indices.filter(i=>data.stops.includes(i)||data.bonuses.includes(i)):[];
    const streak=data.fullDay===day||data.fullDay===day-1?data.streak:0;
    return {day,indices,models,done,streak,prize:streakPrize(streak+(data.fullDay===day?0:1))};
  }
  function stamp(today,i,score){
    const {day,done,indices,streak,prize}=today;
    if(!indices.includes(i))return {bonus:0,prize:0};
    if(day!==data.day){data.day=day;data.bonuses=[];data.stops=[]}
    const bonus=score>=85&&!data.bonuses.includes(i)?5:0;
    if(bonus)data.bonuses.push(i);
    if(!done.includes(i))data.stops.push(i);
    const full=done.length===2&&!done.includes(i)&&data.fullDay!==day;
    if(full){data.streak=streak+1;data.fullDay=day}
    return {bonus,prize:full?prize:0};
  }
  function trial(i,score,started){
    const today=daily();
    if(started!==today.day||!today.indices.includes(i)||!Number.isInteger(score)||score<PASS_SCORE||score>103)return null;
    const {bonus,prize}=stamp(today,i,score),earned=bonus+prize;
    data.coins+=earned;persist();
    return {earned,bonus,prize,unlocked:[],models:[]};
  }
  function record(i,score,extra=0,clean=false){
    if(!canPlay(i)||!Number.isInteger(score)||!Number.isInteger(extra)||extra<0||extra>3||
      score-extra>100||score-extra<PASS_SCORE||(PLAYABLE[i].yard&&extra))return null;
    const old=data.scores[i]||0,prior=counts();
    const {bonus,prize}=score>=85?stamp(daily(),i,score):{bonus:0,prize:0};
    const payment=valueFor(score-extra)+extra;
    const paid=Number(data.paid[i])||0;
    const earned=Math.max(0,payment-paid)+bonus+prize;
    data.paid[i]=Math.max(payment,paid);
    const before=data.lessons;
    if(clean&&i<2)data.lessons|=1<<i;
    const best=bestScore(i);
    data.coins+=earned;data.scores[i]=Math.max(old,score);advance();persist();
    if(ROUTES[i]&&score>best){
      records[i]=score;save(bestKey(i),score);
    }
    const after=counts();
    const models=Object.keys(rules).filter(id=>lock(id,prior)&&!lock(id,after));
    const unlocked=models.map(id=>vehicle(id).name);
    if(!old&&PLAYABLE[i].yard&&(i-STAGES.length)%groupSize!==groupSize-1)unlocked.push(PLAYABLE[i+1].name);
    // A completed optional video can match only this result's new earnings.
    // Never alter the best score, unlocks or amount already paid for a level.
    let collected=false;
    function collectBonus(){
      if(collected||earned<=0)return false;
      collected=true;data.coins+=earned;persist();return true;
    }
    return {first:!old,key:before!==3&&data.lessons===3,earned,bonus,prize,models,unlocked,gold:old<90&&score>=90&&!!ROUTES[i],collectBonus};
  }
  function upcoming(){
    const n=counts(),id=Object.keys(rules).find(id=>lock(id,n));
    return id?{id,total:rules[id][0],count:n.clear}:null;
  }
  return {reload,convert,counts,assisted:i=>!!data.assists?.includes(i),upcoming,trial,lock,freightLock,canPlay,resume,bestScore,price,carPrice,cost,purchase,daily,record,
    get key(){return data.lessons===3},best:i=>data.scores[i]||0,get coins(){return data.coins},
    get model(){const id=read('vehicle','sedan');return lock(id)?'sedan':id}};
}
