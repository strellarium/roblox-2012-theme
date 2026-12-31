// The developer forum, laid out like the 2012 ROBLOX forum: forum list, thread list and threads.
// Only the look changes. Links, posting and replying are still the forum's own.
(() => {
  'use strict';
  if (location.hostname !== 'devforum.roblox.com' || window.top !== window) return;
  const root = document.documentElement;
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (typeof v === 'function') el.addEventListener(k, v); else if (v != null) el.setAttribute(k, v);
    el.append(...kids.filter((k) => k != null));
    return el;
  };
  const a = (text, href, attrs = {}) => h('a', { href, ...attrs }, text);
  const pad = (n) => String(n).padStart(2, '0');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const clock = (d) => `${pad(d.getHours() % 12 || 12)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
  const date = (d) => `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  function lastPost(ms) { // "Today @ 05:58 PM"
    const d = new Date(ms), now = new Date(), days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
    return days === 0 ? 'Today @ ' + clock(d) : days === 1 ? 'Yesterday @ ' + clock(d) : `${date(d)}`;
  }
  const count = (n) => Number(n || 0).toLocaleString('en-US');
  const path = () => location.pathname.replace(/\/+$/, '') || '/';
  const signedIn = () => !root.classList.contains('anon');

  // ---------- the forum list, with the forum's own numbers ----------
  let groups = null, asking = false, askedAt = 0;
  async function loadGroups() {
    if (asking || Date.now() - askedAt < 12e4) return;
    asking = true; askedAt = Date.now();
    try {
      const r = await fetch('/categories.json?include_subcategories=true');
      if (r.ok) groups = (await r.json()).category_list.categories;
    } catch (e) { /* the forum's own list stays */ }
    asking = false;
    queue();
  }
  const link = (c, parent) => `/c/${parent ? parent.slug + '/' : ''}${c.slug}/${c.id}`;
  function forumRow(c, parent) {
    const last = (c.topics || []).slice().sort((x, y) => Date.parse(y.last_posted_at) - Date.parse(x.last_posted_at))[0];
    const who = last && last.last_poster && last.last_poster.username;
    return h('tr', {},
      h('td', { class: 'row ic' }, h('i')),
      h('td', { class: 'row nm' }, a(c.name, link(c, parent), { class: 'ttl' }), h('div', {}, c.description_text || '')),
      h('td', { class: 'alt' }, count(c.topic_count)), h('td', { class: 'alt' }, count(c.post_count)),
      h('td', { class: 'alt last' }, ...(last ? [h('b', {}, lastPost(last.last_posted_at)), h('br'), 'by ', who ? a(who, '/u/' + encodeURIComponent(who)) : 'ROBLOX',
        a('', `/t/${last.slug}/${last.id}/${last.highest_post_number}`, { class: 'go', title: last.title })] : ['-'])));
  }
  function forumTable(list) {
    return h('table', { id: 'rbx12-findex', class: 'rbx12-ftable' }, h('thead', {}, h('tr', {}, h('th', { colspan: 2 }, 'Forum'), h('th', { class: 'n' }, 'Threads'), h('th', { class: 'n' }, 'Posts'), h('th', { class: 'l' }, 'Last Post'))),
      h('tbody', {}, ...list.flatMap((g) => [h('tr', {}, h('td', { class: 'grp', colspan: 5 }, a(g.name, link(g)))),
        ...(g.subcategory_list && g.subcategory_list.length ? g.subcategory_list.map((c) => forumRow(c, g)) : [forumRow(g)])])));
  }
  let shown = '';
  function placeIndex() {
    const p = path(), home = p === '/' || p === '/categories';
    const one = !home && (p.match(/^\/c\/[^/]+\/(\d+)$/) || [])[1];
    const box = document.querySelector('#main-outlet .list-container');
    const old = document.getElementById('rbx12-findex');
    if (home || one) loadGroups();
    const list = groups && box && (home ? groups : groups.filter((g) => String(g.id) === one && g.subcategory_list && g.subcategory_list.length));
    const ok = !!(list && list.length);
    if (root.hasAttribute('data-rbx12-findex') !== ok) root.toggleAttribute('data-rbx12-findex', ok);
    if (!ok) { if (old) old.remove(); shown = ''; return; }
    const key = p + askedAt;
    if (old && old.parentNode === box && shown === key) return;
    if (old) old.remove();
    box.prepend(forumTable(list));
    shown = key;
  }

  // ---------- the line above the page: where you are, and Home / Search / Register ----------
  function where() {
    const p = path(), out = [['ROBLOX Forum', '/']];
    for (const b of document.querySelectorAll(p.startsWith('/t/') ? '#topic-title .topic-category > a.badge-category__wrapper' : 'x')) out.push([b.textContent.trim(), b.getAttribute('href')]);
    if (p.startsWith('/t/')) { const t = document.querySelector('#topic-title .fancy-title'); if (t) out.push([t.textContent.trim(), p.split('/').slice(0, 4).join('/')]); }
    const ids = p.match(/^\/c\/(?:[^/]+\/)*?(\d+)(?=\/|$)/);
    if (ids) {
      if (!groups) loadGroups();
      for (const g of groups || []) for (const c of [g, ...(g.subcategory_list || [])]) if (String(c.id) === ids[1]) { out.push([g.name, link(g)]); if (c !== g) out.push([c.name, link(c, g)]); }
    } else if (/^\/(latest|top|new|unread|search|tags?|u|badges|about|faq|guidelines)\b/.test(p)) {
      const n = p.split('/')[1];
      out.push([{ u: decodeURIComponent(p.split('/')[2] || 'Users'), tag: 'Tags', tags: 'Tags', faq: 'Rules', guidelines: 'Rules' }[n] || n[0].toUpperCase() + n.slice(1), p]);
    }
    return out;
  }
  let bar = null, barKey = '';
  function placeBar() {
    const outer = document.getElementById('main-outlet-wrapper');
    if (!outer) return;
    const trail = where(), key = JSON.stringify([trail, signedIn()]);
    if (!bar) bar = h('div', { id: 'rbx12-fbar' });
    if (bar.parentNode !== outer) outer.prepend(bar);
    if (key === barKey) return;
    barKey = key;
    bar.replaceChildren(
      h('div', { class: 'mini' }, a('Home', '/', { class: 'home' }), a('Search', '/search', { class: 'find' }), signedIn() ? null : a('Register', '/login', { class: 'reg' })),
      h('div', { class: 'trail' }, ...trail.flatMap(([t, u], i) => (i ? [h('b', {}, ' > '), a(t, u)] : [a(t, u)]))));
  }

  // ---------- the row of tools over a thread list ----------
  function placeTools() {
    const row = document.querySelector('#main-outlet .navigation-container');
    if (!row) return;
    const list = !!document.querySelector('#main-outlet .topic-list') && !root.hasAttribute('data-rbx12-home');
    let left = row.querySelector('.rbx12-fleft'), right = row.querySelector('.rbx12-fright');
    if (!left) {
      left = h('span', { class: 'rbx12-fleft' });
      row.prepend(left);
    }
    const kind = list ? (signedIn() ? 'in' : 'out') : 'time';
    if (left.dataset.kind !== kind) {
      left.dataset.kind = kind;
      left.replaceChildren(...(kind === 'out' ? [a('', '/login', { class: 'rbx12-newthread', title: 'New Thread (log in to post)' })] : kind === 'time' ? [h('b', {}, 'Current time: '), `${MONTHS[new Date().getMonth()]} ${new Date().getDate()}, ${clock(new Date()).replace(/^0/, '')}`] : []));
    }
    if (list && !right) {
      const box = h('input', { type: 'text', 'aria-label': 'Search this forum' });
      row.append(h('form', { class: 'rbx12-fright', submit: (e) => {
        e.preventDefault();
        const id = (path().match(/^\/c\/(?:[^/]+\/)*?(\d+)(?=\/|$)/) || [])[1];
        const all = (groups || []).flatMap((g) => [[g], ...(g.subcategory_list || []).map((c) => [g, c])]).find((x) => String(x[x.length - 1].id) === id);
        if (box.value.trim()) location.href = '/search?q=' + encodeURIComponent(box.value.trim() + (all ? ' #' + all.map((c) => c.slug).join(':') : ''));
      } }, h('b', {}, 'Search this forum: '), box, h('button', { type: 'submit' }, 'Go')));
    } else if (!list && right) right.remove();
  }

  // ---------- thread rows: Started By and Last Post ----------
  function threadRows() {
    for (const tr of document.querySelectorAll('.topic-list tr.topic-list-item')) {
      const who = [...tr.querySelectorAll('td.posters a[data-user-card]:not(.rbx12-by)')], when = tr.querySelector('td.activity .relative-date');
      if (!when) continue;
      const first = who[0] && who[0].dataset.userCard, latest = (who.find((x) => x.classList.contains('latest')) || who[who.length - 1] || { dataset: {} }).dataset.userCard;
      const key = [first, latest, when.dataset.time, tr.classList.contains('pinned')].join();
      if (tr.dataset.rbx12Key === key && tr.querySelector('.rbx12-last')) continue;
      tr.dataset.rbx12Key = key;
      for (const old of tr.querySelectorAll('.rbx12-by, .rbx12-last')) old.remove();
      const user = (n) => a(n, '/u/' + encodeURIComponent(n), { 'data-user-card': n, class: 'rbx12-by' });
      const posters = tr.querySelector('td.posters');
      if (posters && first) posters.append(user(first));
      const go = tr.querySelector('td.activity a.post-activity');
      tr.querySelector('td.activity').append(h('span', { class: 'rbx12-last' }, h('b', {}, tr.classList.contains('pinned') ? 'Pinned Post' : lastPost(+when.dataset.time)), h('br'), ...(latest ? ['by ', user(latest)] : []), a('', (go && go.getAttribute('href')) || '#', { class: 'go', title: 'Go to the last post' })));
    }
  }

  // ---------- a thread: Author on the left with the whole character, the post on the right ----------
  const people = new Map(); // name in lower case -> { id, pic, joined }
  try { for (const [k, v] of JSON.parse(localStorage.getItem('rbx12-people') || '[]')) people.set(k, v); } catch (e) { /* start empty */ }
  const save = () => { try { localStorage.setItem('rbx12-people', JSON.stringify([...people].filter((x) => x[1].id).slice(-400).map(([k, v]) => [k, { id: v.id, joined: v.joined }]))); } catch (e) { /* full */ } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ask = new Set();
  let busy = false;
  async function findPeople() {
    if (busy || !ask.size) return;
    busy = true;
    await wait(150);
    const names = [...ask].slice(0, 50);
    names.forEach((n) => ask.delete(n));
    try {
      const news = names.filter((n) => !(people.get(n) || {}).id);
      if (news.length) {
        const r = await fetch('https://users.roblox.com/v1/usernames/users', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ usernames: news, excludeBannedUsers: false }) });
        const d = r.ok ? (await r.json()).data : [];
        for (const n of news) people.set(n, { id: 0 });
        for (const u of d) people.set(u.requestedUsername.toLowerCase(), { id: u.id });
      }
      const have = names.map((n) => people.get(n)).filter((x) => x && x.id);
      for (let n = 0; n < 4; n++) { // Roblox answers "Pending" while it draws someone
        const need = have.filter((x) => !x.pic);
        if (!need.length) break;
        if (n) await wait(1500);
        const r = await fetch(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${need.map((x) => x.id).join(',')}&size=150x150&format=Png&isCircular=false`);
        if (r.ok) for (const t of (await r.json()).data) if (t.state === 'Completed' && t.imageUrl) for (const x of need) if (x.id === t.targetId) x.pic = t.imageUrl;
        fillPeople();
      }
      for (const x of have) if (!x.joined) {
        const r = await fetch('https://users.roblox.com/v1/users/' + x.id);
        if (r.status === 429) { await wait(5000); continue; }
        if (r.ok) x.joined = date(new Date((await r.json()).created));
        fillPeople();
        await wait(120);
      }
      save();
    } catch (e) { /* names and posts still read fine without pictures */ }
    busy = false;
    findPeople();
  }
  function fillPeople() {
    for (const box of document.querySelectorAll('.rbx12-who')) {
      const x = people.get(box.dataset.name);
      if (!x) continue;
      const img = box.querySelector('img'), pic = box.querySelector('a.pic');
      if (x.pic && img.getAttribute('src') !== x.pic) { img.src = x.pic; pic.href = `https://www.roblox.com/users/${x.id}/profile`; }
      const j = box.querySelector('.joined');
      if (x.joined && !j.firstChild) j.append(h('b', {}, 'Joined: '), x.joined);
    }
  }
  function threads() {
    const stream = document.querySelector('#topic .post-stream');
    if (!stream) return;
    const t = document.querySelector('#topic-title .fancy-title');
    const title = t ? t.textContent.trim() : '';
    const holder = stream.closest('.posts-wrapper');
    let head = document.getElementById('rbx12-fhead');
    if (title && holder && (!head || head.parentNode !== holder || head.dataset.t !== title)) {
      if (head) head.remove();
      const base = path().split('/').slice(0, 4).join('/');
      head = h('div', { id: 'rbx12-fhead', 'data-t': title }, h('div', { class: 'jump' }, a('First Post', base + '/1'), h('b', {}, ' :: '), a('Last Post', base + '/last')), h('div', { class: 'cols' }, h('span', {}, 'Author'), h('span', {}, 'Thread: ' + title)));
      holder.prepend(head);
    }
    for (const post of stream.querySelectorAll('article[data-post-id]')) {
      const side = post.querySelector('.post__row > .topic-avatar, .row > .topic-avatar'), meta = post.querySelector('.topic-meta-data');
      if (!side || !meta) continue;
      const card = side.querySelector('[data-user-card]');
      const name = card && card.dataset.userCard;
      const old = side.querySelector('.rbx12-who');
      if (name && (!old || old.dataset.name !== name.toLowerCase())) {
        if (old) old.remove();
        const own = side.querySelector('img.avatar');
        const rank = meta.querySelector('.user-title');
        side.append(h('div', { class: 'rbx12-who', 'data-name': name.toLowerCase() }, h('div', { class: 'nm' }, h('i'), a(name, '/u/' + encodeURIComponent(name), { 'data-user-card': name })),
          h('a', { class: 'pic', href: '/u/' + encodeURIComponent(name) }, h('img', { alt: '', src: own ? own.src.replace(/\/\d+\/(\d+_\d+\.png)$/, '/144/$1') : null })),
          h('div', { class: 'joined' }), rank ? h('div', { class: 'rank' }, rank.textContent.trim()) : null));
        ask.add(name.toLowerCase());
      }
      const acts = signedIn() ? null : post.querySelector('.post-controls .actions');
      if (acts && !acts.querySelector('.rbx12-reply')) acts.prepend(a('', '/login', { class: 'rbx12-reply', title: 'Post Reply (log in to post)' }));
      const when = meta.querySelector('.post-date .relative-date');
      const re = meta.querySelector('.rbx12-re');
      if (when && title && (!re || re.dataset.t !== title)) {
        if (re) re.remove();
        const d = new Date(+when.dataset.time);
        meta.prepend(h('div', { class: 'rbx12-re', 'data-t': title }, h('b', {}, (post.id === 'post_1' ? '' : 'Re: ') + title), h('span', {}, `Posted: ${date(d)} ${clock(d)}`)));
      }
    }
    fillPeople();
    findPeople();
  }

  // ---------- run ----------
  function tick() {
    if (!root.classList.contains('rbx12') || !document.getElementById('main-outlet')) return;
    const p = path(), home = p === '/' || p === '/categories';
    if (root.hasAttribute('data-rbx12-home') !== home) root.toggleAttribute('data-rbx12-home', home);
    placeBar();
    placeIndex();
    placeTools();
    threadRows();
    threads();
  }
  let queued = false;
  function queue() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tick(); }); } }
  new MutationObserver(queue).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-time'] });
  queue();
})();
