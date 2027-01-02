chrome.storage.local.get({ enabled: true, filter: true, dark: false }, (o) => {
  for (const k of Object.keys(o)) {
    const box = document.getElementById(k);
    box.checked = o[k];
    box.addEventListener('change', () => chrome.storage.local.set({ [k]: box.checked }));
  }
});
