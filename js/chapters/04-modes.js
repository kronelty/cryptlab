/* 04 · 모드 — a block cipher is not yet a disk cipher: how the blocks are combined (the mode) decides what leaks.
   ECB (twins survive) → CBC (chain) → CTR (keystream reused on overwrite) → XTS (position mixed in) → head-to-head.
   Everything on screen is computed with C on the shared geometry: 128×128 picture = 64 sectors × 16 blocks × 16 bytes. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch04', `
    .ch04-wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .ch04-col { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .ch04-ov { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
    .ch04-pop { animation: ch04pop .35s; }
    @keyframes ch04pop { 0% { transform: scale(.55); } 60% { transform: scale(1.18); } }

    /* one block = 4×4 pixels = 16 bytes */
    .ch04-tile { display: grid; grid-template-columns: repeat(4, 24px); grid-auto-rows: 22px; gap: 1px; padding: 3px; border-radius: 7px; flex: none;
      background: #05070c; border: 1px solid color-mix(in srgb, var(--c) 55%, var(--line)); font: 10px/1 var(--mono); transition: box-shadow .15s, border-color .15s; }
    .ch04-tile i { display: grid; place-items: center; font-style: normal; border-radius: 2px; }
    .ch04-tile i.df { box-shadow: inset 0 0 0 1.5px #fff; }
    .ch04-tile.empty { border-style: dashed; opacity: .3; }
    .ch04-tile.sm { grid-template-columns: repeat(4, 11px); grid-auto-rows: 11px; gap: 0; padding: 2px; border-radius: 5px; font-size: 0; }
    .ch04-tile.xs { grid-template-columns: repeat(4, 7px); grid-auto-rows: 7px; gap: 0; padding: 2px; border-radius: 4px; font-size: 0; }
    .ch04-tile.sm i, .ch04-tile.xs i { border-radius: 0; }
    .ch04-tile.click { cursor: pointer; } .ch04-tile.click:hover { border-color: #fff; }
    .ch04-tile.chg { border-color: #fff; box-shadow: 0 0 10px rgba(255, 255, 255, .85); }
    .ch04-tile.edit { border: 1px dashed #fff; }

    .ch04-lab::after { content: attr(data-l); position: absolute; left: 50%; top: -18px; transform: translateX(-50%); font: 700 11px/14px var(--mono);
      padding: 0 4px; border-radius: 4px; background: #fff; color: #000; }
    .ch04-lab.dn::after { top: auto; bottom: -18px; }

    /* twin finder (ECB / XTS) */
    .ch04-mid { width: 184px; height: 386px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
    .ch04-aes { width: 92px; height: 62px; border-radius: 12px; display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 20px;
      border: 1.5px solid var(--key); background: color-mix(in srgb, var(--key) 14%, var(--panel)); box-shadow: 0 0 14px color-mix(in srgb, var(--key) 30%, transparent); }
    .ch04-aes b { font: 800 14px var(--mono); letter-spacing: .06em; }
    .ch04-chip { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 9px; border-radius: 8px; font-size: 14px; white-space: nowrap; color: var(--c);
      border: 1px solid color-mix(in srgb, var(--c) 60%, transparent); background: color-mix(in srgb, var(--c) 14%, var(--panel)); }
    .ch04-chip b { font: 700 12px var(--mono); }
    .ch04-chip.ghost { border-style: dashed; background: none; opacity: .55; position: relative; }
    .ch04-chip.ghost::after { content: ""; position: absolute; left: 3px; right: 3px; top: 50%; border-top: 2px solid var(--danger); transform: rotate(-24deg); }
    .ch04-dn { font-size: 11px; line-height: 1; margin: -8px 0; }
    .ch04-slots { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
    .ch04-slot { width: 180px; height: 44px; padding: 0 6px; display: flex; align-items: center; justify-content: space-between; border-radius: 9px; border: 1px dashed var(--line); }
    .ch04-slot > * { visibility: hidden; }
    .ch04-slot.on { border-style: solid; border-color: color-mix(in srgb, var(--c) 65%, var(--line)); background: color-mix(in srgb, var(--c) 8%, var(--panel)); }
    .ch04-slot.on > * { visibility: visible; }
    .ch04-slot b { font: 700 14px var(--mono); min-width: 30px; text-align: center; }
    .ch04-strip { display: flex; align-items: flex-start; gap: 12px; }
    .ch04-side { display: flex; align-items: flex-start; gap: 8px; }
    .ch04-side.flip { flex-direction: row-reverse; }
    .ch04-cap, .ch04-op, .ch04-arr, .ch04-eq { height: 99px; display: grid; place-items: center; align-content: center; }
    .ch04-cap { font: 700 13px var(--mono); color: var(--dim); }
    .ch04-op { font-size: 24px; color: var(--dim); }
    .ch04-arr { font-size: 14px; color: var(--mute); }
    .ch04-arr i { font-style: normal; font-size: 20px; line-height: 1; }
    .ch04-side.flip .ch04-arr i { transform: scaleX(-1); }
    .ch04-eq { width: 56px; font: 800 46px/1 var(--mono); color: var(--c); text-shadow: 0 0 16px var(--c); }
    .ch04-pos { font: 700 11px/14px var(--mono); color: var(--c, var(--dim)); height: 14px; }

    /* CBC chain */
    .ch04-chain { position: relative; }
    .ch04-chain > * { position: absolute; }
    .ch04-links { left: 0; top: 0; overflow: visible; }
    .ch04-links path { fill: none; stroke: color-mix(in srgb, var(--c, var(--meta)) 60%, var(--line)); stroke-width: 1.5; transition: stroke .12s; }
    .ch04-links polygon { fill: color-mix(in srgb, var(--c, var(--meta)) 60%, var(--line)); }
    .ch04-links .dn { stroke: var(--line); }
    .ch04-links g.hot path { stroke: #fff; stroke-width: 2.5; filter: drop-shadow(0 0 4px #fff); }
    .ch04-links g.hot polygon { fill: #fff; }
    .ch04-xor { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 15px; line-height: 1;
      background: var(--panel2); border: 1px solid var(--line); color: var(--dim); transition: all .12s; }
    .ch04-key { width: 30px; height: 26px; border-radius: 7px; display: grid; place-items: center; font-size: 13px; line-height: 1; transition: all .12s;
      border: 1px solid color-mix(in srgb, var(--key) 55%, var(--line)); background: color-mix(in srgb, var(--key) 12%, var(--panel)); }
    .ch04-xor::before { content: "⊕"; } .ch04-key::before { content: "🔑"; }
    .ch04-xor.hot, .ch04-key.hot { border-color: #fff; box-shadow: 0 0 8px #fff; color: #fff; }
    .ch04-foc { top: -5px; width: 58px; height: 206px; border-radius: 9px; background: rgba(255, 255, 255, .05); border: 1px solid var(--line); transition: left .08s; }
    .ch04-iv { width: 48px; height: 44px; border-radius: 9px; display: grid; place-items: center; align-content: center; color: var(--c);
      border: 1px solid color-mix(in srgb, var(--c) 60%, transparent); background: color-mix(in srgb, var(--c) 14%, var(--panel)); }
    .ch04-iv b { font: 800 13px var(--mono); } .ch04-iv small { font: 10px var(--mono); }
    .ch04-no { width: 50px; text-align: center; font: 9px var(--mono); color: var(--mute); }
    .ch04-eqn { display: flex; align-items: flex-start; gap: 9px; }
    .ch04-frame { left: -12px; top: -16px; right: -12px; bottom: -14px; border-radius: 14px; border: 1px solid color-mix(in srgb, var(--tweak) 45%, var(--line));
      background: color-mix(in srgb, var(--tweak) 4%, transparent); }
    .ch04-ftag { left: 4px; top: -30px; height: 24px; font-size: 12px; background: var(--bg); }

    /* overwrite board (CTR / XTS) */
    .ch04-board { position: relative; }
    .ch04-board .flow { position: absolute; left: 0; top: 0; }
    .ch04-clock { font-size: 20px; line-height: 28px; width: 28px; text-align: center; }
    .ch04-pill { position: absolute; left: 5px; top: 5px; padding: 4px 5px; border-radius: 7px; background: rgba(5, 7, 12, .8); font-size: 14px; line-height: 1; }
    .ch04-ghost { width: 120px; height: 120px; display: grid; place-items: center; font-size: 64px; line-height: 1; opacity: .28; }
    .ch04-src { position: absolute; display: flex; align-items: center; justify-content: center; gap: 6px; color: var(--mute); }
    .ch04-shield { position: absolute; width: 60px; height: 60px; border-radius: 50%; display: grid; place-items: center;
      color: #04110a; background: var(--safe); box-shadow: 0 0 22px var(--safe); }
    .ch04-form { position: absolute; display: flex; align-items: center; justify-content: center; gap: 7px; font-size: 15px; color: var(--mute); }
    .ch04-form .px { transition: opacity .5s, transform .5s; }
    .ch04-form.cut .cut { opacity: .5; transform: scale(.8); }
    .ch04-form .cut::after { content: ""; position: absolute; left: -6px; right: -6px; top: calc(50% - 2px); border-top: 4px solid var(--danger); transform: rotate(-45deg) scaleX(0); transition: transform .4s .2s; }
    .ch04-form.cut .cut::after { transform: rotate(-45deg) scaleX(1); }
    .ch04-dl { font-weight: 700; color: var(--dim); white-space: nowrap; }
    .ch04-ok::after { content: "✓"; color: var(--safe); font-weight: 800; }

    /* arena */
    .ch04-arena { display: grid; grid-template-columns: 44px repeat(4, 226px); gap: 10px 14px; align-items: center; justify-items: center; }
    .ch04-mh { font: 800 18px var(--mono); letter-spacing: .1em; color: var(--dim); height: 30px; display: flex; align-items: center; justify-content: center; transition: all .3s; }
    .ch04-mh.win { color: var(--safe); text-shadow: 0 0 14px var(--safe); }
    .ch04-mh.win::before { content: "🏆"; margin-right: 8px; letter-spacing: 0; text-shadow: none; }
    .ch04-view { position: relative; width: 226px; height: 226px; border-radius: 7px; transition: box-shadow .3s; }
    .ch04-view > .px { position: absolute; left: 0; top: 0; }
    .ch04-view > .px.ch04-mini { left: auto; top: auto; right: 5px; bottom: 5px; box-shadow: 0 0 0 2px #05070c; }
    .ch04-mini .px-box { border-width: 1.5px; box-shadow: none; }
    .ch04-view.win { box-shadow: 0 0 0 2px var(--text), 0 0 22px rgba(228, 236, 249, .45); }
    .ch04-zin { animation: ch04zin .5s cubic-bezier(.3, .7, .2, 1) both; transform-origin: 96px 64px; }
    @keyframes ch04zin { from { transform: scale(.125); } }
    .ch04-stamp { width: 226px; height: 52px; border-radius: 10px; border: 1px dashed var(--line); display: grid; place-items: center; color: var(--c); }
    .ch04-stamp.on { border-style: solid; border-color: color-mix(in srgb, var(--c) 60%, var(--line)); background: color-mix(in srgb, var(--c) 12%, var(--panel)); }
    .ch04-stamp svg { filter: drop-shadow(0 0 6px var(--c)); }
    .ch04-stamp .ch04-tile { grid-template-columns: repeat(4, 9px); grid-auto-rows: 9px; box-shadow: 0 0 10px color-mix(in srgb, var(--c) 55%, transparent); }
    .ch04-aim { border: 2px dashed var(--danger); border-radius: 50%; box-shadow: none; }
    .ch04-hit { box-shadow: 0 0 14px 2px var(--danger); border-radius: 3px; }
    .ch04-ti { font-size: 24px; line-height: 1; opacity: .3; transition: opacity .2s; }
    .ch04-ti.on { opacity: 1; }
    .ch04-phase { font-size: 28px; line-height: 1; }
  `);

  // ───────── the disk, the keys, the four modes ─────────
  const G = K.geo, NS = G.SECTORS, SZ = G.SECTOR, NB = G.DISK / G.BLOCK;
  const KEY = C.unhex('2b7e151628aed2a6abf7158809cf4f3c'), KEY2 = C.unhex('8e73b0f7da0e6452c810f32b809079e5');
  const RK2 = C.aes.expandKey(KEY2);
  const sec = (d, s) => d.subarray(s * SZ, s * SZ + SZ);
  const blk = (d, b) => d.subarray(b * 16, b * 16 + 16);
  const ivOf = (s) => C.aes.encryptBlock(C.xts.sectorTweak(s), RK2);       // CBC: the IV comes from the sector number
  const ctrOf = (s) => C.xts.sectorTweak(s);                               // CTR: counter block = sector# ‖ block#  (nothing else to put in)
  const MODE = {
    ecb: { enc: (p) => C.ecb.encrypt(p, KEY), dec: (c) => C.ecb.decrypt(c, KEY) },
    cbc: { enc: (p, s) => C.cbc.encrypt(p, KEY, ivOf(s)), dec: (c, s) => C.cbc.decrypt(c, KEY, ivOf(s)) },
    ctr: { enc: (p, s) => C.ctr.xcrypt(p, KEY, ctrOf(s)), dec: (c, s) => C.ctr.xcrypt(c, KEY, ctrOf(s)) },
    xts: { enc: (p, s) => C.xts.encrypt(p, KEY, KEY2, s), dec: (c, s) => C.xts.decrypt(c, KEY, KEY2, s) },
  };
  const MODES = [['ecb', 'ECB'], ['cbc', 'CBC'], ['ctr', 'CTR'], ['xts', 'XTS']];
  function encDisk(mode, plain) {
    const o = new Uint8Array(plain.length);
    for (let s = 0; s < NS; s++) o.set(MODE[mode].enc(sec(plain, s), s), s * SZ);
    return o;
  }
  // pure memo tables (picture → disk bytes → ciphertext)
  const disks = {}, encs = {};
  /** 'ow:…' are the pictures written over the penguin: shades shifted so that no block stays identical; 'ow:blank' = zeros (a wipe) */
  function disk(name) {
    if (disks[name]) return disks[name];
    let d;
    if (name === 'ow:blank') d = new Uint8Array(G.DISK);
    else if (name.startsWith('ow:')) d = K.img.toDisk(K.art(name.slice(3)).map((v) => (v === 18 ? 84 : v === 250 ? 228 : v)));
    else d = K.img.toDisk(K.art(name));
    return (disks[name] = d);
  }
  const enc = (mode, name) => encs[mode + name] || (encs[mode + name] = encDisk(mode, disk(name)));
  const bkey = (d, b) => String.fromCharCode.apply(null, blk(d, b));
  /** share of blocks that are unique (1 = pure noise, low = repeating pattern) */
  function distinct(d) {
    const set = new Set();
    for (let b = 0; b < NB; b++) set.add(bkey(d, b));
    return set.size / NB;
  }
  const ARTS = [['penguin', '🐧'], ['heart', '❤️'], ['skull', '💀'], ['doc', '📄'], ['face', '🙂']];
  const OW = [['heart', '❤️'], ['skull', '💀'], ['blank', '🧹']];
  const SUB = '₀₁₂₃₄₅₆₇₈₉', sub = (n) => String(n).replace(/\d/g, (d) => SUB[d]);

  // ───────── shared pieces ─────────
  const hex2 = (b) => b.toString(16).padStart(2, '0');
  const DARK = [5, 7, 12];
  /** one 16-byte block as a 4×4 mosaic (cell shade = byte value, exactly like its pixels in the picture) with the hex on top.
      → el.set(bytes | null, ref?, kind?)   cells that differ from `ref` get a white frame */
  function tile(kind, o = {}) {
    const cells = Array.from({ length: 16 }, () => h('i'));
    const el = h('div', { class: 'ch04-tile mono empty' + (o.size ? ' ' + o.size : '') + (o.onClick ? ' click' : ''), t: o.t, onclick: o.onClick }, cells);
    el.set = (b, ref, k) => {
      if (k) kind = k;
      const c = K.RGB[kind];
      el.style.setProperty('--c', `rgb(${c})`);
      el.classList.toggle('empty', !b);
      for (let i = 0; i < 16; i++) {
        const v = b ? b[i] / 255 : 0, st = cells[i].style;
        st.background = b ? `rgb(${DARK.map((g, j) => Math.round(g + (c[j] - g) * v))})` : '';
        if (o.size) st.boxShadow = b ? '0 0 0 .6px ' + st.background : '';
        st.color = v > 0.5 ? '#05070c' : `rgb(${c})`;
        cells[i].textContent = b && !o.size ? hex2(b[i]) : '';
        cells[i].className = ref && b && ref[i] !== b[i] ? 'df' : '';
      }
      return el;
    };
    return el.set(null);
  }
  /** K.pixels + an overlay that lights up a set of blocks → px.mark(Set | null, dimTheRest) */
  function pic(kind, scale, o = {}) {
    const px = K.pixels(new Uint8Array(G.DISK), Object.assign({ kind, scale }, o));
    const S = 128 * scale, u = 4 * scale;
    const ov = h('canvas', { class: 'ch04-ov', width: S, height: S }), g = ov.getContext('2d');
    px.appendChild(ov);
    px.mark = (set, dim) => {
      g.clearRect(0, 0, S, S);
      if (!set) return;
      for (let b = 0; b < NB; b++) {
        const r = K.img.blockRect(b), x = r.x * scale, y = r.y * scale;
        if (set.has(b)) {
          g.strokeStyle = dim ? 'rgba(255,255,255,.5)' : '#fff';
          g.strokeRect(x + 0.5, y + 0.5, u - 1, u - 1);
          if (!dim) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y, u, u); }
        } else if (dim) { g.fillStyle = 'rgba(5,7,12,.68)'; g.fillRect(x, y, u, u); }
      }
    };
    return px;
  }
  /** ✓ / ✗ as a drawn stroke (currentColor) */
  const verdict = (ok, size = 32) => K.s('svg', { width: size, height: size, viewBox: '0 0 32 32' },
    K.s('path', { d: ok ? 'M6 17 L13 24 L26 8' : 'M8 8 L24 24 M24 8 L8 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  /** screen rect of one block inside a picture (for K.fly) */
  function blockBox(px, b) {
    const r = px.canvas.getBoundingClientRect(), q = K.img.blockRect(b), u = r.width / 128;
    return { left: r.left + q.x * u, top: r.top + q.y * u, width: q.w * u, height: q.h * u };
  }
  function labelBox(px, b, text) {
    const r = K.img.blockRect(b), bx = px.box(r.x, r.y, 4, 4);
    bx.classList.add('ch04-lab');
    if (r.y < 8) bx.classList.add('dn');
    bx.dataset.l = text;
  }

  // ───────── twin finder: scene 1 (ECB) and half of scene 4 (XTS) ─────────
  // click a block → every identical plaintext block lights up in both pictures; A and one twin B go through the same AES box
  function twinLab(ctx, mode, need, onWin) {
    const xts = mode === 'xts';
    let plain, cipher, keys, fam, A = -1, B = -1, gen = 0;
    const found = [];
    const pick = (x, y) => choose(K.img.blockAt(x, y));
    const pxP = pic('plain', 3, { t: 'plain', onPick: pick }), pxC = pic('cipher', 3, { t: 'cipher', onPick: pick });
    const tPA = tile('plain'), tPB = tile('plain'), tCA = tile('cipher'), tCB = tile('cipher');
    const tTA = xts ? tile('tweak') : null, tTB = xts ? tile('tweak') : null;
    const posA = h('span', { class: 'ch04-pos mono k-tweak' }), posB = h('span', { class: 'ch04-pos mono k-tweak' }), posM = h('b', { class: 'mono' }, '#');
    const eq = h('div', { class: 'ch04-eq', t: 'eq' });
    const aes = h('div', { class: 'ch04-aes' }, h('span', '🔑'), h('b', 'AES'));
    const twk = h('div', { class: 'ch04-chip k-tweak' }, '📍', posM);
    const slots = Array.from({ length: need }, (_, i) => {
      const a = tile('plain', { size: 'xs' }), c = tile('cipher', { size: 'xs' }), n = h('b', { class: 'mono k-plain c' }), m = h('b', { class: 'mono k-cipher c' });
      return { a, c, n, m, el: h('div', { class: 'ch04-slot', t: 'slot-' + i }, a, n, h('span', { class: 'dim' }, '➜'), m, c) };
    });
    const tweak = (b) => C.xts.tweaks(KEY2, b >> 4, 16)[b & 15];
    const posText = (b) => '#' + (b >> 4) + '·' + (b & 15);
    const fly = (a, b, o) => (root.isConnected ? ctx.fly(a, b, Object.assign({ w: 16, h: 16, ms: 300 }, o)) : Promise.resolve());

    function load(name) {
      gen++;
      plain = disk(name); cipher = enc(mode, name);
      keys = []; fam = new Map();
      for (let b = 0; b < NB; b++) {
        const k = bkey(plain, b);
        keys.push(k);
        if (!fam.has(k)) fam.set(k, []);
        fam.get(k).push(b);
      }
      A = B = -1;
      pxP.update(K.img.fromDisk(plain)); pxC.update(K.img.fromDisk(cipher));
      [pxP, pxC].forEach((p) => { p.mark(null); p.clearBoxes(); });
      [tPA, tPB, tCA, tCB, tTA, tTB].forEach((t) => t && t.set(null));
      posA.textContent = posB.textContent = '';
      posM.textContent = '#';
      eq.textContent = '';
    }
    function farthest(list, b) {
      const r = K.img.blockRect(b);
      let best = -1, bd = -1;
      for (const t of list) {
        const q = K.img.blockRect(t), d = (q.x - r.x) ** 2 + (q.y - r.y) ** 2;
        if (t !== b && d > bd) { bd = d; best = t; }
      }
      return best;
    }
    function choose(b) {
      if (A >= 0 && b !== A && keys[b] === keys[A]) { B = b; show(false); }     // a lit twin → compare it with A
      else { A = b; B = farthest(fam.get(keys[b]), b); show(true); }
    }
    async function show(newA) {
      const my = ++gen, a = A, b = B, list = fam.get(keys[a]), set = new Set(list), who = (newA ? [a, b] : [b]).filter((x) => x >= 0);
      const pA = blk(plain, a), cA = blk(cipher, a), cB = b >= 0 ? blk(cipher, b) : null;
      // the family's record: N identical plaintext blocks → M different ciphertext blocks (kept even if the learner clicks on before the flight lands;
      // counted now, on this picture — the learner may swap the picture while the blocks are still flying)
      const k = keys[a], m = new Set(list.map((x) => bkey(cipher, x))).size;
      const commit = () => {
        if (b < 0) return;
        let i = found.indexOf(k);
        if (i < 0) { i = Math.min(found.length, need - 1); found[i] = k; }
        const sl = slots[i];
        sl.a.set(pA); sl.c.set(cA);
        sl.n.textContent = list.length; sl.m.textContent = m;
        sl.el.className = 'ch04-slot on ' + (m === 1 ? 'k-danger' : 'k-safe');
        K.kick(sl.el, 'ch04-pop');
        if (found.length >= need) { if (i === need - 1 && root.isConnected) K.burst(sl.el, { kind: m === 1 ? 'danger' : 'safe' }); onWin(); }
      };
      [pxP, pxC].forEach((p) => {
        p.mark(set, true);
        p.clearBoxes();
        labelBox(p, a, 'A');
        if (b >= 0) labelBox(p, b, 'B');
      });
      tPA.set(pA);
      tPB.set(b >= 0 ? blk(plain, b) : null);
      if (xts) {
        tTA.set(tweak(a));
        tTB.set(b >= 0 ? tweak(b) : null, tweak(a));
        posA.textContent = posM.textContent = posText(a);
        posB.textContent = b >= 0 ? posText(b) : '';
      }
      if (newA) tCA.set(null);
      tCB.set(null);
      eq.textContent = '';
      // data flow: the blocks travel through the one AES box
      await Promise.all(who.map((x) => fly(blockBox(pxP, x), aes, { kind: 'plain' })).concat(xts ? [fly(twk, aes, { kind: 'tweak' })] : []));
      if (my !== gen) return commit();
      K.kick(aes, 'ch04-pop');
      await Promise.all(who.map((x) => fly(aes, blockBox(pxC, x), { kind: 'cipher' })));
      if (my !== gen) return commit();
      tCA.set(cA);
      if (b < 0) return;
      const same = C.eq(cA, cB);
      tCB.set(cB, cA);
      eq.textContent = same ? '=' : '≠';
      eq.className = 'ch04-eq ' + (same ? 'k-danger' : 'k-safe');
      K.kick(eq, 'ch04-pop');
      commit();
    }

    const arr = () => h('div', { class: 'ch04-arr' }, h('span', '🔑'), h('i', '➜'));
    const side = (lab, tP, tT, pos, tC, flip) => K.row({ class: 'ch04-side' + (flip ? ' flip' : '') },
      h('b', { class: 'ch04-cap' }, lab), tP, tT ? [h('span', { class: 'ch04-op' }, '⊕'), h('div', { class: 'ch04-col' }, tT, pos)] : null, arr(), tC);
    const mid = h('div', { class: 'ch04-mid' },
      xts ? [twk, h('span', { class: 'ch04-dn k-tweak c' }, '▼')] : null,
      K.row({ style: { gap: '6px' } }, h('span', { class: 'arrow' }, '➜'), aes, h('span', { class: 'arrow' }, '➜')),
      h('div', { class: 'ch04-slots' }, slots.map((s) => s.el)));
    const root = h('div', { class: 'ch04-wrap' },
      K.row({ style: { gap: '14px' } }, pxP, mid, pxC),
      h('div', { class: 'ch04-strip' }, side('A', tPA, tTA, posA, tCA), eq, side('B', tPB, tTB, posB, tCB, true)));
    load('penguin');
    return { el: root, busy: () => false, dock: [K.seg(ARTS.map(([value, icon]) => ({ value, icon })), 'penguin', load, { t: 'art' })] };
  }

  function sceneEcb(ctx) {
    const lab = twinLab(ctx, 'ecb', 3, () => ctx.done());
    ctx.stage.append(lab.el);
    ctx.dock.append(...lab.dock);
  }

  // ───────── 2. CBC: each block is XORed with the previous ciphertext block first ─────────
  function sceneCbc(ctx) {
    const plain0 = disk('penguin'), cipher0 = enc('cbc', 'penguin');
    const plain = plain0.slice(), cipher = cipher0.slice(), edits = new Set();
    let S = 9, gen = 0, flush = null, won = false;
    const X0 = 86, PITCH = 58, W = X0 + 15 * PITCH + 29, H = 196, YP = 25, YX = 72, YA = 105, YC = 155;
    const xk = (k) => X0 + k * PITCH;
    const place = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; return el; };
    const changed = (b) => !C.eq(blk(cipher, b), blk(cipher0, b));

    const pxP = pic('plain', 2, { t: 'plain', onPick: (x, y) => edit(K.img.blockAt(x, y)) });
    const pxC = pic('cipher', 2, { t: 'cipher', onPick: (x, y) => { const b = K.img.blockAt(x, y); look(b >> 4); focus(b & 15); } });
    // the selected block's equation in real bytes:  Pᵢ ⊕ Cᵢ₋₁ → AES → Cᵢ
    const tP = tile('plain'), tV = tile('cipher'), tC = tile('cipher');
    const cP = h('span', { class: 'ch04-pos mono k-plain' }), cV = h('span', { class: 'ch04-pos mono' }), cC = h('span', { class: 'ch04-pos mono k-cipher' });
    const eqn = h('div', { class: 'ch04-eqn' }, h('div', { class: 'ch04-col' }, tP, cP), h('span', { class: 'ch04-op' }, '⊕'), h('div', { class: 'ch04-col' }, tV, cV),
      h('div', { class: 'ch04-arr' }, h('span', '🔑'), h('i', '➜')), h('div', { class: 'ch04-col' }, tC, cC));

    // the whole sector as a chain of 16 blocks
    const foc = h('div', { class: 'ch04-foc' }), svg = K.s('svg', { class: 'ch04-links', width: W, height: H });
    const ivNo = h('small', { class: 'mono' }, '#' + S), secNo = h('b', { class: 'mono' }, '#' + S);
    const chain = h('div', { class: 'ch04-chain', style: { width: W + 'px', height: H + 'px' } }, h('div', { class: 'ch04-frame' }), h('div', { class: 'ch04-chip ch04-ftag k-tweak' }, '💽', secNo),
      foc, svg, place(h('div', { class: 'ch04-iv k-tweak' }, h('b', 'IV'), ivNo), 6, YX - 22));
    const cols = [];
    for (let k = 0; k < 16; k++) {
      const x = xk(k), r = x - 29;
      const lnk = K.s('g', { class: k ? 'k-cipher' : 'k-tweak' },
        K.s('path', { d: k ? `M${x - 33},${YC} Q${r},${YC} ${r},${YC - 4} V${YX + 4} Q${r},${YX} ${r + 4},${YX} H${x - 16}` : `M54,${YX} H${x - 16}` }),
        K.s('polygon', { points: `${x - 11},${YX} ${x - 17},${YX - 4} ${x - 17},${YX + 4}` }));
      svg.append(K.s('path', { class: 'dn', d: `M${x},${YP + 25} V${YC - 25}` }), lnk);
      const p = tile('plain', { size: 'sm', t: 'p-' + k, onClick: () => edit(S * 16 + k) });
      const c = tile('cipher', { size: 'sm', t: 'c-' + k, onClick: () => { look(S); focus(k); } });
      const xo = h('div', { class: 'ch04-xor' }), ae = h('div', { class: 'ch04-key' });
      chain.append(place(p, x - 25, YP - 25), place(xo, x - 11, YX - 11), place(ae, x - 15, YA - 13), place(c, x - 25, YC - 25),
        place(h('small', { class: 'ch04-no mono' }, String(k)), x - 25, YC + 27));
      cols.push({ p, c, xo, ae, lnk });
    }

    function paintCol(k) {
      const b = S * 16 + k, o = cols[k], ch = changed(b);
      o.p.set(blk(plain, b)); o.p.classList.toggle('edit', edits.has(b));
      o.c.set(blk(cipher, b)); o.c.classList.toggle('chg', ch);
      o.xo.classList.toggle('hot', ch); o.ae.classList.toggle('hot', ch);
      if (k < 15) cols[k + 1].lnk.classList.toggle('hot', ch);          // a changed block drags the next one along
    }
    function paintPics() {
      const set = new Set();
      for (let b = 0; b < NB; b++) if (changed(b)) set.add(b);
      pxP.update(K.img.fromDisk(plain)); pxC.update(K.img.fromDisk(cipher));
      pxP.mark(edits, false); pxC.mark(set, false);
      reset.disabled = !edits.size;                  // nothing to undo yet → ↺ cannot act
    }
    function paintSector() {
      const r = K.img.sectorRect(S);
      [pxP, pxC].forEach((p) => { p.clearBoxes(); p.box(r.x, r.y, 16, 16, 'tweak'); });
      ivNo.textContent = secNo.textContent = '#' + S;
      for (let k = 0; k < 16; k++) paintCol(k);
    }
    function focus(k) {
      const b = S * 16 + k;
      foc.style.left = xk(k) - 29 + 'px';
      tP.set(blk(plain, b), blk(plain0, b));
      if (k) tV.set(blk(cipher, b - 1), blk(cipher0, b - 1), 'cipher'); else tV.set(ivOf(S), null, 'tweak');
      tC.set(blk(cipher, b), blk(cipher0, b));
      cP.textContent = 'P' + sub(k); cC.textContent = 'C' + sub(k);
      cV.textContent = k ? 'C' + sub(k - 1) : 'IV';
      cV.className = 'ch04-pos mono ' + (k ? 'k-cipher' : 'k-tweak');
    }
    function look(s, quiet) {
      if (flush) flush(quiet);
      if (s !== S) { S = s; paintSector(); }
    }
    // the experiment: invert one plaintext block, then watch the change run down the chain
    function edit(b) {
      look(b >> 4, true);
      const k = b & 15;
      for (let i = 0; i < 16; i++) plain[b * 16 + i] ^= 0xff;
      if (!edits.delete(b)) edits.add(b);
      K.kick(cols[k].p, 'ch04-pop');
      wave(k, MODE.cbc.enc(sec(plain, S), S));
    }
    async function wave(k, next) {
      const my = ++gen, s = S;
      let i = k;
      const step = () => { cipher.set(blk(next, i), (s * 16 + i) * 16); paintCol(i); i++; };
      const finish = (quiet) => {                // quiet: cut short by the next edit or by ↺ — the ripple was not seen, so it cannot win
        flush = null; gen++;
        paintPics(); focus(Math.min(k + 1, 15));
        let n = 0;
        for (let j = 0; j < 16; j++) if (changed(s * 16 + j)) n++;
        if (n >= 4 && !quiet) { if (!won) K.burst(cols[15].c, { kind: 'cipher' }); won = true; ctx.done(); }
      };
      flush = (quiet) => { while (i < 16) step(); finish(quiet); };
      paintCol(k);
      while (i < 16) {
        step(); paintPics(); focus(i - 1);
        await ctx.sleep(65);
        if (my !== gen) return;
      }
      finish();
    }
    const reset = K.button('', () => {
      if (flush) flush(true);
      plain.set(plain0); cipher.set(cipher0); edits.clear();
      paintSector(); paintPics(); focus(1);
    }, { icon: '↺', t: 'undo' });

    ctx.stage.append(h('div', { class: 'ch04-wrap', style: { gap: '36px' } }, K.row({ style: { gap: '18px' } }, pxP, eqn, pxC), chain));
    ctx.dock.append(reset);
    paintSector(); paintPics(); focus(1);
  }

  // ───────── overwrite board: scene 3 (CTR) and the other half of scene 4 (XTS) ─────────
  // 🕐 penguin on disk → 🕑 the user overwrites it → the attacker XORs the two snapshots of the disk
  function overBoard(ctx, mode, onWin, onBusy) {
    const ctr = mode === 'ctr', kMid = ctr ? 'key' : 'tweak';
    const W = 1000, H = 572, PS = 194, XL = 130, XM = 500, XR = 870, YT = 145, YX = 283, YB = 421, YL = 403;
    const p1 = disk('penguin'), c1 = enc(mode, 'penguin');
    // what both writes share: CTR → the keystream AES(🔑, sector#‖block#);  XTS → the per-block tweak values
    let mid;
    if (ctr) mid = enc('ctr', 'ow:blank');
    else { mid = new Uint8Array(G.DISK); for (let s = 0; s < NS; s++) C.xts.tweaks(KEY2, s, 16).forEach((t, j) => mid.set(t, s * SZ + j * 16)); }
    let p2 = null, c2 = null, cur = null, busy = false, looted = false, outcome = null;      // outcome: 'leak' | 'safe' once the XOR is fully revealed

    const mix = { w: 40, h: 40, icon: ctr ? '⊕' : '🔑', kind: ctr ? 'meta' : 'key' };
    const flow = K.flow({
      w: W, h: H,
      nodes: [
        { id: 'p1', x: XL, y: YT, w: PS, h: PS, kind: 'plain' }, { id: 'mid', x: XM, y: YT, w: PS, h: PS, kind: kMid }, { id: 'p2', x: XR, y: YT, w: PS, h: PS, kind: 'plain', off: true },
        Object.assign({ id: 'x1', x: XL, y: YX }, mix), Object.assign({ id: 'x2', x: XR, y: YX, off: true }, mix),
        { id: 'c1', x: XL, y: YB, w: PS, h: PS, kind: 'cipher' }, { id: 'c2', x: XR, y: YB, w: PS, h: PS, kind: 'cipher', off: true },
        { id: 'loot', x: XM, y: YL, w: 258, h: 258, kind: 'danger' },
      ],
      edges: [
        { from: 'p1', to: 'x1', kind: 'plain' }, { from: 'mid', to: 'x1', kind: kMid }, { from: 'x1', to: 'c1', kind: 'cipher' },
        { from: 'p2', to: 'x2', kind: 'plain', off: true }, { from: 'mid', to: 'x2', kind: kMid, off: true }, { from: 'x2', to: 'c2', kind: 'cipher', off: true },
        { from: 'c1', to: 'loot', kind: 'danger', dash: true }, { from: 'c2', to: 'loot', kind: 'danger', dash: true, off: true },
      ],
    });
    const root = h('div', { class: 'ch04-board', style: { width: W + 'px', height: H + 'px' } }, flow);
    const put = (el, x, y, w, hh = w) => { el.style.position = 'absolute'; el.style.left = x - w / 2 + 'px'; el.style.top = y - hh / 2 + 'px'; root.appendChild(el); return el; };
    const view = (data, kind, x, y, scale = 1.5) => put(K.pixels(data ? K.img.fromDisk(data) : new Uint8Array(G.DISK), { kind, scale }), x, y, 128 * scale + 2);
    view(p1, 'plain', XL, YT); view(mid, kMid, XM, YT);
    const vC1 = view(c1, 'cipher', XL, YB), vP2 = view(null, 'plain', XR, YT), vC2 = view(null, 'cipher', XR, YB);
    const ghost = put(h('div', { class: 'ch04-ghost' }, '🦹'), XM, YL, 120), vLoot = view(null, 'danger', XM, YL, 2);
    const shield = put(h('div', { class: 'ch04-shield' }, verdict(true, 36)), XM + 129, YL - 129, 60);
    put(h('div', { class: 'ch04-clock' }, '🕐'), XL, YT - PS / 2 - 18, 28); put(h('div', { class: 'ch04-clock' }, '🕑'), XR, YT - PS / 2 - 18, 28);
    vC1.appendChild(h('span', { class: 'ch04-pill' }, '💽')); vC2.appendChild(h('span', { class: 'ch04-pill' }, '💽'));
    // where the shared value comes from: only the position and the key — no fresh randomness has anywhere to live on the disk
    const cnt = h('b', { class: 'mono' }, '#');
    const src = put(h('div', { class: 'ch04-src' }, h('span', { class: 'ch04-chip ghost k-tweak' }, '🎲'), h('span', { class: 'ch04-chip k-tweak' }, '📍', cnt),
      h('span', '➜'), h('span', { class: 'ch04-chip k-key' }, '🔑', h('b', 'AES'))), XM, 17, 300, 28);
    put(h('div', { class: 'ch04-dn k-' + kMid + ' c' }, '▼'), XM, 40, 12, 0);
    // CTR only: (🐧 ⊕ K) ⊕ (new ⊕ K) — the two keystreams cancel
    const thumb = (d, kind) => K.pixels(K.img.fromDisk(d), { kind, scale: 0.25 });
    const fB = thumb(p1, 'plain'), fK = [thumb(mid, kMid), thumb(mid, kMid)];
    fK.forEach((t) => t.classList.add('cut'));
    const form = put(h('div', { class: 'ch04-form' }, thumb(p1, 'plain'), '⊕', fK[0], '⊕', fB, '⊕', fK[1]), XM, H - 18, 300, 34);
    const pulse = (id, o = {}) => Promise.race([flow.pulse(id, o), ctx.sleep((o.ms || 700) + (o.n || 1) * 110 + 250)]);

    function paint() {
      const ready = !busy && !!c2 && !looted;
      xorBtn.disabled = !ready;
      xorBtn.classList.toggle('pulse', ready);
      seg.lock(busy);
      if (onBusy) onBusy(busy);
      [vP2, vC2].forEach((v, i) => { v.style.visibility = (i ? c2 : p2) ? '' : 'hidden'; });
      vLoot.style.visibility = looted ? '' : 'hidden';
      ghost.style.display = looted ? 'none' : '';
      shield.style.display = outcome === 'safe' ? '' : 'none';
      form.style.visibility = looted && ctr ? '' : 'hidden';
      form.classList.toggle('cut', outcome === 'leak');                   // the two keystreams strike each other out
      flow.set('loot', { kind: outcome === 'safe' ? 'safe' : 'danger', hot: !!outcome });
    }
    async function overwrite(name) {
      if (busy) return seg.set(cur, true);
      busy = true; cur = name; looted = false; outcome = null;
      p2 = disk('ow:' + name); c2 = null;
      ['p2', 'x2', 'c2'].forEach((id) => flow.set(id, { off: false }));
      ['p2>x2', 'mid>x2', 'x2>c2', 'c2>loot'].forEach((id) => flow.setEdge(id, { off: false }));
      vP2.update(K.img.fromDisk(p2)); fB.update(K.img.fromDisk(p2));
      paint();
      K.kick(vP2, 'fadein'); K.kick(src, 'ch04-pop');
      await Promise.all([pulse('p2>x2', { n: 3 }), pulse('mid>x2', { n: 3 }), pulse('mid>x1', { n: 3 })]);     // the very same values feed both writes
      const full = encDisk(mode, p2), got = new Uint8Array(G.DISK);
      c2 = got; paint();
      vC2.update(got);
      pulse('x2>c2', { n: 3 });
      for (let s = 0; s < NS; s++) {
        got.set(sec(full, s), s * SZ);
        cnt.textContent = '#' + s + '·15';
        if (s % 2) { vC2.update(K.img.fromDisk(got)); await ctx.sleep(14); }
      }
      c2 = full; busy = false; paint();
    }
    async function attack() {
      if (busy || !c2 || looted) return;
      busy = true; paint();
      const x = C.xor(c1, c2), leak = C.eq(x, C.xor(p1, p2)), got = new Uint8Array(G.DISK);     // did the secret part cancel out?
      await Promise.all([pulse('c1>loot', { n: 3 }), pulse('c2>loot', { n: 3 }),
        ctx.fly(vC1, vLoot, { kind: 'cipher', w: 56, h: 56, ms: 650 }), ctx.fly(vC2, vLoot, { kind: 'cipher', w: 56, h: 56, ms: 650 })]);
      looted = true;
      vLoot.update(got, leak ? 'danger' : 'cipher');
      paint();
      for (let s = 0; s < NS; s++) {
        got.set(sec(x, s), s * SZ);
        if (s % 2) { vLoot.update(K.img.fromDisk(got)); await ctx.sleep(14); }
      }
      outcome = leak ? 'leak' : 'safe';
      busy = false; paint();
      if (leak) K.burst(vLoot, { kind: 'danger', n: 28, spread: 140 });
      else { K.kick(shield, 'ch04-pop'); K.kick(vLoot, 'shake'); K.burst(shield, { kind: 'safe' }); }
      onWin();
    }
    const seg = K.seg(OW.map(([value, icon]) => ({ value, icon })), null, overwrite, { t: 'ow' });
    const xorBtn = K.button('스냅샷 ⊕', attack, { kind: 'danger', icon: '🦹', t: 'xor' });
    paint();
    return { el: root, busy: () => busy, dock: [ctr ? h('span', { class: 'ch04-dl' }, '✏️ 덮어쓰기') : null, seg, h('span', { class: 'dock-sep' }), xorBtn].filter(Boolean) };
  }

  function sceneCtr(ctx) {
    const b = overBoard(ctx, 'ctr', () => ctx.done());
    ctx.stage.append(b.el);
    ctx.dock.append(...b.dock);
  }

  // ───────── 4. XTS: the same two attacks again ─────────
  function sceneXts(ctx) {
    const pass = {}, views = {};
    let cur = null;
    const seg = K.seg([{ value: 'twin', icon: '👯', label: '쌍둥이' }, { value: 'over', icon: '✏️', label: '덮어쓰기' }], 'twin', show, { t: 'view' });
    const win = (v) => () => {
      pass[v] = true;
      seg.querySelector(`[data-t="view-${v}"]`).classList.add('ch04-ok');
      if (pass.twin && pass.over) ctx.done();
    };
    function show(v) {
      if (cur && views[cur].busy()) return seg.set(cur, true);
      cur = v;
      if (!views[v]) views[v] = v === 'twin' ? twinLab(ctx, 'xts', 2, win(v)) : overBoard(ctx, 'xts', win(v), (b) => seg.lock(b));
      ctx.stage.replaceChildren(views[v].el);
      ctx.dock.replaceChildren(seg, h('span', { class: 'dock-sep' }), ...views[v].dock);
    }
    show('twin');
  }

  // ───────── 5. arena: three disk tests, four modes ─────────
  function sceneArena(ctx) {
    const A = disk('penguin'), TS = 19, BIT = (9 * 16 + 13) * 8;          // 🎯 target: sector 19 (the eye), block 9, top bit of byte 13
    const SECOF = new Uint8Array(G.DISK);
    for (let i = 0; i < G.DISK; i++) SECOF[i] = K.img.sectorAt(i % 128, i >> 7);
    let busy = false;
    const res = [null, null, null];
    const phase = h('div', { class: 'ch04-phase' });
    const cols = MODES.map(([id, name]) => {
      const px = K.pixels(K.art('penguin'), { scale: 1.75 }), zoom = K.pixels(new Uint8Array(256), { w: 16, h: 16, scale: 14 });
      const mini = K.pixels(K.art('penguin'), { scale: 0.375 }), r = K.img.sectorRect(TS);
      mini.classList.add('ch04-mini');
      mini.box(r.x - 2, r.y - 2, 20, 20, 'danger');
      zoom.style.display = mini.style.display = 'none';
      return { id, px, zoom, mini, head: h('div', { class: 'ch04-mh' }, name), view: h('div', { class: 'ch04-view' }, px, zoom, mini),
        stamps: [0, 1, 2].map((i) => h('div', { class: 'ch04-stamp', t: 'st-' + i + '-' + id })) };
    });
    const icons = ['🐧', '✏️', '🎯'].map((t) => h('div', { class: 'ch04-ti' }, t));
    const full = (c) => { c.zoom.style.display = c.mini.style.display = 'none'; c.px.clearBoxes(); c.zoom.clearBoxes(); };
    /** sector-by-sector wipe from one disk image to the next, in all four columns at once */
    async function sweep(get) {
      const bufs = cols.map((c) => get(c)), cur = bufs.map((b) => b.from.slice());
      for (let s = 2; s <= NS; s += 2) {
        cols.forEach((c, i) => {
          cur[i].set(bufs[i].to.subarray((s - 2) * SZ, s * SZ), (s - 2) * SZ);
          c.px.update(K.img.fromDisk(cur[i]), (p) => (SECOF[p] < s ? bufs[i].kTo : bufs[i].kFrom));
        });
        await ctx.sleep(16);
      }
      cols.forEach((c, i) => c.px.update(K.img.fromDisk(bufs[i].to), bufs[i].kTo));
    }
    const TESTS = [
      // 🐧 does the picture show through the ciphertext?
      async () => {
        phase.textContent = '🔒';
        cols.forEach((c) => c.px.update(K.art('penguin'), 'plain'));
        await ctx.sleep(350);
        await sweep((c) => ({ from: A, to: enc(c.id, 'penguin'), kFrom: 'plain', kTo: 'cipher' }));
        return (c) => distinct(enc(c.id, 'penguin')) > 0.9;
      },
      // ✏️ overwrite the disk, XOR the two snapshots: does a picture come out?
      async () => {
        phase.textContent = '🕐';
        cols.forEach((c) => c.px.update(K.img.fromDisk(enc(c.id, 'penguin')), 'cipher'));
        await ctx.sleep(450);
        phase.textContent = '🕑';
        await sweep((c) => ({ from: enc(c.id, 'penguin'), to: enc(c.id, 'ow:heart'), kFrom: 'cipher', kTo: 'cipher' }));
        await ctx.sleep(350);
        phase.textContent = '🦹';
        const x = {}, ok = {};
        cols.forEach((c) => { x[c.id] = C.xor(enc(c.id, 'penguin'), enc(c.id, 'ow:heart')); ok[c.id] = distinct(x[c.id]) > 0.9; });
        await sweep((c) => ({ from: enc(c.id, 'ow:heart'), to: x[c.id], kFrom: 'cipher', kTo: ok[c.id] ? 'cipher' : 'danger' }));
        return (c) => ok[c.id];
      },
      // 🎯 flip ONE ciphertext bit, decrypt. No mode here notices the change — the only difference is whether the attacker can AIM:
      //    ✗ exactly one chosen plaintext bit flipped  ·  ▒ a whole block silently turned to garbage (not a pass: no integrity, see chapter 09)
      async () => {
        phase.textContent = '🔍';
        const r = K.img.sectorRect(TS), orig = sec(A, TS), ok = {};
        cols.forEach((c) => { c.px.update(K.art('penguin'), 'plain'); c.px.box(r.x, r.y, 16, 16, 'danger'); });
        await ctx.sleep(550);
        cols.forEach((c) => { c.zoom.update(K.img.fromDisk(orig, 16), 'plain'); c.zoom.style.display = c.mini.style.display = ''; K.kick(c.zoom, 'ch04-zin'); });
        await ctx.sleep(750);
        phase.textContent = '🎯';
        const tk = BIT >> 7, tj = (BIT >> 3) & 15, tx = (tk % 4) * 4 + (tj % 4), ty = (tk >> 2) * 4 + (tj >> 2);
        cols.forEach((c) => c.zoom.box(tx - 0.5, ty - 0.5, 2, 2).classList.add('ch04-aim'));        // where the attacker pokes the ciphertext
        await ctx.sleep(450);
        for (const c of cols) {
          const bad = MODE[c.id].dec(C.flipBit(sec(enc(c.id, 'penguin'), TS), BIT), TS);
          c.zoom.update(K.img.fromDisk(bad, 16));
          ok[c.id] = true;
          for (let k = 0; k < 16; k++) {
            const n = C.bitDiff(blk(bad, k), blk(orig, k)), bx = (k % 4) * 4, by = (k >> 2) * 4;
            if (n === 1) {                                  // a surgical hit: the attacker steered one bit without the key
              let j = 0;
              while (bad[k * 16 + j] === orig[k * 16 + j]) j++;
              c.zoom.box(bx + (j % 4) - 0.15, by + (j >> 2) - 0.15, 1.3, 1.3, 'danger').classList.add('ch04-hit');
              ok[c.id] = false;
            } else if (n) {                                 // the whole block turned to garbage — and nothing noticed
              c.zoom.box(bx, by, 4, 4);
              if (ok[c.id] === true) ok[c.id] = blk(bad, k).slice();
            }
          }
          K.kick(c.view, 'shake');
          await ctx.sleep(220);
        }
        return (c) => ok[c.id];
      },
    ];
    async function run(i) {
      if (busy) return;
      busy = true; paint();
      res[i] = null;
      cols.forEach((c) => { full(c); c.stamps[i].className = 'ch04-stamp'; c.stamps[i].replaceChildren(); c.head.classList.remove('win'); c.view.classList.remove('win'); });
      paint(i);
      const ok = await TESTS[i](), out = {};
      for (const c of cols) {
        const st = c.stamps[i], v = ok(c);                   // true ✓ · false ✗ · 16 bytes ▒ = the block that was destroyed unnoticed
        out[c.id] = v;
        st.replaceChildren(v === true || v === false ? verdict(v) : tile('plain', { size: 'xs' }).set(v));
        st.className = 'ch04-stamp on ' + (v === true ? 'k-safe' : v === false ? 'k-danger' : 'k-plain');
        K.kick(st, 'ch04-pop');
        await ctx.sleep(130);
      }
      res[i] = out;
      busy = false; paint(i);
      if (res.every(Boolean)) {                              // scoreboard complete: the column without a single ✗ is the best of the four
        cols.filter((c) => res.every((r) => r[c.id] !== false)).forEach((c) => { c.head.classList.add('win'); c.view.classList.add('win'); K.burst(c.head, { n: 24, spread: 120 }); });
        ctx.done();
      }
    }
    const btns = [['패턴', '🐧'], ['덮어쓰기', '✏️'], ['조준 변조', '🎯']].map(([label, icon], i) => K.button(label, () => run(i), { icon, t: 'test-' + (i + 1) }));
    const paint = (now) => btns.forEach((b, i) => {
      b.disabled = busy;
      b.classList.toggle('primary', !busy && !res[i]);
      icons[i].classList.toggle('on', !!res[i] || i === now);
    });

    ctx.stage.append(h('div', { class: 'ch04-arena' }, h('span'), cols.map((c) => c.head), phase, cols.map((c) => c.view),
      [0, 1, 2].map((i) => [icons[i], cols.map((c) => c.stamps[i])])));
    ctx.dock.append(...btns);
    paint();
  }

  Lab.chapter({
    id: 'modes', num: 4, group: 2, icon: '🐧', title: '모드',
    scenes: [
      { id: 'ecb', title: 'ECB', mission: '쌍둥이 블록 3종 찾기', insight: '같은 입력 → 같은 출력', mount: sceneEcb },
      { id: 'cbc', title: 'CBC', mission: '한 블록 바꿔 파급 보기', insight: '사슬: 뒤가 전부 바뀐다', mount: sceneCbc },
      { id: 'ctr', title: 'CTR', mission: '덮어쓴 그림 캐내기', insight: '디스크엔 새 nonce 둘 곳이 없다', mount: sceneCtr },
      { id: 'xts', title: 'XTS', mission: '쌍둥이·덮어쓰기 재시험', insight: '위치를 섞으면 쌍둥이도 달라진다', mount: sceneXts },
      { id: 'arena', title: '대결', mission: '세 시험 모두 돌리기', insight: '디스크엔 XTS', mount: sceneArena },
    ],
  });
})();
