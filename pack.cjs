const fs=require('fs');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css').replaceAll('src:url','font-display:swap;src:url')+'</style>');
html=html.replace('<script src="game.js" defer></script>',()=>`<div id="busy" role="status">STARTING RUN…</div>
<script>document.getElementById('go').onclick=()=>{window.earlyPlay=true;document.body.classList.add('preparing')}</script>
<script id="engine">${read('game.js').replace(/<\/script/gi,'<\\/script')}</script>`);
fs.writeFileSync('dist/index.html',html);
