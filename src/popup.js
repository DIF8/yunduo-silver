chrome.storage.local.get({level:25, intro:true, motion:true}).then(options => {
  for (const [key, value] of Object.entries(options)) {
    const el = document.getElementById(key);
    if (key === 'level') el.value = value;
    else el.checked = value;
    el.onchange = () => chrome.storage.local.set({
      [key]: key === 'level' ? Number(el.value) : el.checked
    });
  }
});
