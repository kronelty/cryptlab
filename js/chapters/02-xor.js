/* 02 · XOR·키 — XOR is the reversible mixing step under every cipher: a random key hides data completely,
   a reused keystream leaks, and key length is the size of the haystack an attacker has to search. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;
  const N = K.geo.DISK, W = K.geo.W;

  K.css('ch02', `
    .ch02-op { font-size: 36px; font-weight: 800; line-height: 1; color: var(--dim); transition: opacity .2s; }
    .ch02-op.off { opacity: .22; }

    /* 1 · gate */
    .ch02-gate { display: grid; grid-template-columns: 44px repeat(8, 68px) 140px 46px; column-gap: 9px; align-items: center; justify-items: center; }
    .ch02-bit { width: 68px; height: 68px; border-radius: 14px; display: grid; place-items: center; font-size: 28px; font-weight: 700;
      color: color-mix(in srgb, var(--c) 75%, transparent); border: 2px solid color-mix(in srgb, var(--c) 50%, transparent);
      background: color-mix(in srgb, var(--c) 7%, transparent); transition: background .15s, box-shadow .15s, opacity .2s, transform .1s; }
    .ch02-bit.on { background: var(--c); color: #0a0e16; border-color: var(--c); box-shadow: 0 0 18px color-mix(in srgb, var(--c) 55%, transparent); }
    button.ch02-bit:hover { transform: scale(1.08); }
    .ch02-bit.ghost { border-style: dashed; opacity: .28; }
    .ch02-bit.hint { animation: ch02hint 1.3s ease-in-out infinite; }
    @keyframes ch02hint { 50% { border-color: var(--c); box-shadow: 0 0 16px color-mix(in srgb, var(--c) 70%, transparent); } }
    .ch02-bit.ch02-flip { animation: ch02flip .32s; }
    @keyframes ch02flip { 0% { transform: rotateX(0); } 50% { transform: rotateX(90deg) scale(1.12); filter: brightness(2); } }
    .ch02-w { width: 2px; height: 32px; background: var(--line); position: relative; transition: background .15s, box-shadow .15s, opacity .2s; }
    .ch02-w.flip { width: 4px; background: var(--key); box-shadow: 0 0 10px var(--key); }
    .ch02-w.flip::after { content: "⇅"; position: absolute; left: 50%; top: 50%; width: 24px; height: 24px; margin: -12px; border-radius: 50%;
      background: var(--key); color: #0a0e16; font: 800 15px/24px var(--font); text-align: center; }
    .ch02-w.off { opacity: .15; }
    .ch02-tile { display: flex; align-items: center; gap: 12px; width: 136px; height: 68px; padding: 0 11px; border-radius: 13px; background: var(--panel);
      border: 1px solid color-mix(in srgb, var(--c) 45%, var(--line)); transition: opacity .2s, box-shadow .2s, border-color .2s; }
    .ch02-tile b { width: 40px; height: 40px; border-radius: 9px; display: grid; place-items: center; font: 800 26px/1 var(--font); color: #0a0e16; background: var(--c); }
    .ch02-tile.k-key b { background: none; }
    .ch02-tile span { font: 700 21px var(--mono); color: var(--c); }
    .ch02-tile.ghost { opacity: .28; border-style: dashed; }
    .ch02-tile.ghost b { background: none; }
    .ch02-tile.ok { border-color: var(--safe); box-shadow: 0 0 18px color-mix(in srgb, var(--safe) 50%, transparent); }
    .ch02-same { align-self: stretch; justify-self: start; width: 24px; margin: 33px 0; border: 3px solid var(--safe); border-left: 0; border-radius: 0 18px 18px 0;
      position: relative; opacity: 0; transition: opacity .3s; filter: drop-shadow(0 0 6px var(--safe)); }
    .ch02-same.on { opacity: 1; }
    .ch02-same::after { content: "="; position: absolute; left: 100%; top: 50%; width: 32px; height: 32px; margin: -16px; border-radius: 50%;
      background: var(--safe); color: #04120a; font: 800 22px/31px var(--font); text-align: center; }

    /* 2 · hide */
    .ch02-eq { display: grid; grid-template-columns: 290px 44px 290px 44px 290px; column-gap: 8px; row-gap: 10px; justify-items: center; align-items: center; }
    .ch02-eq .ch02-op { font-size: 46px; }
    .ch02-hist { width: 288px; height: 54px; display: block; border-bottom: 1px solid var(--line); }
    .ch02-eq .ch02-op.ch02-sm { font-size: 20px; }
    .px-box.ch02-probe { border: 0; box-shadow: none; outline: 2px solid #fff; outline-offset: 2px; border-radius: 1px; animation: ch02ping .9s ease-out 2; }
    @keyframes ch02ping { from { box-shadow: 0 0 0 3px rgba(255, 255, 255, .9); } to { box-shadow: 0 0 0 26px rgba(255, 255, 255, 0); } }
    .ch02-probed { outline: 2px solid #fff; outline-offset: 2px; border-radius: 4px; }
    .ch02-beam { justify-self: stretch; align-self: stretch; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 1; }
    .ch02-beam polygon { fill: rgba(255, 255, 255, .06); stroke: rgba(255, 255, 255, .55); stroke-width: 1; }
    .ch02-eq .meter { width: 288px; }

    /* 3 · reuse */
    .ch02-reuse { display: grid; grid-template-columns: 276px 34px 276px 34px 276px; column-gap: 8px; row-gap: 6px; justify-items: center; align-items: center; }
    .ch02-rec { width: 276px; display: flex; align-items: center; justify-content: space-between; }
    .ch02-rec > span { font-size: 15px; font-weight: 800; color: var(--dim); transition: opacity .2s; }
    .ch02-th { position: relative; line-height: 0; border-radius: 7px; }
    .ch02-th .px { transition: opacity .2s; }
    .ch02-rec.wait .ch02-th { outline: 1px dashed var(--line); }
    .ch02-rec.wait .px { opacity: 0; }
    .ch02-rec.wait > span { opacity: .3; }
    .ch02-th.zero::after { content: "0"; position: absolute; inset: 0; display: grid; place-items: center; font: 800 64px/1 var(--mono);
      color: color-mix(in srgb, var(--key) 60%, transparent); animation: fadein .35s both; }
    .ch02-sec { position: absolute; right: -8px; top: -10px; z-index: 2; line-height: 1.35; background: var(--bg); transform: scale(0); transition: transform .25s; }
    .ch02-reuse.fresh .ch02-sec { transform: scale(1); }
    .ch02-linkrow { width: 100%; height: 30px; position: relative; }
    .ch02-link { position: absolute; left: 211px; right: 65px; top: 14px; bottom: -4px; border: 2px solid var(--c); border-bottom: 0; border-radius: 12px 12px 0 0; transition: border-color .25s; }
    .ch02-link b { position: absolute; left: 50%; top: -1px; transform: translate(-50%, -50%); width: 34px; height: 26px; border-radius: 13px; background: var(--c);
      color: #0a0e16; font: 800 19px/25px var(--font); text-align: center; box-shadow: 0 0 12px var(--c); transition: background .25s; }
    .ch02-down { font-size: 17px; line-height: 1; color: var(--mute); }
    .ch02-big { position: relative; line-height: 0; border-radius: 8px; transition: box-shadow .3s; }
    .ch02-big.leak { box-shadow: 0 0 0 3px var(--danger), 0 0 28px color-mix(in srgb, var(--danger) 60%, transparent); }
    .ch02-big.safe { box-shadow: 0 0 0 3px var(--safe), 0 0 28px color-mix(in srgb, var(--safe) 50%, transparent); }
    .ch02-big .tag { position: absolute; left: 8px; top: 8px; z-index: 2; line-height: 1.35; background: rgba(9, 13, 21, .88); }
    .ch02-ph { position: absolute; inset: 0; display: grid; place-items: center; font-size: 84px; opacity: 0; transition: opacity .2s; pointer-events: none; }
    .ch02-big.wait .ch02-ph { opacity: .3; }
    .tg.ch02-nudge { animation: pulse 1.3s ease-in-out infinite; }

    /* 4 · space */
    .ch02-space { display: flex; flex-direction: column; align-items: center; gap: 24px; }
    .ch02-main { gap: 22px; }
    .ch02-cv { border-radius: 10px; border: 1px solid var(--line); background: #05070c; display: block; cursor: pointer; }
    .ch02-hud { width: 224px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .ch02-pow { font: 800 60px/1 var(--font); color: var(--key); text-shadow: 0 0 24px color-mix(in srgb, var(--key) 50%, transparent); }
    .ch02-cnt { font: 700 20px var(--font); color: var(--dim); margin-bottom: 22px; }
    .ch02-try { display: flex; align-items: center; gap: 14px; }
    .ch02-thief { font-size: 56px; line-height: 1; }
    .ch02-hud .meter { margin-top: 8px; }
    .ch02-target { position: relative; line-height: 0; border-radius: 8px; transition: box-shadow .3s; }
    .ch02-target.leak { box-shadow: 0 0 0 3px var(--danger), 0 0 30px color-mix(in srgb, var(--danger) 60%, transparent); }
    .ch02-target.safe { box-shadow: 0 0 0 3px var(--safe), 0 0 30px color-mix(in srgb, var(--safe) 55%, transparent); }
    .ch02-lock { position: absolute; right: -14px; top: -16px; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font-size: 22px; line-height: 1;
      background: var(--panel); border: 2px solid var(--cipher); z-index: 2; transition: border-color .3s; }
    .ch02-target.leak .ch02-lock { border-color: var(--danger); }
    .ch02-target.safe .ch02-lock { border-color: var(--safe); box-shadow: 0 0 16px var(--safe); }
    .ch02-ruler { position: relative; width: 896px; height: 112px; }
    .ch02-flag { position: absolute; top: 0; height: 32px; padding-left: 6px; border-left: 2px solid var(--mute); font-size: 12px; font-weight: 700; line-height: 1.1; color: var(--dim); white-space: nowrap; }
    .ch02-flag.uni { color: var(--text); border-color: var(--text); font-size: 13px; }
    .ch02-strip { position: absolute; left: 0; top: 32px; display: flex; }
    .ch02-strip i { width: 6px; height: 20px; margin-right: 1px; border-radius: 2px; background: var(--line); }
    .ch02-strip i.use { background: color-mix(in srgb, var(--key) 40%, #0c1220); }
    .ch02-strip i.on { background: var(--danger); box-shadow: 0 0 6px var(--danger); }
    .ch02-reach { position: absolute; top: 16px; z-index: 1; font-size: 15px; line-height: 1; transform: translateX(-50%); opacity: 0; transition: left .1s linear, opacity .2s; }
    .ch02-reach.on { opacity: 1; }
    .ch02-zone { position: absolute; left: 0; right: 1px; top: 55px; height: 3px; border-radius: 2px; opacity: .75;
      background: linear-gradient(to right, var(--danger) 0, var(--danger) var(--u), var(--safe) var(--u)); }
    .ch02-tick { position: absolute; top: 61px; transform: translateX(-50%); font: 700 12px var(--mono); color: var(--mute); transition: color .15s; }
    .ch02-tick.cur { color: var(--key); }
    .ch02-pill { position: absolute; top: 84px; transform: translateX(-50%); height: 28px; padding: 0 13px; border-radius: 14px; font: 800 15px/28px var(--font); white-space: nowrap;
      color: #0a0e16; background: var(--c); box-shadow: 0 0 14px color-mix(in srgb, var(--c) 60%, transparent); transition: left .1s linear, background .2s; }
    .ch02-pill::before { content: ""; position: absolute; left: 50%; top: -6px; margin-left: -6px; border: 6px solid transparent; border-top: 0; border-bottom-color: var(--c); }
    .ch02-lab { font-size: 18px; }
  `);

  /** A K.pixels panel that changes row by row — the visible sweep of data being XOR-ed.
      → {to(data, kind, ms) → Promise<bool finished>, set(data, kind)} */
  function wiper(ctx, px, data, kind) {
    const H = data.length / W, shown = data.slice(), rowKind = new Array(H).fill(kind);
    const paint = () => px.update(shown, (i) => rowKind[(i / W) | 0]);
    let tok = 0;
    paint();
    return {
      to(next, nextKind, ms = 420) {
        const my = ++tok;
        let done = 0;
        return ctx.tween(ms, (u) => {
          const r = Math.round(u * H);
          if (my !== tok || r <= done) return;
          shown.set(next.subarray(done * W, r * W), done * W);
          rowKind.fill(nextKind, done, r);
          done = r;
          paint();
        }, K.ease.linear).then(() => my === tok);
      },
      set(next, nextKind) { tok++; shown.set(next); rowKind.fill(nextKind); paint(); },
    };
  }
  /** place an element in a css grid cell */
  const cell = (grid, el, row, col) => { el.style.gridRow = row; el.style.gridColumn = col; grid.appendChild(el); return el; };

  // ── 1. one bit at a time: a key bit of 1 flips, 0 passes — and doing it twice undoes it ──
  function sceneGate(ctx) {
    let p = 0x41, k = 0, twice = false, landed = false, shown = 0, busy = false, touched = false;
    const grid = h('div', { class: 'ch02-gate' });
    const bitRow = (row, name, kind, onToggle) => Array.from({ length: 8 }, (_, i) =>
      cell(grid, h(onToggle ? 'button' : 'div', { class: 'ch02-bit mono k-' + kind, t: name + '-' + i, onclick: onToggle && (() => onToggle(i)) }), row, i + 2));
    const wireRow = (row) => Array.from({ length: 8 }, (_, i) => cell(grid, h('i', { class: 'ch02-w' }), row, i + 2));
    const tile = (row, kind, icon) => {
      const g = h('b', icon || ''), x = h('span');
      return Object.assign(cell(grid, h('div', { class: 'ch02-tile mono k-' + kind }, g, x), row, 10), { g, x, icon });
    };
    const op = (row, s) => cell(grid, h('div', { class: 'ch02-op' }, s), row, 1);

    const R = {
      p: bitRow(1, 'p', 'plain', (i) => { p ^= 0x80 >> i; paint(); }),
      k: bitRow(3, 'k', 'key', (i) => { k ^= 0x80 >> i; touched = true; paint(); }),
      c: bitRow(5, 'c', 'cipher'), k2: bitRow(7, 'k2', 'key'), r: bitRow(9, 'r', 'plain'),
    };
    const wires = [wireRow(2), wireRow(4), wireRow(6), wireRow(8)];
    const T = { p: tile(1, 'plain'), k: tile(3, 'key', '🔑'), c: tile(5, 'cipher'), k2: tile(7, 'key', '🔑'), r: tile(9, 'plain') };
    const ops = [op(3, '⊕'), op(5, '='), op(7, '⊕'), op(9, '=')];
    const same = cell(grid, h('div', { class: 'ch02-same' }), '1 / 10', 11);

    const glyph = (b) => (b > 32 && b < 127 ? String.fromCharCode(b) : '▒');
    const setBits = (cells, v, ghost, upto = 8) => cells.forEach((el, i) => {
      const off = ghost || i >= upto, txt = off ? '' : String((v >> (7 - i)) & 1);
      if (el.textContent !== txt) { el.textContent = txt; if (txt) K.kick(el, 'ch02-flip'); }
      el.classList.toggle('on', txt === '1');
      el.classList.toggle('ghost', off);
    });
    const setTile = (t, v, ghost) => {
      t.classList.toggle('ghost', !!ghost);
      if (!t.icon) t.g.textContent = ghost ? '' : glyph(v);
      t.x.textContent = ghost ? '' : v.toString(16).padStart(2, '0');
    };
    function paint() {
      const c = p ^ k, on2 = twice && landed, full = on2 && shown === 8;
      setBits(R.p, p); setBits(R.k, k); setBits(R.c, c); setBits(R.k2, k, !on2); setBits(R.r, c ^ k, !on2, shown);
      for (let i = 0; i < 8; i++) {
        const flip = (k >> (7 - i)) & 1 ? ' flip' : '';
        wires[1][i].className = 'ch02-w' + flip;                       // key bit 1 → this column flips
        wires[2][i].className = 'ch02-w' + (on2 ? '' : ' off');
        wires[3][i].className = 'ch02-w' + (on2 && i < shown ? flip : ' off');
        R.k[i].classList.toggle('hint', !touched);
      }
      setTile(T.p, p); setTile(T.k, k); setTile(T.c, c); setTile(T.k2, k, !on2); setTile(T.r, c ^ k, !full);
      ops[2].classList.toggle('off', !on2); ops[3].classList.toggle('off', !on2);
      same.classList.toggle('on', full); T.p.classList.toggle('ok', full); T.r.classList.toggle('ok', full);
      if (full && k) ctx.done();                                       // a real key was applied twice and the plaintext is back
    }
    const span = (cells) => { const a = cells[0].getBoundingClientRect(), b = cells[7].getBoundingClientRect(); return { left: a.left, top: a.top, width: b.right - a.left, height: a.height }; };

    const rand = K.button('키', () => {
      let v;
      do v = C.rand(1)[0]; while (!v || v === k);
      k = v; touched = true;
      paint();
    }, { icon: '🎲', kind: 'key', t: 'rand' });
    const again = K.toggle('⊕ 🔑 한 번 더', false, async (v) => {
      if (busy) return again.set(twice, true);
      twice = v; landed = false; shown = 0;
      paint();
      if (!v) return;
      busy = true;
      await ctx.fly(span(R.k), span(R.k2), { kind: 'key', text: '🔑', ms: 450 });      // the very same key comes down again
      landed = true;
      for (let s = 1; s <= 8; s++) { shown = s; paint(); await ctx.sleep(80); }
      busy = false;
      K.burst(T.r, { kind: 'safe' });
    }, { t: 'again', kind: 'key' });

    ctx.stage.append(grid);
    ctx.dock.append(rand, again);
    paint();
  }

  // ── 2. XOR only hides what the key hides: zero key → nothing, repeating key → pattern, random key → noise ──
  function sceneHide(ctx) {
    const KINDS = ['plain', 'key', 'cipher'], REP = C.unhex('a73c51e2'), SC = 2.25;
    const repKey = () => C.xor(new Uint8Array(N), REP);
    let plain = K.art('penguin'), key = repKey(), mode = 'rep', at = 43 * W + 44, tok = 0;   // opens on the leaky key: the "before"

    const pxs = KINDS.map((kind) => K.pixels(new Uint8Array(N), { kind, scale: SC, t: 'px-' + kind, onPick: (x, y) => { at = y * W + Math.min(x & ~7, W - 8); readout(); } }));
    const marks = pxs.map((px) => { const m = px.box(0, 0, 8, 1); m.classList.add('ch02-probe'); return m; });
    const strips = KINDS.map((kind) => { const s = K.bytes(new Uint8Array(8), { kind, cols: 8 }); s.classList.add('ch02-probed'); return s; });
    const beams = KINDS.map(() => K.s('svg', { class: 'ch02-beam' }, K.s('polygon')));       // probe → its 8 bytes, drawn as a zoom callout
    const hists = KINDS.map((kind) => {
      const cv = h('canvas', { class: 'ch02-hist', width: 512, height: 96 }), g = cv.getContext('2d');
      g.scale(2, 2);
      g.fillStyle = `rgb(${K.RGB[kind]})`;
      cv.draw = (data) => {                      // how often each byte value occurs (64 bins)
        const bins = new Array(64).fill(0);
        for (let i = 0; i < data.length; i++) bins[data[i] >> 2]++;
        const max = Math.max(...bins);
        g.clearRect(0, 0, 256, 48);
        bins.forEach((v, b) => { if (v) g.fillRect(b * 4, 48 - Math.max(2, (v / max) * 46), 3, 48); });
      };
      return cv;
    });
    const meter = K.meter({ label: '엔트로피', kind: 'danger', t: 'ent' });
    const wipes = [wiper(ctx, pxs[0], plain, 'plain'), wiper(ctx, pxs[1], key, 'key'), wiper(ctx, pxs[2], C.xor(plain, key), 'cipher')];

    function readout() {
      const data = [plain, key, C.xor(plain, key)];
      const mx = (at % W) * SC, my = Math.floor(at / W) * SC;
      data.forEach((d, i) => {
        strips[i].update(d.subarray(at, at + 8));
        hists[i].draw(d);
        marks[i].style.left = mx + 'px';
        marks[i].style.top = my + 'px';
        const sx = strips[i].offsetLeft - pxs[i].offsetLeft, sy = strips[i].offsetTop - pxs[i].offsetTop - 4;
        beams[i].firstChild.setAttribute('points', `${mx - 3},${my + SC + 5} ${mx + 8 * SC + 5},${my + SC + 5} ${sx + strips[i].offsetWidth + 4},${sy} ${sx - 4},${sy}`);
      });
      const e = C.entropy(data[2]);
      meter.set(e / 8, e.toFixed(2), e > 7.9 ? 'safe' : 'danger');
    }
    async function apply(burst) {
      const my = ++tok;
      readout();
      wipes[0].to(plain, 'plain');
      wipes[1].to(key, 'key');
      await wipes[2].to(C.xor(plain, key), 'cipher');
      if (my !== tok || mode !== 'rand') return;
      ctx.done();                                 // a random key as long as the data: the result is pure noise
      if (burst) K.burst(pxs[2], { kind: 'safe' });
    }

    const artSeg = K.seg([{ value: 'penguin', icon: '🐧' }, { value: 'heart', icon: '❤️' }, { value: 'doc', icon: '📄' }], 'penguin',
      (v) => { plain = K.art(v); apply(); }, { t: 'art' });
    const keySeg = K.seg([{ value: 'zero', label: '0000…', kind: 'key' }, { value: 'rep', icon: '🔁', label: '반복', kind: 'key' }, { value: 'rand', icon: '🎲', label: '무작위', kind: 'key' }], 'rep',
      (v) => {
        const was = mode;
        mode = v;
        key = v === 'zero' ? new Uint8Array(N) : v === 'rep' ? repKey() : C.rand(N);
        apply(was !== 'rand');
      }, { t: 'key' });

    const eq = h('div', { class: 'ch02-eq' });
    KINDS.forEach((_, i) => { cell(eq, pxs[i], 1, i * 2 + 1); cell(eq, strips[i], 2, i * 2 + 1); cell(eq, hists[i], 3, i * 2 + 1); cell(eq, beams[i], '1 / 3', i * 2 + 1); });
    ['⊕', '='].forEach((s, i) => { cell(eq, h('div', { class: 'ch02-op' }, s), 1, i * 2 + 2); cell(eq, h('div', { class: 'ch02-op ch02-sm' }, s), 2, i * 2 + 2); });
    cell(eq, meter, 4, 5);
    ctx.stage.append(eq);
    ctx.dock.append(artSeg, h('span', { class: 'dock-sep' }), keySeg);
    readout();
  }

  // ── 3. two sectors under the same keystream: C₁ ⊕ C₂ cancels the key and both pictures show through ──
  function sceneReuse(ctx) {
    const dek = C.rand(16), ZERO = new Uint8Array(N);
    const ks = [1, 2].map((s) => { const nonce = new Uint8Array(16); nonce[0] = s; return C.ctr.keystream(N, dek, nonce); });   // real AES-CTR keystreams for sector 1 / 2
    const p1 = K.art('penguin');
    let pic = 'heart', p2 = K.art(pic), fresh = false, attacked = false, leaked = false, busy = false, tok = 0, s;
    const calc = () => {
      const k1 = ks[0], k2 = fresh ? ks[1] : ks[0], c1 = C.xor(p1, k1), c2 = C.xor(p2, k2);
      return { k1, k2, c1, c2, x: C.xor(c1, c2), ghost: C.xor(p1, p2), rest: C.xor(k1, k2) };
    };
    s = calc();

    const thumb = (kind, chip) => { const px = K.pixels(ZERO, { kind, scale: 1 }); px.wrap = h('div', { class: 'ch02-th' }, px, chip ? h('span', { class: 'tag k-tweak ch02-sec' }, chip) : null); return px; };
    const big = (t, badge, kind, ph) => { const px = K.pixels(ZERO, { kind: 'cipher', scale: 2, t }); px.wrap = h('div', { class: 'ch02-big' }, px, K.tag(badge, kind), ph ? h('div', { class: 'ch02-ph' }, ph) : null); return px; };
    const tP1 = thumb('plain'), tK1 = thumb('key', '#1'), tP2 = thumb('plain'), tK2 = thumb('key', '#2'), tG = thumb('plain'), tR = thumb('key');
    const bC1 = big('c1', '💽 #1', 'tweak'), bC2 = big('c2', '💽 #2', 'tweak'), bX = big('x', '🦹', 'danger', '🦹');
    tP1.update(p1); tK1.update(s.k1, 'key'); bC1.update(s.c1);
    const wP2 = wiper(ctx, tP2, p2, 'plain'), wK2 = wiper(ctx, tK2, s.k2, 'key'), wC2 = wiper(ctx, bC2, s.c2, 'cipher');
    const wG = wiper(ctx, tG, ZERO, 'plain'), wR = wiper(ctx, tR, ZERO, 'key'), wX = wiper(ctx, bX, ZERO, 'cipher');

    const rec = (a, b) => h('div', { class: 'ch02-rec' }, a.wrap, h('span', '⊕'), b.wrap);
    const rec3 = rec(tG, tR), badge = h('b'), link = h('div', { class: 'ch02-link' }, badge);
    const root = h('div', { class: 'ch02-reuse' });
    cell(root, h('div', { class: 'ch02-linkrow' }, link), 1, '1 / 4');
    [rec(tP1, tK1), rec(tP2, tK2), rec3].forEach((r, i) => cell(root, r, 2, i * 2 + 1));
    [0, 1, 2].forEach((i) => cell(root, h('div', { class: 'ch02-down' }, '▼'), 3, i * 2 + 1));
    [bC1, bC2, bX].forEach((b, i) => cell(root, b.wrap, 4, i * 2 + 1));
    cell(root, h('div', { class: 'ch02-op' }, '⊕'), 4, 2);
    cell(root, h('div', { class: 'ch02-op' }, '='), 4, 4);

    function paint() {
      root.classList.toggle('fresh', fresh);
      link.className = 'ch02-link k-' + (fresh ? 'safe' : 'danger');       // are the two keystreams the same?
      badge.textContent = fresh ? '≠' : '=';
      rec3.classList.toggle('wait', !attacked);
      bX.wrap.classList.toggle('wait', !attacked);
      attack.disabled = busy;
      freshTg.disabled = busy || !leaked;                                   // the cure is offered once the leak has been seen
      freshTg.classList.toggle('ch02-nudge', leaked && !fresh && !busy);
      picSeg.lock(busy);
    }
    const undecided = () => { bX.wrap.classList.remove('leak', 'safe'); tR.wrap.classList.remove('zero'); };
    function settle() {
      bX.wrap.classList.add(fresh ? 'safe' : 'leak');
      tR.wrap.classList.toggle('zero', !fresh);                             // K ⊕ K = 0
      if (!fresh) { leaked = true; paint(); }                               // beat 1: the thief sees both pictures without any key
      else if (leaked) ctx.done();                                          // beat 2: a keystream per sector leaves him only noise
    }
    async function refresh(pop) {
      const my = ++tok;
      s = calc();
      paint();
      wP2.to(p2, 'plain'); wK2.to(s.k2, 'key'); wC2.to(s.c2, 'cipher');
      if (!attacked) return;
      undecided();
      wG.to(s.ghost, 'plain'); wR.to(s.rest, 'key');
      await wX.to(s.x, fresh ? 'cipher' : 'plain');
      if (my !== tok) return;
      settle();
      if (pop) K.burst(bX, { kind: fresh ? 'safe' : 'danger', n: 22 });
    }

    const attack = K.button('C₁ ⊕ C₂', async () => {
      if (busy) return;
      busy = true; attacked = false; tok++;
      undecided();
      wX.set(ZERO, 'cipher');
      paint();
      const fly = (a, b, kind) => ctx.fly(a, b, { kind, ms: 560 });
      await Promise.all([fly(bC1, bX, 'cipher'), fly(bC2, bX, 'cipher'), fly(tP1, tG, 'plain'), fly(tP2, tG, 'plain'), fly(tK1, tR, 'key'), fly(tK2, tR, 'key')]);
      attacked = true;
      wG.set(s.ghost, 'plain'); wR.set(s.rest, 'key');
      paint();
      if (!fresh) { tR.wrap.classList.add('zero'); K.burst(tR, { kind: 'key', n: 22 }); }   // the two keystreams annihilate
      await wX.to(s.x, fresh ? 'cipher' : 'plain', 520);
      busy = false;
      paint();
      settle();
      K.burst(bX, { kind: fresh ? 'safe' : 'danger', n: 22 });
    }, { icon: '🦹', kind: 'danger', t: 'xor' });
    const freshTg = K.toggle('섹터별 키스트림', false, (v) => { if (busy) return freshTg.set(fresh, true); fresh = v; refresh(true); }, { t: 'fresh', kind: 'tweak' });
    const picSeg = K.seg([{ value: 'heart', icon: '❤️' }, { value: 'skull', icon: '💀' }, { value: 'doc', icon: '📄' }], 'heart',
      (v) => { if (busy) return picSeg.set(pic, true); pic = v; p2 = K.art(v); refresh(); }, { t: 'pic' });

    ctx.stage.append(root);
    ctx.dock.append(attack, freshTg, h('span', { class: 'dock-sep' }), picSeg);
    paint();
  }

  // ── 4. every key bit doubles the haystack: a cracker that tries 10⁹ keys a second against keys of 4 … 128 bits ──
  // key number → cell in Z-order (bit 0 picks the column half, bit 1 the row half, …): the keys of an (n-1)-bit key are
  // then exactly the first half of the n-bit square, so the previous key space always sits inside the next one.
  const MX = new Uint8Array(16384), MY = new Uint8Array(16384);
  for (let i = 0; i < 16384; i++) for (let b = 0; b < 7; b++) { MX[i] |= ((i >> (2 * b)) & 1) << b; MY[i] |= ((i >> (2 * b + 1)) & 1) << b; }
  const ZAT = new Uint16Array(16384);                                    // cell (x, y) → key number
  for (let i = 0; i < 16384; i++) ZAT[MY[i] * 128 + MX[i]] = i;

  function sceneSpace(ctx) {
    const SIZES = [4, 8, 16, 32, 64, 128], RATE = 1e9, S = 384, CW = 7, MAXB = 128;
    const plain = K.art('penguin'), nonce = new Uint8Array(16), known = plain.subarray(0, 16);
    const bitsFor = (sec) => Math.log2(sec * RATE);                       // key bits that last `sec` seconds
    const LAND = [['1초', 1], ['1일', 86400], ['1년', 31557600], ['🌌 우주 나이', K.UNIVERSE_SEC]];
    const FREE = [36, 48, 76], FRESH = [78, 98, 142], TRIED = [158, 50, 58], HEAD = [255, 255, 255], KEY = K.RGB.key, INK = 'rgba(228,236,249,';
    let n = 4, frac = 0.6, key = null, keyVal = 0, cipher = null, state = 'idle', run = null, tok = 0, lastCand = -1, tickNo = 0, grew = false;

    const cv = h('canvas', { class: 'ch02-cv', width: S * 2, height: S * 2, style: { width: S + 'px', height: S + 'px' }, t: 'space' }), g = cv.getContext('2d');
    g.scale(2, 2);
    const off = h('canvas', { width: 128, height: 128 }), og = off.getContext('2d'), oim = og.createImageData(128, 128);
    const pow = h('div', { class: 'ch02-pow mono' }), cnt = h('div', { class: 'ch02-cnt mono' }), thief = h('div', { class: 'ch02-thief' }, '🦹'), rate = K.tag('', 'danger');
    const meter = K.meter({ label: '🦹', kind: 'danger' });
    const px = K.pixels(new Uint8Array(N), { kind: 'cipher', scale: 2, t: 'target' }), pw = wiper(ctx, px, new Uint8Array(N), 'cipher');
    const lock = h('div', { class: 'ch02-lock' }), target = h('div', { class: 'ch02-target' }, px, lock);
    const cells = Array.from({ length: MAXB }, () => h('i')), pill = h('div', { class: 'ch02-pill mono' }), reachEl = h('div', { class: 'ch02-reach' }, '🦹');
    const ticks = SIZES.map((v) => h('div', { class: 'ch02-tick mono', style: { left: v * CW + 'px' } }, String(v)));
    const ruler = h('div', { class: 'ch02-ruler' },
      LAND.map(([label, sec], i) => h('div', { class: 'ch02-flag' + (i === 3 ? ' uni' : ''), style: { left: bitsFor(sec) * CW + 'px' } }, label)),
      h('div', { class: 'ch02-strip' }, cells),
      h('div', { class: 'ch02-zone', style: { '--u': bitsFor(K.UNIVERSE_SEC) * CW + 'px' } }),
      ticks, pill, reachEl);

    const candKey = (i) => { const kk = new Uint8Array(16); kk[14] = i >> 8; kk[15] = i & 255; return kk; };
    /** a new secret n-bit key (zero-padded to an AES key) sitting at fraction f of the counting order, and the picture encrypted under it */
    function arm(f = 0.45 + Math.random() * 0.4) {
      const total = 2 ** n;
      if (n <= 16) { keyVal = Math.min(total - 1, Math.floor(f * total)); key = candKey(keyVal); }
      else {
        const nb = n / 8, top = Math.min(65535, Math.floor(f * 65536));
        key = new Uint8Array(16);
        key.set(C.rand(nb), 16 - nb);
        key[16 - nb] = top >> 8; key[17 - nb] = top & 255;
        keyVal = 0;
        for (let i = 16 - nb; i < 16; i++) keyVal = keyVal * 256 + key[i];
      }
      frac = keyVal / total;
      cipher = C.ctr.xcrypt(plain, key, nonce);
      pw.set(cipher, 'cipher');
      run = null; lastCand = -1;
    }
    /** one real trial: decrypt the first block with candidate key i and compare with a known patch of the picture */
    function tryKey(i) {
      const ksb = C.aes.encryptBlock(nonce, C.aes.expandKey(candKey(i)));
      for (let j = 0; j < 16; j++) if ((cipher[j] ^ ksb[j]) !== known[j]) return false;
      return true;
    }

    const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
    const ring = (x, y, r, col) => { x = Math.max(r + 3, Math.min(S - r - 3, x)); y = Math.max(r + 3, Math.min(S - r - 3, y)); g.shadowColor = col; g.shadowBlur = 10; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); g.shadowBlur = 0; };
    function drawSpace() {
      const total = 2 ** n, tried = run ? run.tried : 0;
      const bits = Math.min(n, 14), count = 2 ** bits, per = total / count;          // cells on screen · keys per cell
      const cols = 2 ** Math.ceil(bits / 2), rows = 2 ** Math.floor(bits / 2), cw = S / cols, rh = S / rows, small = Math.min(cw, rh) < 20;
      const swap = n > 14 && n % 2 === 1, X = (i) => (swap ? MY[i] : MX[i]), Y = (i) => (swap ? MX[i] : MY[i]);
      const done = Math.floor(tried / per), sec = Math.floor(frac * count);
      const at = run && state !== 'found' ? (n <= 16 ? Math.floor((tried - 1) / per) : done) : -1;      // where the cracker is
      const fresh = grew ? count / 2 : Infinity;                                     // the half the newest bit just added
      const colour = (i) => (i === sec ? KEY : i === at && state === 'run' ? HEAD : i < done ? TRIED : i >= fresh ? FRESH : FREE);
      g.clearRect(0, 0, S, S);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (bits <= 12) {                                                              // one rounded cell per key
        const gap = cw >= 20 ? 4 : cw >= 8 ? 2 : 1, rad = Math.min(10, cw / 5), font = n > 6 ? 0 : cw >= 90 ? 17 : 10;
        g.font = `700 ${font}px ui-monospace, "SF Mono", Menlo, monospace`;
        for (let i = 0; i < count; i++) {
          const x = X(i) * cw, y = Y(i) * rh, c = colour(i);
          g.fillStyle = rgb(c);
          if (rad >= 2 && g.roundRect) { g.beginPath(); g.roundRect(x + gap / 2, y + gap / 2, cw - gap, rh - gap, rad); g.fill(); } else g.fillRect(x + gap / 2, y + gap / 2, cw - gap, rh - gap);
          if (font) { g.fillStyle = c === KEY || c === HEAD ? '#0a0e16' : INK + '.55)'; g.fillText(i.toString(2).padStart(n, '0'), x + cw / 2, y + rh / 2); }
        }
      } else {                                                                       // a dot matrix; past 14 bits every dot is a block of 2^(n-14) keys
        const d = oim.data;
        for (let i = 0; i < count; i++) { const j = (Y(i) * 128 + X(i)) * 4, c = colour(i); d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; }
        og.putImageData(oim, 0, 0);
        g.imageSmoothingEnabled = false;
        g.drawImage(off, 0, 0, cols, rows, 0, 0, S, S);
        g.fillStyle = '#05070c';
        for (let x = 1; x < cols; x++) g.fillRect(x * cw - 0.5, 0, 1, S);
        for (let y = 1; y < rows; y++) g.fillRect(0, y * rh - 0.5, S, 1);
      }
      if (n > 14) {                                                                  // halving map: each box holds half the keys of the one around it
        let w = S, hh = S;
        g.strokeStyle = INK + '.5)'; g.lineWidth = 1.5;
        for (let dd = 1; dd <= 12; dd++) {
          const wide = (n - dd) % 2 === 0;                                           // which side this halving cuts
          if (wide) w /= 2; else hh /= 2;
          const rx = wide ? w : 0, ry = wide ? 0 : hh, fs = Math.min(30, Math.min(w, hh) * 0.27);   // the half that was cut off: 2^(n-dd) keys
          g.strokeRect(0.75, 0.75, w - 0.75, hh - 0.75);
          if (fs >= 11) { g.font = `800 ${fs}px ui-rounded, -apple-system, "Segoe UI", sans-serif`; g.fillStyle = INK + '.9)'; g.fillText(K.fmt.pow2(n - dd), rx + w / 2, ry + hh / 2); }
        }
      }
      if (small && at >= 0) ring((X(at) + 0.5) * cw, (Y(at) + 0.5) * rh, 8, rgb(K.RGB.danger));
      if (small) ring((X(sec) + 0.5) * cw, (Y(sec) + 0.5) * rh, 9, rgb(KEY));
    }
    function paintRun() {
      const total = 2 ** n, tried = run ? run.tried : 0;
      meter.set(tried / total, K.fmt.num(Math.floor(tried)));
      // the ruler doubles as the race: n cells = the key length, red cells = the key lengths the cracker has already exhausted
      // (tried ≥ 2^k keys), so its front passes the 1초 flag after one second and then needs twice as long for every next cell
      const reach = !run ? 0 : state === 'found' ? n : Math.min(n, tried >= 1 ? Math.floor(Math.log2(tried)) : 0);
      for (let i = 0; i < MAXB; i++) {
        const cls = i >= n ? '' : i < reach ? 'use on' : 'use';
        if (cells[i].className !== cls) cells[i].className = cls;
      }
      reachEl.style.left = reach * CW + 'px';
      reachEl.classList.toggle('on', !!run);
      drawSpace();
    }
    function paint() {
      const secs = 2 ** n / RATE, safe = secs > K.UNIVERSE_SEC;
      pow.textContent = K.fmt.pow2(n);
      cnt.textContent = K.fmt.num(2 ** n);
      pill.textContent = K.fmt.time(secs);
      rate.textContent = (n <= 16 ? '🐢 ' : '') + '10⁹/s';                 // small keys are shown in slow motion
      pill.className = 'ch02-pill mono k-' + (safe ? 'safe' : 'danger');
      pill.style.left = Math.min(MAXB * CW - 32, Math.max(32, n * CW)) + 'px';
      ticks.forEach((el, i) => el.classList.toggle('cur', SIZES[i] === n));
      target.className = 'ch02-target' + (state === 'found' ? ' leak' : state === 'held' && safe ? ' safe' : '');
      lock.textContent = state === 'found' ? '🔓' : '🔒';
      attack.disabled = state === 'morph' || state === 'run';
      paintRun();
    }
    function finish(what) {
      state = what;
      if (what === 'found') { pw.to(plain, 'plain', 420); K.burst(target, { kind: 'danger', n: 24 }); seg.lock(false); }
      else {
        K.kick(thief);
        if (2 ** n / RATE > K.UNIVERSE_SEC) { K.burst(target, { kind: 'safe', n: 24 }); ctx.done(); }     // still locked when the universe ends
      }
      paint();
    }

    ctx.frame((dt) => {
      if (state !== 'run') return;
      dt = Math.min(dt, 0.1);
      run.t += dt;
      tickNo++;
      const total = 2 ** n;
      let hit = false;
      if (n <= 16) {                                                      // small keys: every key is really tried (slowed down so the eye can follow)
        run.acc += (total / (1.4 + n * 0.17)) * dt;
        let quota = Math.min(1600, Math.floor(run.acc));
        run.acc = Math.min(1, run.acc - quota);
        while (quota-- > 0 && !hit && run.tried < total) hit = tryKey(run.tried++);
        const cand = run.tried - 1;
        if (!hit && cand >= 0 && cand !== lastCand) { lastCand = cand; pw.set(C.ctr.xcrypt(cipher, candKey(cand), nonce), 'cipher'); }   // what this wrong key decrypts to
      } else {                                                            // big keys: the counter advances at 10⁹ keys per second
        run.tried = RATE * run.t;
        if (run.tried >= keyVal) { run.tried = keyVal; hit = true; }
        else if (tickNo % 3 === 0) pw.set(C.ctr.xcrypt(cipher, C.rand(16), nonce), 'cipher');
      }
      if (hit) finish('found');
      else if (run.tried >= total || (keyVal / RATE > 30 && run.t > 3.2)) finish('held');
      else paintRun();
    });

    /** walk the key length one bit at a time, so every step is seen to double the space */
    async function setBits(v) {
      const my = ++tok, step = Math.max(18, Math.min(150, 1600 / Math.abs(v - n)));
      state = 'morph'; run = null; grew = false;
      pw.set(cipher, 'cipher');
      paint();
      while (n !== v) {
        await ctx.sleep(step);
        if (my !== tok) return;
        grew = v > n;
        n += grew ? 1 : -1;
        paint();
      }
      if (grew) { await ctx.sleep(Math.max(step, 140)); if (my !== tok) return; grew = false; }
      arm();
      state = 'idle';
      paint();
    }
    cv.addEventListener('click', (e) => {                                 // hide the key anywhere you like
      if (state === 'morph' || state === 'run') return;
      const r = cv.getBoundingClientRect(), bits = Math.min(n, 14), cols = 2 ** Math.ceil(bits / 2), rows = 2 ** Math.floor(bits / 2);
      const x = Math.min(cols - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * cols))), y = Math.min(rows - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * rows)));
      arm((ZAT[y * 128 + x] + (n > 14 ? Math.random() : 0.5)) / (cols * rows));
      state = 'idle';
      paint();
    });
    const seg = K.seg(SIZES.map((v) => ({ value: v, label: String(v) })), n, setBits, { t: 'bits' });
    const attack = K.button('공격', () => {
      if (state === 'morph' || state === 'run') return;
      pw.set(cipher, 'cipher');                                           // same key, same locked picture: a fresh round
      lastCand = -1;
      run = { t: 0, tried: 0, acc: 0 };
      state = 'run';
      paint();
    }, { icon: '🦹', kind: 'danger', t: 'attack' });

    ctx.stage.append(h('div', { class: 'ch02-space' },
      K.row({ class: 'ch02-main' }, cv,
        h('div', { class: 'ch02-hud' }, pow, cnt, h('div', { class: 'ch02-try' }, h('span', { class: 'arrow' }, '➜'), thief, h('span', { class: 'arrow' }, '➜')), rate, meter),
        target),
      ruler));
    ctx.dock.append(h('span', { class: 'ch02-lab' }, '🔑'), seg, h('span', { class: 'dock-sep' }), attack);
    seg.lock(true);                                                       // first watch the 4-bit key fall
    arm();
    paint();
  }

  Lab.chapter({
    id: 'xor', num: 2, group: 1, icon: '⊕', title: 'XOR·키',
    scenes: [
      { id: 'gate', title: '비트', mission: '암호문을 평문으로 되돌려라', insight: '같은 키 두 번 = 원상복구', mount: sceneGate },
      { id: 'hide', title: '숨기기', mission: '그림을 완전히 숨겨라', insight: '키가 무작위여야 숨는다', mount: sceneHide },
      { id: 'reuse', title: '재사용', mission: '키 없이 훔쳐보고 막아라', insight: '키스트림 재사용 = 유출', mount: sceneReuse },
      { id: 'space', title: '키 공간', mission: '우주보다 오래 버텨라', insight: '1비트 = 2배', mount: sceneSpace },
    ],
  });
})();
