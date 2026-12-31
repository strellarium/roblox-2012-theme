// Runs first on every page. The browser keeps the theme files it had when it started, so this reads the
// current ones from the theme's own folder: after a theme update, refreshing the page is enough.
(async () => {
  if (window.top !== window) return;
  const file = (name) => chrome.runtime.getURL(name);
  const read = (name) => fetch(file(name) + '?' + Date.now(), { cache: 'no-store' });
  const root = document.documentElement;
  if (localStorage.getItem('rbx12-off') !== '1' && !/^(en\.help|devforum)\./.test(location.hostname) && location.pathname !== '/') root.classList.add('rbx12');
  const mine = chrome.runtime.getManifest().version;
  let live = mine;
  try {
    live = (await (await read('manifest.json')).json()).version;
    if (live !== mine) {
      // theme.css leaves pages with this extra class alone, so the old and new styles never mix
      const css = (await (await read('theme.css')).text()).replaceAll('html.rbx12:not(.rbx12-live)', 'html.rbx12.rbx12-live');
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      globalThis.rbx12Live = sheet;
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      document.documentElement.classList.add('rbx12-live');
    }
  } catch (e) { live = mine; }
  await import(file('content.js') + '?' + live);
})();
