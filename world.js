import {startGap} from './chase.js';
import {outfits,powers} from './upgrades.js';
import * as T from "three";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const laneWidth=3.25;
export function mirrorRect(W,H){const mw=Math.floor(Math.min(W*.397,Math.max(138,H*.31),310));return [mw,Math.round(mw*.367),Math.max(12,Math.round(H*.038))]}
const TAU=Math.PI*2,pi=Math.PI;
export function world(canvas,screen){
const renderer=new T.WebGLRenderer({canvas,antialias:screen.dpr<1.5&&(navigator.hardwareConcurrency||4)>4,powerPreference:"high-performance",alpha:false});
renderer.autoClear=false;
const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
const software=info&&/SwiftShader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.07,165),rear=new T.PerspectiveCamera(36,1,.1,24);
camera.layers.enable(1);scene.background=new T.Color(0xffa172);
scene.fog=new T.FogExp2(0xf79c91,.017);
const ambient=new T.HemisphereLight(0xffeeff,0xd6b4fe,1.45),sun=new T.DirectionalLight(0xffe0ac,2.3),rim=new T.DirectionalLight(0xff7e3b,2.6);
sun.position.set(-8,10,4);rim.position.set(4,4,-7);scene.add(ambient,sun,rim);
function group(parent,x=0,y=0,z=0){const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g}
const mats=new Map(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,14,10);
const rb=new RoundedBoxGeometry(1,1,1,1,.17),tube=new T.CylinderGeometry(.5,.5,1,12);
function material(c){if(c?.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)}
const flat=c=>new T.MeshBasicMaterial({color:c});
function mesh(p,geo,c,x,y,z,w,h,d){const m=new T.Mesh(geo,material(c));p.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m}
const box=(p,c,...r)=>mesh(p,cube,c,...r),soft=(p,c,...r)=>mesh(p,rb,c,...r),oval=(p,c,...r)=>mesh(p,sphere,c,...r),cyl=(p,c,...r)=>mesh(p,tube,c,...r);
function tex(w,h,fn){
 let a=typeof document==="undefined"?new OffscreenCanvas(w,h):document.createElement("canvas");a.width=w;a.height=h;fn(a.getContext("2d",{willReadFrequently:true}),w,h);
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=w===512?4:1;if(w>1024||w<=128){t.generateMipmaps=false;t.minFilter=T.LinearFilter;}return t;
}
let seed=150;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function label(text,bg,fg,size=62){return new T.MeshBasicMaterial({map:tex(512,100,c=>{c.fillStyle=bg;c.fillRect(0,0,512,100);c.font="bold italic "+size+"px Arial";c.textAlign="center";c.fillStyle=fg;c.fillText(text,256,50+size*.34)})})}
const planeGeo=new T.PlaneGeometry();
function panel(p,mat,x,y,z,w,h){return mesh(p,planeGeo,mat,x,y,z,w,h,1)}
const halo=tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"#fff");g.addColorStop(.22,"#ffffff80");g.addColorStop(.56,"#ffffff22");g.addColorStop(1,"#ffffff00");c.fillStyle=g;c.fillRect(0,0,128,128)});
function glow(p,x,y,z,w,h,color=0xffb648,opacity=.55){
 const m=new T.MeshBasicMaterial({map:halo,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending});
 return panel(p,m,x,y,z,w,h);
}
function shadow(p,x,y,z,w,d){
 let m=panel(p,new T.MeshBasicMaterial({map:halo,color:0x090320,transparent:true,opacity:1,depthWrite:false}),x,y,z,w,d);m.rotation.x=-pi/2;return m
}
// Group untextured parts by geometry and shading. Store individual colours
// in the instance buffer instead of submitting a separate draw per colour.
const solid=new T.MeshLambertMaterial(),unlit=flat(0xffffff);
function surface(m){
 if(m.map||m.transparent)return m;
 return m.isMeshLambertMaterial?solid:unlit
}
function buckets(root,animated=false){
 const sets=new Map();
 root.traverse(a=>{
  if(!a.isMesh||a.isInstancedMesh||animated&&(a.material.map||a.material.transparent))return;
  const key=a.geometry.id+'-'+surface(a.material).id;
  if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(a)
 });
 return sets.values()
}
function instances(parts){
 const first=parts[0],mat=surface(first.material);
 const mesh=new T.InstancedMesh(first.geometry,mat,parts.length);
 parts.forEach((part,i)=>{
  mesh.setMatrixAt(i,part.matrixWorld);
  if(mat===solid||mat===unlit)mesh.setColorAt(i,part.material.color)
 });
 return mesh
}
function batch(root){
 root.updateMatrixWorld(true);
 const result=group();
 for(const parts of buckets(root))result.add(instances(parts));
 return result
}
// Keep articulation in a lightweight joint hierarchy. Only the matrices
// of the instanced body parts change on a normal animation frame.
function animateRig(root,both=false){
 const groups=[];
 for(const parts of buckets(root,true)){
  const mesh=instances(parts);
  parts.forEach(part=>part.visible=false);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  if(both)mesh.layers.enable(2);
  scene.add(mesh);groups.push({parts,mesh})
 }
 return recolor=>{
  for(const {mesh,parts} of groups){
   for(let i=0;i<parts.length;i++){
    mesh.setMatrixAt(i,parts[i].matrixWorld);
    if(recolor)mesh.setColorAt(i,parts[i].material.color)
   }
   mesh.instanceMatrix.needsUpdate=true;
   if(recolor)mesh.instanceColor.needsUpdate=true
  }
 }
}
const skyTex=tex(2048,1024,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h*.78);
 for(let [n,a] of [[0,'#382b91'],[.36,'#724cca'],[.64,'#eb6fa0'],[.82,'#ff975c'],[1,'#ffdc96']])g.addColorStop(n,a);
 c.fillStyle=g;c.fillRect(0,0,w,h);
 let sun=c.createRadialGradient(1155,690,30,1155,690,465);sun.addColorStop(0,'#fff9ab');sun.addColorStop(.24,'#ffb433aa');sun.addColorStop(1,'#ff954400');c.fillStyle=sun;c.fillRect(0,0,w,h);
 c.fillStyle='#fffad6';c.beginPath();c.arc(1155,690,78,0,TAU);c.fill();
 for(let j=0;j<95;j++){let x=rnd()*w,y=250+rnd()*440;c.fillStyle='rgba(255,190,156,'+(.08+rnd()*.2)+')';c.beginPath();c.ellipse(x,y,rnd()*180+30,rnd()*6+1,-.03,0,TAU);c.fill()}
 for(let n=0;n<3;n++)for(let x=0;x<w;){let a=14+rnd()*42,y=740-(50+rnd()*200)*(.14+Math.abs(x-w*.51)/540)+n*32;
 c.fillStyle=['#bf618a','#8a538b','#544078'][n];c.fillRect(x,y,a,500);c.fillRect(x+a*.2,y-10,a*.6,16);if(rnd()>.6)c.fillRect(x+a*.5,y-50,2,55);
 for(let k=0;k<20;k++){c.fillStyle=rnd()<.7?'#ffffff20':'#ffbd7b80';c.fillRect(x+3,y+7*k,a*.56,2)}x+=a+3}
});
const sky=panel(scene,new T.MeshBasicMaterial({map:skyTex,fog:false,depthWrite:false}),0,37,-112,355,178);sky.renderOrder=-9;
const blueHour=new T.Color(0x515090),peach=new T.Color(0xf79c91);
const haze=panel(scene,new T.MeshBasicMaterial({color:0x29216a,transparent:true,opacity:0,depthWrite:false,fog:false}),0,37,-111.8,355,178);
haze.renderOrder=-8;

