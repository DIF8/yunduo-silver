(() => {
  if (window !== window.top || !/^\/(?:$|c\/|g\/|codex(?:\/|$)|project\/|t\/)/.test(location.pathname)) return;
  const start = async () => {
    const options = await chrome.storage.local.get({ level:25, intro:true, motion:true });
    const stage = mountYunduo({
      options,
      async asset(name) {
        const res = await fetch(chrome.runtime.getURL('assets/' + name));
        if (!res.ok) throw Error('Asset load failed');
        return res.blob();
      }
    });
    chrome.storage.local.onChanged.addListener(changes => {
      const next = {};
      for (const key of ['level','intro','motion'])
        if (key in changes) next[key] = changes[key].newValue;
      stage.update(next);
    });
  };
  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start, { once:true });
})();
