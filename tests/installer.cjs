// Windows integration test. The child sees a private APPDATA with an inert loader marker.
const { resolve, join } = require('node:path');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } = require('node:fs');
const assert = require('node:assert/strict');
if (process.platform !== 'win32') process.exit(0);
const cwd = resolve('dist/Yunduo-Silver-Desktop');
const appdata = mkdtempSync(resolve('dist/安装测试 '));
const layer = join(appdata,'codex-plusplus');
const installed = join(layer,'tweaks/io.github.dif8.yunduo-silver');
const runtime = join(layer,'runtime');
const env = { ...process.env };
for (const key in env) if (key.toUpperCase()==='APPDATA') delete env[key];
env.APPDATA = appdata;
function run(name, input) {
  const result = spawnSync(process.env.ComSpec,['/d','/c',name], {
    env, cwd, input, encoding:'utf8', timeout:12000, windowsHide:true
  });
  if (result.error) throw result.error;
  if (result.status || result.stderr.trim()) throw Error(result.stdout + result.stderr);
}
run('install.cmd','N\r\n');
assert.equal(existsSync(layer),false);
mkdirSync(runtime,{recursive:true});
writeFileSync(join(runtime,'preload.js'),'// inert test marker');
run('install.cmd','\r\n');
assert.deepEqual(readFileSync(join(installed,'index.js')),readFileSync(join(cwd,'plugin/index.js')));
writeFileSync(join(installed,'unrelated.txt'),'keep');
run('install.cmd','\r\n');
run('uninstall.cmd','Y\r\n');
assert.equal(existsSync(join(installed,'index.js')),false);
assert.equal(readFileSync(join(installed,'unrelated.txt'),'utf8'),'keep');
assert.equal(existsSync(join(runtime,'preload.js')),true);
console.log('PASS sandboxed install, update and uninstall');
