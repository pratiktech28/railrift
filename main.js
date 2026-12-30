import {pursue,startGap,maxGap} from './chase.js';
import {outfits,powers,cruise,ahead,long,low,high,gate,spacing,award,booster} from './upgrades.js';
import {laneWidth} from './world.js';
import {graphics,runWorker} from './graphics.js';
import {points} from './scoring.js';
import {soundtrack} from './soundtrack.js';
if(typeof document==='undefined')runWorker();else launch();
function launch(){

const $=id=>document.getElementById(id);
let raf=0,mode='menu',gfx,st,objects=[],sound,muted=false,best=0,wallet=0,scored=0,endTime=0;
try{best=Number(localStorage.getItem('rr.best'))||0;wallet=Number(localStorage.getItem('rr.coins'))||0;muted=localStorage.getItem('rr.sound')==='off'}catch{}
let owned=[0],wear=0,sharp=false;
try{
 const stored=JSON.parse(localStorage.getItem('rr.gear')||'{}');
 owned=[...new Set([0,...(stored.owned||[]).filter(i=>Number.isInteger(i)&&outfits[i])])];
 if(owned.includes(stored.wear))wear=stored.wear;
 sharp=stored.sharp===true;
}catch{}
const saved=()=>{try{localStorage.setItem('rr.gear',JSON.stringify({owned,wear,sharp}));localStorage.setItem('rr.best',best);localStorage.setItem('rr.coins',wallet);localStorage.setItem('rr.sound',muted?'off':'on')}catch{}};
function setMode(value){
 if(value!=='play'){music(false);cancelAnimationFrame(raf)}
 if(value==='menu')$('high').textContent=display.format(highScore);
 document.body.dataset.state=mode=value;$('overlay').hidden=mode==='menu'||mode==='play';document.activeElement?.blur()}
let musicState='idle';
const music=soundtrack(()=>sound,state=>{musicState=state;audioLabel()});
let neon=false,highScore=0;
try{
 neon=localStorage.getItem('rr.sky')==='neon';
 const value=Number(localStorage.getItem('rr.high'));
 if(Number.isSafeInteger(value)&&value>0)highScore=value
}catch{}
const display=new Intl.NumberFormat('en-IN');
function sky(){
 document.body.dataset.sky=neon?'neon':'sunset';
 $('day').setAttribute('aria-pressed',String(!neon));
 $('night').setAttribute('aria-pressed',String(neon));
}
sky();
for(const id of ['day','night'])$(id).onclick=()=>{
 neon=id==='night';sky();unlock();blip(neon?490:660,neon?910:390,.16);
 try{localStorage.setItem('rr.sky',neon?'neon':'sunset')}catch{}
};
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
 addEventListener('pointermove',e=>{
  if(mode==='menu')$('cover').style.transform='translate3d('+((.5-e.clientX/innerWidth)*18)+'px,'+((.5-e.clientY/innerHeight)*14)+'px,0) scale(1.025)'
 })
}
function icon(name){return '<svg aria-hidden="true"><use href="#'+name+'"/></svg>'}
function audioLabel(){
 const button=$('audio'),retry=musicState==='retry';
 button.dataset.music=muted?'muted':musicState;
 button.innerHTML=icon(muted||retry?'mute':'sound');
 button.ariaLabel=button.title=retry?'Retry music':muted?'Enable sound':'Mute sound';
}
audioLabel();
function unlock(){if(muted)return;try{sound??=new (window.AudioContext||window.webkitAudioContext)();if(sound.state!=='running')sound.resume().catch(()=>{})}catch{}}
function blip(from,to,duration,level=.045,type='sine',delay=0){
 if(muted||!sound)return;
 const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+duration);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);g.connect(sound.destination);o.start(t);o.stop(t+duration+.01)
}
$('audio').onclick=()=>{
 if(musicState!=='retry')muted=!muted;
 unlock();music(!muted&&(mode==='play'||requested));audioLabel();saved();blip(710,950,.18)
};
if(!document.fullscreenEnabled)$('expand').hidden=true;
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
document.addEventListener("fullscreenchange",()=>$('expand').innerHTML=icon(document.fullscreenElement?'small':'full'));
for(let n=0;n<23;n++){
 let el=document.createElement('b');el.style.cssText='bottom:'+Math.random()*32+'%;left:'+Math.random()*98+'%;animation-delay:-'+Math.random()*6+'s;animation-duration:'+(2+Math.random()*3)+'s';$('embers').append(el)
}
function home(){
 const trigger=mode==='gear'?'gear':mode==='help'?'how':mode==='menu'?null:'go';
 setMode('menu');$('record').textContent=best.toLocaleString('en-IN')+' m';$('money').textContent=wallet.toLocaleString('en-IN');
 $('notice').textContent='';$('flash').style.opacity=0;
 if(trigger)$(trigger).focus({preventScroll:true})
}
home();
function modal(kind,title,tag,html,button){
 setMode(kind);$('heading').textContent=title;$('tag').textContent=tag;$('info').innerHTML=html;
 $('again').innerHTML=(kind==='error'?'':icon("play"))+button;
 $('menu').hidden=['help','gear','error'].includes(kind);$('back').hidden=!['help','gear'].includes(kind);$('again').focus({preventScroll:true})
}
function help(){
 modal('help','How to play','PRATIK  /  RUNNER 28',
 'Follow the coins. Earn 1 point per metre and 10 per coin, including bonuses.'+
 '<div class="guide"><span><i>←</i><i>→</i> Switch lanes</span><span>Swipe sideways</span><span><i>↑</i> Jump</span><span>Swipe up</span><span><i>↓</i> Slide</span><span>Swipe down</span></div>'+
 'Purple gems pay 15 coins. Jump low barriers and pipes. Slide under shutters, red signs and lasers. Dodge crates and moving trains.<br><br><b>2×</b> doubles coins. <b>Magnet</b> pulls them in. <b>Shield</b> absorbs a hit. <b>Turbo</b> smashes through obstacles. A hit brings the officer close. Hit again within nine seconds and you’re caught.','PLAY')
}
function gear(){
 const color=v=>'#'+v.toString(16).padStart(6,'0');
 const tiles=outfits.map(({name,jacket,hood,price},i)=>{
  const bought=owned.includes(i);
  return '<button class="suit" data-index="'+i+'" style="--cloth:'+color(jacket)+';--trim:'+color(hood)+'" aria-pressed="'+(wear===i)+'" '+(!bought&&wallet<price?'disabled':'')+'>'+
  icon('shirt')+'<span>'+name+'</span><b>'+(wear===i?'Equipped':bought?'Equip':price+' coins')+'</b></button>'
 }).join('');
 modal('gear','Gear','PRATIK  /  '+wallet+' COINS',
 '<div class="gearList">'+tiles+'</div><button id="resolution">Graphics <strong>'+(sharp?'Sharp':'Auto')+'</strong> ⇄</button>','PLAY');
 for(let btn of document.querySelectorAll('.suit'))btn.onclick=()=>{
  const i=Number(btn.dataset.index);
  if(!owned.includes(i)){
   if(wallet<outfits[i].price)return;
   wallet-=outfits[i].price;owned.push(i)
  }
  wear=i;saved();gear();
  $('info').querySelector('[data-index="'+i+'"]').focus({preventScroll:true})
 };
 $('resolution').onclick=()=>{sharp=!sharp;saved();gear();$('resolution').focus({preventScroll:true})}
}
$('gear').onclick=gear;
function stats(){return '<div class="stats"><div><small>DISTANCE</small>'+Math.floor(st.metres)+' m</div><div><small>COINS</small>'+st.coins+'</div><div><small>BEST</small>'+Math.max(best,Math.floor(st.metres))+' m</div></div><div class="totalPoints">'+display.format(points(st.metres,st.coins))+' PTS</div><div class="earnings">'+st.checkpoints+' checkpoints · '+st.bonus+' bonus coins included</div>'}
function saveRun(){
 highScore=Math.max(highScore,points(st.metres,st.coins));
 try{localStorage.setItem('rr.high',highScore)}catch{}
 wallet+=st.coins-scored;scored=st.coins;best=Math.max(best,Math.floor(st.metres));saved()}
