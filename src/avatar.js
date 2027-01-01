// Avatars in the 2012 stance: arms and legs straight, seen by Roblox's original thumbnail camera.
// Roblox hands signed-in people a 3D model of every avatar (its own "3D" button uses it); this redraws that.
(() => {
  'use strict';
  const root = document.documentElement;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => mul(a, 1 / (len(a) || 1));
  // 3x3 matrices, stored as three rows
  const apply = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
  const flip = (m) => [0, 1, 2].map((i) => [m[0][i], m[1][i], m[2][i]]);
  const times = (a, b) => { const t = flip(b); return a.map((r) => t.map((c) => dot(r, c))); };
  const SAME = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function spin(axis, angle) {
    const [x, y, z] = norm(axis), c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
    return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
  }
  function turn(from, to) { // the shortest rotation that points one way instead of the other
    const a = norm(from), b = norm(to), x = cross(a, b), d = dot(a, b);
    if (len(x) < 1e-6) return d > 0 ? SAME : spin(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]), Math.PI);
    return spin(x, Math.atan2(len(x), d));
  }

  // ---------- reading the model ----------
  function parse(obj, mtl) {
    const v = [], vn = [], vt = [], groups = [];
    let g = null;
    for (const line of obj.split('\n')) {
      const c = line.charCodeAt(0);
      if (c === 118) { // v, vn, vt
        const p = line.split(' ');
        if (p[0] === 'v') v.push([+p[1], +p[2], +p[3]]);
        else if (p[0] === 'vn') vn.push([+p[1], +p[2], +p[3]]);
        else vt.push([+p[1], +p[2]]);
      } else if (c === 102) {
        const p = line.trim().split(/\s+/).slice(1).map((s) => s.split('/').map((n) => n - 1));
        for (let i = 2; i < p.length; i++) g.f.push(p[0], p[i - 1], p[i]);
      } else if (c === 103) groups.push(g = { name: line.slice(2).trim(), mat: '', f: [] });
      else if (line.startsWith('usemtl')) g.mat = line.slice(7).trim();
    }
    const mats = {};
    let m = null;
    for (const line of mtl.split('\n')) {
      const p = line.trim().split(/\s+/);
      if (p[0] === 'newmtl') m = mats[p[1]] = { d: 1, map: '', kd: [1, 1, 1] };
      else if (m && p[0] === 'map_Kd') m.map = p[1];
      else if (m && p[0] === 'd') m.d = +p[1];
      else if (m && p[0] === 'Kd') m.kd = [+p[1], +p[2], +p[3]];
    }
    for (const x of groups) { // each group gets its own corners
      const seen = new Map();
      x.p = []; x.n = []; x.t = []; x.i = [];
      for (const [a, b, c] of x.f) {
        const key = a + '/' + b + '/' + c;
        let k = seen.get(key);
        if (k === undefined) { k = x.p.length; seen.set(key, k); x.p.push(v[a]); x.t.push(vt[b] || [0, 0]); x.n.push(vn[c] || [0, 1, 0]); }
        x.i.push(k);
      }
      x.body = /^Player/.test(x.name);
    }
    return { groups: groups.filter((x) => x.i.length), mats };
  }

  // ---------- standing up straight ----------
  const mean = (list) => mul(list.reduce(add, [0, 0, 0]), 1 / list.length);
  const some = (list, n) => { const step = Math.max(1, Math.floor(list.length / n)); return list.filter((_, i) => i % step === 0); };
  function middle(list) { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const p of list) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } return mul(add(lo, hi), 0.5); }
  function meet(a, b) { // where two parts touch, and how far apart they are
    const near = [];
    for (const p of a.s) { let best = 9e9, q = null; for (const r of b.s) { const d = len(sub(p, r)); if (d < best) { best = d; q = r; } } near.push([best, p, q]); }
    near.sort((x, y) => x[0] - y[0]);
    const top = near.slice(0, Math.max(4, Math.floor(near.length * 0.3)));
    return { gap: near[0][0], at: mean(top.map((x) => mul(add(x[1], x[2]), 0.5))) };
  }
  // Turn a part a little further so its flat sides face the same way as the axes. Rounded parts are left alone.
  function square(part, start, onlyAround) {
    let m = start;
    for (let round = 0; round < 12; round++) {
      let fix = [0, 0, 0], flat = 0, all = 0;
      for (const [n, area] of part.faces) {
        const r = apply(m, n);
        all += area;
        const k = [0, 1, 2].reduce((x, y) => (Math.abs(r[y]) > Math.abs(r[x]) ? y : x), 0);
        if (Math.abs(r[k]) < 0.8) continue;
        const axis = [0, 0, 0]; axis[k] = Math.sign(r[k]);
        fix = add(fix, mul(cross(r, axis), area)); flat += area;
      }
      if (!flat || flat < all * 0.45) return start;
      fix = mul(fix, 1 / flat);
      if (onlyAround) fix = mul(onlyAround, dot(fix, onlyAround));
      if (len(fix) < 1e-4) break;
      m = times(spin(fix, Math.min(0.3, len(fix) * 1.5)), m);
    }
    return m;
  }
  function straighten(groups) {
    const parts = groups.filter((g) => g.body);
    if (parts.length <= 6) return true; // the classic blocky body already stands like this
    for (const p of parts) {
      p.s = some(p.p, 120); p.c = middle(p.p); p.faces = [];
      for (let i = 0; i < p.i.length; i += 3) {
        const [a, b, c] = [p.p[p.i[i]], p.p[p.i[i + 1]], p.p[p.i[i + 2]]], x = cross(sub(b, a), sub(c, a)), l = len(x);
        if (l > 1e-7) p.faces.push([mul(x, 1 / l), l / 2]);
      }
    }
    const body = parts.slice(1), head = parts[0];
    if (body.length < 9) return false;
    // Roblox lists the head, then one arm, then the other; the torso and legs come after in varying order.
    const arms = [body.slice(0, 3), body.slice(3, 6)], rest = body.slice(6);
    const joints = new Map();
    const joint = (a, b) => { const k = parts.indexOf(a) + '_' + parts.indexOf(b); if (!joints.has(k)) joints.set(k, meet(a, b)); return joints.get(k); };
    const gap = (a, b) => joint(a, b).gap;
    const far = (a, b) => gap(a, b) + len(sub(a.c, b.c)) * 0.5; // touching parts are told apart by their middles
    const armGap = (t, arm) => Math.min(...arm.map((x) => far(x, t)));
    const chest = rest.slice().sort((a, b) => (armGap(a, arms[0]) + armGap(a, arms[1]) + far(a, head) * 0.3) - (armGap(b, arms[0]) + armGap(b, arms[1]) + far(b, head) * 0.3))[0];
    const others = rest.filter((x) => x !== chest);
    const hip = others.slice().sort((a, b) => far(a, chest) - far(b, chest))[0];
    if (!hip) return false;
    const legs = [], loose = others.filter((x) => x !== hip);
    for (const top of loose.slice().sort((a, b) => far(a, hip) - far(b, hip)).slice(0, 2)) legs.push([top]);
    for (const x of loose.filter((y) => !legs.some((l) => l[0] === y))) {
      const near = legs.slice().sort((a, b) => Math.min(...a.map((y) => far(x, y))) - Math.min(...b.map((y) => far(x, y))));
      if (near[0]) near[0].push(x);
    }
    const order = (chain, from) => { // from the body outwards
      const left = chain.slice(), out = [];
      let at = from;
      while (left.length) { left.sort((a, b) => far(a, at) - far(b, at)); at = left.shift(); out.push(at); }
      return out;
    };
    arms.forEach((a, i) => { arms[i] = order(a, chest); });
    legs.forEach((l, i) => { legs[i] = order(l, hip); });
    const size = len(sub(head.c, hip.c)) || 1;
    for (const chain of [[chest, ...arms[0]], [chest, ...arms[1]], ...legs.map((l) => [hip, ...l])]) for (let i = 1; i < chain.length; i++) if (gap(chain[i], chain[i - 1]) > size * 0.35) return false;

    // Which way each limb piece runs, and the point it hangs from.
    const plan = (chain) => chain.map((p, i) => {
      const next = chain[i + 1], prev = chain[i - 1];
      const end = next ? joint(p, next).at : null, start = prev ? joint(prev, p).at : null;
      let dir = i === 0 ? (end ? sub(end, p.c) : [0, -1, 0]) : end ? sub(end, start) : sub(p.c, start);
      if (len(dir) < 0.02) dir = [0, -1, 0];
      dir = norm(dir);
      let pivot = start;
      if (i === 0) { const along = p.s.map((v) => dot(sub(v, p.c), dir)); const lo = Math.min(...along), hi = Math.max(...along); pivot = add(p.c, mul(dir, lo + (hi - lo) * 0.28)); }
      return { p, dir, pivot, end };
    });
    const armPlans = arms.map(plan), legPlans = legs.map(plan);

    // The chest: shoulders level and facing forward.
    const across = norm(sub(armPlans[0][0].pivot, armPlans[1][0].pivot));
    const waist = joint(chest, hip).at, neck = joint(chest, head).at;
    let up = sub(neck, waist); up = norm(sub(up, mul(across, dot(up, across))));
    const frame = [across, up, cross(across, up)];
    const chestTurn = square(chest, frame);
    const place = (p, m, from, to) => { p.move = { m, from, to }; };
    const moved = (p, v) => add(apply(p.move.m, sub(v, p.move.from)), p.move.to);
    place(chest, chestTurn, chest.c, chest.c);
    const hipTurn = square(hip, legs.length === 2 ? (() => {
      let x = sub(legPlans[0][0].pivot, legPlans[1][0].pivot); if (dot(apply(chestTurn, x), [1, 0, 0]) < 0) x = mul(x, -1);
      x = norm(x); let y = sub(waist, mul(add(legPlans[0][0].pivot, legPlans[1][0].pivot), 0.5)); y = norm(sub(y, mul(x, dot(x, y))));
      const m = [x, y, cross(x, y)];
      return dot(m[1], flip(chestTurn)[1]) > -2 && len(y) > 0.5 ? m : chestTurn;
    })() : chestTurn);
    place(hip, hipTurn, waist, moved(chest, waist));
    place(head, square(head, chestTurn), neck, moved(chest, neck));
    const DOWN = [0, -1, 0];
    const hang = (steps, parent, foot) => {
      let to = moved(parent, steps[0].pivot), before = parent.move.m;
      steps.forEach((s, i) => {
        let m;
        if (foot && i === 2) m = square(s.p, before);
        else { m = times(turn(apply(before, s.dir), DOWN), before); m = square(s.p, m, DOWN); }
        place(s.p, m, s.pivot, to);
        before = m;
        if (s.end) to = moved(s.p, s.end);
      });
    };
    armPlans.forEach((a) => hang(a, chest, false));
    legPlans.forEach((l) => hang(l, hip, true));

    // Hats and gear follow the part they sit on; clothing bends with the body.
    for (const g of groups.filter((x) => !x.body)) {
      const s = some(g.p, 150), votes = new Map(), reach = parts.map((p) => [9e9, p]);
      for (const v of s) {
        let best = 9e9, who = null;
        parts.forEach((p, i) => { let d = 9e9; for (const q of p.s) { const e = len(sub(q, v)); if (e < d) d = e; } if (d < reach[i][0]) reach[i][0] = d; if (d < best) { best = d; who = p; } });
        if (best < size * 0.16) votes.set(who, (votes.get(who) || 0) + 1);
      }
      const close = [...votes.values()].reduce((a, b) => a + b, 0), wide = [...votes].filter((x) => x[1] > s.length * 0.07);
      const limb = wide.some(([p]) => p !== head && p !== chest && p !== hip);
      if (close > s.length * 0.75 && wide.length >= 2 && limb) { g.bend = true; continue; }
      const own = [...votes].sort((a, b) => b[1] - a[1])[0];
      const trunk = [head, chest].map((p) => reach[parts.indexOf(p)]).sort((a, b) => a[0] - b[0])[0];
      const on = own && own[1] > s.length * 0.5 ? own[0] : trunk[0] < size * 0.2 ? trunk[1] : reach.slice().sort((a, b) => a[0] - b[0])[0][1];
      g.move = on.move;
    }
    const shift = (g, move) => { g.p = g.p.map((v) => add(apply(move.m, sub(v, move.from)), move.to)); g.n = g.n.map((n) => apply(move.m, n)); };
    for (const g of groups) if (g.bend) {
      const out = [], outN = [];
      const samples = parts.map((p) => some(p.p, 70));
      g.p.forEach((v, i) => {
        const near = parts.map((p, k) => { let d = 9e9; for (const q of samples[k]) { const e = (q[0] - v[0]) ** 2 + (q[1] - v[1]) ** 2 + (q[2] - v[2]) ** 2; if (e < d) d = e; } return [d, p]; }).sort((a, b) => a[0] - b[0]).slice(0, 3);
        let sum = 0, at = [0, 0, 0], n = [0, 0, 0];
        for (const [d, p] of near) { const w = 1 / (d + 0.003) ** 3; sum += w; at = add(at, mul(add(apply(p.move.m, sub(v, p.move.from)), p.move.to), w)); n = add(n, mul(apply(p.move.m, g.n[i]), w)); }
        out.push(mul(at, 1 / sum)); outN.push(norm(n));
      });
      g.p = out; g.n = outN;
    }
    for (const g of groups) if (g.move) shift(g, g.move);
    return true;
  }

  // ---------- drawing ----------
  const SIZE = 352; // what Roblox used for the big picture in 2012
  let gl = null, prog = null;
  function setup() {
    if (gl && !gl.isContextLost()) return gl;
    const c = document.createElement('canvas');
    c.width = c.height = SIZE * 2;
    gl = c.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
    if (!gl) return null;
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec3 p,n;attribute vec2 t;uniform mat4 m;varying vec3 N;varying vec2 T;void main(){N=n;T=vec2(t.x,1.-t.y);gl_Position=m*vec4(p,1.);}'));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, `precision mediump float;varying vec3 N;varying vec2 T;uniform sampler2D s;uniform float d,pass;uniform vec3 eye;
      void main(){vec4 c=texture2D(s,T);float a=c.a*d;if(pass<.5?a<.9:(a>=.9||a<.03))discard;vec3 n=normalize(N);if(dot(n,eye)<0.)n=-n;
      float l=.58+.42*max(0.,dot(n,normalize(vec3(-.25,.75,-.62))))+.16*max(0.,dot(n,normalize(vec3(-.9,.2,-.3))));gl_FragColor=vec4(min(c.rgb*l,1.)*a,a);}`));
    gl.linkProgram(prog); gl.useProgram(prog);
    return gl;
  }
  const VIEW = [-0.40558, 0.40558, -0.819152], FOV = 70 * Math.PI / 180; // straight from an original thumbnail
  function draw(model, pictures) {
    if (!setup()) return null;
    const all = [], body = [];
    for (const g of model.groups) for (const p of g.p) { all.push(p); if (g.body) body.push(p); }
    const at = middle(body), r = Math.max(...body.map((p) => len(sub(p, at))));
    const eye = add(at, mul(VIEW, r / Math.sin(FOV / 2)));
    const back = norm(VIEW), right = norm(cross([0, 1, 0], back)), upward = cross(back, right);
    const see = (p) => { const q = sub(p, eye), z = -dot(q, back); return [dot(q, right) / z, dot(q, upward) / z, z]; };
    const box = (list) => { const b = [9, 9, -9, -9]; for (const p of list) { const s = see(p); if (s[2] < 0.1) continue; b[0] = Math.min(b[0], s[0]); b[1] = Math.min(b[1], s[1]); b[2] = Math.max(b[2], s[0]); b[3] = Math.max(b[3], s[1]); } return b; };
    const a = box(all), b = box(body), limit = Math.max(b[2] - b[0], b[3] - b[1]) * 0.6; // huge wings may be cut off, the person may not shrink to a dot
    for (let k = 0; k < 2; k++) { a[k] = Math.max(a[k], b[k] - limit); a[k + 2] = Math.min(a[k + 2], b[k + 2] + limit); }
    const half = Math.max(a[2] - a[0], a[3] - a[1]) / 2 * 1.04, cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2, k = 1 / half;
    const near = 0.1, far = 200, A = (far + near) / (near - far), B = 2 * far * near / (near - far);
    const rows = [[...right, -dot(right, eye)], [...upward, -dot(upward, eye)], [...back, -dot(back, eye)]];
    const X = rows[0].map((v, i) => k * v + k * cx * rows[2][i]), Y = rows[1].map((v, i) => k * v + k * cy * rows[2][i]);
    const Z = rows[2].map((v, i) => A * v + (i === 3 ? B : 0)), W = rows[2].map((v) => -v);
    const m = new Float32Array(16); [X, Y, Z, W].forEach((row, y) => row.forEach((v, x) => { m[x * 4 + y] = v; }));
    gl.viewport(0, 0, SIZE * 2, SIZE * 2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = (n) => gl.getUniformLocation(prog, n);
    gl.uniformMatrix4fv(u('m'), false, m); gl.uniform3fv(u('eye'), VIEW);
    const texture = (pic) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      if (pic) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 200, 200, 255]));
      for (const [n, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      return t;
    };
    const made = {}, junk = [];
    for (const pass of [0, 1]) {
      gl.uniform1f(u('pass'), pass); gl.depthMask(pass === 0);
      for (const g of model.groups) {
        const mat = model.mats[g.mat] || { d: 1, map: '' };
        if (!made[mat.map]) made[mat.map] = texture(pictures[mat.map]);
        gl.bindTexture(gl.TEXTURE_2D, made[mat.map]); gl.uniform1f(u('d'), mat.d);
        if (!g.buf) {
          const load = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); junk.push(b); return b; };
          g.buf = [['p', 3, load(gl.ARRAY_BUFFER, new Float32Array(g.p.flat()))], ['n', 3, load(gl.ARRAY_BUFFER, new Float32Array(g.n.flat()))], ['t', 2, load(gl.ARRAY_BUFFER, new Float32Array(g.t.flat()))]];
          g.ibuf = load(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i));
        }
        for (const [n, size, b] of g.buf) { const loc = gl.getAttribLocation(prog, n); if (loc < 0) continue; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ibuf); gl.drawElements(gl.TRIANGLES, g.i.length, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.depthMask(true);
    junk.forEach((b) => gl.deleteBuffer(b)); Object.values(made).forEach((t) => gl.deleteTexture(t));
    const out = document.createElement('canvas'); out.width = out.height = SIZE;
    const ctx = out.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(gl.canvas, 0, 0, SIZE, SIZE);
    return out.toDataURL('image/png');
  }
  function picture(obj, mtl, pictures, asIs) {
    let model = parse(obj, mtl);
    let ok = false;
    if (!asIs) try { ok = straighten(model.groups); } catch (e) { ok = false; }
    if (!ok || model.groups.some((g) => g.p.some((p) => !(Math.abs(p[0]) < 1e4)))) { model = parse(obj, mtl); ok = false; } // then only the camera is old
    return { url: draw(model, pictures), straight: ok };
  }

  // ---------- on the page ----------
  if (window.RBX12_AVATAR_TEST) { window.RBX12_AVATAR_TEST.picture = picture; return; }
  if (window.top !== window) return;
  const cdn = (hash) => { let i = 31; for (const c of hash) i ^= c.charCodeAt(0); return `https://t${i % 8}.rbxcdn.com/${hash}`; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let db = null;
  const store = () => db || (db = new Promise((done) => { // finished pictures are kept, so each look is drawn once
    indexedDB.deleteDatabase('rbx12-avatars'); // the first version could not tell one look from the next
    const r = indexedDB.open('rbx12-looks', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p');
    r.onsuccess = () => done(r.result); r.onerror = r.onblocked = () => done(null);
  }));
  const keep = async (key, value) => { const d = await store(); if (d) try { d.transaction('p', 'readwrite').objectStore('p').put(value, key); } catch (e) { /* full */ } };
  const recall = async (key) => { const d = await store(); return d ? new Promise((done) => { const r = d.transaction('p').objectStore('p').get(key); r.onsuccess = () => done(r.result); r.onerror = () => done(null); }) : null; };

  // Roblox names a picture after what the person is wearing, the same in every size: two looks never share a name.
  const nameOf = (src) => (src.match(/-([0-9A-F]{16,})-/i) || [])[1] || '';

  async function make(key, name) {
    const old = await recall(key);
    if (old && (name ? old.name === name : Date.now() - old.when < 36e5)) return old;
    const changed = old && name && old.name && old.name !== name && old.next !== name;
    let file = '';
    for (let n = 0; n < 7 && !file; n++) {
      const r = await fetch('https://thumbnails.roblox.com/v1/users/avatar-3d?userId=' + key, { credentials: 'include' });
      if (r.status === 429) { await wait(15000); continue; }
      const j = await r.json();
      if (j.errors || j.state === 'Error' || j.state === 'Blocked') return null;
      if (j.state !== 'Completed' || !j.imageUrl) await wait(1500 + n * 1000);
      else if (changed && j.imageUrl === old.file) { // new clothes, but still the old model: give Roblox a moment
        if (n > 2) { keep(key, { ...old, next: name }); return null; }
        await wait(2500);
      } else file = j.imageUrl;
    }
    if (!file) return null;
    if (old && old.file === file) { const same = { file, url: old.url, name: name || old.name, when: Date.now() }; keep(key, same); return same; }
    const j = await fetch(file).then((r) => r.json());
    const [obj, mtl] = await Promise.all([j.obj, j.mtl].map((x) => fetch(cdn(x)).then((r) => r.text())));
    const textures = {};
    await Promise.all((j.textures || []).map(async (x) => { const b = await fetch(cdn(x)).then((r) => r.blob()); textures[x] = await createImageBitmap(b, { premultiplyAlpha: 'none' }); }));
    const { url } = picture(obj, mtl, textures);
    if (!url) return null;
    const made = { file, url, name, when: Date.now() };
    keep(key, made);
    return made;
  }

  const pictures = new Map(), asked = new Set(), line = []; // pictures: null while one is being drawn
  let busy = 0;
  function next() {
    while (busy < 2 && line.length) {
      const [key, name] = line.shift(); busy++;
      make(key, name).catch(() => null).then((p) => { pictures.set(key, { url: p ? p.url : '', name }); busy--; next(); look(); });
    }
  }
  // Whole-body pictures everywhere, and the friend lists, which showed the whole person in 2012.
  const WHOLE = 'img[src*="/Avatar/"], #rbx12-me img, .rbx12-avatar img';
  const FRIENDS = '.friends-carousel-container img, [class*="friends-carousel"] img, #friends-web-app .avatar-card img, .avatar-card-image img';
  function owner(img) {
    const a = img.closest('a[href*="/users/"]') || (img.closest('.avatar-card, li, .friends-carousel-tile, [class*="friend"]') || document.createElement('i')).querySelector('a[href*="/users/"]');
    const m = (a && a.getAttribute('href').match(/\/users\/(\d+)/)) || location.pathname.match(/\/users\/(\d+)\/profile/);
    return m ? m[1] : '';
  }
  // The avatar editor keeps Roblox's own live pictures, so every change and every saved outfit shows as it is.
  const editor = () => /^(\/[a-z]{2}(-[a-z]{2})?)?\/(my\/)?avatar\/?$/i.test(location.pathname);
  // The big picture on a profile: everyone stands the old way, whether Roblox is showing its picture or its 3D view there.
  // Its own view stays underneath, and the button switches to it.
  let stand = null;
  function profile() {
    const id = (location.pathname.match(/\/users\/(\d+)\/profile/) || [])[1];
    const box = id && document.querySelector('.profile-platform-container .currently-wearing-avatar-with-background');
    if (!box) return;
    if (!stand || stand.id !== id) {
      if (stand) { stand.img.remove(); stand.button.remove(); }
      const s = stand = { id, name: null, real: false, img: document.createElement('img'), button: document.createElement('button') };
      s.img.className = 'rbx12-stand'; s.img.alt = '';
      s.button.type = 'button'; s.button.className = 'rbx12-switch';
      s.button.addEventListener('click', () => { s.real = !s.real; profile(); });
      fetch(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${id}&size=352x352&format=Png`, { credentials: 'include' }).then((r) => r.json())
        .then((d) => nameOf(d.data[0].imageUrl || ''), () => '').then((n) => { s.name = n; look(); });
    }
    if (stand.name === null) return;
    const { name, img, button } = stand, have = pictures.get(id), fits = have && have.name === name;
    if (have !== null && !fits && !asked.has(id + name)) { asked.add(id + name); line.push([id, name]); pictures.set(id, null); }
    const url = fits ? have.url : '';
    if (url && img.src !== url) img.src = url;
    const on = !!url && !stand.real;
    if (url) { if (img.parentNode !== box) box.append(img); if (button.parentNode !== box) box.append(button); }
    if (box.classList.contains('rbx12-stood') !== on) box.classList.toggle('rbx12-stood', on);
    const text = stand.real ? 'Show Classic Pose' : 'Show Real Avatar';
    if (button.textContent !== text) button.textContent = text;
  }
  function look() {
    if (!root.classList.contains('rbx12') || !root.classList.contains('rbx12-in') || editor()) return;
    for (const img of document.querySelectorAll(`${WHOLE}, ${FRIENDS}`)) {
      const src = img.getAttribute('src') || '';
      if (!/rbxcdn\.com/.test(src) || img.closest('.react-chat-root, .currently-wearing-avatar-with-background')) continue;
      const key = owner(img), name = nameOf(src);
      let have = key ? pictures.get(key) : undefined;
      const fits = have && have.name === name;
      if (key && have !== null && !fits && !asked.has(key + name) && (pictures.size < 60 || have)) {
        asked.add(key + name); line.push([key, name]); pictures.set(key, null); have = null;
      }
      const url = have && fits ? have.url : ''; // anything that doesn't match keeps Roblox's own picture
      if (url && img.dataset.rbx12Pose !== key + name) {
        img.style.setProperty('content', `url("${url}")`); img.style.setProperty('object-fit', 'contain', 'important'); img.dataset.rbx12Pose = key + name;
      } else if (!url && img.dataset.rbx12Pose) {
        img.style.removeProperty('content'); img.style.removeProperty('object-fit'); delete img.dataset.rbx12Pose;
      }
    }
    profile();
    next();
  }
  let soon = 0;
  const later = () => { if (!soon) soon = setTimeout(() => { soon = 0; look(); }, 250); };
  new MutationObserver(later).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'class'] });
  look();
})();
