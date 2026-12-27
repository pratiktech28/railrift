const {chromium}=require('playwright'),fs=require('fs'),es=require('esbuild'),assert=require('assert');
(async()=>{
const body=es.buildSync({stdin:{contents:fs.readFileSync('main.js','utf8').trimEnd().slice(0,-1)+
  `;window.use=activate;window.collide=hit;window.layout=()=>{objects=[];spawn("pipes",-1,8);spawn("laser",0,10);spawn("crate",1,9);spawn("express",-1,13);spawn("shield",0,4);spawn("turbo",1,5);spawn("magnet",-1,4);activate("shield");draw(0)};window.setDistance=v=>{objects=[];st.metres=v;next=v+35;st.checkpoints=Math.floor(v/100)};window.state=()=>st;window.advance=t=>{for(let a=0;a<t*120;a++)step(1/120);draw(0);if(st.crash>=1&&mode==="play")finish()};window.obs=()=>objects.map(({kind,z,lane})=>({kind,z,lane}));}`,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text;
const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const page=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>console.log(m.type(),m.text().slice(0,120)));
await page.route('https://demo.test/**',r=>r.request().url().endsWith('index.html')?r.fulfill({body:fs.readFileSync('dist/index.html','utf8').replace(/<script id="engine">[\s\S]*?<\/script>/,()=>'<script id="engine">'+body+'</script>'),contentType:'text/html'}):r.fulfill({path:process.cwd()+'/dist/'+r.request().url().split('/').pop()}));
await page.addInitScript(()=>{if(!localStorage.getItem("rr.gear"))localStorage.setItem("rr.coins","125")});await page.goto("https://demo.test/index.html");await page.waitForSelector("body[data-ready=true]");await page.evaluate(()=>{window.requestAnimationFrame=()=>1});
const press=async id=>page.evaluate(id=>document.getElementById(id).click(),id);
const advance=async t=>page.evaluate(t=>advance(t),t),state=async()=>page.evaluate(()=>state());
const mode=async m=>assert.equal(await page.getAttribute('body','data-state'),m);
const swipe=async(x,y)=>page.evaluate(([x,y])=>{for(let t of ['pointerdown','pointermove','pointerup'])document.body.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:5,pointerType:'touch',isPrimary:true,clientX:t==='pointerdown'?170:170+x,clientY:t==='pointerdown'?415:415+y}))},[x,y]);
const shot=async name=>{await page.waitForTimeout(440);await page.screenshot({path:'/tmp/'+name+'.jpg',quality:88})};
await shot('homeplus');
await press('night');
assert.equal(await page.getAttribute('body','data-sky'),'neon');
await press('gear');await mode('gear');await shot('geartest');
await page.evaluate(()=>{document.querySelector('[data-index="1"]').click()});
await page.evaluate(()=>document.querySelector('[data-index="1"]').click());await press('resolution');await press('back');await mode('menu');
assert.equal(await page.textContent('#money'),'25');
await press('go');await mode('play');
assert.equal((await state()).wear,1);assert.equal((await state()).sharp,true);
await advance(.23);await shot('runplus');await advance(.96);
assert((await state()).double>0);
const current=await state();
assert.equal(current.neon,true);
assert.equal(await page.textContent('#score'),String(Math.floor(current.metres)+10*current.coins));
await page.evaluate(()=>{window.use('shield');window.use('turbo')});await advance(.45);
await shot('turbo');
await advance(2);assert((await state()).pressure===0);
await advance(2.8);assert((await state()).shield===1);assert((await state()).inv>0);await advance(.55);assert.equal((await state()).inv,0);
await page.evaluate(()=>{window.collide()});assert((await state()).shield===0);assert.equal((await state()).pressure,0);
await press('stop');await press('menu');await page.setViewportSize({width:1152,height:648});
await press('go');
await page.evaluate(()=>{window.layout()});await shot('newmodels');
await page.evaluate(()=>{window.setDistance(1060)});await advance(.045);
assert((await state()).speed>25);await shot('late');
console.log('PASS purchase + sharp, double, turbo, shield, speed');
await press('stop');await press('menu');
const high=await page.textContent('#high');
assert.notEqual(high,'0');
await page.reload();
assert.equal(await page.textContent('#high'),high);
assert.equal(await page.getAttribute('#night','aria-pressed'),'true');
await page.waitForSelector('body[data-ready=true]');await press('gear');assert.equal(await page.getAttribute('[data-index="1"]','aria-pressed'),'true');assert.equal(await page.textContent('#resolution strong'),'Sharp');console.log('PASS purchase persisted');
assert.equal(errors.length,0,errors.join());
} finally{await b.close()}
})()
