import {Scene, maps} from '../../draw.js'
import {Drive, rnd} from '../../lot.js'

const get = id => document.getElementById(id)
const canvas = document.querySelector('canvas')
const pedal = get('pedal'), tip = get('tip'), result = get('result')
const audio = Object.fromEntries(['horn','finish','crash'].map(id=>[id,new Audio(id+'.mp3')]))
const sound = name => {audio[name].volume=.38;audio[name].play().catch(()=>{})}
let game, scene, level, started, held, last, elapsed, running, first
function release(){
  held=false
  pedal.classList.remove('down')
}
function reset(index){
  level=index
  release()
  started=false
  result.hidden=true
  first=index?first:0
  elapsed=0
  last=performance.now()
  game=new Drive(level,rnd(602),'sedan')
  running=true
  get('level').textContent=index?'02 / 02　倒车入库':'01 / 02　直行入库'
  pedal.textContent=index?'按住 R 倒车':'按住 D 前进'
  pedal.disabled=false
  hint(index?'按住鸣笛，等行人走开后自动倒车':'按住前进，绿灯亮时松手')
}
function hint(message,stop=false){
  if(tip.textContent!==message)tip.textContent=message
  tip.classList.toggle('stop',stop)
}
function press(){
  if(!running||held)return
  if(!started&&level){game.honk();sound('horn')}
  started=held=true
  pedal.classList.add('down')
}
function finish(){
  running=false
  release()
  const pass=game.state==='won'
  sound(pass?'finish':'crash')
  if(!level&&pass)first=game.points
  document.querySelector('h1').textContent=pass?game.points+' 分！': '多滑了一点'
  document.querySelector('p').textContent=pass?(level?
    '两关合计 '+(first+game.points)+' 分。来《倒车入库一把过》试试侧方停车和港口半挂车吧！':
    '下一关换倒挡。按住 R，先让行人走开。'):'车会滑一小段，下一把绿灯刚亮就松手。'
  get('again').textContent=pass?(level?'再挑战一次':'试试倒车'):'再试一次'
  result.hidden=false
  get('again').onclick=()=>reset(pass?1-level:level)
}
function frame(now){
  const dt=Math.max(0,Math.min(.08,(now-last)/1000))
  last=now
  if(running&&!document.hidden){
    if(started){
      elapsed+=dt
      const wait=level&&elapsed<1.65
      for(let t=dt;t>0;t-=1/60)game.update(Math.min(t,1/60),{drive:held&&!wait?(level?-1:1):0,steer:0})
      const gap=game.route.bay.z-game.car.z
      if(wait)hint('嘀嘀！先让行人走开')
      else if(held&&gap<(level ? .69 : .87))hint('现在松手！',true)
      else if(held)hint('继续按住，等绿灯')
      else hint(gap>.85?'还差一点，再按一下':'松手，等车停稳')
      if(game.state!=='driving')finish()
    }
    scene.draw(game,dt,elapsed)
  }
  requestAnimationFrame(frame)
}
async function init(){
  scene=new Scene(canvas,await maps('sedan'))
  scene.tune({model:'sedan',paint:0xffb421,kit:0,rim:0,sticker:0,wheel:'#171d24',trim:'#704432',light:1,charm:0,plate:'泊A00180',finish:0})
  const c=scene.cam
  c.frame=(g,w,h)=>{
    c.w=w;c.h=h
    const pitch=1.23,d=14,s=Math.sin(pitch),l=Math.cos(pitch)
    c.eye=[0,.4+d*s,-.95-d*l]
    c.right=[-1,0,0];c.up=[0,l,s];c.front=[0,-s,l]
    c.v=.55;c.u=c.v*w/h;c.offset=0;c.projection()
  }
  const resize=()=>scene.size(canvas.clientWidth,canvas.clientHeight)
  new ResizeObserver(resize).observe(canvas)
  resize()
  get('reset').onclick=()=>reset(level)
  pedal.onpointerdown=e=>{e.preventDefault();pedal.setPointerCapture(e.pointerId);press()}
  pedal.onpointerup=pedal.onlostpointercapture=pedal.onpointercancel=release
  pedal.oncontextmenu=e=>e.preventDefault()
  window.onblur=document.onvisibilitychange=release
  window.onkeydown=e=>{
    if(result.hidden&&['Space',level?'KeyR':'KeyD'].includes(e.code)){e.preventDefault();if(!e.repeat)press()}
  }
  window.onkeyup=release
  reset(0)
  requestAnimationFrame(frame)
}
init().catch(()=>{hint('请在支持 WebGL 的设备上打开');get('reset').onclick=()=>location.reload()})