function pause(){if(mode!=='play'||st.crash)return;saveRun();modal('pause','Paused','SUNSET EXPRESS',stats(),'RESUME')}
function finish(){
 saveRun();endTime=performance.now();modal('end','Caught by police',st.metres>=st.prev+1?'NEW PERSONAL BEST':'RUN COMPLETE',stats(),'RETRY')
}
$('back').onclick=home;$('how').onclick=help;$('go').onclick=start;$('stop').onclick=pause;
$('menu').onclick=home;$('again').onclick=proceed;
function proceed(){
 if(mode==='pause'){setMode('play');unlock();music(!muted);last=performance.now();raf=requestAnimationFrame(loop)}
 else if(mode==='error')location.reload();
 else if(mode!=='end'||performance.now()-endTime>260)start()
}
let last=0,next=0,row=0,route=0,elapsed=0,frames=0,frameCost=0;
let ready=false,requested=false,failed=false,objectId=10;
function graphicsError(e){
 console.error(e);failed=true;
 if(requested||mode==='play')showError();
}
function showError(){
 modal('error','Graphics','WEBGL 2 REQUIRED','Enable graphics acceleration in your browser, then reload the game.','RELOAD')
}
function start(){
 if(mode==='play')return;
 unlock();
 if(failed){showError();return}
 if(!requested&&!document.hidden)music(!muted,true);
 if(!ready){
  requested=true;
  document.body.classList.add('preparing');
  return
 }
 if(document.hidden){requested=true;return}
 requested=false;document.body.classList.remove('preparing');
 blip(220,710,.25,.08,'triangle');
 objects=[];scored=0;
 st={policeGap:startGap,policeX:-.92,policePhase:1.6,wear,sharp,neon,double:0,shield:0,turbo:0,boost:0,checkpoints:0,bonus:0,hits:0,rewardUntil:0,metres:0,lane:0,x:0,lean:0,phase:0,jump:0,vy:0,slide:0,duck:0,speed:12.7,time:0,pressure:0,inv:0,magnet:0,coins:0,crash:0,prev:best,msg:'',until:0,buffer:0};
 next=37;row=0;route=0;elapsed=0;frames=0;frameCost=0;
 for(let p=7;p<31;p+=3)spawn(p===13?'double':'coin',0,p);
 populate();setMode('play');notice('RUN, PRATIK!',1.25);
 draw(0);last=performance.now();raf=requestAnimationFrame(loop)
}
function spawn(kind,lane,z,y=1.13){
 objects.push({kind,lane,z,y,id:objectId++,done:false})
}
function populate(){
 while(next<st.metres+127){
 const k=next,{block,to,a}=gate(row,route,k);
 route=to;
 for(const item of block)spawn(...item);
 for(let j=-4;j<=4;j++){
  const y=low(a)?1.04+1.8*Math.max(0,1-j*j*.093):high(a)&&Math.abs(j)<2?.57:1.13;
  spawn(row%4===1&&j===0?'gem':'coin',route,k+j*2.08,y)
 }
 const power=booster(row);
 if(power)spawn(power,route,k+11,1.19);
 next+=spacing(row,k);row++
 }
}
function milestone(){
 st.checkpoints++;
 const bonus=award(st.checkpoints,st.hits===0);
 st.reward=st.checkpoints*100+' m  ·  +'+bonus+' COINS';
 st.rewardUntil=st.time+1.55;st.bonus+=bonus;st.coins+=bonus;st.hits=0;
 gfx.burst(st.x,st.jump+1.65,-.1,15);
 blip(500,1440,.28,.055);
 saveRun()
}
function activate(kind){
 st[kind]=powers[kind].time;
 if(kind==='turbo'){st.pressure=0;st.inv=0}
 notice(powers[kind].name.toUpperCase()+'!',.85);
 blip(kind==='turbo'?95:400,kind==='turbo'?600:1800,.39)
}
function notice(msg,duration){st.msg=msg;st.until=st.time+duration}
function hit(){
 if(st.turbo>0){gfx.burst(st.x,1.28,-.5,20,true);blip(244,43,.17,.06,'triangle');return}
 if(st.inv>0||st.crash)return;
 if(st.shield){st.shield=0;st.inv=.72;notice('SHIELD SAVED YOU',.96);gfx.burst(st.x,1,-.23,22,true);blip(870,112,.3);return}
 st.hits++;
 gfx.burst(st.x,1,-.23,18);st.inv=1.24;
 if(st.pressure>0){
 st.crash=.001;st.pressure=1;notice('CAUGHT!',1);
 blip(212,44,.6,.18,'sawtooth');blip(76,36,.76,.15,'triangle')
 }else{
 st.pressure=1;notice('POLICE CLOSING IN!',1.45);
 blip(162,102,.41,.079,'sawtooth');blip(210,136,.47,.07,'triangle')
 }
}
const collectible=kind=>kind==='coin'||kind==='gem';
function step(dt){
 const s=st;s.time+=dt;
 if(s.crash){s.crash=Math.min(1,s.crash+dt*1.45);s.phase+=dt*3;pursue(s,dt);return}
 s.inv=Math.max(0,s.inv-dt);s.magnet=Math.max(0,s.magnet-dt);
 s.double=Math.max(0,s.double-dt);
 if(s.turbo>0&&s.turbo<=dt)s.inv=.74;
 s.turbo=Math.max(0,s.turbo-dt);
 s.boost+=Tclamp((s.turbo>0?1:0)-s.boost,-dt*2.6,dt*3.1);
 s.speed=cruise(s.metres)*(1+.32*s.boost);s.metres+=s.speed*dt;s.phase+=dt*(11+s.speed*.24);
 if(s.metres>=(s.checkpoints+1)*100)milestone();
 s.x+=Tclamp(s.lane*laneWidth-s.x,-dt*17,dt*17);
 pursue(s,dt);
 s.lean+=(Tclamp((s.lane*laneWidth-s.x)*-.66,-1,1)-s.lean)*Math.min(1,dt*14);
 s.buffer=Math.max(0,s.buffer-dt);
 if(s.buffer&&s.jump===0){s.vy=9.86;s.duck=0;s.buffer=0;blip(190,630,.23,.05,'triangle')}
 s.vy-=23.6*dt;s.jump=Math.max(0,s.jump+s.vy*dt);if(!s.jump)s.vy=0;
 s.duck=Math.max(0,s.duck-dt);s.slide+=Tclamp((s.duck&&s.jump<.05?1:0)-s.slide,-dt*9,dt*14);
 populate();
 for(let i=objects.length-1;i>=0;i--){
 let o=objects[i],d=ahead(o,o.z-s.metres),dx=Math.abs(o.lane*laneWidth-s.x);
 if(d< -16||o.done){
 objects.splice(i,1);continue
 }
 
 if(collectible(o.kind)||powers[o.kind]){
 let pull=(s.magnet>0||s.turbo>0)&&collectible(o.kind);
 if((pull&&d<1.45&&d>-.92)||(Math.abs(d)<.93&&dx<1.14&&Math.abs(s.jump+1.06-s.slide*.52-o.y)<1.25)){
 o.done=true;
 if(powers[o.kind])activate(o.kind);
 else if(o.kind==='gem'){
  const value=s.double>0?30:15;
  s.coins+=value;notice('GEM  +'+value+' COINS',.93);blip(700,1950,.29,.058);
  gfx.burst(s.x,s.jump+1.1,-.32,13,true)
 }
 else {s.coins+=s.double>0?2:1;blip(750+60*(s.coins%5),1350,.13,.039)}
 gfx.burst(s.x,s.jump+.95,-.3,5,!!powers[o.kind]||undefined)
 }
 }else if(dx<1.21&&d<(long(o.kind)?1.01:o.kind==='crate'?1.38:o.kind==='pipes'?.81:.49)&&d>(long(o.kind)?-8.4:o.kind==='crate'?-1.38:o.kind==='pipes'?-.6:-.27)){
 if(low(o.kind)&&s.jump>.77||high(o.kind)&&s.slide>.54)continue;
 o.done=true;hit()
 }
 }
}
function Tclamp(x,min,max){return Math.max(min,Math.min(max,x))}
function write(id,text){
 const node=$(id);
 if(node.textContent!==text)node.textContent=text
}
function draw(dt){
 const s=st;
 const items=[];
 for(let o of objects){
  const d=ahead(o,o.z-s.metres);
  if(o.done||d>108||d<(long(o.kind)?-8.42:o.kind==='crate'?-1.5:-.8))continue;
  let x=o.lane*laneWidth,y=0,angle=0;
  if(collectible(o.kind)||powers[o.kind]){
   y=o.y+.066*Math.sin(4*s.time+o.z*.41);
   angle=.78*Math.sin(s.time*4.1+o.z*.19);
   if(powers[o.kind])angle*=.38;
   if((s.magnet>0||s.turbo>0)&&collectible(o.kind)){let f=Tclamp((10-d)/9,0,1);x+=(s.x-x)*f;y+=(s.jump+.96-y)*f}
  }
  items.push([o.id,o.kind,x,y,-d,angle])
 }
 gfx.render(s,dt,items);
 write('meters',Math.floor(s.metres)+' m');write('money',String(s.coins));
 const score=points(s.metres,s.coins);
 if(score!==s.lastScore){write('score',display.format(score));s.lastScore=score}
 const danger=s.pressure>0;
 if(s.danger!==danger){$('mirror').classList.toggle('alert',danger);s.danger=danger}
 const gap=Math.round(s.policeGap*10);
 if(gap!==s.displayGap){
  s.displayGap=gap;
  $('gap').style.transform='scaleX('+Math.min(1,gap/(10*maxGap))+')';
  write('pursuit',(gap/10).toFixed(1)+' m')
 }
 write('notice',s.until>s.time?s.msg:s.metres>21&&s.metres<34&&s.lane===0&&!s.jump?(matchMedia('(pointer:coarse)').matches?'SWIPE UP  ↑':'JUMP  ↑'):'');
 write('pace',(s.speed/12.7).toFixed(2)+'×');
 $('trackFill').style.transform='scaleX('+((s.metres%100)/100)+')';
 write('goal',(s.checkpoints+1)*100+' m');
 write('reward',s.time<s.rewardUntil?s.reward:'');
 for(const key of Object.keys(powers)){
  const el=$(key+'Timer');el.hidden=!s[key];
  if(s[key]){
   const label=key==='shield'?'1 hit':Math.ceil(s[key])+'s';
   if(el.lastChild.textContent!==label)el.lastChild.textContent=label;
   el.style.setProperty('--left',s[key]/powers[key].time)
  }
 }
 $('flash').style.opacity=s.crash?.6:Math.max(0,s.inv-.79)*1.7
}
function loop(now){
 if(mode!=='play')return;
 let delta=Math.max(0,(now-last)/1000);last=now;
 if(delta>1.2&&st.time>1.1&&!st.crash){pause();return}
 if(st.time>.3){frames++;frameCost+=delta;if(frames>39){if(frameCost/frames>.026)gfx.reduce();frameCost=frames=0}}
 let dt=Math.min(.075,delta);elapsed+=dt;
 while(elapsed>=1/120){step(1/120);elapsed-=1/120}
 draw(dt);
 if(st.crash>=1)finish();else raf=requestAnimationFrame(loop)
}
function act(a){
 if(mode!=='play'||st.crash)return;
 if(a==='up')st.buffer=.13;
 if(a==='down'){st.duck=.72;st.buffer=0;st.vy=-15;blip(310,55,.2,.04,'triangle')}
 if(a==='left'||a==='right'){st.lane=Tclamp(st.lane+(a==='left'?-1:1),-1,1);blip(159,82,.12,.03,'triangle')}
}
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Space:'up'};
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Tab'&&!$('overlay').hidden){
  const buttons=[...$('overlay').querySelectorAll('button:enabled')]
   .filter(button=>button.getClientRects().length);
  if(!buttons.length)return;
  const index=buttons.indexOf(document.activeElement);
  const next=index<0?0:(index+(e.shiftKey?-1:1)+buttons.length)%buttons.length;
  e.preventDefault();
  buttons[next].focus();
  return
 }
 if(e.repeat)return;
 if((e.code==='Space'||e.code==='Enter')&&document.activeElement?.tagName==='BUTTON')return;
 if(e.code==='KeyP'||e.code==='Escape'){if(mode==='play')pause();else if(mode==='pause')proceed();else if(mode==='help'||mode==='gear')home();return}
 if(!keys[e.code]&&e.code!=='Enter')return;e.preventDefault();
 if(mode==='play')act(keys[e.code]);else if(e.code==='Space'||e.code==='Enter')proceed()
});
let pointer=null;
addEventListener('pointerdown',e=>{if(mode==='play'&&e.isPrimary&&!e.target.closest('button'))pointer=[e.clientX,e.clientY,e.pointerId]});
function swipe(e){
 if(!pointer||pointer[2]!==e.pointerId)return;
 let x=e.clientX-pointer[0],y=e.clientY-pointer[1];if(Math.max(Math.abs(x),Math.abs(y))<20)return;
 act(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y<0?'up':'down');pointer=null
}
addEventListener('pointermove',swipe);addEventListener('pointerup',e=>{swipe(e);if(pointer&&e.isPrimary)act('up');pointer=null});addEventListener('pointercancel',()=>pointer=null);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){music(false);pause()}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&requested){music(!muted,true);if(ready)start()}});
$('powers').innerHTML=Object.entries(powers).map(([id,p])=>'<div hidden class="effect" id="'+id+'Timer" style="--tone:'+p.color+'"><span>'+p.short+'</span><b></b></div>').join('');
gfx=graphics($('stage'),$('mirror'),()=>{
 ready=true;document.body.dataset.ready='true';
 if(requested)start()
},graphicsError);
if(window.earlyPlay)start();
addEventListener('pagehide',()=>{music(false);if(mode==='play')saveRun()})

}