const cyan=flat(0x65ffff),white=flat(0xfffddf),amber=flat(0xffb415),red=flat(0xff4234),dark=0x171630,iron=0x353453,teal=0x008996,orange=0xff4b12;
const roadTex=tex(512,512,(c,w,h)=>{
 c.fillStyle='#584762';c.fillRect(0,0,w,h);
 for(let j=0;j<14000;j++){c.fillStyle=['#94728a','#312d51','#6c5a71','#4a3a54'][j%4];c.fillRect(rnd()*w,rnd()*h,2+rnd()*8,2+rnd()*6)}
});
roadTex.wrapS=roadTex.wrapT=T.RepeatWrapping;roadTex.repeat.set(3,35);
const asphalt=new T.MeshBasicMaterial({map:roadTex});
// One optional atlas. The windows are in place even during a slow download.
const cityMats=['#713f46','#1e4261','#936c60','#34304a'].map((tone,n)=>{
 const map=tex(512,512,(c,w,h)=>{
  c.fillStyle=tone;c.fillRect(0,0,w,h);
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
   const x=16+170*i,y=14+j*102;
   c.fillStyle=rnd()<.29?'#ffb778':'#212035';c.fillRect(x,y,140,70);
   c.fillStyle='#201e32';c.fillRect(x+68,y,5,70);c.fillRect(x-6,y+70,152,7)
  }
 });
 return new T.MeshBasicMaterial({map})
});
function setAtlas(bitmap){
 const w=bitmap.width/2,h=bitmap.height/2;
 cityMats.forEach(({map},i)=>{
  const c=map.image.getContext('2d');
  c.drawImage(bitmap,(i%2)*w+2,Math.floor(i/2)*h+2,w-4,h-4,0,0,512,512);
  map.needsUpdate=true
 });
 bitmap.close?.()
}
const trim=0x665866,metal=0x8a8086,lit=flat(0xffca87);
function rooftop(p,x,y,z,style){
 box(p,iron,x,y+.69,z,4,1.46,3.1);
 box(p,trim,x,y+1.46,z,4.3,.16,3.4);
 for(let i of [-1,1]){
  box(p,metal,x+i*1.1,y+.52,z+3,1.65,1,1.2);
  for(let j=0;j<3;j++)box(p,iron,x+i*1.1,y+.25+j*.21,z+3.62,1.32,.106,.04)
 }
 if(style%3===0){
  const tx=x+2.6,tz=z-2;
  for(let a of [-1,1])for(let b of [-1,1])
   box(p,iron,tx+a*.74,y+.96,tz+b*.74,.13,2,.13);
  cyl(p,0x653c3b,tx,y+2.89,tz,2.41,2.66,2.41);
  for(let i=0;i<4;i++)cyl(p,iron,tx,y+1.61+i*.86,tz,2.52,.115,2.52);
  cyl(p,trim,tx,y+4.27,tz,2.75,.18,2.75)
 }else{
  box(p,dark,x,y+3.4,z,.085,4.2,.085);
  box(p,red,x,y+5.52,z,.18,.23,.18);
  for(let i=0;i<3;i++)box(p,iron,x,y+3.7+i*.42,z,1.65,.066,.09)
 }
}
function district(p,s){
 // Setbacks keep the distant skyline visible from both outside lanes.
 const roofs=[6,12,4,0,16,7,9,4,0,6,14,4];
 for(let j=0;j<12;j++){
  const t=(j+(s>0?5:0))%12,z=-j*12-6,y=roofs[t];
  const type=[0,1,2,0,3,2,0,3,0,0,1,2][t];
  const edge=7.8+rnd()*2.55,x=s*(edge+5.5);
  if(y){
   for(let h=y;h>-4;h-=14){
    box(p,cityMats[type],x,h-7,z,11,14,11.42);
    box(p,trim,x,h-.02,z,11.23,.22,11.64)
   }
   box(p,iron,x,y+.13,z,11.1,.23,11.54);
   rooftop(p,x,y+.25,z,t);
   for(let b of [-1,1]){
    box(p,trim,s*edge,y*.5-2,z+b*5.58,.29,y+4,.29);
    box(p,iron,s*(edge-.19),y*.5-2,z+b*5.42,.12,y+4,.12)
   }
   if(type===1){
    for(let i=-1;i<=1;i++){
     box(p,iron,s*(edge-.06),y*.5-2,z+i*3.78,.27,y+4,.12);
     box(p,cyan,s*(edge-.21),y*.5-2,z+i*3.78,.04,y+4,.045)
    }
   }else if(type===2||type===3){
    for(let h=y-2.48;h>-2;h-=2.8){
     box(p,trim,s*(edge-.39),h,z,.96,.16,10.96);
     for(let n=0;n<2;n++)box(p,iron,s*(edge-.82),h+.54+n*.42,z,.055,.065,10.92);
     for(let i=-3;i<=3;i++)box(p,iron,s*(edge-.82),h+.51,z+i*1.8,.062,1,.06);
     box(p,lit,s*(edge-.76),h-.09,z,.065,.038,8.9)
    }
   }else{
    for(let h=y-2.55;h>0;h-=2.8)for(let b of [-1,1]){
     box(p,metal,s*(edge-.26),h+.33,z+b*4.71,.55,.64,.87);
     box(p,iron,s*(edge-.55),h+.33,z+b*4.71,.055,.44,.59)
    }
   }
  }
  const back=s*(24+rnd()*6),top=9+rnd()*18+(t%3===1?12:0);
  for(let h=top;h>-3;h-=13){
   box(p,cityMats[t%3===0?3:1],back,h-6.5,z,11.5,13,10.9);
   box(p,iron,back,h,z,11.7,.29,11.1)
  }
  box(p,iron,back,top+1,z,7.5,2,7);
  box(p,t%2?cyan:lit,back,top+2,z,7.7,.15,7.2);
  box(p,dark,back,top+4,z,.19,5,.19);
  box(p,red,back,top+6.6,z,.28,.3,.28)
 }
}
const signs=[label("SUNSET  /  01","#231e50","#75f7ff"),label("RIFT  CENTRAL","#1d1a40","#ffb044"),label("EXPRESS  >>","#e04928","#fff")];
const path=group(),len=144;
box(path,asphalt,0,-.17,-len/2,12,.21,len);
const shade=tex(256,4,c=>{
 const g=c.createLinearGradient(0,0,256,0);
 for(const [x,a] of [[0,.94],[.14,.18],[.5,.02],[.86,.18],[1,.94]])g.addColorStop(x,'rgba(13,9,38,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,256,4)
});
panel(path,new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.061,-len/2,12,len).rotation.x=-pi/2;
for(let i=-1;i<=1;i++){
 let x=i*laneWidth;
 for(let j=0;j<len;j++){
 const z=-j-.5;box(path,0x342539,x,-.004,z,2.76,.12,.29);
 for(let s of [-1,1])box(path,iron,x+s*.95,.068,z,.34,.07,.24);
 }
 for(let s of [-1,1]){
 box(path,0x30233a,x+s*.95,.09,-len/2,.17,.18,len);
 box(path,0xbab2b3,x+s*.95,.18,-len/2,.14,.042,len);
 box(path,white,x+s*.90,.203,-len/2,.025,.008,len)
 }
}

for(let s of [-1,1]){
 for(let j=0;j<48;j++){
 let z=-j*3-1.5;
 box(path,iron,s*5.94,.37,z,1.1,.96,2.99);
 box(path,dark,s*5.7,1.14,z,.2,.76,.19);
 box(path,0x232041,s*5.7,1.5,z,.16,.11,3.02);
 box(path,0x232041,s*5.7,1.17,z,.09,.08,3.02);
 box(path,0xb09bab,s*5.45,.86,z,.22,.09,2.98);
 box(path,j%4?cyan:amber,s*5.38,.59,z,.04,.09,2.37);
 box(path,0xefe1a1,s*5.08,.004,z,.08,.05,2.68);
 }
 district(path,s);
 for(let j=0;j<8;j++){
 let z=-j*18;
 box(path,iron,s*5.42,3.8,z,.23,7.6,.23);
 box(path,dark,s*5.42,1.12,z,.47,2.24,.51);
 box(path,amber,s*5.42,1.85,z+.28,.33,.13,.06);
 box(path,iron,s*4.5,6.36,z,.17,2.71,.17).rotation.z=-s*.8;
 box(path,white,s*4.4,6.82,z+.12,1.44,.13,.16);
 box(path,iron,s*3.3,7.6,z,.04,.042,18.1);
 if(j%2===0){box(path,dark,s*5.13,3.55,z,.55,1.43,.51);
 for(let b=0;b<3;b++)oval(path,b===j%3?(b===0?cyan:red):iron,s*5.13,3.12+b*.43,z+.26,.32,.32,.14)}
 }}
for(let j=0;j<8;j++){
 let z=-j*18;
 if(j%2===0&&j!==4)continue;
 box(path,iron,0,7,z,11,.21,.2);box(path,iron,0,7.62,z,11,.12,.14);
 for(let i=0;i<18;i++)box(path,iron,i*.6-5.1,7.32,z,.09,.92,.09).rotation.z=i%2?.78:-.78;
 if(j===7||j===5){box(path,dark,0,6.48,z,5.5,1.26,.42);panel(path,signs[j===7?1:2],0,6.48,z+.216,5.28,1.05);box(path,cyan,0,5.85,z,5.4,.055,.48)}
 if(j===4){box(path,0x22213c,0,8,z-8.9,17,.48,18);
 for(let n=0;n<6;n++){box(path,iron,0,7.69,z-n*3,13,.28,.3);for(let s of [-1,1])box(path,cyan,s*3.4,7.5,z-n*3,2,.08,.22)}}
}
const track=batch(path),track2=track.clone();scene.add(track,track2);
path.clear();
const trailGeo=new T.BufferGeometry();
const trails=[];
for(let i=0;i<110;i++){let x=(rnd()<.5?-1:1)*(4.86+rnd()*1.7),y=rnd()*4.8,z=-rnd()*36;trails.push(x,y,z,x,y,z-rnd()*2)}
trailGeo.setAttribute('position',new T.Float32BufferAttribute(trails,3));
const streaks=new T.LineSegments(trailGeo,new T.LineBasicMaterial({color:0xffe891,transparent:true,opacity:.48}));
scene.add(streaks);
// The small mirror only needs the chase train, lighting, deck and rails.
rear.layers.set(2);
for(const light of [ambient,sun,rim])light.layers.enable(2);
// A short flat deck keeps distant buildings, signals and overhead wires
// out of the mirror pass. Draw all mirror rails in one batch.
const deck=group();
box(deck,0x44304e,0,-.13,11,12,.22,30);
for(const side of [-1,1]){
 for(const x of [-laneWidth,0,laneWidth])box(deck,0xbab2b3,x+side*.95,.127,11,.17,.158,30);
 box(deck,cyan,side*5.42,.61,11,.07,.11,30)
}
const reflection=batch(deck);
reflection.traverse(m=>m.layers.set(2));scene.add(reflection);
const express=label("RIFT   •   28","#090a1d","#ffa936",71);
function train(chaser=false){
 const g=group(),blue=0x1b2444,r=chaser?0xea2a0c:0x007795;
 const glass=material(0x222345);
 box(g,blue,0,1.97,-4.4,2.82,3.31,8.25);
 soft(g,r,0,2,-.69,2.88,3.55,1.82);
 soft(g,blue,0,2.52,-.44,2.79,2.57,1.71).rotation.x=-.13;
 soft(g,glass,0,2.64,.366,2.48,1.52,.29).rotation.x=-.14;
 panel(g,express,0,3.26,.48,1.57,.26);
 box(g,0x0d1430,0,1.13,.194,2.91,1.2,.68);
 soft(g,r,0,1.37,.474,2.93,.66,.34);
 soft(g,0x161629,0,.54,.36,2.84,.66,.62);
 for(let i=0;i<3;i++)box(g,iron,0,.38+i*.15,.68,1.8,.047,.04);
 for(let s of [-1,1]){
 box(g,0x384561,s*.64,2.72,.501,.88,.09,.024).rotation.z=-.24;
 box(g,0x454665,s*.93,2.9,.452,.46,.045,.032).rotation.z=-.24;
 box(g,dark,s*1,1.41,.63,.81,.39,.16).rotation.z=.23*s;
 box(g,white,s*1.02,1.43,.72,.58,.153,.055).rotation.z=.23*s;
 box(g,amber,s*1.12,.98,.59,.25,.065,.08);
 box(g,r,s*1.416,1.25,-4.58,.04,.49,7.88);
 box(g,cyan,s*1.42,3.28,-4.58,.04,.038,7.9);
 for(let j=0;j<6;j++){
 box(g,0x45527a,s*1.418,2.59,-1.91-j*1.16,.042,1.07,1);
 box(g,glass,s*1.45,2.56,-1.91-j*1.16,.028,.92,.91);
 box(g,white,s*1.463,2.89,-1.91-j*1.16,.02,.065,.83)}
 for(let z of [-1,-2,-7,-8])cyl(g,dark,s*1.01,.48,z,.7,.37,.7).rotation.z=pi/2;
 }
 const obj=batch(g);
 for(let s of [-1,1]) {glow(obj,s*1.02,1.43,.79,2.2,1.6,0xfffacc,.95);glow(obj,s*1.02,1.43,.8,3.4,.39,0xffbb77,.7)}
 return obj
}
const hunter=train(true);hunter.rotation.y=pi;scene.add(hunter);hunter.traverse(m=>m.layers.set(2));
const hazard=label("▼    ▼    ▼","#d82b35","#fffdd2",88);
function hurdle(high){
 const g=group(),y=high?1.8:.68;
 for(let s of [-1,1]){
 box(g,dark,s*1.21,y*.5,0,.18,y,.26);
 box(g,iron,s*1.21,.21,0,.41,.25,.51);
 box(g,amber,s*1.21,y+.4,0,.16,.17,.18)}
 box(g,dark,0,y,0,2.8,.78,.34);
 if(high){panel(g,hazard,0,y,.18,2.65,.63);box(g,red,0,1.4,0,2.65,.065,.38)}
 else {
 box(g,orange,0,y,.17,2.63,.56,.06);
 for(let x=-1;x<=1.01;x+=.5)box(g,white,x,y,.211,.24,.56,.031).rotation.z=-.49;
 box(g,amber,0,y+.39,0,2.53,.07,.32)}
 return batch(g)
}
function cargo(){
 const g=group(),copper=0xaa351b;
 box(g,copper,0,1.41,0,2.68,2.58,2.5);
 for(let s of [-1,1]){
  box(g,iron,s*1.28,1.43,0,.13,2.71,2.59);
  box(g,iron,0,1.41+s*1.23,0,2.72,.15,2.6);
  box(g,amber,s*1.275,1.47,1.33,.075,1.99,.055);
  box(g,0xdd742c,0,1.41,1.29,.17,3.21,.085).rotation.z=s*.79;
  for(let i=0;i<8;i++)box(g,0xde5421,s*1.351,1.42,-1.07+i*.31,.08,2.19,.123)
 }
 for(let j=0;j<7;j++)box(g,0x672137,-.99+j*.33,1.4,1.255,.095,2.28,.032);
 const mark=box(g,amber,0,1.41,1.37,.78,.78,.1);mark.rotation.z=.785;
 box(g,dark,0,1.5,1.43,.105,.37,.04);box(g,dark,0,1.16,1.43,.11,.103,.04);
 return batch(g)
}
function pipes(){
 const g=group();
 for(let [y,z] of [[.42,-.29],[.42,.29],[.91,0]]){
  cyl(g,0xc3470e,0,y,z,.565,2.63,.565).rotation.z=pi/2;
  for(let s of [-1,1]){
   cyl(g,iron,s*1.1,y,z,.61,.16,.61).rotation.z=pi/2;
   cyl(g,amber,s*.96,y,z,.586,.082,.586).rotation.z=pi/2;
   cyl(g,dark,s*1.32,y,z,.422,.025,.422).rotation.z=pi/2
  }
 }
 for(let side of [-1,0,1])for(let s of [-1,1])
  box(g,white,side*.66+s*.118,.92,.309,.313,.089,.044).rotation.z=-s*.68;
 return batch(g)
}
function lasers(){
 const g=group();
 for(let s of [-1,1]){
  box(g,iron,s*1.27,1.53,0,.188,2.82,.27);
  box(g,dark,s*1.27,.36,0,.33,.52,.48);
  box(g,red,s*1.27,1.96,.15,.083,1.28,.1)
 }
 for(let j=0;j<3;j++){
  box(g,red,0,1.38+j*.36,0,2.51,.101,.11);
  box(g,white,0,1.38+j*.36,.063,2.51,.026,.02)
 }
 box(g,iron,0,2.61,0,2.81,.64,.42);
 panel(g,hazard,0,2.61,.23,2.66,.49);
 const obj=batch(g);glow(obj,0,1.75,.13,3.9,1.98,0xff1740,.7);return obj
}
// Low work-zone barricade and full-width hanging shutter. Opposing
// chevrons keep both readable regardless of the player's colour settings.
function works(overhead){
 const g=group(),y=overhead?1.86:.69;
 for(const s of [-1,1]){
  box(g,iron,s*1.21,y*.5,0,.17,y,.25);
  box(g,dark,s*1.21,.19,0,.46,.3,.52);
  box(g,orange,s*1.21,y,0,.19,overhead?1.65:.81,.24);
  cyl(g,amber,s*1.21,y+(overhead?.92:.51),0,.15,.2,.15)
 }
 if(overhead){
  box(g,iron,0,2.13,0,2.65,1.55,.24);
  for(let n=0;n<5;n++)box(g,dark,0,2.39+.11*n,.146,2.48,.055,.06);
  box(g,red,0,1.36,0,2.68,.09,.31)
 }else{
  box(g,orange,0,.46,0,2.58,.5,.42);
  for(let n=-3;n<=3;n++)box(g,white,n*.35,.42,.23,.13,.27,.05).rotation.z=.41
 }
 box(g,dark,0,y,.14,2.73,.82,.19);
 box(g,overhead?red:amber,0,y,.245,2.61,.69,.046);
 for(let x of [-.83,0,.83])for(const s of [-1,1])
  box(g,overhead?white:dark,x+s*.14,y,.29,.46,.14,.048).rotation.z=s*(overhead?.73:-.73);
 return batch(g)
}
function jewel(){
 const g=group(),geometry=new T.OctahedronGeometry(.58);
 const colors=[];
 for(let i=0;i<8;i++){
  const c=new T.Color([0xf2bdff,0x922bff,0xff73e4,0x7532ff][i%4]);
  for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b)
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 mesh(g,geometry,new T.MeshBasicMaterial({vertexColors:true}),0,0,0,.88,1.15,.88).rotation.y=.63;
 g.add(new T.LineSegments(new T.EdgesGeometry(geometry),new T.LineBasicMaterial({color:0xffdeff})));
 g.children[1].scale.copy(g.children[0].scale);g.children[1].rotation.y=.63;
 glow(g,0,0,-.1,2.4,2.4,0xe65aff,.88);
 return g
}
const models={works:works(false),shutter:works(true),train:train(),express:train(true),slide:hurdle(true),jump:hurdle(false),pipes:pipes(),laser:lasers(),crate:cargo()};
for(let [k,g] of Object.entries(models)){
 const long=k==='train'||k==='express';
 shadow(g,0,.218,long?-3:0,5,long?14:k==='crate'?5:2.8)
}
const cap=tex(128,128,c=>{
 let g=c.createLinearGradient(0,0,32,128);g.addColorStop(0,'#fff99a');g.addColorStop(.52,'#ffcf05');g.addColorStop(1,'#f87508');c.fillStyle=g;c.fillRect(0,0,128,128);
 c.lineWidth=6;c.strokeStyle='#fff376';c.beginPath();c.arc(64,64,58,0,TAU);c.stroke();
 c.lineWidth=3;c.strokeStyle='#ea7d04';c.beginPath();c.arc(64,64,51,0,TAU);c.stroke();
 c.fillStyle='#fff99f';c.shadowColor='#ba5702';c.shadowBlur=2;c.shadowOffsetY=4;c.fill(new Path2D("M66 19H96L67 56H96L39 110L54 71H31Z"))
});
let coin=group();cyl(coin,amber,0,0,0,.69,.135,.69).rotation.x=pi/2;
mesh(coin,new T.CircleGeometry(.347,20),new T.MeshBasicMaterial({map:cap}),0,0,.069,1,1,1);
glow(coin,0,0,-.08,1.38,1.38,0xffb719,.43);models.coin=coin;
// All coins share three instanced draws, independent of the active count.
const coins=[],transform=new T.Object3D();
coin.updateMatrixWorld(true);
for(const m of coin.children){
 const bulk=new T.InstancedMesh(m.geometry,m.material,128);
 bulk.frustumCulled=false;bulk.layers.set(1);bulk.count=0;scene.add(bulk);
 coins.push([bulk,m.matrixWorld.clone()])
}
const tmpMatrix=new T.Matrix4();
function placeCoins(items){
 let i=0;
 for(let [,kind,x,y,z,angle] of items){
  if(kind!=='coin'||i>=128)continue;
  transform.position.set(x,y,z);transform.rotation.y=angle;transform.updateMatrix();
  for(let [mesh,matrix] of coins)mesh.setMatrixAt(i,tmpMatrix.multiplyMatrices(transform.matrix,matrix));
  i++
 }
 for(let [mesh] of coins){mesh.count=i;mesh.instanceMatrix.needsUpdate=true}
}
function pickup(kind,tone){
 const g=group(),texture=tex(192,192,c=>{
  c.translate(96,96);c.fillStyle='#0d0b31';c.beginPath();c.arc(0,0,88,0,TAU);c.fill();
  c.strokeStyle=tone;c.lineWidth=12;c.stroke();c.lineWidth=3;c.strokeStyle='#fff';c.stroke();
  let grad=c.createRadialGradient(0,-60,5,0,0,94);grad.addColorStop(0,tone+'aa');grad.addColorStop(1,tone+'00');
  c.fillStyle=grad;c.fill();c.fillStyle='#fff';c.lineCap='round';
  if(kind==='shield'){
   c.fill(new Path2D('M0-57L48-37V-4Q48 38 0 62Q-48 38-48-4V-37Z'));
   c.fillStyle='#1ca381';c.fill(new Path2D('M0-42L34-27V-5Q34 24 0 44Z'))
  }else if(kind==='turbo'){
   for(let i of [-1,1]){c.save();c.translate(24*i,0);c.fill(new Path2D('M-32-46H-2L34 0-2 46H-32L2 0Z'));c.restore()}
  }else if(kind==='magnet'){
   c.lineWidth=24;c.lineCap='butt';c.strokeStyle='#fff';c.beginPath();c.moveTo(-36,-42);c.lineTo(-36,6);c.arc(0,6,36,pi,0,true);c.lineTo(36,-42);c.stroke();c.fillStyle=tone;
   for(let s of [-1,1])c.fillRect(s*36-12,-48,24,19)
  }else{c.textAlign='center';c.font='italic 900 86px Arial';c.fillText('2×',0,29)}
 });
 cyl(g,flat(tone),0,0,0,1.22,.24,1.22).rotation.x=pi/2;
 mesh(g,new T.CircleGeometry(.656,32),new T.MeshBasicMaterial({map:texture,transparent:true}),0,0,.13,1,1,1);
 glow(g,0,0,-.18,3.45,3.45,tone,.94);
 return g
}
for(const [k,p] of Object.entries(powers))models[k]=pickup(k,p.color);
models.gem=jewel();
let pools={};for(let k in models)pools[k]=[];
function borrow(kind){let o=pools[kind].pop();if(!o){o=models[kind].clone();o.traverse(child=>child.layers.set(1));scene.add(o)}o.visible=true;return o}
function free(kind,obj){obj.visible=false;pools[kind].push(obj)}
// Runner rig. Paired arms and legs rotate from shoulder, elbow, hip and knee pivots.
const body=group(scene),pivot=group(body),hips=group(pivot,0,1,0),spine=group(hips),head=group(spine,0,.86,0);
const hair=0x140e1c,skin=0x984925,jacket=new T.MeshLambertMaterial({color:0xff4c09}),hood=new T.MeshLambertMaterial({color:teal}),ink=0x10132b,pants=0x20203c;
oval(hips,pants,0,0,0,.62,.34,.46);
soft(spine,jacket,0,.385,0,.71,.8,.52);
oval(spine,jacket,0,.64,0,.81,.32,.51);
soft(spine,ink,0,.05,.008,.655,.09,.5);
cyl(spine,skin,0,.8,0,.28,.34,.28);
oval(head,skin,0,.22,0,.5,.56,.53);
oval(head,hair,0,.31,.03,.55,.5,.55);
for(let i=0;i<18;i++) {
 let r=rnd()*.22,a=rnd()*TAU;
 oval(head,i%3?hair:0x231729,Math.cos(a)*r,.47+.105*rnd()-r*.23,Math.sin(a)*r-.015,.23,.22,.36).rotation.z=-.5
}
soft(spine,ink,0,.375,.244,.52,.56,.23);
soft(spine,0x252647,0,.31,.365,.42,.295,.063);
box(spine,hood,0,.414,.401,.35,.025,.022);
const patch=tex(128,128,c=>{c.fillStyle="#ffcc22";c.fill(new Path2D("M66 14H99L67 56H98L32 118L54 71H31Z"))});
panel(spine,new T.MeshBasicMaterial({map:patch,transparent:true}),0,.28,.404,.22,.22);
oval(spine,hood,0,.69,.21,.81,.38,.6);
oval(spine,0x004c69,0,.737,.257,.65,.22,.54);
const limbs=[];
for(let s of [-1,1]){
 oval(head,ink,s*.255,.25,.006,.142,.27,.26);
 oval(head,cyan,s*.304,.25,.011,.046,.159,.152);
 oval(head,teal,s*.314,.25,.012,.049,.118,.115);
 let arm=group(spine,s*.405,.634,0),elbow=group(arm,0,-.422,0);
 oval(arm,jacket,0,-.174,0,.289,.54,.33);
 cyl(arm,jacket,0,-.368,0,.261,.177,.261);
 cyl(arm,ink,0,-.393,0,.269,.054,.269);
 oval(elbow,skin,0,-.139,0,.203,.422,.209);
 cyl(elbow,ink,0,-.29,0,.183,.112,.183);
 soft(elbow,ink,0,-.405,0,.207,.242,.211);
 oval(elbow,skin,0,-.492,-.02,.204,.111,.19);
 let thigh=group(hips,s*.176,0,0),knee=group(thigh,0,-.467,0),foot=group(knee,0,-.39,0);
 oval(thigh,pants,0,-.179,0,.326,.673,.367);
 soft(thigh,0x282945,s*.125,-.254,0,.099,.28,.285);
 box(thigh,orange,s*.178,-.203,0,.025,.045,.19);
 oval(knee,pants,0,-.127,0,.276,.53,.29);
 cyl(knee,ink,0,-.304,0,.201,.096,.206);
 cyl(knee,skin,0,-.37,0,.162,.124,.162);
 soft(foot,0xe8e8f2,0,-.042,-.088,.259,.251,.476);
 soft(foot,0xfefefe,0,-.127,-.085,.289,.149,.522);
 soft(foot,ink,0,-.193,-.085,.283,.058,.501);
 soft(foot,teal,0,-.039,.113,.275,.119,.086);
 box(foot,orange,0,-.226,-.073,.2,.012,.286);
 limbs.push({s,arm,elbow,thigh,knee,foot})
}
// Combine the rigid head parts in head-local coordinates.
const headParts=group();
headParts.add(...head.children.slice());
head.add(batch(headParts));
// Rail patrol. The cap, reflective yoke and back patch read from behind,
// while the mirrored view shows the visor, badge and radio.
const officer=group(scene),belt=group(officer,0,1,0),vest=group(belt),patrolCap=group(vest,0,.84,0);
const uniform=0x153987,navy=0x101b42,trimBlue=0x407ce2,leather=0x0a1023,gold=flat(0xffcf56),face=0xbf6a3b;
const badge=label('POLICE','#101733','#ffffff',94);
soft(belt,navy,0,.01,0,.64,.31,.48);
soft(vest,uniform,0,.43,0,.77,.79,.49);
soft(vest,navy,0,.37,0,.72,.55,.55);
soft(vest,leather,0,.09,0,.77,.13,.57);
box(vest,gold,0,.1,-.296,.14,.09,.03);
box(vest,trimBlue,0,.2,.286,.64,.037,.025);
panel(vest,badge,0,.456,.29,.705,.188);
box(vest,white,0,.62,.278,.69,.046,.041);
cyl(vest,face,0,.805,0,.26,.26,.26);
soft(vest,leather,-.23,.56,-.3,.15,.22,.076);
box(vest,leather,-.27,.725,-.31,.026,.2,.04);
box(vest,cyan,-.23,.58,-.344,.101,.036,.02);
box(vest,gold,.21,.566,-.295,.128,.128,.033).rotation.z=pi/4;
soft(patrolCap,face,0,.197,0,.5,.51,.48);
oval(patrolCap,leather,0,.26,.085,.554,.476,.445);
soft(patrolCap,leather,0,.245,-.238,.49,.133,.073);
soft(patrolCap,face,0,.149,-.247,.096,.091,.09);
box(patrolCap,leather,0,.089,-.245,.19,.048,.046);
cyl(patrolCap,navy,0,.41,0,.609,.18,.613);
cyl(patrolCap,gold,0,.383,0,.626,.038,.626);
oval(patrolCap,uniform,0,.503,-.023,.735,.243,.729);
oval(patrolCap,leather,0,.35,-.237,.637,.065,.496).rotation.x=-.13;
box(patrolCap,gold,0,.469,-.342,.139,.139,.045).rotation.z=.785;
const policeLimbs=[];
for(const side of [-1,1]){
 oval(patrolCap,face,side*.249,.179,.005,.091,.148,.114);
 box(patrolCap,trimBlue,side*.116,.27,-.278,.124,.019,.009).rotation.z=.13;
 soft(vest,leather,side*.374,.095,.079,.157,.235,.28);
 soft(vest,trimBlue,side*.305,.798,0,.191,.07,.39);
 const arm=group(vest,side*.449,.659,0),elbow=group(arm,0,-.43,0);
 soft(arm,uniform,0,-.166,0,.28,.501,.344);
 box(arm,gold,side*.142,-.165,.008,.015,.132,.14).rotation.x=.72;
 cyl(arm,white,0,-.297,0,.327,.047,.342);
 oval(elbow,face,0,-.15,0,.218,.465,.229);
 soft(elbow,leather,0,-.395,-.032,.236,.245,.25);
 const thigh=group(belt,side*.184,0,0),knee=group(thigh,0,-.47,0),boot=group(knee,0,-.4,0);
 soft(thigh,navy,0,-.21,0,.31,.58,.37);
 box(thigh,trimBlue,side*.155,-.232,0,.022,.398,.062);
 oval(knee,uniform,0,-.134,0,.29,.573,.313);
 soft(knee,leather,0,-.327,0,.249,.27,.311);
 soft(boot,leather,0,-.078,-.093,.281,.264,.51);
 box(boot,trimBlue,0,-.166,-.083,.281,.055,.511);
 policeLimbs.push({side,arm,elbow,thigh,knee,boot})
}
const copShadow=shadow(scene,0,.222,0,2.45,2.4);
const syncOfficer=animateRig(officer,true),syncRunner=animateRig(pivot);
let previousWear=-1;
function runOfficer(st,gap){
 const phase=st.policePhase??1.6,reach=st.crash,px=st.policeX??-.92;
 officer.position.set(px,.045,gap);
 copShadow.position.set(px,.222,gap);
 officer.rotation.y=Math.max(-.42,Math.min(.42,(px+.92-st.x)*.24));
 belt.position.y=1.065+.062*Math.cos(phase*2);
 vest.rotation.set(-.23-st.pressure*.1,.18*Math.sin(phase),.04*Math.cos(phase));
 patrolCap.rotation.x=.19+.05*Math.cos(phase*2);
 for(const {side,arm,elbow,thigh,knee,boot} of policeLimbs){
  const t=phase+(side<0?pi:0),w=Math.sin(t);
  thigh.rotation.x=.28+.87*w;
  knee.rotation.x=-.27-.95*Math.max(0,Math.cos(t))-.33*(1-w);
  boot.rotation.x=-.17-.42*Math.max(0,Math.cos(t));
  arm.rotation.x=(-.19-.92*w)*(1-reach)+1.7*reach;
  arm.rotation.z=side*.13;
  elbow.rotation.x=(1.29-.23*w)*(1-reach)
 }
}

const bubble=group(body,0,1.22,0);
const shieldMat=new T.MeshBasicMaterial({color:0x5affe4,transparent:true,depthWrite:false,opacity:.10,blending:T.AdditiveBlending});
mesh(bubble,new T.SphereGeometry(1,24,18),shieldMat,0,0,0,1.04,1.39,1);
const outline=new T.MeshBasicMaterial({color:0x72ffbf,transparent:true,opacity:.71,depthWrite:false});
mesh(bubble,new T.TorusGeometry(1,.014,6,56),outline,0,0,0,.99,1.34,1);
const jets=group(body);
for(const s of [-1,1]){
 const j=group(jets,s*.37,1.29,.29);
 soft(j,ink,0,0,0,.212,.46,.23);
 cyl(j,white,0,-.174,0,.217,.079,.219);
 const fire=mesh(j,new T.ConeGeometry(.106,1.75,9),flat(0xff54aa),0,-.46,.56,1,1,1);
 fire.rotation.x=pi*.657;
 glow(j,0,-.25,.26,1.01,1.81,0xff159b,.89);
}
let blob=shadow(scene,0,.22,0,2.45,2.3);
// Use a single draw even when a turbo strike lights up all 50 sparks.
const sparks=new T.InstancedMesh(cube,unlit,50);
sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
sparks.frustumCulled=false;
sparks.count=0;
scene.add(sparks);
const particles=Array.from({length:50},()=>{
 const m=new T.Object3D();
 m.scale.set(.055,.11,.055);
 m.vel=new T.Vector3();m.life=0;
 return m
});
let pc=0;
function burst(x,y,z,n,color=amber){
 for(let i=0;i<n;i++){
  const m=particles[pc++%particles.length];
  m.tint=color===true?cyan:color;
  m.position.set(x,y,z);
  m.vel.set((rnd()-.5)*4,rnd()*4-1,rnd()*3);
  m.life=.16+rnd()*.29
 }
}
function updateSparks(dt){
 let count=0;
 for(const m of particles){
  if(m.life<=0)continue;
  m.life-=dt;
  m.position.addScaledVector(m.vel,dt);m.vel.y-=dt*5;
  m.rotation.x+=dt*13;m.rotation.z+=dt*7;
  m.updateMatrix();
  sparks.setMatrixAt(count,m.matrix);sparks.setColorAt(count++,m.tint.color)
 }
 sparks.count=count;sparks.visible=count>0;
 if(count){
  sparks.instanceMatrix.needsUpdate=true;
  sparks.instanceColor.needsUpdate=true
 }
}
let lastSky;
let W,H,mw,mh,mt,wide,ratio,quality=1,sharp=false;
function resize(view=screen,detail=sharp){
 sharp=!!detail;
 screen=view;
 W=screen.w;H=screen.h;wide=W/H;const cap=sharp?3600000:software?440000*quality:2200000*quality;
 const desired=sharp?Math.max(1.42,Math.min(2.6,screen.dpr)):Math.max(1.08,Math.min(2.1,screen.dpr));
 ratio=Math.min(Math.sqrt(cap/(W*H)),desired*(sharp?1:quality));
 renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);
 camera.aspect=wide;camera.fov=wide<1?76:61;camera.updateProjectionMatrix();
 [mw,mh,mt]=mirrorRect(W,H);

 rear.aspect=mw/mh;rear.updateProjectionMatrix()
}
resize();
// Both views use the same transforms. Update once before the two draws.
scene.matrixWorldAutoUpdate=false;
function render(st,dt){
 const {x,slide,jump,phase,lean,metres,time,pressure,crash,boost=0}=st;
 if(sharp!==!!st.sharp){sharp=!!st.sharp;resize()}
 const outfit=outfits[st.wear||0];jacket.color.set(outfit.jacket);hood.color.set(outfit.hood);
 bubble.visible=!!st.shield;bubble.rotation.x=-.42;bubble.position.y=1.22-slide*.61;bubble.scale.y=1-slide*.53;
 jets.visible=!!st.turbo;jets.scale.y=1+.03*Math.sin(time*55);
 if(jets.visible)burst(x,.63+jump,.65,1,true);
 streaks.position.z=metres*1.9%18;streaks.material.opacity=.13+boost*.5+pressure*.5+Math.min(.24,metres*.00024);
 const cycle=(1-Math.cos(metres*.0055))*.5;
 const dusk=st.neon?1-.22*cycle:cycle;
 if(lastSky!==!!st.neon){
 lastSky=!!st.neon;
 cyan.color.setHex(st.neon?0x36efff:0x65ffff);
 amber.color.setHex(st.neon?0xff69c9:0xffb415);
 sky.material.color.setHex(st.neon?0x8480ff:0xffffff);
 rim.color.setHex(st.neon?0x17e5ff:0xff7e3b);
 rim.intensity=st.neon?3.6:2.6;
 asphalt.color.setHex(st.neon?0x968ddf:0xffffff);
 }
 const rush=Math.min(1,metres/1100);
 const fov=(wide<1?76:61)+rush*3+boost*5;
 if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
 haze.material.opacity=dusk*.67;scene.fog.color.copy(peach).lerp(blueHour,dusk);
 for(const mat of cityMats)mat.color.setRGB(1-.56*dusk,.94-.42*dusk,.95+.18*dusk);
 sun.intensity=2.3-dusk*.98;ambient.intensity=1.45-dusk*.4;
 track.position.z=12+metres%len;track2.position.z=track.position.z-len;
 body.position.set(x,jump+.034,0);body.rotation.z=lean*.17;body.rotation.y=lean*.16;
 blob.position.x=x;blob.scale.x=2.45-jump*.41;
 const p=phase,bend=Math.min(1,jump*1.66);
 hips.position.y=1.064+.061*Math.cos(p*2)-slide*.68;
 spine.rotation.x=-.248+.035*Math.sin(2*p)-slide*.91;spine.rotation.y=.177*Math.sin(p);
 head.rotation.x=.18+slide*.68;
 for(let {s,arm,elbow,thigh,knee,foot} of limbs){
 let t=p+(s>0?pi:0),wave=Math.sin(t);
 thigh.rotation.x=T.MathUtils.lerp(.29+.89*wave,bend*(s>0?1.17:.32),bend)*(1-slide)+slide*1.36;
 knee.rotation.x=(-.23-.99*Math.max(0,Math.cos(t))-.28*(1-wave)-bend*.4)*(1-slide)-slide*.23;
 foot.rotation.x=-.16-.49*Math.max(0,Math.cos(t));
 arm.rotation.x=-.15-.97*wave-slide*.65;
 arm.rotation.z=s*(.13+bend*1.12+slide*.63);
 elbow.rotation.x=1.28-bend*.76-slide*.99+.15*wave
 }
 updateSparks(dt);
 const gap=st.policeGap??startGap;
 runOfficer(st,gap);

 hunter.position.set(x+1.01,0,Math.max(gap+3.4,10-3*pressure));
 const close=1-T.MathUtils.smoothstep(gap,2.4,5.7);
 scene.background.copy(scene.fog.color);
 let dist=wide<1?Math.max(6.25,2.72/wide+.78):6.04;
 camera.position.set(x*.78,(wide<1?4.94:4.48)+jump*.22+.017*Math.cos(2*p)-.29*close,dist+boost*.64+close*1.75);
 camera.rotation.set(-(wide<1?.229:.222)+slide*.026-.018*close,0,lean*.034);
 scene.updateMatrixWorld();
 syncOfficer(false);
 syncRunner(st.wear!==previousWear);previousWear=st.wear;
 renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);renderer.clear();renderer.render(scene,camera);
 // Mirror sees the officer and express on layer 2.
 rear.position.set(x,1.28,-3.54-crash*.88);rear.rotation.set(0,pi,0);
 renderer.setScissorTest(true);renderer.setScissor((W-mw)/2,H-mt-mh,mw,mh);renderer.setViewport((W-mw)/2,H-mt-mh,mw,mh);
 renderer.clear();renderer.render(scene,rear);renderer.setScissorTest(false)
}
return {setAtlas,borrow,free,burst,render,resize,placeCoins,reduce(){if(!sharp&&quality>.62){quality*=.90;resize()}}}
}
