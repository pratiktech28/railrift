export const outfits=[
 {name:'Sunset',price:0,jacket:0xff4c09,hood:0x008996},
 {name:'Glacier',price:100,jacket:0x24dcff,hood:0x212350},
 {name:'Voltage',price:300,jacket:0xc384ff,hood:0xff2162},
 {name:'Gold rush',price:650,jacket:0xffc019,hood:0x211634}
];
export const powers={
 double:{name:'Double coins',short:'2×',time:9,color:'#ffc627'},
 magnet:{name:'Magnet',short:'MAG',time:8,color:'#40efff'},
 shield:{name:'Shield',short:'GUARD',time:1,color:'#7affb2'},
 turbo:{name:'Turbo',short:'RUSH',time:5,color:'#ff66be'}
};
export const cruise=d=>12.7+16.3*(1-Math.exp(-d/495));
export function ahead(o,d){
 // The express meets the player at the gate even as their speed changes.
 return o.kind==='express'?d+Math.min(10,d*.42):d
}
export const long=k=>k==='train'||k==='express';
export const low=k=>k==='jump'||k==='pipes'||k==='works';
export const high=k=>k==='slide'||k==='laser'||k==='shutter';
export function gate(row,from,k,rng=Math.random){
 // Pick the coin route before filling the adjacent lanes. Each gate is
 // reachable with one move. Crossings always have a clear landing lane.
 let to=from,roll=rng(),a=roll<.32?'jump':roll<.57?'slide':'change';
 if(row<10)a=['jump','change','slide','change','jump','slide','change','jump','change','slide'][row];
 let block=[];
 const alt=()=>['train','crate','jump','slide','pipes','laser','works','shutter'][Math.floor(rng()*8)];
 if(a==='change'){
  to=from===0?(row===1?1:rng()<.5?-1:1):0;
  const kind=row===1?'train':row===3?'crate':row===6?'express':rng()<.39?'express':rng()<.48?'crate':'train';
  block.push([kind,from,k])
 }else {
  if(row===4||row===5)a=a==='jump'?'pipes':'laser';
  if(row===7)a='works';
  if(row===9)a='shutter';
  if(row>9&&rng()<.66)a=a==='jump'?(rng()<.5?'pipes':'works'):(rng()<.5?'laser':'shutter');
  block.push([a,to,k])
 }
 for(let side=-1;side<=1;side++){
  if(side===from||side===to)continue;
  if(row===2)block.push([side===0?'works':'shutter',side,k]);
  else if(row>2&&rng()<Math.min(.98,.74+k/1550))block.push([alt(),side,k])
 }
 return {block,to,a}
}

// Leave time for one jump and recovery between successive gates.
// Turbo temporarily shortens that interval but also prevents damage.
export function spacing(row,k,rng=Math.random){
 const tutorial=row<3;
 const seconds=(tutorial?1.12:1.02)+(tutorial?.43:.34)*Math.exp(-k/400);
 return Math.max(tutorial?24:21,cruise(k)*seconds)+rng()*(tutorial?3:1.8)
}
export const award=(checkpoint,clean)=>20+(clean?15:0)+(checkpoint%5===0?60:0);
export const booster=row=>row>=2&&row%2===0?['magnet','shield','turbo','double'][(row/2-1)%4]:null;
