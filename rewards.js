import {button,icon,el} from './controls.js';
import {cars,vehicle} from './vehicles.js';
import {PLAYABLE,STAGES,ROUTES} from './levels.js';
import {level,say} from './language.js';

// Ten columns of stills made by tests/postcards.mjs. CSS uses the same
// texture for every card. Only the result or daily list requests it.
function picture(node,index){
  const name='stops';
  const sheet=new URL(name+'.webp',document.baseURI).href;
  node.style.backgroundImage='url("'+sheet+'")';
  node.style.backgroundPosition=(index%10*100/9)+'% '+(Math.floor(index/10)*100/19)+'%';
}
export function locationCard(node,index){
  picture(node,index>=STAGES.length?ROUTES.length+index-STAGES.length:index);
}
export function carCard(node,id){
  picture(node,180+cars.indexOf(vehicle(id)));
}

export function resultCards(progress,swap,help){
  let car;
  const drive=button('carInfo','driveNew','','','secondary',()=>swap(car));
  const assist=button('extras','aid',say('重试并开启车距辅助','Retry with clearance aid'),
    icon('above')+say('带车距辅助重试','Retry with clearance aid'),'secondary',help);
  let previous='',failures=0;
  return function show(g,award,next){
    const passed=g.state==='won',key=(g.trial?'trial':'level')+g.index;
    failures=passed?0:key===previous?failures+1:1;
    previous=key;
    assist.hidden=failures<2;
    const stop=PLAYABLE[next];
    el('previewStop').hidden=!stop;
    if(stop){
      locationCard(el('stopArt'),next);
      el('stopKicker').textContent=(g.trial?say('下一站','Next stop'):say('下一关','Up next'))+'  /  '+(stop.yard?stop.mark:level(stop.number));
      el('stopName').textContent=stop.name;
    }
    const goal=passed&&!g.route.yard&&!g.trial?progress.upcoming():null;
    car=award?.models[0];
    el('carCard').hidden=!goal&&!car;
    if(car||goal){
      const id=car||goal.id;
      carCard(el('carArt'),id);
      drive.hidden=!car||!stop;
      el('progressLine').hidden=!!car;
      el('carName').textContent=vehicle(id).name;
      el('carKicker').textContent=car?say('新车已解锁','New car unlocked'):
        say('下一辆','Next car')+'  /  '+goal.count+' / '+goal.total;
      if(!car)el('carFill').style.width=goal.count/goal.total*100+'%';
      if(!drive.hidden){
        drive.textContent=say('开新车去下一关','Drive it next');
        drive.setAttribute('aria-label',drive.textContent+' · '+vehicle(id).name);
      }
    }
    el('extras').hidden=!stop&&!car&&!goal&&assist.hidden;
  };
}
