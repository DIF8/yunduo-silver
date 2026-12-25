const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { createHash } = require('node:crypto');
const text = path => readFileSync(path, 'utf8');
const m = runInNewContext(text('src/motion.js') + '\nYunduoMotion;');
const data = runInNewContext(text('src/portrait.js') + '\nYunduoPortrait;',
  { Blob, DecompressionStream, Uint8Array, DataView });

test('the release ships the unmodified assets', () => {
  const hashes = {
    'SilverLayer.mp4': '2f0292f90f442c697bb116e144ea1bf8d2cc91df8633f16077e60f9bfb79ac12',
    'Yunduo.dat': '5cc7610ef991104baa44f2f2adccaaa76bef338bec23ed7c00b609531416a808'
  };
  for (const [name, expected] of Object.entries(hashes)) {
    const buf = readFileSync('assets/' + name);
    assert.equal(createHash('sha256').update(buf).digest('hex'), expected);
  }
});
test('portrait validates headers and loads all painted poses', async () => {
  const blob = new Blob([readFileSync('assets/Yunduo.dat')]);
  const {base,poses} = await data.unpack(blob);
  assert.equal(base.length, 1440*810*4);
  assert.equal(poses.length,15);
  assert.equal(poses[14].length, 424*268*4);
  assert.notDeepEqual(poses[0],poses[14]);
  await assert.rejects(data.unpack(new Blob([new Uint8Array([3,0])])));
});
test('ring stays registered to the portrait and clears every corner', () => {
  for (const [w,h] of [[1920,1080],[860,800],[2560,900],[420,880]]) {
    const {cx,cy,r,x,y,scale} = m.camera(w,h,1.30);
    assert.equal((cx-x)/scale,1572);
    assert.ok(Math.abs((cy-y)/scale-790) < 1e-8);
    assert.ok(r > Math.hypot(cx,cy));
    assert.equal(m.camera(w,h,0).r,0);
  }
});
test('three blinks per cycle, pinned face, moving tips', () => {
  for (const t of [2.19,6.70,10.16]) {
    assert.equal(m.eyelid(t),14);
    assert.equal(m.eyelid(t+12),14);
  }
  assert.equal(m.eyelid(4.5),0);
  assert.equal(m.wind(780,180)[0],0);
  assert.ok(m.wind(380,415)[0] > 1);
});
test('smooth fade terminates exactly at the selected level', () => {
  for (const level of [0,.14,.25,.36]) {
    let previous = .93;
    for (let i=0; i<=320; i++) {
      const a = m.opacity(i/100, level);
      assert.ok(a <= previous && a >= level - 1e-9);
      previous = a;
    }
    assert.ok(Math.abs(previous-level)<1e-9);
  }
});
test('only chatgpt.com and local preferences, renderer-only desktop', () => {
  const web = JSON.parse(text('manifest.json')), desktop = JSON.parse(text('desktop/manifest.json'));
  assert.deepEqual(web.permissions,['storage']);
  assert.deepEqual(web.content_scripts[0].matches,['https://chatgpt.com/*']);
  assert.equal(web.background,undefined);
  assert.equal(web.version,desktop.version);
  assert.equal(desktop.scope,'renderer');
  assert.deepEqual(desktop.permissions,['settings']);
});
