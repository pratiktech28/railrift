import {world,mirrorRect} from './world.js';
// Rendering owns all meshes. The game sends only the latest visible frame.
function createRenderer(canvas,size){
 const scene=world(canvas,size),active=new Map(),visible=new Set();
 return ({state,dt,items,effects,size,reduce,atlas})=>{
  if(atlas){scene.setAtlas(atlas);return}
  if(size)scene.resize(size,state.sharp);
  if(reduce)scene.reduce();
  scene.placeCoins(items);
  visible.clear();
  for(let [id,kind,x,y,z,angle] of items){
   if(kind==='coin')continue;
   visible.add(id);
   if(!active.has(id))active.set(id,{kind,obj:scene.borrow(kind)});
   const m=active.get(id).obj;m.position.set(x,y,z);m.rotation.y=angle
  }
  for(let [id,a] of active)if(!visible.has(id)){scene.free(a.kind,a.obj);active.delete(id)}
  for(const e of effects)scene.burst(...e);
  scene.render(state,dt);
 }
}
export function runWorker(){
 let paint;
 self.onmessage=({data})=>{
  try{
   if(data.canvas)paint=createRenderer(data.canvas,data.size);
   paint(data);
   if(!data.atlas)self.postMessage('painted')
  }catch(e){self.postMessage({error:String(e)})}
 }
}
export function graphics(mount,mirror,onReady,onError){
 const photo=new Image();
 photo.decoding='async';photo.src='city.webp';
 let worker,paint,canvas,ready=false,waiting=false,pendingSize,reduce=false,queued=null,effects=[],watchdog,stamp=0,slow=0;
 function size(){
  const w=innerWidth,h=innerHeight,[mw,mh,mt]=mirrorRect(w,h);
  document.body.style.setProperty('--scoreY',(mt+mh)+'px');
  mirror.style.cssText='width:'+mw+'px;height:'+mh+'px;top:'+mt+'px';
  return {w,h,dpr:devicePixelRatio}
 }
 // Compile materials at a small resolution while the menu is visible.
 function warmSize(){
  pendingSize=size();
  const {w,h,dpr}=pendingSize;
  const scale=Math.min(1,360/Math.max(w,h));
  return {w:Math.round(w*scale),h:Math.round(h*scale),dpr}
 }
 function makeCanvas(){
  canvas=document.createElement('canvas');mount.replaceChildren(canvas)
 }
 const first={state:{x:0,slide:0,jump:0,phase:0,lean:0,metres:0,time:0,pressure:0,crash:0},items:[[0,'coin',0,1,-6,0],[1,'jump',0,0,-37,0],[2,'train',0,0,-60,0],[3,'slide',3.25,0,-76,0],[4,'magnet',3.25,1,-96,0]],effects:[],dt:0};
 function complete(){
  if(ready)return;
  clearTimeout(watchdog);ready=true;onReady();
  // Keep play independent of the optional detail texture.
  photo.decode().then(()=>createImageBitmap(photo)).then(atlas=>{
   if(worker)worker.postMessage({atlas},[atlas]);
   else paint({atlas})
  }).catch(()=>{})
 }
 function fallback(){
  clearTimeout(watchdog);worker?.terminate();worker=null;
  makeCanvas();
  try{paint=createRenderer(canvas,warmSize());paint(first);complete()}catch(e){onError(e)}
 }
 function send(frame){
  frame.size=pendingSize;pendingSize=null;
  frame.effects=effects;effects=[];frame.reduce=reduce;reduce=false;
  if(worker){waiting=true;stamp=performance.now();worker.postMessage(frame)}
  else paint(frame)
 }
 function reply({data}){
  if(data!=='painted'){if(!ready)fallback();else onError(data.error);return}
  waiting=false;
  if(!ready){complete();return}
  slow=Math.max(0,slow+(performance.now()-stamp>36?1:-1));
  if(slow>10){reduce=true;slow=0}
  if(queued){let f=queued;queued=null;send(f)}
 }
 makeCanvas();
 const source=document.getElementById('engine')?.textContent;
 if(source && canvas.transferControlToOffscreen && window.Worker && window.OffscreenCanvas){
  try{
   const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   worker=new Worker(url);URL.revokeObjectURL(url);
   worker.onmessage=reply;worker.onerror=e=>{e.preventDefault();if(!ready)fallback();else onError(e.message)};
   const output=canvas.transferControlToOffscreen();
   worker.postMessage({...first,canvas:output,size:warmSize()},[output]);
   watchdog=setTimeout(fallback,18000);
  }catch{setTimeout(fallback,0)}
 }else setTimeout(fallback,0);
 addEventListener('resize',()=>{pendingSize=size()});
 return {
  reduce:()=>{reduce=true},
  burst:(...args)=>effects.push(args),
  render(state,dt,items){
   const {x,slide,jump,phase,lean,metres,time,pressure,crash,boost,wear,sharp,neon,shield,turbo,policeX,policePhase,policeGap}=state;
   if(queued)dt=Math.min(.1,dt+queued.dt);
   let frame={state:{x,slide,jump,phase,lean,metres,time,pressure,crash,boost,wear,sharp,neon,shield,turbo,policeX,policePhase,policeGap},dt,items};
   if(waiting)queued=frame;else send(frame)
  }
 }
}
