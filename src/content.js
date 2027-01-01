// ROBLOX 2012 theme: turns the theme on, builds the 2012 header, side columns and footer.
(() => {
  'use strict';
  let root = document.documentElement; // newer pages can replace <html> and <body> outright while loading, so tick() refreshes this
  const OFF_KEY = 'rbx12-off';
  // Terms, privacy and support articles live on a separate help site; links there must point back.
  const HELP = location.hostname === 'en.help.roblox.com', FORUM = location.hostname === 'devforum.roblox.com';
  const SITE = HELP || FORUM ? 'https://www.roblox.com' : '';
  const FAVICON = '%FAVICON%';

  // The popup writes to extension storage; a copy in localStorage lets us decide before first paint.
  const store = typeof chrome !== 'undefined' && chrome.storage ? chrome.storage : null;
  if (store) {
    store.local.get({ enabled: true, filter: true, dark: false }, (o) => { sync(o.enabled); follow(o); });
    store.onChanged.addListener((c) => {
      if (c.enabled) sync(c.enabled.newValue);
      follow(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.newValue])));
    });
  }
  // The two switches in the header: the classic filter and the dark version.
  const options = { filter: localStorage.getItem('rbx12-filter') !== '0', dark: localStorage.getItem('rbx12-dark') === '1' };
  let changed = () => {};
  function setOption(k, on) {
    options[k] = on;
    localStorage.setItem('rbx12-' + k, on ? '1' : '0');
    changed();
  }
  function follow(o) { for (const k of ['filter', 'dark']) if (typeof o[k] === 'boolean' && o[k] !== options[k]) setOption(k, o[k]); }
  function sync(enabled) {
    const wasOff = localStorage.getItem(OFF_KEY) === '1';
    if (enabled === !wasOff) return;
    if (enabled) localStorage.removeItem(OFF_KEY); else localStorage.setItem(OFF_KEY, '1');
    location.reload();
  }
  if (localStorage.getItem(OFF_KEY) === '1') return;

  // ---------- helpers ----------
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v != null) el.setAttribute(k, k === 'href' && v[0] === '/' ? SITE + v : v);
    }
    el.append(...kids.filter((k) => k != null));
    return el;
  };
  const a = (text, href, attrs = {}) => h('a', { href, ...attrs }, text);
  const getJSON = (url) => fetch(url, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const search = (kw) => '/discover/?Keyword=' + encodeURIComponent(kw);
  const short = (n) => (n >= 1e6 ? Math.floor(n / 1e5) / 10 + 'M+' : n >= 1e4 ? Math.floor(n / 1e3) + 'K+' : n.toLocaleString('en-US'));

  function pageType() {
    if (HELP) return 'help';
    if (FORUM) return 'forum'; // laid out by forum.js
    const p = location.pathname.toLowerCase().replace(/^\/[a-z]{2}(-[a-z]{2})?(?=\/)/, '');
    if (/^\/(charts|games)\/?$/.test(p) || /^\/charts\//.test(p)) return 'games';
    if (/^\/catalog\/?$/.test(p)) return 'catalog';
    if (/^\/home\/?$/.test(p)) return 'home';
    if (/^\/(my\/)?avatar\/?$/.test(p)) return 'avatar'; // the line above strips /my as if it were a language
    if (/^\/(plus|premium\/membership)\/?$/.test(p)) return 'bc';
    if (/^\/giftcards/.test(p)) return 'gift';
    if (/^\/transactions\/?$/.test(p)) return 'money';
    return 'other';
  }

  let user = null;
  function readUser() {
    const m = document.querySelector('meta[name="user-data"]');
    if (!m || !m.dataset.userid) return null;
    return { id: m.dataset.userid, name: m.dataset.name, under13: m.dataset.isunder13 === 'true' };
  }
  // Newer pages (the avatar editor) don't carry that tag, so ask Roblox who is signed in.
  const whoami = () => getJSON('https://users.roblox.com/v1/users/authenticated')
    .then((d) => (d && d.id ? { id: String(d.id), name: d.name } : null)).catch(() => null);

  // ---------- header ----------
  // With the filter on, the Catalog opens on items made by ROBLOX itself, as most were in 2012.
  const catalogHome = () => (options.filter ? '/catalog?Category=1&CreatorName=Roblox&salesTypeFilter=1' : '/catalog');
  function buildSwitches() {
    const one = (k, text, title) => {
      const box = h('input', { type: 'checkbox', 'data-k': k });
      box.checked = options[k];
      box.addEventListener('change', () => { setOption(k, box.checked); if (store) store.local.set({ [k]: box.checked }); });
      return h('label', { title }, box, text);
    };
    const menu = h('div', { class: 'menu' }, h('b', {}, '2012 Theme'), one('filter', 'Classic only', 'Hide slop games, copied items and newer kinds of item, and show classic games'), one('dark', 'Dark version', 'Dark version of the site'));
    const gear = h('button', { type: 'button', title: 'Theme settings', 'aria-label': 'Theme settings', 'aria-expanded': 'false' });
    const wrap = h('div', { id: 'rbx12-opts' }, gear, menu);
    const open = (on) => { wrap.toggleAttribute('data-open', on); gear.setAttribute('aria-expanded', String(on)); };
    gear.addEventListener('click', () => open(!wrap.hasAttribute('data-open')));
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) open(false); }, true);
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); gear.focus(); } });
    return wrap;
  }
  function buildHeader() {
    const nav = [
      ['My ROBLOX', '/home'], ['Games', '/charts'], ['Catalog', catalogHome()], ['People', '/search/users'],
      ['Builders Club', '/premium/membership'], ['Contests', search('contest')],
      ['Forum', 'https://devforum.roblox.com/'], ['Blog', 'https://blog.roblox.com/'], ['Help', 'https://en.help.roblox.com/'],
    ];
    const center = h('div', { class: 'rbx12-center' }, h('a', { id: 'rbx12-logo', href: user ? '/home' : '/', title: 'ROBLOX' }));

    if (user) {
      center.append(h('span', { id: 'rbx12-name' }, 'Hi ', a(user.name, `/users/${user.id}/profile`)));
    }

    const box = h('input', { type: 'text', placeholder: 'Search', 'aria-label': 'Search', autocomplete: 'off' });
    const kind = h('select', { 'aria-label': 'Search in' },
      ...[['Games', '/discover/?Keyword='], ['Catalog', '/catalog?Keyword='], ['People', '/search/users?keyword='], ['Groups', '/search/communities?keyword=']]
        .map(([t, v]) => h('option', { value: v }, t)));
    center.append(h('form', { id: 'rbx12-search', onsubmit: (e) => {
      e.preventDefault();
      if (box.value.trim()) location.href = SITE + kind.value + encodeURIComponent(box.value.trim());
    } }, box, kind, h('button', { type: 'submit', title: 'Search' })));

    center.append(buildSwitches());
    if (user) {
      const stat = (cls, title, href) => a('0', href, { class: 'stat ' + cls, title });
      const msg = stat('msg', 'Messages', '/my/messages');
      const frd = stat('frd', 'Friend Requests', '/users/friends#!/friend-requests');
      const rbx = stat('rbx', 'ROBUX', '/transactions');
      const tix = stat('tix', 'Tickets', '/transactions');
      center.append(h('div', { id: 'rbx12-alerts' }, h('div', {}, msg, frd, rbx, tix,
        h('a', { href: '#', class: 'rbx12-bluebtn', onclick: logout }, 'Logout'))));
      const fill = (url, el, pick) => getJSON(url).then((d) => {
        const n = pick(d); if (typeof n !== 'number') return;
        el.textContent = short(n); el.title += ': ' + n.toLocaleString('en-US');
      }).catch(() => {});
      fill('https://privatemessages.roblox.com/v1/messages/unread/count', msg, (d) => d.count);
      fill('https://friends.roblox.com/v1/user/friend-requests/count', frd, (d) => d.count);
      fill(`https://economy.roblox.com/v1/users/${user.id}/currency`, rbx, (d) => d.robux);
    } else {
      center.append(h('div', { id: 'rbx12-login' }, h('span', {}, a('Login', '/login', { class: 'rbx12-bluebtn' }))),
        h('a', { id: 'rbx12-play', href: '/charts', title: 'Play Now' }));
    }

    const el = h('div', { id: 'rbx12-header' }, h('div', { id: 'rbx12-banner' }, center),
      h('div', { id: 'rbx12-nav' }, h('ul', {}, ...nav.map(([t, u]) => h('li', {}, a(t, u))))));
    if (user) {
      el.append(h('div', { id: 'rbx12-sub' }, ...[
        ['Home', '/home'], ['Inbox', '/my/messages'], ['Account', '/my/account'], ['Profile', `/users/${user.id}/profile`],
        ['Friends', '/users/friends'], ['Character', '/my/avatar'], ['Stuff', `/users/${user.id}/inventory`],
        ['Groups', '/communities'], ['Money', '/transactions'], ['Places', 'https://create.roblox.com/dashboard/creations'],
      ].map(([t, u]) => a(t, u, { class: location.pathname.toLowerCase().replace(/\/$/, '') === u.toLowerCase() ? 'sel' : null }))));
    }
    return el;
  }

  async function logout(e) {
    e.preventDefault();
    const post = (token) => fetch('https://auth.roblox.com/v2/logout', { method: 'POST', credentials: 'include', headers: { 'x-csrf-token': token } });
    const meta = document.querySelector('meta[name="csrf-token"]');
    let r = await post((meta && meta.dataset.token) || '');
    if (r.status === 403 && r.headers.get('x-csrf-token')) r = await post(r.headers.get('x-csrf-token'));
    if (r.ok) location.href = '/';
  }

  // ---------- footer ----------
  function buildFooter() {
    const row = (cls, links) => h('div', { class: cls }, ...links.flatMap(([t, u], i) => (i ? [cls ? '\u00a0|\u00a0' : '\u00a0 | \u00a0', a(t, u)] : [a(t, u)])));
    const main = [['Privacy Policy', '/info/privacy'], ['Advertise with Us', 'https://advertise.roblox.com/'], ['Press', 'https://about.roblox.com/newsroom'],
      ['Contact Us', '/support'], ['About Us', 'https://about.roblox.com/'], ['Blog', 'https://blog.roblox.com/'],
      ['Jobs', 'https://careers.roblox.com/'], ['Parents', '/info/parents']];
    const genres = ['Tutorial', 'Scary', 'Town and City', 'War', 'Funny', 'Fantasy', 'Adventure', 'Sci-Fi', 'Pirate', 'FPS', 'RPG', 'Sports', 'Ninja', 'Wild West'];
    return h('div', { id: 'rbx12-footer' }, row('', main),
      row('genres', [['Free Games', '/charts'], ['All', '/charts'], ...genres.map((g) => [g, search(g)])]),
      h('div', { class: 'legal' }, 'ROBLOX, "Online Building Toy", characters, logos, names, and all related indicia are trademarks of ',
        a('ROBLOX Corporation', 'https://about.roblox.com/'), ', \u00a92012. Patents pending. ROBLOX is not sponsored, authorized or endorsed by any producer of plastic building bricks, including The LEGO Group, MEGA Brands, and K\'Nex, and no resemblance to the products of these companies is intended. Use of this site signifies your acceptance of the ',
        a('Terms and Conditions', '/info/terms'), '.'));
  }

  // ---------- left columns ----------
  const hd = (t) => h('div', { class: 'rbx12-hd' }, t);
  function gamesSide() {
    const here = location.pathname.toLowerCase();
    const li = (t, u, sel) => h('li', sel ? { class: 'sel' } : {}, a(t, u));
    const sorts = [['Popular', '/charts/top-playing-now'], ['Trending', '/charts/top-trending'], ['Up-and-Coming', '/charts/up-and-coming'], ['Top Revisited', '/charts/top-revisited']];
    const genres = ['Tutorial', 'Scary', 'Town and City', 'War', 'Funny', 'Fantasy', 'Adventure', 'Sci-Fi', 'Pirate', 'FPS', 'RPG', 'Sports', 'Ninja', 'Wild West'];
    return h('div', { class: 'rbx12-side rbx12-games' }, hd('Games'), h('div', { class: 'rbx12-box' },
      h('ul', {}, h('li', { class: 'ttl' }, 'Sorted By:'), li('Relevance', '/charts', /^\/(charts|games)\/?$/.test(here)), ...sorts.map(([t, u]) => li(t, u, here === u))),
      h('ul', {}, h('li', { class: 'ttl' }, 'Genres:'), li('All', '/charts', true), ...genres.map((g) => li(g, search(g))))));
  }
  function catalogSide() {
    const q = (s) => '/catalog?' + s;
    const li = (t, u) => h('li', {}, a(t, u));
    return h('div', { class: 'rbx12-side rbx12-catalog' },
      h('div', { class: 'rbx12-box' }, h('h2', {}, a('Buy ROBLOX Stuff!', '/giftcards')), h('h2', {}, a('Buy ROBUX!', '/upgrades/robux')), h('h2', { class: 'browse' }, 'Browse'),
        h('ul', {}, li('ROBLOX Featured', q('Category=1&CreatorName=Roblox')), li('Top Favorites', q('Category=1&SortType=1')), li('Best Selling', q('Category=1&SortType=2')),
          li('Recently Updated', q('Category=1&SortType=3')), li('For Sale', q('Category=1&salesTypeFilter=1')), li('Free Items', q('Category=1&CreatorName=Roblox&salesTypeFilter=1&SortType=4')), li('Collectible', q('Category=1&salesTypeFilter=2')))),
      h('div', { class: 'rbx12-box' }, h('b', { class: 'legend' }, 'LEGEND'),
        h('span', { class: 'lim bc' }), h('b', {}, 'Builders Club Only'), ' items are those which can only be purchased by users with a ', a('Builders Club', '/premium/membership'), ' membership.',
        h('span', { class: 'lim' }), h('b', {}, 'Limited Items'), ' are those which were once sold by ROBLOX and will not be sold again. Users who own these items can re-sell them to other users for the price of their choice.',
        h('span', { class: 'lim limu' }), h('b', {}, 'Limited Unique Items'), ' are sold by ROBLOX until they run out. When you buy these, they are stamped with a serial number (i.e. 7 / 100) that shows which one you got.', h('p', {}, 'Once these items run out, they can also be sold to other users.')));
  }
  // The red arrow sits next to the list being shown, and the black bar over the items is named after it.
  function markCatalog() {
    const now = new URLSearchParams(location.search.toLowerCase());
    let best = null, size = 0;
    const items = [...document.querySelectorAll('.rbx12-catalog li')];
    for (const li of items) {
      const want = [...new URLSearchParams(li.firstChild.getAttribute('href').split('?')[1].toLowerCase())].filter(([k]) => k !== 'category');
      if (want.length > size && want.every(([k, v]) => now.get(k) === v)) { best = li; size = want.length; }
    }
    if (now.get('keyword')) best = null;
    for (const li of items) if (li.classList.contains('sel') !== (li === best)) li.classList.toggle('sel', li === best);
    const name = JSON.stringify(now.get('keyword') ? 'Search Results' : !best || best === items[0] ? 'Featured Items' : best.textContent);
    if (root.style.getPropertyValue('--rbx12-cat') !== name) root.style.setProperty('--rbx12-cat', name);
    // the Search and Reset buttons at the end of the catalog bar
    const bar = document.querySelector('.catalog-header .search-bars');
    if (bar && !bar.querySelector('.rbx12-catbtns')) {
      const go = () => { const box = document.getElementById('avatar-shop-keyword-input'); const t = box ? box.value.trim() : ''; if (t) location.href = '/catalog?Category=1&Keyword=' + encodeURIComponent(t); };
      bar.append(h('span', { class: 'rbx12-catbtns' }, h('button', { type: 'button', onclick: go }, 'Search'), h('button', { type: 'button', onclick: () => { location.href = catalogHome(); } }, 'Reset')));
    }
  }
  // Roblox answers "Pending" with no picture while it draws an avatar, so ask again; then try the headshot.
  async function loadAvatar(img, id) {
    img.style.visibility = 'hidden';
    img.onload = () => { img.style.visibility = ''; };
    const works = (url) => new Promise((res) => { const t = new Image(); t.onload = () => res(true); t.onerror = () => res(false); t.src = url; });
    for (const kind of ['avatar', 'avatar', 'avatar', 'avatar-headshot', 'avatar', 'avatar-headshot']) {
      for (const credentials of ['include', 'omit']) {
        try {
          const r = await fetch(`https://thumbnails.roblox.com/v1/users/${kind}?userIds=${id}&size=150x150&format=Png&isCircular=false`, { credentials });
          const d = r.ok ? (await r.json()).data[0] : null;
          if (d && d.imageUrl && await works(d.imageUrl)) { img.src = d.imageUrl; return; }
          if (d) break;
        } catch (e) { /* try the next way */ }
      }
      await new Promise((res) => setTimeout(res, 2000));
    }
  }
  function homeSide() {
    const img = h('img', { alt: user.name });
    loadAvatar(img, user.id);
    const li = (t, u) => h('li', {}, a(t, u));
    return h('div', { class: 'rbx12-side rbx12-home' }, hd('Hi, ' + user.name + '!'), h('div', { class: 'rbx12-box' },
      a(img, `/users/${user.id}/profile`), h('ul', {}, li('Inbox', '/my/messages'), li('Edit Profile', '/my/account'), li('Change Character', '/my/avatar'), li('Friends', '/users/friends'), li('My Groups', '/communities'), li('Account Balance', '/transactions'))));
  }
  function placeSide() {
    const type = root.dataset.rbx12;
    const content = document.getElementById('content');
    const old = document.querySelector('.rbx12-side');
    if (type === 'catalog') markCatalog();
    if (old && old.dataset.type === type && old.parentNode === content) return;
    if (old) old.remove();
    if (!content) return;
    const make = type === 'games' ? gamesSide : type === 'catalog' ? catalogSide : type === 'home' && user ? homeSide : null;
    if (!make) return;
    const side = make();
    side.dataset.type = type;
    content.prepend(side);
  }

  // ---------- Builders Club: the 2012 page, with ROBLOX's real plans one click below ----------
  function bcPage() {
    const page = h('div', { id: 'rbx12-bc' });
    const show = (e) => { e.preventDefault(); page.setAttribute('data-open', ''); page.querySelector('.now').scrollIntoView({ behavior: 'smooth' }); };
    const row = (n, title, plan) => [h('h1', {}, ...title), h('div', { class: 'tiles' }, ...['Monthly', '6 Months', '12 Months', 'Lifetime'].map((t, i) =>
      h('a', { href: '#', title: `${plan}, ${t} (2012 price). Click to see today's plans.`, style: `background-position:${-128 * i}px ${[0, -95, -191][n]}px`, onclick: show })))];
    const hat = (y) => h('div', { class: 'pic', style: `background-position:0 ${y}px` });
    const perks = [
      [-28, 'Daily ROBUX', 'No', 'R$15', 'R$35', 'R$60'], [1, 'Active Places', '1', '10', '25', '100'], [-55, 'Sell Stuff', 'No', 'Yes', 'Yes', 'Yes'],
      [-85, 'See Ads', 'Yes', 'No', 'No', 'No'], [-329, 'Personal Servers', 'No', 'Yes', 'Yes', 'Yes'], [-115, 'Virtual Hat', 'No', -115, -263, -297],
      [-146, 'Bonus Gear Item', 'No', 'No', 'Yes', 'Yes'], [-28, 'Signing Bonus', 'No', 'R$100', 'R$100', 'R$100'], [-196, 'Create Badges', 'No', 'Yes', 'Yes', 'Yes'], [-228, 'BC Beta Features', 'No', 'Yes', 'Yes', 'Yes'],
    ];
    const tab = (t) => h('div', { class: 'tab' }, t);
    page.append(
      h('div', { class: 'left' },
        ...row(0, ['Builders Club'], 'Builders Club'), ...row(1, [h('i', { class: 'turbo' }, 'Turbo'), ' Builders Club'], 'Turbo Builders Club'), ...row(2, [h('i', { class: 'outrageous' }, 'Outrageous'), ' Builders Club'], 'Outrageous Builders Club'),
        h('table', {}, h('tr', {}, ...['', 'Benefits', 'Free Account', 'Builders Club', 'Turbo Builders Club', 'Outrageous Builders Club'].map((t) => h('th', {}, t))),
          ...perks.map(([y, ...cells]) => h('tr', {}, h('td', {}, hat(y)), ...cells.map((v) => h('td', {}, typeof v === 'number' ? hat(v) : v))))),
        h('p', {}, 'These are the 2012 prices and perks, shown for the look. ROBLOX does not sell them any more. ', h('a', { href: '#', onclick: show }, "See today's real plans and prices"), '.')),
      h('div', { class: 'right' },
        tab('Manage Account'), h('div', { class: 'box' }, a('', '/my/account', { class: 'manage', title: 'Manage Account' }), h('p', {}, 'To change or cancel a membership you already have, go to your account page.')),
        h('div', { class: 'box' }, a('', '/upgrades/robux', { class: 'robux', title: 'Buy ROBUX' })),
        h('div', { class: 'box' }, a('', '/giftcards', { class: 'card', title: 'ROBLOX Card' })),
        tab('Parents'), h('div', { class: 'box' }, h('span', { class: 'parents' }), h('p', {}, 'Learn more about how ROBLOX helps keep kids safe.'), h('p', {}, a('ROBLOX Parents', '/info/parents')))),
      h('div', { class: 'now' }, tab("Today's plans: Roblox Plus")));
    return page;
  }
  function placeBC() {
    const old = document.getElementById('rbx12-bc');
    const content = root.dataset.rbx12 === 'bc' && document.getElementById('content');
    if (!content) { if (old) old.remove(); return; }
    if (old && old.parentNode === content) return;
    content.prepend(old || bcPage());
  }

  // ---------- character page: "Avatar Colors" and "Current Outfit" (display only) ----------
  let colors, outfit, outfitKey = '';
  function placeOutfit() {
    if (root.dataset.rbx12 !== 'avatar' || !user) return;
    const left = document.querySelector('#content .left-wrapper-placeholder'), right = document.querySelector('#content .right-panel');
    if (!left || !right) return;
    if (!colors) {
      colors = h('div', { class: 'rbx12-colors' });
      outfit = h('div', { class: 'rbx12-outfit' });
      loadOutfit();
      // Wearing something saves a moment later, so look again after a click in the editor.
      document.addEventListener('click', (e) => {
        if (e.target.closest && e.target.closest('#content .right-panel')) for (const ms of [1500, 4000]) setTimeout(loadOutfit, ms);
      }, true);
    }
    if (colors.parentNode !== left) left.append(poseButton(), colors);
    if (right.lastElementChild !== outfit) right.append(outfit); // Roblox adds the wardrobe itself later
    backToTab();
  }

  // ---------- character page: only the kinds of item that existed in 2012 ----------
  // T-shirts, hats, shirts, pants, heads, faces, gear, body parts, and the accessory types that hats were split into.
  // Layered 3D clothing, makeup, animations, backgrounds and so on are hidden. Anything being worn stays, so it can be removed.
  const CLASSIC = new Set([2, 8, 11, 12, 17, 18, 19, 27, 28, 29, 30, 31, 41, 42, 43, 44, 45, 46, 47, 79]); // 79: what Roblox turned the classic faces into
  const MODERN_TABS = /^(Makeup|Backgrounds?|Animations?|Emotes)$/;
  const MODERN_MENU = new Set(['Tops', 'Outerwear', 'Bottoms', 'Shoes', 'Classic', 'T-Shirts', 'Shirts', 'Sweaters', 'Jackets', 'Pants', 'Shorts', 'Dresses & Skirts', 'Left Shoes', 'Right Shoes']);
  const types = new Map(); // item id -> type number, 0 while unknown
  const wanted = [];
  let asking = 0;
  try { for (const [k, v] of JSON.parse(sessionStorage.getItem('rbx12-types') || '[]')) types.set(k, v); } catch (e) { /* start empty */ }
  function askTypes() {
    while (asking < 3 && wanted.length) {
      const id = wanted.shift();
      asking++;
      getJSON(`https://economy.roblox.com/v2/assets/${id}/details`).then((d) => {
        types.set(id, d.AssetTypeId || 0);
        try { sessionStorage.setItem('rbx12-types', JSON.stringify([...types].filter((x) => x[1]).slice(-2000))); } catch (e) { /* full */ }
      }, () => {}).then(() => { asking--; queue(); setTimeout(askTypes, 60); });
    }
  }
  const setHide = (el, on) => { if (el.hasAttribute('data-rbx12-hide') !== on) el.toggleAttribute('data-rbx12-hide', on); };
  const leaves = (el) => [...el.querySelectorAll('*')].filter((e) => !e.children.length && e.textContent.trim());
  function classicOnly() {
    if (root.dataset.rbx12 !== 'avatar') return;
    const right = document.querySelector('#content .right-panel');
    if (!right) return;
    for (const li of right.querySelectorAll('#horizontal-tabs > li')) {
      const name = li.querySelector('.text-lead') || li;
      setHide(li, MODERN_TABS.test(name.textContent.trim()) && !li.classList.contains('active'));
    }
    for (const li of right.querySelectorAll('ul.hlist > li')) {
      const link = li.querySelector('a[href*="/catalog/"]');
      const id = link && (link.getAttribute('href').match(/\/catalog\/(\d+)/) || [])[1];
      if (!id) continue;
      if (!types.has(id)) { types.set(id, 0); wanted.push(id); }
      const type = types.get(id);
      setHide(li, !!type && !CLASSIC.has(type) && !li.querySelector('[class*="equipped"], [class*="icon-check"]'));
    }
    askTypes();
    // The Clothing menu: keep only its "Classic" row, under the old names.
    for (const el of right.querySelectorAll('.tab-wrapper *')) {
      if (el.children.length || el.textContent.trim() !== 'Classic Shirts') continue;
      let menu = el.parentElement;
      while (menu !== right && !leaves(menu).some((e) => e.textContent.trim() === 'Outerwear')) menu = menu.parentElement;
      if (menu !== right) menu.setAttribute('data-rbx12-menu', '');
    }
    for (const menu of right.querySelectorAll('[data-rbx12-menu]')) {
      const all = leaves(menu);
      for (const e of all) {
        const text = e.textContent.trim();
        if (/^Classic \S/.test(text)) {
          e.setAttribute('data-rbx12-keep', '');
          if (e.firstChild.nodeType === 3) e.firstChild.data = text.slice(8);
        }
      }
      for (const e of all) {
        if (e.hasAttribute('data-rbx12-keep') || !MODERN_MENU.has(e.textContent.trim())) continue;
        // hide as much around the word as belongs to hidden words only
        let box = e;
        while (box.parentElement !== menu && !box.parentElement.querySelector('[data-rbx12-keep]') && leaves(box.parentElement).every((x) => MODERN_MENU.has(x.textContent.trim()))) box = box.parentElement;
        setHide(box, true);
      }
    }
  }
  async function loadOutfit() {
    try {
      const d = await getJSON('https://avatar.roblox.com/v2/avatar/avatar').catch(() => getJSON(`https://avatar.roblox.com/v2/avatar/users/${user.id}/avatar`));
      const worn = (d.assets || []).filter((x) => !/Animation$/.test(x.assetType.name));
      wearing = worn.map((x) => x.assetType.id);
      const key = JSON.stringify([d.bodyColor3s, worn.map((x) => x.id)]);
      if (key === outfitKey) return;
      outfitKey = key;
      const c = d.bodyColor3s || {};
      colors.replaceChildren(h('h4', {}, 'Avatar Colors'), h('div', { class: 'body' }, ...['head', 'rightArm', 'torso', 'leftArm', 'rightLeg', 'leftLeg'].map((p) => {
        const hex = String(c[p + 'Color3'] || '').replace('#', '');
        return h('div', { class: p, style: /^[0-9a-f]{6}$/i.test(hex) ? 'background:#' + hex : null });
      })));
      const pics = {};
      outfit.replaceChildren(h('h4', {}, 'Current Outfit'), h('div', { class: 'items' }, ...worn.map((x) => {
        pics[x.id] = h('img', { alt: '' });
        return a(pics[x.id], `/catalog/${x.id}`, { title: x.name });
      })));
      worn.forEach((x) => pics[x.id].parentNode.append(h('span', {}, x.name)));
      if (!worn.length) return;
      const t = await getJSON(`https://thumbnails.roblox.com/v1/assets?assetIds=${worn.map((x) => x.id).join(',')}&size=110x110&format=Png`);
      for (const p of t.data) if (p.imageUrl && pics[p.targetId]) pics[p.targetId].src = p.imageUrl;
    } catch (e) { /* the editor works without these */ }
  }

  // ---------- character page: default pose button, and more than one hair or three hats ----------
  const AVATAR = 'https://avatar.roblox.com/';
  let token = '';
  async function save(method, path, body) { // the same addresses Roblox's own editor and app save to
    const go = () => fetch(/^https:/.test(path) ? path : AVATAR + path, { method, credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token }, body: JSON.stringify(body) });
    const tag = document.querySelector('meta[name="csrf-token"]');
    if (!token && tag) token = tag.dataset.token || '';
    let r = await go();
    const fresh = r.status === 403 && r.headers.get('x-csrf-token');
    if (fresh) { token = fresh; r = await go(); }
    if (!r.ok) throw new Error(r.status);
    return r.json().catch(() => ({}));
  }
  let note, noteEnd = 0;
  function tell(text) {
    if (!note) note = h('div', { class: 'rbx12-note', role: 'status' });
    note.textContent = text;
    document.body.append(note);
    clearTimeout(noteEnd);
    noteEnd = setTimeout(() => note.remove(), 7000);
  }

  let poseRow;
  function poseButton() {
    if (poseRow) return poseRow;
    const button = h('button', { type: 'button', class: 'rbx12-btn', onclick: async () => {
      button.disabled = true;
      tell('Resetting your pose...');
      try {
        // 1 is the head picture, 2 the whole body. No emote, and -1 turns the custom camera off.
        for (const thumbnailType of [1, 2]) await save('POST', 'v1/avatar/thumbnail-customization', { thumbnailType, emoteAssetId: 0, camera: { distanceScale: -1, fieldOfViewDeg: 30, yRotDeg: 0 } });
        tell('Done! Your pose and camera are back to default. The picture can take a minute to change.');
        const redraw = document.querySelector('#content .redraw-avatar button');
        if (redraw) redraw.click();
      } catch (e) { tell('Roblox did not save that. Wait a minute and try again.'); }
      setTimeout(() => { button.disabled = false; }, 5000);
    } }, 'Reset to Default Pose');
    return (poseRow = h('div', { class: 'rbx12-pose' }, button));
  }

  // Roblox's editor swaps your hair for the new one and stops at three hats. Roblox itself allows two hairs and ten
  // accessories, so when a click would push one off, save the longer list and reload the editor.
  const HAT = 8, HAIR = 41, ACCESSORY = new Set([HAT, HAIR, 42, 43, 44, 45, 46, 47]);
  let wearing = [], saving = false, tab = null; // wearing: the type of each thing being worn
  const count = (list, type) => list.filter((t) => t === type).length;
  document.addEventListener('click', (e) => {
    if (root.dataset.rbx12 !== 'avatar' || e.button || e.ctrlKey || e.metaKey || e.shiftKey || !e.target.closest) return;
    const link = e.target.closest('#content .right-panel .item-card-container a[href*="/catalog/"]'), card = link && link.closest('.item-card-container');
    if (!card || card.matches('.locked-card') || card.querySelector('[class*="equipped"]')) return;
    const id = (link.getAttribute('href').match(/\/catalog\/(\d+)/) || [])[1], type = types.get(id);
    if (!ACCESSORY.has(type)) return;
    const after = [...wearing, type];
    if (!saving && count(after, HAIR) < 2 && count(after, HAT) < 4) { wearing = after; return; } // Roblox's own way keeps everything
    e.preventDefault(); e.stopPropagation();
    if (!saving) wearToo(+id, type);
  }, true);
  async function wearToo(id, type) {
    saving = true;
    tell('Putting it on...');
    try {
      const d = await getJSON(AVATAR + 'v4/avatar?' + [0, 1, 2, 3, 4, 5].map((n) => 'selectionTypes=' + n).join('&'));
      const now = d.avatarModel.assets.filter((x) => x.id !== id && (type === HAT || type === HAIR || x.assetType.id !== type)), kinds = now.map((x) => x.assetType.id);
      if (type === HAIR && count(kinds, HAIR) >= 2) return tell('Roblox allows two hairs at once. Take one off first.');
      if (kinds.filter((t) => ACCESSORY.has(t)).length >= 10) return tell('Roblox allows ten hats and accessories at once. Take one off first.');
      const assets = [{ id, ...(type === HAIR && { meta: { order: 13 } }) }, ...now.map((x) => ({ id: x.id, ...(x.meta && { meta: x.meta }) }))];
      const r = await save('PATCH', 'v4/avatar', { updateTypes: ['UpdateAssets'], avatarDefinition: { updateAvatarModel: { assets } } });
      const refused = r.invalidAssets || (r.validation && r.validation.invalidAssets) || [];
      if (refused.some((x) => x.id === id)) return tell('Roblox would not let you wear that together with the rest.');
      if (tab) sessionStorage.setItem('rbx12-tab', JSON.stringify(tab));
      location.reload();
    } catch (e) { tell('Roblox did not save that. Wait a minute and try again.'); } finally { saving = false; }
  }
  // ---------- character page: wardrobe buttons. Menus open on a click, not by brushing past them, and Faces gets its own button ----------
  const MENU = '#content .tab-horizontal-submenu li', TABS = '#horizontal-tabs button';
  let over = '', facesOn = false, facesTab; // over: the button whose menu was opened last
  const press = (el, name = 'mousedown', init = {}) => el.dispatchEvent(new MouseEvent(name, { bubbles: true, cancelable: true, ...init }));
  document.addEventListener('mouseover', (e) => { if (e.isTrusted && e.target.closest && e.target.closest(TABS)) e.stopPropagation(); }, true);
  document.addEventListener('mousedown', (e) => {
    if (!e.target.closest || root.dataset.rbx12 !== 'avatar') return;
    const b = e.target.closest(TABS), row = e.target.closest(MENU);
    if (b && b.id) {
      // a second click closes the menu again
      if (b.id === over && document.querySelector(MENU)) setTimeout(() => press(b, 'mouseout', { relatedTarget: document.body }), 0);
      over = b.id;
    } else if (row && over) {
      const index = [...document.querySelectorAll(MENU)].indexOf(row);
      tab = { id: over, row: index };
      facesOn = /body/i.test(over) && index === 0;
    }
    queue();
  }, true);
  function openRow(button, index) {
    const go = () => { const rows = document.querySelectorAll(MENU); if (rows[index]) press(rows[index]); };
    if (button.id === over && document.querySelector(MENU)) go(); else { press(button); setTimeout(go, 150); }
  }
  function wardrobeTabs() {
    const list = root.dataset.rbx12 === 'avatar' && document.getElementById('horizontal-tabs');
    if (!list) return;
    const buttons = [...list.querySelectorAll('button[id]')], body = buttons.find((b) => /body/i.test(b.id)), open = !!document.querySelector(MENU);
    // Roblox keeps the faces it turned into heads under Body, in the first row of the menu.
    if (!facesTab) facesTab = h('li', { class: 'rbx-tab rbx12-faces', 'data-rbx12-ico': 'faces' }, h('button', { type: 'button', class: 'rbx-tab-heading', onclick: () => openRow(buttonOf('body'), 0) }, h('span', { class: 'text-lead' }, 'Faces')));
    if (body && facesTab.parentNode !== list) list.append(facesTab);
    for (const b of buttons) {
      const li = b.closest('li'), ico = (b.id.match(/recent|avatars|body|clothing|accessories/i) || [''])[0].toLowerCase();
      if (ico && li.getAttribute('data-rbx12-ico') !== ico) li.setAttribute('data-rbx12-ico', ico);
      const on = open && b.id === over;
      if (li.hasAttribute('data-rbx12-open') !== on) li.toggleAttribute('data-rbx12-open', on);
    }
    const faces = facesOn && !open && !!body && body.closest('li').classList.contains('active');
    if (list.hasAttribute('data-rbx12-faces') !== faces) list.toggleAttribute('data-rbx12-faces', faces);
  }
  const buttonOf = (name) => [...document.querySelectorAll(TABS)].find((b) => b.id.toLowerCase().includes(name));
  function backToTab() { // after the reload in wearToo
    const saved = sessionStorage.getItem('rbx12-tab');
    if (!saved) return;
    const want = JSON.parse(saved), button = [...document.querySelectorAll(TABS)].find((b) => b.id === want.id);
    if (!button) return;
    sessionStorage.removeItem('rbx12-tab');
    openRow(button, want.row);
  }

  // ---------- profile: the boxes of the May 2012 page (User.aspx), filled from what ROBLOX still publishes ----------
  const BADGES = {
    administrator: ['Administrator', 'This badge identifies an account as belonging to a Roblox administrator. Only official Roblox administrators will possess this badge.'],
    buildersclub: ['Builders Club', 'Members of the illustrious Builders Club display this badge proudly.'],
    homestead: ['Homestead', 'The homestead badge is earned by having your personal place visited 100 times.'],
    bricksmith: ['Bricksmith', 'The Bricksmith badge is earned by having a popular personal place. Once your place has been visited 1000 times, you will receive this award.'],
    friendship: ['Friendship', 'This badge is given to players who have embraced the Roblox community and have made at least 20 friends.'],
    veteran: ['Veteran', 'This decoration is awarded to all citizens who have played ROBLOX for at least a year.'],
  };
  const STUFF = [['Heads', 79], ['Faces', 18], ['Gear', 19], ['Hats', 8], ['T-Shirts', 2], ['Shirts', 11], ['Pants', 12], ['Decals', 13], ['Models', 10]];
  const tabBox = (title, cls, ...kids) => h('div', { class: 'rbx12-pbox ' + cls }, h('div', { class: 'rbx12-tab' }, h('span', {}, title)), h('div', { class: 'rbx12-white' }, ...kids));
  const slug = (s) => s.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'unnamed';
  async function pictures(kind, ids, size) { // id -> picture address
    const out = {};
    if (!ids.length) return out;
    const key = { assets: 'assetIds', 'badges/icons': 'badgeIds', 'games/icons': 'universeIds' }[kind];
    try { for (const p of (await getJSON(`https://thumbnails.roblox.com/v1/${kind}?${key}=${ids.join(',')}&size=${size}&format=Png`)).data) if (p.imageUrl) out[p.targetId] = p.imageUrl; } catch (e) { /* names still show */ }
    return out;
  }
  const tile = (href, name, src, ...more) => h('div', { class: 'tile' }, h('a', { href, title: name }, h('img', { src: src || null, alt: '' })), h('div', { class: 'nm' }, a(name, href)), ...more);
  let prof = null;
  const profileId = () => (location.pathname.match(/^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/users\/(\d+)\/profile\/?$/i) || [])[1];
  function placeProfile() {
    const id = profileId(), grid = id && document.querySelector('.profile-platform-container > div'), content = grid && grid.querySelector('.profile-content');
    if (!content) return;
    if (!prof || prof.id !== id) {
      for (const el of document.querySelectorAll('.rbx12-prof')) el.remove();
      prof = { id, status: h('div', { class: 'rbx12-prof rbx12-status' }, h('span', { class: 'on' }, '[ Offline ]'), a(`http://www.roblox.com/users/${id}/profile`, `/users/${id}/profile`)), left: h('div', { class: 'rbx12-prof rbx12-pleft' }), places: h('div', { class: 'rbx12-prof' }), favorites: h('div', { class: 'rbx12-prof' }), stuff: h('div', { class: 'rbx12-prof rbx12-stuff' }) };
      prof.status.firstChild.style.visibility = 'hidden'; // until Roblox says which
      fillProfile(prof);
    }
    const mine = [[prof.status, grid], [prof.left, grid], [prof.stuff, grid]];
    for (const [el, where] of mine) if (el.parentNode !== where) where.append(el);
    if (content.firstElementChild !== prof.places) content.prepend(prof.places);
    if (prof.left.lastElementChild !== prof.favorites) prof.left.append(prof.favorites); // the left column is the short one today
    // ROBLOX's own row goes away only when the old box shows the same thing
    for (const own of content.querySelectorAll('.profile-experiences')) { setHide(own, prof.places.childElementCount > 0 && !prof.places.hidden); prof.sawPlaces = true; }
    const places = !prof.sawPlaces; // no games row on the profile: nothing of ours either
    if (prof.places.hidden !== places) prof.places.hidden = places;
    const favorites = [...content.querySelectorAll('h2')].some((t) => /^Favorites?\b/i.test(t.textContent.trim()));
    if (prof.favorites.hidden !== favorites) prof.favorites.hidden = favorites;
  }
  async function fillProfile(p) {
    const id = p.id, get = (url) => getJSON(url).catch(() => null);
    const [person, friends, games, head] = await Promise.all([get(`https://users.roblox.com/v1/users/${id}`), get(`https://friends.roblox.com/v1/users/${id}/friends/count`), get(`https://games.roblox.com/v2/users/${id}/games?accessFilter=2&limit=50&sortOrder=Asc`),
      save('POST', 'https://apis.roblox.com/profile-platform-api/v1/profiles/get', { profileId: id, profileType: 'User', components: [{ component: 'UserProfileHeader' }] }).then((d) => d.components.UserProfileHeader).catch(() => null)]);
    if (prof !== p) return;
    // The badges follow the 2012 rules. The combat and inviter ones can't be worked out from anything ROBLOX still publishes.
    const list = (games && games.data) || [], visits = Math.max(0, ...list.map((g) => g.placeVisits || 0)), won = [];
    if (head && head.isRobloxAdmin) won.push('administrator');
    if (head && head.isPremium) won.push('buildersclub');
    if (visits >= 100) won.push('homestead');
    if (visits >= 1000) won.push('bricksmith');
    if (friends && friends.count >= 20) won.push('friendship');
    if (person && Date.now() - new Date(person.created) > 365 * 864e5) won.push('veteran');
    if (won.length) p.left.append(tabBox('ROBLOX Badges', 'badges', h('div', { class: 'grid' }, ...won.map((k) => h('a', { class: 'badge b-' + k, href: '/info/roblox-badges', title: BADGES[k][1] }, h('i'), BADGES[k][0])))));
    if (head && head.isPremium) p.status.append(h('i', { class: 'bc', title: 'Builders Club' }));
    placeGames(p, list);
    save('POST', 'https://presence.roblox.com/v1/presence/users', { userIds: [+id] }).then((d) => {
      const at = d.userPresences[0], on = at.userPresenceType > 0, el = p.status.firstChild;
      el.textContent = on ? `[ Online: ${at.userPresenceType === 2 ? at.lastLocation || 'Playing' : at.userPresenceType === 3 ? 'ROBLOX Studio' : 'Website'} ]` : '[ Offline ]';
      el.className = on ? 'on yes' : 'on';
      el.style.visibility = '';
    }).catch(() => { p.status.firstChild.remove(); });
    playerBadges(p); favorites(p); stuff(p);
  }
  // Active Places: one gray bar per place, the open one with its Play button, visits, picture and description.
  function placeGames(p, list) {
    if (!list.length) return;
    const bars = list.slice().sort((x, y) => (y.placeVisits || 0) - (x.placeVisits || 0)).slice(0, 8).map((g) => {
      const href = `/games/${g.rootPlace.id}/${slug(g.name)}`, pic = h('a', { class: 'pic', href, title: g.name }), body = h('div', { class: 'place' }, h('a', { class: 'play', href, title: 'Play' }), h('div', { class: 'visits' }, `Visited ${(g.placeVisits || 0).toLocaleString('en-US')} times`), pic, g.description ? h('div', { class: 'about' }, g.description) : null);
      const open = () => {
        for (const b of p.places.querySelectorAll('.bar')) { const on = b === bar; b.setAttribute('aria-expanded', String(on)); b.nextSibling.hidden = !on; }
        if (pic.dataset.asked) return;
        pic.dataset.asked = '1';
        getJSON(`https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${g.id}&countPerUniverse=1&defaults=true&size=480x270&format=Png`).then((d) => { const t = d.data[0].thumbnails[0]; if (t && t.imageUrl) pic.append(h('img', { src: t.imageUrl, alt: '' })); }).catch(() => {});
      };
      const bar = h('button', { type: 'button', class: 'bar', 'aria-expanded': 'false', onclick: open }, g.name);
      body.hidden = true;
      return { bar, body, open };
    });
    p.places.append(h('div', { class: 'rbx12-hd' }, 'Active Places'), h('div', { class: 'rbx12-box rbx12-places' }, ...bars.flatMap((b) => [b.bar, b.body])));
    bars[0].open();
  }
  async function playerBadges(p) {
    const d = await getJSON(`https://badges.roblox.com/v1/users/${p.id}/badges?limit=10&sortOrder=Desc`).catch(() => null), list = ((d && d.data) || []).slice(0, 8);
    if (!list.length || prof !== p) return;
    const pics = await pictures('badges/icons', list.map((b) => b.id), '150x150');
    p.left.append(tabBox('Player Badges', 'badges', h('div', { class: 'grid' }, ...list.map((b) => h('a', { class: 'badge', href: `/badges/${b.id}/${slug(b.name)}`, title: b.name }, h('img', { src: pics[b.id] || null, alt: '' }), b.displayName || b.name)))));
  }
  async function favorites(p) {
    const d = await getJSON(`https://games.roblox.com/v2/users/${p.id}/favorite/games?limit=10&sortOrder=Desc`).catch(() => null), list = ((d && d.data) || []).filter((g) => g.rootPlace).slice(0, 6);
    if (!list.length || prof !== p) return;
    const pics = await pictures('games/icons', list.map((g) => g.id), '150x150');
    p.favorites.append(tabBox('Favorites', 'favs', h('div', { class: 'grid' }, ...list.map((g) => tile(`/games/${g.rootPlace.id}/${slug(g.name)}`, g.name, pics[g.id], g.creator && g.creator.name ? h('div', { class: 'by' }, 'Creator: ', a(g.creator.name, g.creator.type === 'Group' ? `/communities/${g.creator.id}/${slug(g.creator.name)}` : `/users/${g.creator.id}/profile`)) : null)))));
  }
  async function stuff(p) {
    const can = await getJSON(`https://inventory.roblox.com/v1/users/${p.id}/can-view-inventory`).catch(() => null);
    if (!can || !can.canView || prof !== p) return;
    const view = h('div', { class: 'view' }), pager = h('div', { class: 'pager' });
    let asked = 0;
    const show = async (link, type, cursor = '', back = []) => {
      const mine = ++asked;
      for (const l of menu.children) l.classList.toggle('sel', l === link);
      const d = await getJSON(`https://inventory.roblox.com/v2/users/${p.id}/inventory/${type}?limit=10&sortOrder=Desc${cursor && '&cursor=' + encodeURIComponent(cursor)}`).catch(() => null), list = (d && d.data) || [];
      if (mine !== asked) return;
      const ids = list.map((x) => x.assetId), pics = await pictures('assets', ids, '110x110');
      if (mine !== asked) return;
      view.replaceChildren(...(list.length ? list.map((x) => tile(`/${type === 10 || type === 13 ? 'library' : 'catalog'}/${x.assetId}/${slug(x.assetName)}`, x.assetName, pics[x.assetId])) : [h('p', {}, d ? 'Nothing here.' : 'ROBLOX did not answer. Try again in a minute.')]));
      const step = (text, go) => h('button', { type: 'button', onclick: go }, text);
      pager.replaceChildren(...[back.length ? step('<< Previous', () => show(link, type, back[back.length - 1], back.slice(0, -1))) : null, d && d.nextPageCursor ? step('Next >>', () => show(link, type, d.nextPageCursor, [...back, cursor])) : null].filter(Boolean));
    };
    const menu = h('div', { class: 'menu' }, ...STUFF.map(([name, type]) => { const b = h('button', { type: 'button', onclick: () => show(b, type) }, name); return b; }));
    p.stuff.append(h('div', { class: 'rbx12-hd' }, 'Stuff'), h('div', { class: 'rbx12-box' }, menu, h('div', {}, view, pager)));
    show(menu.children[3], 8);
  }

  // ---------- My ROBLOX: three columns like March 2012. Roblox's own friends and recent games move into the side columns, so they keep working ----------
  function placeHome() {
    const on = root.dataset.rbx12 === 'home' && !!user, side = on && document.querySelector('.rbx12-home'), content = on && document.getElementById('content');
    let recent = null, friends = null;
    if (side && content) {
      friends = document.querySelector('#content .react-friends-carousel-container') || document.querySelector('#content .friends-carousel-container');
      for (const head of content.querySelectorAll('.home-sort-header-container')) {
        if (!/^(Continue( Playing)?|Recently Played Games)\b/.test(head.textContent.trim())) continue;
        let box = head.parentElement;
        while (box !== content && !box.querySelector('.game-card-container, .featured-game-container')) box = box.parentElement;
        if (box !== content && box.querySelectorAll('.home-sort-header-container').length === 1) recent = box;
      }
    }
    for (const [name, el] of [['data-rbx12-recent', recent], ['data-rbx12-best', friends]]) {
      for (const old of document.querySelectorAll(`[${name}]`)) if (old !== el) old.removeAttribute(name);
      if (el && !el.hasAttribute(name)) el.setAttribute(name, '');
    }
    if (root.hasAttribute('data-rbx12-cols') !== !!recent) root.toggleAttribute('data-rbx12-cols', !!recent);
    if (!side) return;
    const put = (k, v) => { if (root.style.getPropertyValue(k) !== v) root.style.setProperty(k, v); };
    const top = side.offsetTop + side.offsetHeight + 8;
    put('--rbx12-left', top + 'px');
    put('--rbx12-min', Math.max(550, friends ? top + friends.offsetHeight : 0, recent ? recent.offsetHeight + 10 : 0) + 'px');
  }
  // ---------- 2012 wording, on site labels only (never on user content) ----------
  const WORDS = {
    'Avatar Editor': 'Character Customizer', Charts: 'Games', Marketplace: 'Catalog', Communities: 'Groups', Community: 'Group', 'My Communities': 'My Groups', 'Create Community': 'Create Group', Connections: 'Friends', 'Add Connection': 'Send Friend Request',
    'Add Friend': 'Send Friend Request', Robux: 'ROBUX', 'Buy Robux': 'Buy ROBUX', Experiences: 'Places', Creations: 'Active Places',
    'Continue Playing': 'Recently Played Games', 'Join Community': 'Join Group', Buy: 'Buy Now',
    'Back to Community': 'Back to Group', 'Community Funds:': 'Group Funds:', 'Community Funds': 'Group Funds', 'Community Tier': 'Group Tier', 'Community Icon': 'Group Icon', 'Community Profile': 'Group Profile',
  };
  // the 2012 wardrobe's own names
  const MENU_WORDS = { Head: 'Hats', Face: 'Face Items', Torso: 'Torsos', 'Left Arms': 'L Arms', 'Right Arms': 'R Arms', 'Left Legs': 'L Legs', 'Right Legs': 'R Legs' };
  const LABELS = '#content h1, #content h2, #content h2 a, #content h1 a, #content h3, #content .rbx-tab-heading span, #content button, #content button span, #content a[class*="btn-"], #content a[class*="btn-"] span, .groups-list-new span, .groups-list-new a, .groups-list-new a span, .configure-group .menu-text, .configure-group > .container-header .text-label > span';
  const SKIP = '.groups-list-item, .game-name, .item-details-name-row, [id^="rbx12"], .rbx12-side, .profile-header-details-community-name';
  function reword() {
    for (const el of document.querySelectorAll(LABELS)) {
      const t = el.childNodes.length === 1 && el.firstChild;
      if (!t || t.nodeType !== 3) continue;
      const to = WORDS[t.data.trim()];
      if (to && to !== t.data && !el.closest(SKIP)) t.data = to;
    }
    for (const [sel, from, to] of [['.redraw-avatar span', /loading correctly/i, 'Something wrong with your Avatar?'], ['.redraw-avatar button, .redraw-avatar button *', /^\s*Redraw\s*$/i, 'Click here to re-draw it!'], ['#react-user-account-base > h1', /^\s*Settings\s*$/, 'Account Settings'], ['.private-message-page > h1', /^\s*Messages\s*$/, 'Inbox'], ['#react-login-web-app .login-header', /^\s*Login to Roblox\s*$/i, 'Login'], ['#login-button', /^\s*Log In\s*$/, 'Login'], ['#login-foundation-heading', /^\s*Sign in\s*$/i, 'Login'], ['.login-foundation-card form > button *', /^\s*Sign in\s*$/i, 'Login']]) {
      for (const el of document.querySelectorAll(sel)) {
        const t = el.childNodes.length === 1 && el.firstChild;
        if (t && t.nodeType === 3 && from.test(t.data)) t.data = to;
      }
    }
    for (const el of document.querySelectorAll('#content .tab-horizontal-submenu li, #content .tab-horizontal-submenu li *')) {
      const t = el.childNodes.length === 1 && el.firstChild, to = t && t.nodeType === 3 && MENU_WORDS[t.data.trim()];
      if (to) t.data = to;
    }
    const gs = document.querySelector('.groups-list-search-input');
    if (gs && gs.placeholder === 'Search My Communities') gs.placeholder = 'Search My Groups';
    // Group search heading: "Community Results For <keyword>".
    const gh = document.querySelector('#group-search-web-app h1');
    const gt = gh && gh.firstChild;
    if (gt && gt.nodeType === 3 && /^\s*Community Results/.test(gt.data)) gt.data = gt.data.replace('Community Results', 'Group Results');
    // The Buy Now sprite only goes on a button that really says Buy.
    for (const b of document.querySelectorAll('#item-info-container-frontend [class*="btn-growth"]')) {
      b.toggleAttribute('data-rbx12-buy', /^buy( now)?$/i.test(b.textContent.trim()));
    }
    const n = document.getElementById('profile-header-title-container-name');
    if (n) {
      const v = JSON.stringify(n.textContent.trim() + "'s Profile");
      if (root.style.getPropertyValue('--rbx12-user') !== v) root.style.setProperty('--rbx12-user', v);
    }
  }

  // Roblox does not mark the open tab on the Friends page, so match it to the address.
  function markFriendsTab() {
    const tabs = [...document.querySelectorAll('#friends-web-app .nav-tabs > li')];
    if (!tabs.length) return;
    const hash = location.hash.split('?')[0];
    const on = tabs.find((t) => t.querySelector('a')?.getAttribute('href') === hash) || (/^#!\/\w/.test(hash) ? null : tabs[0]);
    for (const t of tabs) if (t.hasAttribute('data-rbx12-on') !== (t === on)) t.toggleAttribute('data-rbx12-on', t === on);
  }

  // Modern promo boxes with no steady class names: found by their heading, hidden whole.
  function hidePromos() {
    for (const li of document.querySelectorAll('#game-detail-page li, .game-calls-to-action li')) if (/^\s*Notify\s*$/.test(li.textContent)) setHide(li, true);
    for (const s of document.querySelectorAll('#game-detail-page .game-stat')) if (/^\s*(Voice Chat|Camera)/.test(s.textContent)) setHide(s, true);
    for (const n of document.querySelectorAll('.item-card-caption .creator-name')) {
      const by = n.previousSibling;
      if (by && by.nodeType === 3 && /^\s*By\s*$/.test(by.data)) by.data = 'Creator: ';
    }
    for (const row of document.querySelectorAll('#item-details .item-info-row-container')) if (/^\s*Placement/.test(row.textContent)) setHide(row, true);
    if (root.dataset.rbx12 === 'home') {
      for (const t of document.querySelectorAll('#content :is(h1, h2)')) if (t.textContent.trim() === 'Home') setHide(t.closest('.container-header') || t, true);
    }
    if (/^\/(communities|groups)\//.test(location.pathname)) {
      for (const box of document.querySelectorAll('.group-profile-header > :not(.group-profile-header-info):not(.description-container):not(.actions-container):not(.profile-insights-container)')) {
        if (/^\s*Complete your community/i.test(box.textContent)) box.setAttribute('data-rbx12-hide', '');
      }
    }
    if (!/^\/trades?\b/.test(location.pathname)) return;
    for (const el of document.querySelectorAll('#content :is(h1, h2, h3, p, span, div)')) {
      if (el.childElementCount > 1 || el.closest('[data-rbx12-hide]')) continue;
      const t = el.textContent.trim();
      const all = /^Unlock Unlimited Trades$/i.test(t) ? /Subscribe/ : /^Looking for your transactions and summary\?/i.test(t) ? /top right/ : null;
      if (!all) continue;
      let box = el;
      while (box.parentElement && !all.test(box.textContent)) box = box.parentElement;
      while (box.parentElement && box.parentElement.id !== 'content' && box.parentElement.textContent.trim() === box.textContent.trim()) box = box.parentElement;
      if (box.textContent.length < 300) box.setAttribute('data-rbx12-hide', '');
    }
  }

  // ---------- classic filter: marks slop and copies; the stylesheet hides marked things while the switch is on ----------
  // Long-running games, all checked against Roblox's own data: made between 2007 and 2016 and still open.
  const CLASSIC_GAMES = [65241, 47545, 13058, 156639, 206045, 295594, 246424, 2471084, 31970568, 38625144, 73885730, 66654135, 93740418, 78351145,
    83858907, 69530376, 110181652, 113491250, 79301772, 107172930, 39559307, 111535124, 31874845, 1426962, 23601173, 105689481, 119562134, 147332621, 210851291, 12060141].map(String);
  const plain = (s) => s.normalize('NFKD').toLowerCase().replace(/[\u2019']/g, '').replace(/[^\p{L}\p{N}+]+/gu, ' ').trim();
  const SLOP = [
    /brain ?rot/, /\bai (generated|made|slop)\b/, /\b(made|built|created|generated) (with|by|using) (an? )?(ai|chatgpt|claude|gemini|roblox build)\b/, /\bskybound obby\b/,
    /(^|\s)\+ ?1\b/, /\b(steal|hatch|catch|merge) an?\b/, /\b(per|every) (second|step|click|jump|stage)\b/, /\b(skibidi|sigma|rizz|gyatt?|sahur|tralalero|fanum|mewing|aura)\b/, /\b6 ?7\b/,
    /\bfree (ugc|admin|robux|items?)\b/, /\bescape (the )?tsunami\b/, /\bobby but\b/, /\bbut (youre?|your|its|every)\b/, /\bhyper realistic\b/, /\brealistic (ragdoll|parkour)\b/,
  ];
  const isSlop = (name) => { const p = plain(name); return SLOP.some((r) => r.test(p)); };
  const mark = (el, on) => { if (el.hasAttribute('data-rbx12-slop') !== on) el.toggleAttribute('data-rbx12-slop', on); };
  const inUrl = (k) => { for (const [n, v] of new URLSearchParams(location.search)) if (n.toLowerCase() === k) return v; return ''; };

  // Games that Roblox itself has labelled as made with its AI tool, remembered from their pages.
  let aiGames = new Set();
  try { aiGames = new Set(JSON.parse(localStorage.getItem('rbx12-ai') || '[]')); } catch (e) { /* start empty */ }
  function noteAiGame() {
    if (!document.querySelector('[data-testid="build-game-disclaimer"]')) return;
    const el = document.querySelector('[data-universe-id]');
    const id = el && el.dataset.universeId;
    if (!id || aiGames.has(id)) return;
    aiGames.add(id);
    try { localStorage.setItem('rbx12-ai', JSON.stringify([...aiGames].slice(-2000))); } catch (e) { /* full */ }
  }

  // Age and visits, for the "Recommended" list: fifty games per question, each asked once.
  const facts = new Map(); // id -> [when it was made, visits]; kept between pages
  try { for (const [k, v] of JSON.parse(localStorage.getItem('rbx12-facts') || '[]')) facts.set(k, v); } catch (e) { /* start empty */ }
  const factQueue = new Set(), factTries = new Map();
  let factTimer = 0;
  function askFacts() {
    factTimer = 0;
    const ids = [...factQueue].slice(0, 50);
    if (!ids.length) return;
    ids.forEach((id) => factQueue.delete(id));
    getJSON('https://games.roblox.com/v1/games?universeIds=' + ids.join(',')).then((d) => {
      for (const g of d.data || []) facts.set(String(g.id), [Date.parse(g.created), g.visits]);
      for (const id of ids) if (!facts.has(id)) facts.set(id, null);
      try { localStorage.setItem('rbx12-facts', JSON.stringify([...facts].filter((x) => x[1]).slice(-3000))); } catch (e) { /* full */ }
      return 300;
    }, () => { // Roblox says 'too many questions' now and then: wait, then ask again
      for (const id of ids) { const n = (factTries.get(id) || 0) + 1; factTries.set(id, n); if (n < 10) factQueue.add(id); else facts.set(id, null); }
      return 10000;
    }).then((wait) => { queue(); if (factQueue.size && !factTimer) factTimer = setTimeout(askFacts, wait); });
  }
  // Only games made before 2017. One whose age cannot be found out stays hidden.
  const isGood = (f) => !!f && f[0] < Date.UTC(2017, 0);

  function tileId(tile) {
    const link = tile.querySelector('a.game-card-link, a[href*="/games/"]');
    const fromUrl = link && (link.href.match(/[?&]universeId=(\d+)/i) || [])[1];
    return fromUrl || [tile.id, link && link.id].find((x) => /^\d+$/.test(x || '')) || '';
  }
  const KEEP_ROW = /^\s*(continue|recently played|(my )?favou?rites?)/i;
  // The genre links beside the Games page are searches underneath, but they are for browsing.
  const GENRES = /^(tutorial|scary|town and city|war|funny|fantasy|adventure|sci-fi|pirate|fps|rpg|sports|ninja|wild west|contest)$/i;
  function filterGames() {
    noteAiGame();
    const p = location.pathname.toLowerCase();
    const home = root.dataset.rbx12 === 'home';
    const word = inUrl('keyword').trim();
    // The age rule is for what Roblox recommends: Home and the front Games page. Genres and "See All" only
    // lose the slop names, and anything looked for by name shows everything.
    const byAge = !word && (home || /^\/(charts|games|discover)\/?$/.test(p));
    if (!byAge && !(word ? GENRES.test(word) : root.dataset.rbx12 === 'games')) {
      for (const el of document.querySelectorAll('#content [data-rbx12-slop]:not(.catalog-item-container)')) mark(el, false);
      return;
    }
    const found = new Map(); // row -> good games so far; a row shows eight, so there is no need to look up the rest
    for (const tile of document.querySelectorAll('#content :is(li, div):is(.game-card, .game-tile, .grid-tile, .hover-game-tile)')) {
      if (tile.closest('.rbx12-classics') || tile.parentElement.closest('.game-card, .game-tile, .grid-tile, .hover-game-tile')) continue;
      const name = tile.querySelector('.game-card-name, .game-name-title');
      if (!name || !name.textContent.trim()) continue;
      const row = tile.closest('.game-sort-carousel-wrapper, [data-testid="home-page-game-grid"], .games-list-container');
      const head = row && row.querySelector('h1, h2, h3, .sort-header, .home-sort-header-container');
      const id = tileId(tile);
      if ((head && KEEP_ROW.test(head.textContent)) || CLASSIC_GAMES.includes(id)) { mark(tile, false); continue; }
      let bad = isSlop(name.textContent) || aiGames.has(id);
      const list = tile.parentElement, carousel = list.matches('.games-page-carousel, .game-carousel, ul.game-cards');
      const good = found.get(list) || 0;
      if (!bad && id && byAge && !(carousel && good >= 8)) {
        if (facts.has(id)) bad = !isGood(facts.get(id));
        else { factQueue.add(id); if (!factTimer) factTimer = setTimeout(askFacts, 80); bad = true; } // hidden for the moment it takes to look it up
      }
      found.set(list, bad ? good : good + 1);
      mark(tile, bad);
    }
    // A section with nothing good in it goes away whole, heading and all.
    for (const [list, good] of found) {
      let box = list;
      const alone = (el) => [...found.keys()].every((x) => x === list || !el.contains(x));
      while (box.parentElement && box.parentElement.id !== 'content' && !box.querySelector('h1, h2, h3, .home-sort-header-container') && alone(box.parentElement)) box = box.parentElement;
      if (box !== list && box.querySelector('h1, h2, h3, .home-sort-header-container') && !box.querySelector('.rbx12-classics')) mark(box, good === 0);
    }
    // Roblox's own row of AI-made games.
    for (const e of document.querySelectorAll('#content :is(h1, h2, h3, a, span)')) {
      if (e.childElementCount || e.textContent.trim() !== 'Explore Something New') continue;
      const row = e.closest('.game-sort-carousel-wrapper, .games-list-container');
      if (row) mark(row, true);
    }
  }

  // A row of real classics at the top of Home and Games. The pick changes daily.
  let classics;
  function placeClassics() {
    const type = root.dataset.rbx12;
    const spot = type === 'home' ? document.querySelector('#HomeContainer') || document.querySelector('#content .game-home-page-container')
      : type === 'games' && /^\/(charts|games)\/?$/i.test(location.pathname) ? document.querySelector('#content .games-page-container, #content > :not(.rbx12-side)') : null;
    if (!spot) { if (classics && classics.isConnected) classics.remove(); return; }
    if (!classics) {
      classics = h('div', { class: 'rbx12-classics' });
      fillClassics();
    }
    if (classics.parentNode !== spot) spot.prepend(classics);
  }
  async function fillClassics() {
    try {
      const day = Math.floor(Date.now() / 864e5);
      const order = CLASSIC_GAMES.map((id, i) => [((i + 1) * 7919 + day * 104729) % 9973, id]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
      const d = await getJSON('https://games.roblox.com/v1/games?universeIds=' + order.join(','));
      const by = new Map((d.data || []).map((g) => [String(g.id), g]));
      const pick = order.map((id) => by.get(id)).filter((g) => g && g.playing > 0).slice(0, 8);
      if (!pick.length) return;
      const pics = new Map();
      classics.replaceChildren(h('div', { class: 'ttl' }, h('span', {}, 'Classic ROBLOX Games')), h('div', { class: 'tiles' }, ...pick.map((g) => {
        const img = h('img', { alt: '' });
        pics.set(String(g.id), img);
        const name = g.name.replace(/\[[^\]]*\]/g, '').replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/\s+/g, ' ').trim() || g.name;
        return h('a', { href: `/games/${g.rootPlaceId}/game`, title: g.name }, img, h('b', {}, name), h('span', {}, `${g.playing.toLocaleString('en-US')} player${g.playing === 1 ? '' : 's'} online`));
      })));
      const t = await getJSON(`https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${pick.map((g) => g.id).join(',')}&countPerUniverse=1&defaults=true&size=384x216&format=Png&isCircular=false`);
      for (const x of t.data || []) { const u = x.thumbnails && x.thumbnails[0] && x.thumbnails[0].imageUrl; if (u && pics.has(String(x.universeId))) pics.get(String(x.universeId)).src = u; }
    } catch (e) { /* the page works without this row */ }
  }

  // Catalog: copies of the same thing, and kinds of item that did not exist in 2012.
  const ALL_ITEMS = 'tZsUsd2BqGViQrJ9Vs3Wah'; // Roblox's code for "All Categories"
  const FILLER = /\b(recolou?rable|colou?rable|customizable|animated|best|og|new|cheap|limited|ugc|free|v ?\d+|\d+|3d|the|a|an|for|with|w|in|and|or)\b/g;
  const COLOURS = /\b(black|white|red|blue|green|yellow|orange|purple|pink|brown|gr[ae]y|gold(en)?|silver|cream|beige|light|dark|blonde|teal|cyan)\b/g;
  const words = (s) => [...new Set(s.replace(/\s+/g, ' ').trim().split(' '))].filter(Boolean).sort();
  function copyKey(name, byRoblox) {
    const base = plain(name).replace(/\+/g, ' ');
    if (byRoblox) return base;
    const w = words(base.replace(FILLER, ' '));
    const bare = words(base.replace(FILLER, ' ').replace(COLOURS, ' '));
    return (bare.length > 1 ? bare : w.length ? w : [base]).join(' ');
  }
  const kinds = new Map(); // "Asset 123" -> classic or not
  let kindAsk = false;
  async function askKinds(items) {
    kindAsk = true;
    const url = 'https://catalog.roblox.com/v1/catalog/items/details';
    const body = JSON.stringify({ items: items.map((k) => ({ itemType: k.split(' ')[0], id: +k.split(' ')[1] })) });
    const post = (token) => fetch(url, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', 'x-csrf-token': token }, body });
    try {
      const meta = document.querySelector('meta[name="csrf-token"]');
      let r = await post((meta && meta.dataset.token) || '');
      if (r.status === 403 && r.headers.get('x-csrf-token')) r = await post(r.headers.get('x-csrf-token'));
      if (r.ok) for (const x of (await r.json()).data || []) kinds.set(`${x.itemType} ${x.id}`, x.itemType === 'Bundle' ? x.creatorTargetId === 1 && x.bundleType === 1 : CLASSIC.has(x.assetType));
    } catch (e) { /* names alone still catch copies */ }
    for (const k of items) if (!kinds.has(k)) kinds.set(k, true);
    kindAsk = false;
    queue();
  }
  function filterCatalog() {
    if (root.dataset.rbx12 !== 'catalog') return;
    const tax = inUrl('taxonomy');
    const everything = !inUrl('keyword') && (!tax || tax === ALL_ITEMS);
    const seen = new Map(), ask = [];
    for (const card of document.querySelectorAll('#content .catalog-item-container')) {
      const link = card.querySelector('a[href*="/catalog/"], a[href*="/bundles/"]');
      const name = card.querySelector('.item-card-name');
      const m = link && link.href.match(/\/(catalog|bundles)\/(\d+)/);
      if (!m || !name) continue;
      const kind = `${m[1] === 'bundles' ? 'Bundle' : 'Asset'} ${m[2]}`;
      const byRoblox = !card.querySelector('[class*="creator"]') || /^by roblox$/i.test(card.querySelector('[class*="creator"]').textContent.trim());
      let bad = false;
      if (everything) {
        if (!kinds.has(kind)) { ask.push(kind); bad = true; } else bad = !kinds.get(kind);
      }
      if (!bad && isSlop(name.textContent)) bad = true;
      if (!bad) {
        const key = copyKey(name.textContent, byRoblox);
        const first = seen.get(key);
        if (!first) seen.set(key, { card, byRoblox, id: kind });
        else if (first.id !== kind) {
          if (byRoblox && !first.byRoblox) { mark(first.card, true); seen.set(key, { card, byRoblox, id: kind }); } else bad = true; // the original wins
        }
      }
      mark(card, bad);
    }
    if (ask.length && !kindAsk) askKinds([...new Set(ask)].slice(0, 100));
  }
  // The chat box was called Party in 2012. Only the title of the box itself is changed, never a conversation.
  function partyTitle() {
    for (const bar of document.querySelectorAll('.react-chat-root :is(section:not(.react-chat-window) > div:first-child, .react-chat-window-list-pane > div:first-child, .react-chat-minimized-toggle)')) {
      const walk = document.createTreeWalker(bar, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) if (/^\s*Chat(\s*\(\d+\+?\))?\s*$/.test(walk.currentNode.data)) walk.currentNode.data = walk.currentNode.data.replace('Chat', 'Party');
    }
  }
  // 2012 chat lines read "Name: message", so tell each message who wrote it.
  function chatNames() {
    partyTitle();
    for (const shell of document.querySelectorAll('.react-chat-root .react-chat-dialog-scroll')) {
      const box = shell.closest('.react-chat-dialog-shell') || shell.closest('section');
      const title = box && box.querySelector('.react-chat-dialog-title');
      for (const group of shell.querySelectorAll('.react-chat-message-group')) {
        const label = group.querySelector('.react-chat-message-column > .text-caption-small.content-muted');
        for (const line of group.querySelectorAll('.react-chat-message-bubble')) {
          const who = line.classList.contains('react-chat-message-bubble-outgoing') ? (user && user.name) || 'Me' : label ? label.textContent.trim() : title ? title.textContent.trim() : '';
          if (who && line.dataset.rbx12Who !== who) line.dataset.rbx12Who = who;
        }
      }
    }
  }
  function classicFilter() {
    chatNames();
    if (!options.filter) return;
    placeClassics();
    filterGames();
    filterCatalog();
  }

  // ---------- run ----------
  let header, footer, started = false;
  // The logged-out landing page has no 2012 version here, so it goes straight to Games.
  const isLanding = () => !SITE && location.pathname === '/' && !readUser();

  // Roblox has its own light and dark colors for the parts this theme leaves alone; keep them in step.
  function colorMode() {
    const [off, on] = options.dark ? ['light', 'dark'] : ['dark', 'light'];
    for (const el of [document.body, root]) {
      if (el.classList.contains(off + '-theme')) el.classList.replace(off + '-theme', on + '-theme');
      if (el.classList.contains('color-mode-' + off)) el.classList.replace('color-mode-' + off, 'color-mode-' + on);
    }
    for (const k of ['filter', 'dark']) if (root.classList.contains('rbx12-' + k) !== options[k]) root.classList.toggle('rbx12-' + k, options[k]);
  }
  changed = () => {
    colorMode();
    if (!options.filter) for (const el of document.querySelectorAll('[data-rbx12-slop]')) el.removeAttribute('data-rbx12-slop');
    for (const box of document.querySelectorAll('#rbx12-opts input')) box.checked = options[box.dataset.k];
    const cat = [...document.querySelectorAll('#rbx12-nav a')].find((x) => x.textContent === 'Catalog');
    if (cat) cat.setAttribute('href', SITE + catalogHome());
    queue();
  };
  // Some pages add or swap their icon after loading, so this runs on every pass.
  function favicon() {
    if (document.head && document.readyState !== 'loading' && !document.querySelector('link[rel~="icon"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'icon' }));
    for (const l of document.querySelectorAll('link[rel~="icon"]')) if (l.href !== FAVICON) l.href = FAVICON;
  }
  // Newer pages rebuild <html> as they load, which drops our class, and have no #wrap or #content.
  function adopt() {
    if (!root.classList.contains('rbx12')) root.classList.add('rbx12');
    const live = globalThis.rbx12Live; // set by loader.js when newer theme files are on disk
    if (live && !root.classList.contains('rbx12-live')) root.classList.add('rbx12-live');
    if (live && !document.adoptedStyleSheets.includes(live)) document.adoptedStyleSheets = [...document.adoptedStyleSheets, live];
    if (root.classList.contains('rbx12-in') !== !!user) root.classList.toggle('rbx12-in', !!user);
    const main = document.getElementById('container-main');
    if (!main) return;
    // While the page is still arriving, its real #content may simply not be here yet.
    if (document.readyState !== 'loading' && !document.getElementById('content')) {
      const c = main.querySelector('.content') || main.querySelector(':scope > :not(script, style, noscript, .alert-container)');
      if (c && !c.id) c.id = 'content'; // an id already there belongs to the page's own links
    }
    if (!document.getElementById('wrap')) {
      const w = main.closest('main') || main.parentElement;
      if (w && !w.id && w !== document.body && w !== main) w.id = 'wrap';
    }
  }
  const watched = new WeakSet();
  function watch(el) {
    if (watched.has(el)) return;
    watched.add(el);
    new MutationObserver(queue).observe(el, { attributes: true, attributeFilter: ['class', 'data-rbx12'] });
  }
  function tick() {
    if (!started || !document.body) return;
    root = document.documentElement;
    watch(root);
    watch(document.body);
    adopt();
    const type = pageType();
    if (root.dataset.rbx12 !== type) root.dataset.rbx12 = type;
    if (header.parentNode !== document.body) document.body.prepend(header);
    // the footer waits for the rest of the page, or it would end up above it
    if (document.readyState !== 'loading' && footer.parentNode !== document.body) document.body.append(footer);
    colorMode();
    favicon();
    placeSide();
    placeOutfit();
    classicOnly();
    wardrobeTabs();
    placeProfile();
    placeBC();
    reword();
    hidePromos();
    placeHome();
    markFriendsTab();
    classicFilter();
  }
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tick(); }); } };

  if (window.top !== window) return;
  if (!SITE && location.pathname !== '/') root.classList.add('rbx12');
  for (const k of ['filter', 'dark']) root.classList.toggle('rbx12-' + k, options[k]);
  if (!SITE) root.dataset.rbx12 = pageType();

  function start() {
    // On the help site only real help pages are themed; its "verify you are human" check is left alone.
    if (HELP && !document.querySelector('header.header .logo')) return;
    if (FORUM && !isForum()) return;
    user = readUser();
    if (isLanding()) { whoami().then((u) => location.replace(u ? '/home' : '/charts')); return; }
    root.classList.add('rbx12');
    root.classList.toggle('rbx12-in', !!user);
    header = buildHeader();
    footer = buildFooter();
    started = true;
    favicon();
    tick();
    new MutationObserver(queue).observe(document, { childList: true, subtree: true });
    if (!user) {
      whoami().then((u) => {
        if (!u) return;
        user = u;
        const fresh = buildHeader();
        header.replaceWith(fresh);
        header = fresh;
        tick();
      });
    }
  }
  // Heavy pages take many seconds to finish, so the header goes in as soon as the page body exists.
  // Pages without Roblox's usual user tag build themselves differently and are left until they are ready.
  const isForum = () => !!document.querySelector('meta[name="generator"][content^="Discourse"], #main-outlet');
  let begun = false;
  const begin = () => { if (!begun) { begun = true; early.disconnect(); start(); } };
  const early = new MutationObserver(() => { if (document.body && (FORUM ? isForum() : !SITE && document.querySelector('meta[name="user-data"], meta[name="page-meta"]'))) begin(); });
  if (document.readyState !== 'loading') begin();
  else {
    document.addEventListener('DOMContentLoaded', () => { begin(); tick(); });
    early.observe(document, { childList: true, subtree: true });
  }
})();
