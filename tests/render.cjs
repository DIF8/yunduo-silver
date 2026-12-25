// All external page requests are fulfilled with a local fixture, never a user's chat.
const { chromium } = require('playwright-core');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const extension = resolve('dist/Yunduo-Silver-Web');
const preview = pathToFileURL(resolve('dist/Yunduo-Silver-Desktop/preview.html')).href;
const errors = [];
async function exercise() {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless:true, viewport:{width:1280,height:760},
    args:['--disable-extensions-except=' + extension,'--load-extension=' + extension,
          '--enable-unsafe-swiftshader'],
    ...(process.env.TEST_CHROME ? { executablePath:process.env.TEST_CHROME } : {})
  });
  try {
    await context.route(/^https?:/, route => route.fulfill({
      contentType:'text/html', body:'<!doctype html><title>Fixture</title><body style="background:#16151d"><input id="edit"></body>'
    }));
    const tab = context.pages()[0];
    tab.on('pageerror', e => errors.push(String(e)));
    tab.on('console', msg => { if (msg.type()==='error') console.error(msg.text()); });
    tab.setDefaultTimeout(18000);
    // Retain a test-only reference, without exposing a production API.
    await tab.addInitScript(() => {
      const attach = Element.prototype.attachShadow;
      Element.prototype.attachShadow = function(opts) {
        const shadow = attach.call(this,opts);
        if (this.id === 'yunduo-silver') window.testRoot = shadow;
        return shadow;
      };
    });
    await tab.goto(preview);
    await tab.waitForFunction(() => window.testRoot?.querySelector('video')?.currentTime > 0.25);
    await tab.evaluate(() => stage.ready);
    const status = await tab.evaluate(() => {
      const v = testRoot.querySelector('video');
      v.pause();
      v.currentTime = 5.8;
      return { width:v.videoWidth, duration:v.duration, muted:v.muted,
        gpu:!!testRoot.querySelector('canvas').getContext('webgl2') };
    });
    assert.equal(status.width,1920);
    assert.equal(status.muted,true);
    assert.equal(status.duration,8.5);
    console.log('Video',status);
    await tab.waitForFunction(() => testRoot.querySelector('video').readyState >= 2);
    await tab.screenshot({ path:'dist/intro.png' });
    await tab.evaluate(() => { testRoot.querySelector('video').currentTime=7.86; });
    await tab.waitForFunction(() => parseFloat(testRoot.firstChild.style.opacity) > .45 &&
      testRoot.querySelector('video').readyState >= 2);
    await tab.screenshot({ path:'dist/sweep.png' });
    await tab.evaluate(() => testRoot.querySelector('video').play());
    await tab.waitForFunction(() => !testRoot.querySelector('button') &&
      Math.abs(Number(testRoot.firstChild.style.opacity)-.25)<.0001);
    await tab.screenshot({ path:'dist/ambient.png' });
    await tab.fill('input','输入测试');
    assert.equal(await tab.inputValue('input'),'输入测试');
    await tab.click('[data-level="14"]');
    await tab.waitForFunction(() => Math.abs(Number(testRoot.firstChild.style.opacity)-.14)<.0001);
    await tab.setViewportSize({width:800,height:850});
    await tab.waitForFunction(() => testRoot.querySelector('canvas').style.height === '450px');
    await tab.click('#replay');
    await tab.waitForFunction(() => testRoot.querySelector('video')?.currentTime > .05);
    await tab.keyboard.press('Escape');
    await tab.waitForFunction(() => !testRoot.querySelector('button'));
    await tab.click('#replay');
    await tab.waitForFunction(() => !!testRoot.querySelector('button'));
    await tab.mouse.click(200,350);
    await tab.waitForFunction(() => !testRoot.querySelector('button'));
    await tab.emulateMedia({reducedMotion:'reduce'});
    await tab.evaluate(() => { play(); return stage.ready; });
    assert.equal(await tab.evaluate(() => !!testRoot.querySelector('button')),false);
    await tab.evaluate(() => { module.exports.stop(); });
    assert.equal(await tab.locator('#yunduo-silver').count(),0);
    const preferences = await tab.evaluate(async () => {
      const prefs = { level:25, intro:false, motion:true };
      const panel = document.createElement('div');
      let removed = false, saved = 0;
      module.exports.start({
        process:'renderer',
        storage:{ get:()=>prefs, set:(key, options) => { saved = options.level; } },
        settings:{ register:section => {
          const unmount = section.render(panel);
          return { unregister() { unmount(); removed = true; } };
        }}
      });
      await stage.ready;
      const select = panel.querySelector('select');
      select.value = '36';
      select.dispatchEvent(new Event('change'));
      await new Promise(requestAnimationFrame);
      const value = testRoot.firstChild.style.opacity;
      module.exports.stop();
      return [saved,Number(value),removed,panel.childElementCount];
    });
    assert.deepEqual(preferences,[36,.36,true,0]);
    await tab.emulateMedia({reducedMotion:'no-preference'});
    await tab.evaluate(async () => {
      const broken = mountYunduo({ desktop:true, asset:async () => new Blob(['corrupt']) });
      await broken.ready;
    });
    await tab.waitForFunction(() => !document.getElementById('yunduo-silver') || !testRoot.querySelector('button'));
    assert.deepEqual(errors,[]);
    console.log('PASS desktop preview, fade, inputs, resize, skip, reduced motion, cleanup, corrupt media');
    if (process.env.TEST_DESKTOP_ONLY) return;
    await tab.goto('https://chatgpt.com/');
    await tab.waitForSelector('#yunduo-silver');
    await tab.waitForFunction(() => document.elementFromPoint(100,200)?.id === 'yunduo-silver');
    await tab.mouse.click(100,200);
    await tab.waitForFunction(() => document.elementFromPoint(100,200)?.id !== 'yunduo-silver');
    await tab.waitForTimeout(650);
    await tab.screenshot({path:'dist/extension.png'});
    await tab.fill('#edit','test');
    assert.equal(await tab.inputValue('#edit'),'test');
    await tab.evaluate(() => history.pushState(null,'','/c/example'));
    assert.equal(await tab.locator('#yunduo-silver').count(),1);
    await tab.evaluate(() => history.pushState(null,'','/settings'));
    await tab.waitForSelector('#yunduo-silver',{state:'hidden'});
    await tab.evaluate(() => history.pushState(null,'','/c/example'));
    await tab.waitForSelector('#yunduo-silver',{state:'visible'});
    await tab.goto('https://chatgpt.com/auth/login');
    assert.equal(await tab.locator('#yunduo-silver').count(),0);
    await tab.goto('https://example.com/');
    assert.equal(await tab.locator('#yunduo-silver').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS unpacked browser extension, route scope, skip and pointer passthrough');
  } finally { await context.close(); }
}
exercise().catch(err => { console.error(err); process.exitCode = 1; });
