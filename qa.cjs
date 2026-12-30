const {chromium}=require('playwright'),fs=require('fs'),es=require('esbuild'),assert=require('assert');
(async()=>{
const body=es.buildSync({stdin:{contents:fs.readFileSync('main.js','utf8').trimEnd().slice(0,-1)+
  ';window.approach=z=>{for(let n=0;st.metres<z-4.5&&n<600;n++)step(1/120)};window.state=()=>st;window.advance=t=>{for(let a=0;a<t*120;a++)step(1/120);draw(0);if(st.crash>=1&&mode==="play")finish()};window.obs=()=>objects.map(({kind,z,lane})=>({kind,z,lane}));}',resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text;
const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const page=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>console.log(m.type(),m.text().slice(0,120)));
await page.route('https://demo.test/**',r=>r.request().url().endsWith('index.html')?r.fulfill({body:fs.readFileSync('dist/index.html','utf8').replace(/<script id="engine">[\s\S]*?<\/script>/,()=>'<script id="engine">'+body+'</script>'),contentType:'text/html'}):r.fulfill({path:process.cwd()+'/dist/'+r.request().url().split('/').pop()}));
await page.goto("https://demo.test/index.html");await page.waitForSelector("body[data-ready=true]");await page.evaluate(()=>{window.requestAnimationFrame=()=>1});
const press=async id=>page.evaluate(id=>document.getElementById(id).click(),id);
const advance=async t=>page.evaluate(t=>advance(t),t),state=async()=>page.evaluate(()=>state());
const mode=async m=>assert.equal(await page.getAttribute('body','data-state'),m);
const swipe=async(x,y)=>page.evaluate(([x,y])=>{for(let t of ['pointerdown','pointermove','pointerup'])document.body.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:5,pointerType:'touch',isPrimary:true,clientX:t==='pointerdown'?170:170+x,clientY:t==='pointerdown'?415:415+y}))},[x,y]);
const focused=()=>page.evaluate(()=>document.activeElement.id);
await press('how');await mode('help');
await page.keyboard.press('Tab');assert.equal(await focused(),'back');
await page.keyboard.press('Shift+Tab');assert.equal(await focused(),'again');
await page.keyboard.press('Escape');assert.equal(await focused(),'how');
await press('gear');await press('resolution');assert.equal(await focused(),'resolution');
await press('resolution');await press('back');assert.equal(await focused(),'gear');
await mode('menu');
await press('go');await mode('play');await advance(2.45);
await swipe(0,-80);await advance(.34);assert((await state()).jump>1.7);await advance(.65);assert.equal((await state()).pressure,0);
await swipe(91,0);await advance(.25);assert.equal((await state()).x,3.25);
let gate=await page.evaluate(()=>obs().find(o=>o.kind==='slide'));
await page.evaluate(z=>approach(z),gate.z);await swipe(0,95);await advance(.35);
assert((await state()).slide>.9);assert.equal((await state()).pressure,0);
await advance(.86);assert((await state()).magnet>0);console.log('PASS swipe jump, switch, slide, magnet',await state());
await press('stop');await mode('pause');await press('again');await mode('play');
await page.keyboard.press('ArrowLeft');await advance(.25);assert.equal((await state()).x,0);
await page.keyboard.press('ArrowUp');await advance(.32);assert((await state()).jump>1.6);
await page.keyboard.press('Escape');await mode('pause');await press('menu');await mode('menu');await page.keyboard.press('Space');
await advance(3.25);assert((await state()).pressure>0);await advance(3.3);await mode('end');await page.screenshot({path:'/tmp/end.jpg'});await page.waitForTimeout(300);
await press('again');await mode('play');assert.equal((await state()).metres,0);await press('stop');await press('menu');await page.reload();assert.notEqual(await page.textContent('#record'),'0 m');
assert.equal(errors.length,0,errors.join());console.log('PASS keyboard, pause/resume, two collisions, end/retry, record on reload');
} finally{await b.close()}
})()
