// The build supplies YunduoAssets. The renderer needs no Node, filesystem or IPC access.
let stage, panel;
module.exports = {
  start(api) {
    if (window !== window.top || api.process !== 'renderer' ||
        /(?:detached-window|graphics-prewarmer)\.html$/.test(location.pathname)) return;
    const options = api.storage.get('options', { level:25, intro:true, motion:true });
    stage = mountYunduo({
      desktop:true, options,
      asset(name) {
        const data = YunduoAssets[name];
        const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(data)
          : Uint8Array.from(atob(data), c => c.charCodeAt(0));
        return new Blob([bytes], { type: name.endsWith('.mp4') ? 'video/mp4' : 'application/octet-stream' });
      }
    });
    panel = api.settings?.register({
      id: 'silver', title: '云朵初醒 · 银线',
      description: '每次打开窗口播放一次。系统开启减少动态效果时只显示静态背景。',
      render(root) {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:8px 0;';
        root.append(row);
        for (const [key, title] of [['intro','启动片头'],['motion','背景动作'],['level','背景浓度']]) {
          const label = document.createElement('label');
          label.style.cssText = 'display:flex;align-items:center;gap:6px;';
          const el = document.createElement(key === 'level' ? 'select' : 'input');
          if (key === 'level') {
            for (const v of [0,14,25,36]) el.add(new Option(v + '%', v));
            el.value = String(options.level);
          } else {
            el.type = 'checkbox';
            el.checked = options[key];
          }
          el.onchange = () => {
            options[key] = key === 'level' ? Number(el.value) : el.checked;
            api.storage.set('options', options);
            stage?.update(options);
          };
          label.append(title, el);
          row.append(label);
        }
        return () => row.remove();
      }
    });
  },
  stop() {
    stage?.dispose();
    panel?.unregister();
    stage = panel = null;
  }
};
