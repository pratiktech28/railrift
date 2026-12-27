const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined,
    args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=user-gesture-required']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    if (!process.env.GAME_URL) {
      await page.route('https://demo.test/**', r => r.fulfill({path: path.join('dist',new URL(r.request().url()).pathname)}));
    }
    await page.addInitScript(() => {
      const original = AudioBufferSourceNode.prototype.start;
      window.starts = [];
      AudioBufferSourceNode.prototype.start = function(when, offset) {
        const meter = this.context.createAnalyser();
        this.connect(meter);
        window.level = () => {
          const data = new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(data);
          return data.reduce((peak,x) => Math.max(peak,Math.abs(x)),0);
        };
        starts.push({loop:this.loop, length:this.buffer.duration, offset});
        return original.apply(this,arguments);
      };
    });
    await page.goto(process.env.GAME_URL || 'https://demo.test/index.html',{timeout:60000});
    await page.waitForSelector('body[data-ready=true]',{timeout:60000});
    // Freeze game physics to keep the runner safe while testing audio in real time.
    await page.evaluate(() => {window.requestAnimationFrame=()=>1});
    const tap = async id => {
      const r = await page.locator('#'+id).boundingBox();
      await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    };
    const check = async state => page.waitForFunction(s=>document.getElementById('audio').dataset.music===s,state,{polling:80});
    const audible = async () => {
      await check('playing');
      await page.waitForFunction(()=>window.level && level()>.025,null,{polling:80});
    };
    await check('idle');
    await tap('go'); await audible();
    await tap('stop'); await check('idle');
    await page.waitForTimeout(220);
    assert.equal(await page.evaluate(()=>level()),0);
    await tap('again'); await audible();
    await tap('audio'); await check('muted');
    await page.waitForTimeout(220);
    assert.equal(await page.evaluate(()=>level()),0);
    await tap('audio'); await audible();
    const starts = await page.evaluate(()=>window.starts);
    assert.equal(starts.length,3);
    assert.ok(starts.every(s => s.loop && Math.abs(s.length-48)<.06));
    assert.ok(starts[0].offset===0 && starts[1].offset>0 && starts[2].offset>starts[1].offset);
    assert.deepEqual(errors,[]);
    console.log('PASS song, pause, resume, mute and unmute',starts);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
