/* 05 · XTS 트윅 — inside XTS: a tweak made from the sector number (×α per block), the ⊕T → AES → ⊕T sandwich,
   and what follows from it: ciphertext is tied to its sector, every sector stands alone, and nothing is random. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch05', `
    .ch05-pop { animation: ch05pop .35s; }
    @keyframes ch05pop { 0% { transform: scale(.8); } 60% { transform: scale(1.14); } }
    .ch05-blink { animation: ch05blink .6s; }
    @keyframes ch05blink { 0% { filter: brightness(2.8); } }
    .ch05-pill { padding: 4px 11px; border-radius: 999px; font: 700 13px var(--mono); color: var(--c); border: 1px solid var(--c);
      background: color-mix(in srgb, var(--c) 14%, transparent); white-space: nowrap; }
    .ch05-ar { font-size: 24px; line-height: 1; color: var(--mute); }
    .ch05-count { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font: 800 14px var(--mono); color: var(--c); text-transform: none; letter-spacing: 0; }

    /* 1 · tweak */
    .ch05-tw { display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .ch05-top { display: flex; align-items: center; gap: 18px; }
    .ch05-pipe { display: flex; align-items: center; gap: 11px; }
    .ch05-node { width: 84px; height: 84px; border-radius: 16px; display: grid; place-items: center; align-content: center; gap: 3px; color: var(--c);
      border: 2px solid var(--c); background: color-mix(in srgb, var(--c) 14%, var(--panel)); transition: box-shadow .2s, background .2s; }
    .ch05-node b { font: 800 32px/1 var(--mono); }
    .ch05-node small { font: 700 12px/1 var(--font); opacity: .8; }
    .ch05-node.hot { box-shadow: 0 0 20px var(--c); background: color-mix(in srgb, var(--c) 32%, var(--panel)); }
    .ch05-aes { display: flex; flex-direction: column; align-items: center; gap: 5px; }
    .ch05-aes .ch05-node { color: var(--text); border-color: var(--meta); }
    .ch05-aes .ch05-node b { font-size: 22px; }
    .ch05-aes i { font-style: normal; color: var(--key); font-size: 15px; line-height: 1; }
    .ch05-pips { margin-left: auto; display: inline-flex; gap: 4px; }
    .ch05-pips i { width: 9px; height: 9px; border-radius: 2px; background: var(--line); transition: all .2s; }
    .ch05-pips i.on { background: var(--tweak); box-shadow: 0 0 6px var(--tweak); }
    .ch05-down { align-self: center; font-size: 24px; line-height: 1; color: var(--mute); transform: rotate(90deg); }
    .ch05-lad { position: relative; }
    .ch05-lad canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    .ch05-lad .tag { position: absolute; left: 0; min-width: 40px; justify-content: center; font-size: 12px; }
    .ch05-lad .tag.old { opacity: .55; }
    .ch05-tl { position: absolute; left: 44px; font: 700 10px/1 var(--mono); color: var(--tweak); }
    .ch05-xa { position: absolute; left: 44px; display: flex; flex-direction: column; align-items: center; font: 800 13px/1.1 var(--mono); color: var(--tweak); }

    /* 2 · sandwich */
    .ch05-sw { display: flex; flex-direction: column; gap: 12px; }
    .ch05-lane, .ch05-bar { display: grid; grid-template-columns: 76px auto; align-items: center; gap: 10px; }
    .ch05-lane { padding: 0 13px; }
    .ch05-bar { padding: 9px 12px; border-radius: 9px; border: 1.5px solid color-mix(in srgb, var(--c) 55%, var(--line));
      background: color-mix(in srgb, var(--c) 12%, var(--panel)); transition: box-shadow .2s, background .2s; }
    .ch05-bar.top { border-radius: 30px 30px 9px 9px; }
    .ch05-bar.bot { border-radius: 9px 9px 30px 30px; }
    .ch05-bar.hot { background: color-mix(in srgb, var(--c) 28%, var(--panel)); box-shadow: 0 0 24px color-mix(in srgb, var(--c) 60%, transparent); }
    .ch05-op { display: flex; align-items: center; justify-content: flex-end; gap: 6px; font: 800 24px/1 var(--mono); color: var(--c); }
    .ch05-op small { font: 700 12px/1 var(--mono); padding: 3px 6px; border-radius: 6px; background: color-mix(in srgb, var(--c) 20%, transparent); }
    .ch05-op.aes { font-size: 15px; gap: 4px; }
    .ch05-lab { justify-self: end; font: 800 22px/1 var(--mono); color: var(--c); padding-right: 6px; }
    .ch05-dir { justify-self: end; padding-right: 9px; color: var(--mute); font-size: 13px; transition: transform .3s, color .3s; }
    .ch05-sw.up .ch05-dir { transform: rotate(180deg); }
    .ch05-sw.run .ch05-dir { color: var(--text); }
    .ch05-sw .hx.off { background: transparent; box-shadow: inset 0 0 0 1px var(--line); }
    .ch05-sw .hx.scan { background: #fff; color: #05070c; }
    .ch05-res { align-items: stretch; gap: 10px; }
    .ch05-rrow { display: grid; grid-template-columns: 38px auto; align-items: center; gap: 8px; }
    .ch05-rrow > span { justify-self: end; }
    .ch05-rrow b { font: 800 18px/1 var(--mono); color: var(--plain); padding-right: 4px; }
    .ch05-empty .hx { color: transparent; background: transparent; box-shadow: inset 0 0 0 1px var(--line); }
    .ch05-neq { text-align: center; font: 800 26px/1 var(--mono); color: var(--line); padding-left: 46px; transition: color .3s, text-shadow .3s; }
    .ch05-neq.on { color: var(--text); text-shadow: 0 0 12px var(--text); }
    .ch05-out { display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .ch05-out > .ch05-rrow { padding: 0 13px; }

    /* 3 · move */
    .ch05-mid { display: flex; flex-direction: column; align-items: center; gap: 10px; width: 92px; }
    .ch05-seen::after { font-weight: 800; }
    .ch05-seen.ecb::after { content: "✗"; color: var(--danger); }   /* the attacker moved the coin */
    .ch05-seen.xts::after { content: "≠"; color: var(--tweak); }    /* wrong sector# → garbage */

    /* 4 · access */
    .ch05-ov { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(8, 1fr); grid-template-rows: repeat(8, 1fr); pointer-events: none; }
    .ch05-ov i { position: relative; }
    .ch05-ov i.hit { animation: ch05hit .6s; }
    @keyframes ch05hit { 0% { background: #fff; } 100% { background: transparent; } }
    .ch05-ov i.mark { box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .92); }
    .ch05-ov.chain i::after { content: ""; position: absolute; left: 100%; top: 50%; width: 10px; height: 3px; margin: -1.5px 0 0 -5px; border-radius: 2px;
      background: #fff; box-shadow: 0 0 4px #000; opacity: .8; z-index: 1; }
    .ch05-ov.chain i:nth-child(8n)::after { left: auto; right: 0; width: 5px; margin-left: 0; }
    .ch05-ov.chain i:nth-child(8n+1)::before { content: ""; position: absolute; left: 0; top: 50%; width: 5px; height: 3px; margin-top: -1.5px; border-radius: 2px;
      background: #fff; box-shadow: 0 0 4px #000; opacity: .8; }
    .ch05-ov.chain i:first-child::before, .ch05-ov.chain i:last-child::after { display: none; }

    /* 5 · same */
    .ch05-snaps { display: flex; flex-direction: column; align-items: center; gap: 7px; }
    .ch05-snaps > span { font-size: 18px; line-height: 1; }
    .ch05-sign { font: 800 30px/1 var(--mono); color: var(--mute); transition: color .25s, text-shadow .25s; }
    .ch05-sign.on { color: var(--danger); text-shadow: 0 0 14px var(--danger); }
  `);

  // one toy disk key for the whole chapter: K1 encrypts the data, K2 turns sector numbers into tweaks
  const K1 = C.unhex('00112233445566778899aabbccddeeff'), K2 = C.unhex('0f1e2d3c4b5a69788796a5b4c3d2e1f0');
  const hex2 = (b) => b.toString(16).padStart(2, '0');
  const chr = (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '·');
  const sec = (a, s) => a.subarray(s * 256, s * 256 + 256);
  /** screen rect of sector tile s inside a K.pixels picture (for K.fly / K.burst) */
  const tileRect = (px, s) => {
    const r = px.canvas.getBoundingClientRect(), q = K.img.sectorRect(s), k = r.width / 128;
    return { left: r.left + q.x * k, top: r.top + q.y * k, width: 16 * k, height: 16 * k };
  };
  const arrow = () => h('div', { class: 'ch05-ar' }, '➜');

  // ── 1. sector# → AES(K₂) → T₀ → ×α → T₁ → … → T₁₅: one sector's tweak ladder, with the previous sector's below it ──
  // ladder geometry: 16 rows (T_j seasons block j of the sector) × 128 bits, most significant bit on the left,
  // so ×α = every bit one step to the left; a 1 falling off the left end flips the four 0x87 bits at the right end
  const LX = 78, LP = 7, LC = 6, LR = 8, LH = 6, LY = [4, 154], LW = LX + 128 * LP + 4, LHT = LY[1] + 16 * LR + 4;
  const G87 = [120, 125, 126, 127];                    // 0x87 = 1000 0111 in the lowest byte
  const bitsOf = (t) => Array.from({ length: 128 }, (_, k) => (t[15 - (k >> 3)] >> (7 - (k & 7))) & 1);
  const VIO = '167,139,250', INK = '228,236,249';

  function sceneTweak(ctx) {
    let sector = 0, T = C.xts.tweaks(K2, 0, 16), prev = null, prevSec = -1, shown = 16, slide = 0, hot = -1, run = 0;
    const seen = new Set([0]);
    // the map: every 16×16 tile is one sector's seasoning — row j of the tile is T_j
    const mapData = new Uint8Array(128 * 128);
    const stamp = () => { const r = K.img.sectorRect(sector); for (let j = 0; j < 16; j++) mapData.set(T[j], (r.y + j) * 128 + r.x); };
    const map = K.pixels(mapData, { scale: 1.5, kind: 'tweak', grid: 16, t: 'map', onPick: (x, y) => pick(K.img.sectorAt(x, y)) });
    const pips = h('span', { class: 'ch05-pips' }, Array.from({ length: 4 }, () => h('i')));
    const showMap = () => {
      stamp();
      map.update(mapData);
      map.clearBoxes();
      const r = K.img.sectorRect(sector);
      map.box(r.x, r.y, 16, 16);
      [...pips.children].forEach((p, i) => p.classList.toggle('on', i < seen.size));
    };

    const num = h('b', '0');
    const secNode = h('div', { class: 'ch05-node k-tweak' }, h('small', '섹터#'), num);
    const aesNode = h('div', { class: 'ch05-node' }, h('b', 'AES'));

    // the ladders: this sector on top (fed by AES), the sector before it underneath
    const cv = h('canvas', { width: LW * 2, height: LHT * 2 }), g = cv.getContext('2d');
    const tagA = K.tag('#0', 'tweak'), tagB = K.tag('', 'tweak');
    tagA.style.top = LY[0] + 8 * LR - 11 + 'px';
    tagB.style.top = LY[1] + 8 * LR - 11 + 'px';
    tagB.classList.add('old');
    const lab = (txt, j) => h('span', { class: 'ch05-tl', style: { top: LY[0] + j * LR - 2 + 'px' } }, txt);
    const lad = h('div', { class: 'ch05-lad', t: 'ladder', style: { width: LW + 'px', height: LHT + 'px' } },
      cv, tagA, tagB, lab('T₀', 0), h('span', { class: 'ch05-xa', style: { top: LY[0] + 3 * LR + 'px' } }, '×α', h('span', '↓'), h('span', '↓')), lab('T₁₅', 15));
    function ladder(y0, Ts, n, u, a) {
      const B = Ts ? Ts.map(bitsOf) : null;
      for (let j = 0; j < 16; j++) {
        const y = y0 + j * LR, on = B && j < n;
        for (let k = 0; k < 128; k++) {
          g.fillStyle = `rgba(${VIO},${on ? (B[j][k] ? a : 0.13 * a) : 0.05})`;
          g.fillRect(LX + k * LP, y, LC, LH);
        }
        if (on && j > 0 && B[j - 1][0]) {               // the row above lost a 1 off its left end → ⊕87 on this row's right end
          g.fillStyle = `rgba(${VIO},${a})`;
          g.beginPath(); g.arc(LX - 5, y + LH / 2, 2.5, 0, 6.2832); g.fill();
          g.strokeStyle = `rgba(${INK},${(j === hot && a === 1 ? 1 : 0.45) * a})`;
          g.lineWidth = 1;
          G87.forEach((k) => g.strokeRect(LX + k * LP - 0.5, y - 0.5, LC + 1, LH + 1));
        }
      }
      if (B && u > 0 && n > 0 && n < 16) {             // the row being born: a copy of the one above sliding one step down-left
        g.fillStyle = `rgba(${VIO},${a})`;
        for (let k = 0; k < 128; k++) if (B[n - 1][k]) g.fillRect(LX + (k - u) * LP, y0 + (n - 1 + u) * LR, LC, LH);
      }
    }
    function draw() {
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.clearRect(0, 0, LW, LHT);
      ladder(LY[0], T, shown, slide, 1);
      ladder(LY[1], prev, prev ? 16 : 0, 0, 0.5);
    }
    const rowRect = (j) => {
      const r = cv.getBoundingClientRect(), k = r.width / LW;
      return { left: r.left + LX * k, top: r.top + (LY[0] + j * LR) * k, width: 128 * LP * k, height: LR * k };
    };
    async function pick(s) {
      s = ((s % 64) + 64) % 64;
      const id = ++run;
      if (s !== sector) { prev = T; prevSec = sector; }
      sector = s;
      T = C.xts.tweaks(K2, s, 16);
      seen.add(s);
      num.textContent = s;
      tagA.textContent = '#' + s;
      tagB.textContent = prevSec >= 0 ? '#' + prevSec : '';
      tagB.style.visibility = prevSec >= 0 ? '' : 'hidden';
      shown = 0; slide = 0; hot = -1;
      showMap();
      draw();
      K.kick(secNode, 'ch05-pop');
      await ctx.fly(tileRect(map, s), secNode, { kind: 'tweak', ms: 170, w: 30, h: 30 });
      if (id !== run) return;
      await ctx.fly(secNode, aesNode, { kind: 'tweak', text: '#' + s, ms: 200, w: 50, h: 28 });
      if (id !== run) return;
      aesNode.classList.add('hot');
      await ctx.sleep(120);
      aesNode.classList.remove('hot');
      if (id !== run) return;
      await ctx.fly(aesNode, rowRect(0), { kind: 'tweak', ms: 220, w: 90, h: 16 });
      if (id !== run) return;
      shown = 1;
      draw();
      for (let n = 1; n < 16; n++) {                   // ×α, fifteen times
        await ctx.tween(130, (u) => { if (id === run) { slide = u; draw(); } }, K.ease.out);
        if (id !== run) return;
        slide = 0; shown = n + 1; hot = n;
        draw();
      }
      hot = -1;
      draw();
      if (seen.size >= 4) { K.burst(lad, { kind: 'tweak', n: 20 }); ctx.done(); }
    }

    showMap();
    draw();
    tagB.style.visibility = 'hidden';
    ctx.stage.append(h('div', { class: 'ch05-tw' },
      h('div', { class: 'ch05-top' },
        K.card({ t: ['💽', pips] }, map),
        h('div', { class: 'ch05-pipe' }, secNode, arrow(),
          h('div', { class: 'ch05-aes' }, aesNode, h('i', '▲'), h('span', { class: 'ch05-pill k-key' }, '🔑 K₂')), h('div', { class: 'ch05-down' }, '➜'))),
      K.card(null, lad)));
    ctx.dock.append(K.button('', () => pick(sector - 1), { icon: '−', t: 'sec-prev' }), K.tag('섹터#', 'tweak'), K.button('', () => pick(sector + 1), { icon: '+', t: 'sec-next' }));
  }

  // ── 2. one block through the sandwich: ⊕T → AES(K₁) → ⊕T, and back ──
  function sceneXex(ctx) {
    const P = C.utf8('MY SECRET DIARY!'), rk = C.aes.expandKey(K1), SECS = [7, 8];
    let sector = SECS[0], T = C.xts.tweaks(K2, sector, 1)[0], busy = false, locked = false, opened = false;
    const slots = {};
    const row = (kind, ascii) => {
      const cells = Array.from({ length: 16 }, () => h('span', { class: 'hx off k-' + kind }));
      const r = {
        el: h('div', { class: 'hex hex-l', style: { '--cols': 16 } }, cells), cells,
        put(i, b, flash) { cells[i].textContent = ascii ? chr(b) : hex2(b); cells[i].classList.remove('off'); if (flash) K.kick(cells[i], 'flash'); },
        fill(d, flash) { for (let i = 0; i < 16; i++) r.put(i, d[i], flash); },
        clear() { cells.forEach((c) => { c.textContent = ''; c.classList.add('off'); }); },
      };
      return r;
    };
    const rP = row('plain', true), rT1 = row('tweak'), rX = row('meta'), rK = row('key'), rY = row('meta'), rT2 = row('tweak'), rC = row('cipher');
    rP.fill(P); rT1.fill(T); rT2.fill(T); rK.fill(K1);

    const sn1 = h('small'), sn2 = h('small'), aesLab = h('span', 'AES');
    const bar1 = h('div', { class: 'ch05-bar top k-tweak' }, h('span', { class: 'ch05-op' }, '⊕', sn1), rT1.el);
    const barK = h('div', { class: 'ch05-bar k-key' }, h('span', { class: 'ch05-op aes' }, aesLab, '🔑'), rK.el);
    const bar2 = h('div', { class: 'ch05-bar bot k-tweak' }, h('span', { class: 'ch05-op' }, '⊕', sn2), rT2.el);
    const lane = (lab, r) => h('div', { class: 'ch05-lane' }, lab, r.el);
    const dir = () => h('span', { class: 'ch05-dir' }, '▼');
    const sw = h('div', { class: 'ch05-sw' },
      lane(h('span', { class: 'ch05-lab k-plain' }, 'P'), rP), bar1, lane(dir(), rX), barK, lane(dir(), rY), bar2, lane(h('span', { class: 'ch05-lab k-cipher' }, 'C'), rC));

    // what each sector made of the very same P
    const slotEl = {};
    SECS.forEach((s) => { slotEl[s] = K.bytes(new Uint8Array(16), { cols: 8, kind: 'cipher', t: 'slot-' + s }); slotEl[s].classList.add('ch05-empty'); });
    const neq = h('div', { class: 'ch05-neq' }, '≠');
    // the same P goes in above; the 💽 holds only what is written to the two sectors
    const res = h('div', { class: 'ch05-out' },
      h('div', { class: 'ch05-rrow' }, h('b', 'P'), K.bytes(P, { ascii: true, cols: 8, kind: 'plain' })),
      h('div', { class: 'ch05-down' }, '➜'),
      K.card({ t: '💽', class: 'ch05-res' },
        h('div', { class: 'ch05-rrow' }, K.tag('#' + SECS[0], 'tweak'), slotEl[SECS[0]]), neq,
        h('div', { class: 'ch05-rrow' }, K.tag('#' + SECS[1], 'tweak'), slotEl[SECS[1]])));

    const paint = () => {
      sn1.textContent = sn2.textContent = '#' + sector;
      SECS.forEach((s, i) => {
        if (!slots[s]) return;
        slotEl[s].classList.remove('ch05-empty');
        slotEl[s].update(slots[s], { diff: slots[SECS[1 - i]] || null });
      });
      neq.classList.toggle('on', !!(slots[SECS[0]] && slots[SECS[1]]));
      enc.disabled = busy;
      dec.disabled = busy || !locked;
    };
    const setDir = (up) => { sw.classList.toggle('up', up); aesLab.textContent = up ? 'AES⁻¹' : 'AES'; };
    // ⊕ works byte by byte; AES swallows the whole block at once
    async function xorScan(bar, src, tw, dst, out) {
      bar.classList.add('hot');
      for (let i = 0; i < 18; i++) {                    // a scan head two columns wide: byte ⊕ byte → byte
        for (const r of [src, tw]) {
          if (i < 16) r.cells[i].classList.add('scan');
          if (i > 1) r.cells[i - 2].classList.remove('scan');
        }
        if (i < 16) dst.put(i, out[i], true);
        await ctx.sleep(30);
      }
      bar.classList.remove('hot');
    }
    async function mash(src, dst, out) {
      barK.classList.add('hot');
      src.cells.forEach((c) => c.classList.add('scan'));
      for (let i = 0; i < 16; i++) { K.kick(rK.cells[i], 'flash'); await ctx.sleep(20); }
      src.cells.forEach((c) => c.classList.remove('scan'));
      dst.fill(out, true);
      await ctx.sleep(240);
      barK.classList.remove('hot');
    }
    const check = () => { if (opened && slots[SECS[0]] && slots[SECS[1]]) ctx.done(); };
    async function encrypt() {
      if (busy) return;
      busy = true; locked = false;
      setDir(false);
      sw.classList.add('run');
      rX.clear(); rY.clear(); rC.clear();
      paint();
      const X = C.xor(P, T), Y = C.aes.encryptBlock(X, rk), Ct = C.xor(Y, T);
      await xorScan(bar1, rP, rT1, rX, X);
      await mash(rX, rY, Y);
      await xorScan(bar2, rY, rT2, rC, Ct);
      await ctx.fly(rC.el, slotEl[sector], { kind: 'cipher', ms: 420 });
      slots[sector] = Ct;
      busy = false; locked = true;
      sw.classList.remove('run');
      paint();
      check();
    }
    async function decrypt() {
      if (busy || !locked) return;
      busy = true;
      setDir(true);
      sw.classList.add('run');
      rP.clear(); rX.clear(); rY.clear();
      paint();
      const Ct = slots[sector], Y = C.xor(Ct, T), X = C.aes.decryptBlock(Y, rk), back = C.xor(X, T);
      await ctx.sleep(250);
      await xorScan(bar2, rC, rT2, rY, Y);
      await mash(rY, rX, X);
      await xorScan(bar1, rX, rT1, rP, back);
      busy = false; opened = true;
      sw.classList.remove('run');
      K.burst(rP.el, { kind: 'plain', n: 20 });
      paint();
      check();
    }
    const seg = K.seg(SECS.map((s) => ({ value: s, label: '#' + s, kind: 'tweak' })), sector, (v) => {
      if (busy) return seg.set(sector, true);
      if (v === sector) return;
      sector = v;
      T = C.xts.tweaks(K2, sector, 1)[0];
      rT1.fill(T, true); rT2.fill(T, true);
      if (locked) {                                    // same P, new sector: everything below the first ⊕ changes
        const X = C.xor(P, T), Y = C.aes.encryptBlock(X, rk);
        setDir(false);
        rX.fill(X, true); rY.fill(Y, true);
        slots[sector] = C.xor(Y, T);
        rC.fill(slots[sector], true);
      }
      paint();
      check();
    }, { t: 'sec' });
    const enc = K.button('암호화', encrypt, { icon: '🔒', kind: 'primary', t: 'enc' });
    const dec = K.button('복호화', decrypt, { icon: '↩', t: 'dec' });

    ctx.stage.append(sw, res);
    ctx.dock.append(seg, enc, dec);
    paint();
  }

  // ── 3. copy an encrypted sector somewhere else: ECB moves the content, XTS turns it into garbage ──
  const LV = [18, 84, 150, 205, 250];
  const tilePx = (fn) => { const o = new Uint8Array(256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) o[y * 16 + x] = LV[fn(x, y)]; return o; };
  const slotPx = (x, y) => (Math.min(x, y) >= 1 && Math.max(x, y) <= 14 && (x === 1 || x === 14 || y === 1 || y === 14) ? 1 : 0);
  const coinPx = (x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    return d > 6.3 ? slotPx(x, y) : Math.abs(x - 7.5) < 1 && Math.abs(y - 7.5) < 3 ? 1 : d > 4.7 ? 2 : 4;
  };
  const COINS = [9, 10, 11];

  function sceneMove(ctx) {
    // the owner's purse: 64 slots, three coins
    const slotT = tilePx(slotPx), coinT = tilePx(coinPx), raster = new Uint8Array(16384);
    for (let s = 0; s < 64; s++) {
      const r = K.img.sectorRect(s), t = COINS.includes(s) ? coinT : slotT;
      for (let y = 0; y < 16; y++) raster.set(t.subarray(y * 16, y * 16 + 16), (r.y + y) * 128 + r.x);
    }
    const plain0 = K.img.toDisk(raster), coin = sec(plain0, COINS[0]).slice();
    let mode = 'ecb', cipher, plain, src = -1, busy = false, ecbOk = false, xtsBad = false, had = COINS.length;
    let marks = new Map();                            // destination sector → 'danger' (content arrived) | 'tweak' (garbage)
    const store = {};                                 // each mode keeps its own disk, so the picker flips between the two outcomes
    const decSector = (s) => (mode === 'ecb' ? C.ecb.decrypt(sec(cipher, s), K1) : C.xts.decrypt(sec(cipher, s), K1, K2, s));

    const cpx = K.pixels(new Uint8Array(16384), { scale: 3, kind: 'cipher', grid: 16, t: 'cview', onPick: (x, y) => pick(K.img.sectorAt(x, y)) });
    const ppx = K.pixels(new Uint8Array(16384), { scale: 3, grid: 16, t: 'pview' });
    const nCoins = h('span'), purse = h('span', { class: 'ch05-count k-plain' }, '🪙', nCoins);
    const secPill = h('span', { class: 'ch05-pill k-tweak' }, '#');
    const paint = () => {
      cpx.update(K.img.fromDisk(cipher));
      ppx.update(K.img.fromDisk(plain));
      cpx.clearBoxes(); ppx.clearBoxes();
      marks.forEach((kind, s) => { const r = K.img.sectorRect(s); cpx.box(r.x, r.y, 16, 16, kind); ppx.box(r.x, r.y, 16, 16, kind); });
      if (src >= 0) { const r = K.img.sectorRect(src); cpx.box(r.x, r.y, 16, 16, 'text'); ppx.box(r.x, r.y, 16, 16, 'text'); }
      let n = 0;
      for (let s = 0; s < 64; s++) if (C.eq(sec(plain, s), coin)) n++;
      nCoins.textContent = '×' + n;
      if (n !== had) K.kick(purse, 'ch05-pop');
      had = n;
      secPill.style.visibility = mode === 'xts' ? '' : 'hidden';
      undo.disabled = busy || (!marks.size && src < 0);
    };
    const reset = () => {
      plain = plain0.slice();
      cipher = mode === 'ecb' ? C.ecb.encrypt(plain0, K1) : C.xts.encryptDisk(plain0, K1, K2);
      marks = new Map();
      store[mode] = { plain, cipher, marks, pill: '#' };
      src = -1;
      secPill.textContent = '#';
      paint();
    };
    async function pick(s) {
      if (busy) return;
      if (src < 0 || s === src) { src = src < 0 ? s : -1; return paint(); }
      const a = src, want = sec(plain, a).slice(), before = sec(plain, s).slice();
      busy = true;
      paint();
      await ctx.fly(tileRect(cpx, a), tileRect(cpx, s), { kind: 'cipher', ms: 420, text: mode === 'xts' ? '#' + a : '' });
      cipher.set(sec(cipher, a).slice(), s * 256);      // the attacker's whole move: copy 256 bytes it cannot read
      src = -1;
      marks.set(s, 'meta');
      paint();
      await ctx.fly(tileRect(cpx, s), tileRect(ppx, s), { kind: 'plain', ms: 380 });
      plain.set(decSector(s), s * 256);                 // the owner decrypts sector s — with the tweak of s
      const intact = C.eq(sec(plain, s), want);
      marks.set(s, intact ? 'danger' : 'tweak');
      if (mode === 'xts') { secPill.textContent = '#' + a + '≠#' + s; K.kick(secPill); }
      busy = false;
      paint();
      const arrived = intact && !C.eq(before, want);    // the content visibly moved
      if (arrived) K.burst(tileRect(ppx, s), { kind: 'danger', n: 12, spread: 40 });
      if (!intact) K.kick(ppx);
      if (mode === 'ecb' && arrived) ecbOk = true;
      if (mode === 'xts' && !intact) xtsBad = true;
      tick();
      if (ecbOk && xtsBad) ctx.done();
    }
    const seg = K.seg([{ value: 'ecb', label: 'ECB' }, { value: 'xts', label: 'XTS' }], mode, (v) => {
      if (busy) return seg.set(mode, true);
      if (v === mode) return;
      store[mode].pill = secPill.textContent;
      mode = v;
      if (!store[mode]) return reset();
      ({ plain, cipher, marks } = store[mode]);
      src = -1;
      secPill.textContent = store[mode].pill;
      paint();
    }, { t: 'mode' });
    const undo = K.button('', () => { if (!busy) reset(); }, { icon: '↺', t: 'undo' });
    const tick = () => [ecbOk, xtsBad].forEach((ok, i) => seg.children[i].classList.toggle('ch05-seen', ok));
    seg.children[0].classList.add('ecb');
    seg.children[1].classList.add('xts');

    ctx.stage.append(K.card({ t: '🦹', kind: 'danger' }, cpx),
      h('div', { class: 'ch05-mid' }, h('span', { class: 'ch05-pill k-key' }, '🔑'), arrow(), secPill),
      K.card({ t: ['🔓', purse] }, ppx));
    ctx.dock.append(seg, undo);
    reset();
  }

  // ── 4. every sector stands alone: read or rewrite one without touching the rest ──
  function sceneAccess(ctx) {
    const IV = C.unhex('5a'.repeat(16));
    const orig = K.img.toDisk(K.art('penguin')), plain = orig.slice();
    const known = new Uint8Array(64);                  // sectors the OS has read or written (what 🖥 can show)
    const osData = new Uint8Array(16384), seen = new Uint8Array(16384);
    let tool = 'read', busy = false;
    const osKind = (i) => (known[((i >> 11) << 3) + ((i & 127) >> 4)] ? 'plain' : 'free');
    const os = K.pixels(osData, { scale: 1.5, kind: osKind, grid: 16, t: 'os', onPick: (x, y) => act(K.img.sectorAt(x, y)) });
    const showOs = () => {
      const v = new Uint8Array(16384).fill(255);
      for (let s = 0; s < 64; s++) if (known[s]) v.set(sec(seen, s), s * 256);
      os.update(K.img.fromDisk(v));
    };

    const mkDisk = (id, title, chain) => {
      const d = {};
      d.px = K.pixels(new Uint8Array(16384), { scale: 2.5, kind: 'cipher', grid: 16, t: id, onPick: (x, y) => act(K.img.sectorAt(x, y)) });
      const cells = Array.from({ length: 64 }, () => h('i'));
      d.px.appendChild(h('div', { class: 'ch05-ov' + (chain ? ' chain' : '') }, cells));
      const meter = K.meter({ label: 'AES', kind: 'cipher', text: '0' });
      d.card = K.card({ t: ['💽', title] }, d.px, meter);
      d.encAll = () => { d.cipher = chain ? C.cbc.encrypt(plain, K1, IV) : C.xts.encryptDisk(plain, K1, K2); };
      d.view = () => d.px.update(K.img.fromDisk(d.cipher));   // the platter stays ciphertext
      d.cost = (n) => meter.set(n / 1024, String(n));
      d.hit = (s) => { cells[s].classList.add('mark'); K.kick(cells[s], 'hit'); };
      d.unmark = () => cells.forEach((c) => c.classList.remove('mark', 'hit'));
      return d;
    };
    const xts = mkDisk('xdisk', 'XTS', false), chain = mkDisk('cdisk', '⛓ 사슬', true), disks = [xts, chain];

    async function act(s) {
      if (busy) return;
      busy = true;
      paint();
      disks.forEach((d) => d.unmark());
      if (tool === 'read') {                            // either way: one sector in, one sector out
        disks.forEach((d) => { d.hit(s); d.cost(16); });
        await Promise.all(disks.map((d) => ctx.fly(tileRect(d.px, s), tileRect(os, s), { kind: 'plain', ms: 300 })));
        seen.set(C.xts.decrypt(sec(xts.cipher, s), K1, K2, s), s * 256);   // one sector in, one sector out
        known[s] = 1;
        showOs();
        K.kick(os, 'ch05-blink');
        busy = false;
        return paint();
      }
      const p = sec(plain, s);
      for (let i = 0; i < 256; i++) p[i] = 255 - p[i];  // the owner rewrites this one sector
      seen.set(p, s * 256);
      known[s] = 1;
      showOs();
      await Promise.all(disks.map((d) => ctx.fly(tileRect(os, s), tileRect(d.px, s), { kind: 'plain', ms: 300 })));
      xts.cipher.set(C.xts.encrypt(p, K1, K2, s), s * 256);
      xts.view(); xts.hit(s); xts.cost(16);
      // one chain over the whole disk: every later block depends on this one
      const tail = C.cbc.encrypt(plain.subarray(s * 256), K1, s ? chain.cipher.slice(s * 256 - 16, s * 256) : IV);
      for (let i = s; i < 64; i++) {
        chain.cipher.set(sec(tail, i - s), i * 256);
        chain.view(); chain.hit(i); chain.cost((i - s + 1) * 16);
        await ctx.sleep(14);
      }
      busy = false;
      paint();
      if (64 - s >= 8) ctx.done();
    }
    const reset = () => {
      plain.set(orig);
      known.fill(0);
      showOs();
      disks.forEach((d) => { d.encAll(); d.unmark(); d.view(); d.cost(0); });
    };
    const paint = () => { undo.disabled = busy; };
    const seg = K.seg([{ value: 'read', icon: '👁', label: '읽기' }, { value: 'write', icon: '✏️', label: '쓰기' }], tool, (v) => { tool = v; }, { t: 'tool' });
    const undo = K.button('', () => { if (!busy) reset(); }, { icon: '↺', t: 'undo' });

    ctx.stage.append(xts.card, K.card({ t: '🖥' }, os), chain.card);
    ctx.dock.append(seg, undo);
    reset();
  }

  // ── 5. no randomness: same data, same place → same ciphertext, so two snapshots show exactly what changed ──
  function sceneSame(ctx) {
    const orig = K.img.toDisk(K.art('penguin')), plain = orig.slice();
    const snap = C.xts.encryptDisk(orig, K1, K2), disk = snap.slice();
    const edits = new Map();                           // disk byte index → made in secret?
    const found = new Set();                           // changed blocks the attacker has pointed at
    let changed = [];                                  // blocks whose ciphertext differs from the snapshot

    const own = K.pixels(K.art('penguin'), { scale: 2.5, grid: 16, t: 'own', onPick: (x, y) => edit(K.img.blockAt(x, y) * 16 + (y & 3) * 4 + (x & 3)) });
    const pa = K.pixels(K.img.fromDisk(snap), { scale: 1, kind: 'cipher' }), pb = K.pixels(K.img.fromDisk(disk), { scale: 1, kind: 'cipher' });
    let lit = new Uint8Array(16384);                   // raster mask of the changed blocks
    const diff = K.pixels(new Uint8Array(16384), { scale: 2.5, kind: (i) => (lit[i] ? 'danger' : 'cipher'), grid: 16, t: 'diff', onPick: guess });
    const sign = h('div', { class: 'ch05-sign' }, '=');
    const nEdit = h('span'), nBlk = h('span');

    const write = (i, v) => {                          // change one byte, re-encrypt its sector
      const s = i >> 8;
      plain[i] = v;
      disk.set(C.xts.encrypt(sec(plain, s), K1, K2, s), s * 256);
    };
    function paint() {
      const d = new Uint8Array(16384), v = disk.map((b) => b * 0.3);
      changed = [];
      for (let b = 0; b < 1024; b++) {
        if (C.eq(snap.subarray(b * 16, b * 16 + 16), disk.subarray(b * 16, b * 16 + 16))) continue;
        changed.push(b);
        d.fill(255, b * 16, b * 16 + 16);
        v.fill(255, b * 16, b * 16 + 16);
      }
      lit = K.img.fromDisk(d);
      for (const b of found) if (!changed.includes(b)) found.delete(b);
      own.update(K.img.fromDisk(plain));
      pb.update(K.img.fromDisk(disk));
      diff.update(K.img.fromDisk(v));
      own.clearBoxes(); diff.clearBoxes();
      for (const [i, secret] of edits) {
        const b = i >> 4, r = K.img.blockRect(b);
        if (found.has(b)) own.box(r.x - 2, r.y - 2, 8, 8, 'danger'); else if (!secret) own.box(r.x - 1, r.y - 1, 6, 6);
      }
      for (const b of changed) {
        const r = K.img.blockRect(b), bx = diff.box(r.x - 2, r.y - 2, 8, 8, 'danger');
        if (!found.has(b)) bx.classList.add('pulse');
      }
      const next = changed.find((b) => !found.has(b)), hr = next == null ? null : K.img.blockRect(next);
      diff.dataset.hot = hr ? hr.x + 2 + ',' + (hr.y + 2) : '';
      sign.textContent = changed.length ? '≠' : '=';
      sign.classList.toggle('on', changed.length > 0);
      nEdit.textContent = '×' + edits.size;
      nBlk.textContent = '×' + changed.length;
      revert.disabled = !edits.size;
      revert.classList.toggle('pulse', found.size > 0);
    }
    function edit(i) {                                 // a visible edit; clicking the same pixel again writes the original back
      if (plain[i] !== orig[i]) { write(i, orig[i]); edits.delete(i); } else { write(i, orig[i] < 128 ? 250 : 18); edits.set(i, false); }
      paint();
    }
    function secret() {                                // one byte, one grey level: nobody would see it in the picture
      let i;
      do i = Math.floor(Math.random() * 16384); while (edits.has(i));
      write(i, orig[i] + 1);
      edits.set(i, true);
      K.kick(pb, 'ch05-blink');
      paint();
    }
    function guess(x, y) {
      const hit = changed.find((b) => { const r = K.img.blockRect(b); return Math.abs((r.x >> 2) - (x >> 2)) <= 1 && Math.abs((r.y >> 2) - (y >> 2)) <= 1; });
      if (hit == null) return K.kick(diff);
      found.add(hit);
      paint();
      const r = K.img.blockRect(hit), o = own.canvas.getBoundingClientRect(), k = o.width / 128;
      K.burst({ left: o.left + r.x * k, top: o.top + r.y * k, width: 4 * k, height: 4 * k }, { kind: 'danger', n: 14, spread: 50 });
      ctx.done();
    }
    const revert = K.button('되돌리기', () => {
      for (const i of edits.keys()) write(i, orig[i]);
      edits.clear();
      found.clear();
      paint();
    }, { icon: '↩', t: 'revert' });

    ctx.stage.append(
      K.card({ t: ['🐧', h('span', { class: 'ch05-count k-plain' }, '✏️', nEdit)] }, own), arrow(),
      h('div', { class: 'ch05-snaps' }, h('span', '📸'), pa, sign, pb, h('span', '💽')), arrow(),
      K.card({ t: ['🦹', h('span', { class: 'ch05-count k-danger' }, '■', nBlk)], kind: 'danger' }, diff));
    ctx.dock.append(K.button('몰래 수정', secret, { icon: '🎲', t: 'secret' }), revert);
    paint();
  }

  Lab.chapter({
    id: 'xts', num: 5, group: 2, icon: '🎯', title: 'XTS 트윅',
    scenes: [
      { id: 'tweak', title: '트윅', mission: '섹터 바꿔 트윅 흔들기', insight: '섹터마다 다른 양념', mount: sceneTweak },
      { id: 'xex', title: '샌드위치', mission: '두 섹터에서 잠그고 풀기', insight: '⊕T → AES → ⊕T', mount: sceneXex },
      { id: 'move', title: '옮겨심기', mission: 'XTS로 옮겨심기 막기', insight: '자리가 바뀌면 쓰레기', mount: sceneMove },
      { id: 'access', title: '임의 접근', mission: '쓰기 비용 비교하기', insight: '섹터는 서로 독립', mount: sceneAccess },
      { id: 'same', title: '결정적', mission: '바뀐 블록 찾아내기', insight: '내용은 숨기고 변화는 못 숨긴다', mount: sceneSame },
    ],
  });
})();
