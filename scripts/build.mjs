import { readFileSync as read, writeFileSync as write, mkdirSync, copyFileSync as copy } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const desktop = 'dist/Yunduo-Silver-Desktop';
const web = 'dist/Yunduo-Silver-Web';
const plugin = desktop + '/plugin';
const files = ['src/motion.js','src/portrait.js','src/stage.js','desktop/entry.js'];
const media = ['SilverLayer.mp4','Yunduo.dat'];
for (const dir of [plugin,web + '/src',web + '/assets']) mkdirSync(dir,{recursive:true});
const assets = Object.fromEntries(media.map(name => [name,read('assets/' + name).toString('base64')]));
const engine = files.map(path => read(path,'utf8')).join('\n\n');
write(plugin + '/index.js', engine + '\nconst YunduoAssets = ' + JSON.stringify(assets) + ';\n');
copy('desktop/manifest.json', plugin + '/manifest.json');
copy('assets/eye.png', plugin + '/eye.png');
copy('LICENSE', plugin + '/LICENSE');
copy('desktop/preview.html', desktop + '/preview.html');
for (const file of ['loader.txt','installed.txt']) copy('desktop/' + file,desktop + '/' + file);
for (const file of ['install.cmd','uninstall.cmd'])
  write(desktop + '/' + file, read('desktop/' + file,'utf8').replace(/\r?\n/g,'\r\n'));
for (const file of ['manifest.json', ...files.slice(0,3), 'src/browser.js','src/popup.html','src/popup.js',
                    'assets/eye.png', ...media.map(x => 'assets/' + x)]) copy(file, web + '/' + file);
for (const dir of [desktop,web]) {
  mkdirSync(dir + '/docs',{recursive:true});
  for (const file of ['LICENSE','README.md','docs/sweep.png','docs/ambient.png']) copy(file,dir + '/' + file);
}
console.log('Built desktop and web bundles in dist/');
