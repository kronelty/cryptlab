/* 09 · 누수·변조 — what XTS full-disk encryption does NOT give you:
   two snapshots show what changed (no key needed), nothing notices a flipped bit until a tag is stored per sector,
   an SSD keeps the old copies, and whatever leaves the volume leaves the protection.
   Everything on screen is computed with C on the shared geometry (128×128 picture = 64 sectors × 16 blocks × 16 bytes). */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h, sv = K.s;

  K.css('ch09', `
    .ch09-pop { animation: ch09pop .35s; }
    @keyframes ch09pop { 0% { transform: scale(.7); } 60% { transform: scale(1.16); } }
    .ch09-count { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font: 800 14px var(--mono); color: var(--c); text-transform: none; letter-spacing: 0; }
    .ch09-ar { font-size: 24px; line-height: 1; color: var(--mute); }
    .ch09-mid { display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .ch09-pill { padding: 4px 11px; border-radius: 999px; font: 700 13px var(--mono); color: var(--c); border: 1px solid var(--c);
      background: color-mix(in srgb, var(--c) 14%, transparent); white-space: nowrap; }
    .ch09-badge { margin-left: auto; text-transform: none; letter-spacing: 0; font-size: 12px; }
    .ch09-seen::after { content: "✗"; font-weight: 800; color: var(--danger); }

    /* 1 · diff */
    .ch09-own { position: relative; }
    .ch09-veil { position: absolute; inset: -5px; border-radius: 9px; display: grid; place-items: center; font-size: 110px; line-height: 1; pointer-events: none;
      background: repeating-linear-gradient(135deg, #131c2e 0 14px, #1a2640 14px 28px); border: 1px solid var(--line);
      opacity: 0; transform: scaleY(.02); transform-origin: top; transition: transform .28s, opacity .2s; }
    .ch09-veil.on { opacity: 1; transform: none; }
    .ch09-thump { animation: ch09thump .45s; }
    @keyframes ch09thump { 30% { filter: brightness(2.2); } }
    .ch09-snaps { display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .ch09-snaps > span { font-size: 18px; line-height: 1; letter-spacing: 3px; }
    .ch09-none { border-style: dashed; opacity: .4; }
    .ch09-sign { font: 800 30px/1 var(--mono); color: var(--mute); transition: color .25s, text-shadow .25s; }
    .ch09-sign.on { color: var(--danger); text-shadow: 0 0 14px var(--danger); }
    .ch09-guessrow { display: flex; gap: 10px; }
    .ch09-guess { flex: 1; height: 50px; border-radius: 12px; font-size: 26px; line-height: 1; background: var(--panel2); border: 1px solid var(--line); transition: all .15s; }
    .ch09-guess:disabled { opacity: .25; cursor: default; }
    .ch09-guess:not(:disabled) { border-color: var(--danger); box-shadow: 0 0 12px color-mix(in srgb, var(--danger) 45%, transparent); }
    .ch09-guess:not(:disabled):hover { transform: translateY(-2px); background: color-mix(in srgb, var(--danger) 18%, var(--panel)); }
    .ch09-guess.was { opacity: 1; border-color: #fff; box-shadow: 0 0 16px #fff; background: color-mix(in srgb, #fff 14%, var(--panel)); }
    .ch09-tray { margin-left: 10px; display: inline-flex; gap: 5px; }
    .ch09-tray i { width: 30px; height: 24px; border-radius: 7px; border: 1px dashed var(--line); display: grid; place-items: center; font-style: normal; font-size: 14px; line-height: 1; }
    .ch09-tray i.on { border: 1px solid var(--danger); background: color-mix(in srgb, var(--danger) 16%, transparent); box-shadow: 0 0 8px color-mix(in srgb, var(--danger) 50%, transparent); }

    /* 2 · flip */
    .ch09-lens { position: relative; width: 244px; height: 278px; }
    .ch09-lens > * { position: absolute; }
    .ch09-lens svg { left: 0; top: 0; overflow: visible; pointer-events: none; }
    .ch09-blk { display: grid; grid-template-columns: repeat(4, 24px); grid-auto-rows: 22px; gap: 1px; padding: 3px; border-radius: 7px;
      background: #05070c; border: 1px solid color-mix(in srgb, var(--c) 55%, var(--line)); font: 10px/1 var(--mono); transition: box-shadow .15s, border-color .15s; }
    .ch09-blk i { display: grid; place-items: center; font-style: normal; border-radius: 2px; position: relative; }
    .ch09-blk.click i { cursor: pointer; } .ch09-blk.click i:hover { box-shadow: inset 0 0 0 1.5px #fff; }
    .ch09-blk i.hit { box-shadow: inset 0 0 0 2px var(--danger), 0 0 9px var(--danger); z-index: 1; }
    .ch09-blk i.ring { box-shadow: inset 0 0 0 2px #fff, 0 0 12px #fff; z-index: 1; animation: ch09ring .8s ease-in-out infinite; }
    @keyframes ch09ring { 50% { box-shadow: inset 0 0 0 2px #fff, 0 0 2px #fff; } }
    .ch09-blk.bad { border-color: var(--danger); box-shadow: 0 0 14px var(--danger); }
    .ch09-blk.none { visibility: hidden; }
    .ch09-w { fill: none; stroke: color-mix(in srgb, var(--c, var(--meta)) 70%, var(--line)); stroke-width: 1.6; }
    .ch09-w.dash { stroke-dasharray: 4 4; }
    .ch09-w.hot { stroke: var(--danger); stroke-width: 2.6; filter: drop-shadow(0 0 4px var(--danger)); }
    .ch09-wa { fill: color-mix(in srgb, var(--c, var(--meta)) 70%, var(--line)); }
    .ch09-wa.hot { fill: var(--danger); }
    .ch09-wn rect, .ch09-wn circle { fill: var(--panel2); stroke: color-mix(in srgb, var(--c, var(--meta)) 60%, var(--line)); stroke-width: 1.2; }
    .ch09-wn text { font: 700 12px var(--mono); fill: var(--c, var(--dim)); text-anchor: middle; dominant-baseline: central; }
    .ch09-wn.hot rect, .ch09-wn.hot circle { stroke: var(--danger); stroke-width: 2; filter: drop-shadow(0 0 5px var(--danger)); }
    .ch09-wn.hot text { fill: var(--danger); }

    /* 3 · tag */
    .ch09-strip { display: grid; grid-template-columns: repeat(16, 1fr); gap: 2px; width: 290px; }
    .ch09-strip i { height: 13px; border-radius: 3px; border: 1px dashed var(--line); transition: background .2s, border-color .2s; }
    .ch09-strip i.on { border: 1px solid color-mix(in srgb, var(--meta) 75%, transparent); background: color-mix(in srgb, var(--meta) 40%, #0c1220); cursor: pointer; }
    .ch09-strip i.on:hover { border-color: #fff; }
    .ch09-strip i.cur { border-color: #fff; box-shadow: 0 0 6px #fff; }
    .ch09-strip i.hit { border-color: var(--danger); box-shadow: 0 0 8px var(--danger); }
    .ch09-strip i.bad { background: var(--danger); border-color: var(--danger); }
    .ch09-gate { width: 250px; transition: border-color .2s, box-shadow .2s, opacity .2s; }
    .ch09-gate.off { opacity: .25; }
    .ch09-gate.ok { border-color: var(--safe); box-shadow: 0 0 18px color-mix(in srgb, var(--safe) 35%, transparent); }
    .ch09-gate.no { border-color: var(--danger); box-shadow: 0 0 22px color-mix(in srgb, var(--danger) 50%, transparent); }
    .ch09-grow { display: grid; grid-template-columns: 22px auto; align-items: center; gap: 6px; }
    .ch09-grow > span { font-size: 16px; line-height: 1; text-align: center; }
    .ch09-eq { text-align: center; font: 800 26px/1 var(--mono); color: var(--line); padding-left: 28px; transition: color .2s, text-shadow .2s; }
    .ch09-gate.ok .ch09-eq { color: var(--safe); text-shadow: 0 0 12px var(--safe); }
    .ch09-gate.no .ch09-eq { color: var(--danger); text-shadow: 0 0 12px var(--danger); }
    .ch09-alarm { display: grid; place-items: center; font-size: 17px; line-height: 1; border-width: 1px;
      background: repeating-linear-gradient(45deg, rgba(255, 93, 93, .6) 0 5px, rgba(60, 10, 10, .92) 5px 10px); }
    .ch09-cost { width: 250px; }
    .ch09-cost .meter { min-width: 0; }

    /* 4 · ssd */
    .ch09-ssd { position: relative; width: 664px; height: 535px; flex: none; }
    .ch09-ssd > * { position: absolute; }
    .ch09-pan { border-radius: var(--r); background: var(--panel); border: 1px solid var(--line); }
    .ch09-pan > b { position: absolute; left: 12px; top: 9px; font: 700 12px var(--font); letter-spacing: .08em; color: var(--dim); }
    .ch09-cell { position: absolute; left: 12px; width: 256px; height: 32px; border-radius: 5px; outline: 1.5px solid var(--line); background: #0a0f1a; transition: outline-color .2s; }
    .ch09-cell .px { border: 0; border-radius: 5px; }
    .ch09-cell > b { position: absolute; left: 4px; top: 4px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 5px; font: 700 10px/16px var(--mono); text-align: center;
      color: var(--tweak); background: rgba(5, 7, 12, .85); }
    .ch09-cell > b:empty { display: none; }
    .ch09-cell.free { outline: 1px dashed var(--line); }
    .ch09-cell.free .px { opacity: 0; }
    .ch09-cell.k-plain, .ch09-cell.k-cipher { outline-color: color-mix(in srgb, var(--c) 80%, transparent); }
    .ch09-cell.stale { outline: 2px dashed var(--c); }
    .ch09-cell.stale::after { content: "👻"; position: absolute; right: 5px; top: 5px; width: 22px; height: 22px; font-size: 14px; line-height: 22px; text-align: center;
      border-radius: 50%; background: rgba(5, 7, 12, .85); }
    .ch09-cell.gc::before { content: "🧹"; position: absolute; inset: 0; z-index: 2; display: grid; place-items: center; font-size: 20px; line-height: 1;
      border-radius: 5px; background: rgba(232, 238, 250, .85); }
    .ch09-cell.scan { outline: 2px solid var(--danger); box-shadow: 0 0 14px var(--danger); z-index: 1; }
    .ch09-ftl path { fill: none; stroke: var(--c); stroke-width: 2; opacity: .9; }
    .ch09-ftl circle { fill: var(--c); }

    /* 5 · escape */
    .ch09-esc { position: relative; width: 1000px; height: 560px; flex: none; }
    .ch09-esc > * { position: absolute; }
    .ch09-esc > svg { left: 0; top: 0; overflow: visible; pointer-events: none; }
    .ch09-vault { left: 14px; top: 147px; width: 266px; height: 266px; border-radius: 18px; padding: 4px; background: #05070c;
      border: 1px solid var(--cipher); box-shadow: 0 0 26px color-mix(in srgb, var(--cipher) 35%, transparent); transition: box-shadow .4s, border-color .4s; }
    .ch09-vault > .px { border-radius: 13px; border: 0; }
    .ch09-win { position: absolute; left: 35px; top: 35px; border-radius: 8px; box-shadow: 0 0 0 5px #05070c; line-height: 0; }
    .ch09-vlock { position: absolute; left: -12px; top: -16px; font-size: 32px; line-height: 1; filter: drop-shadow(0 0 6px #000); }
    .ch09-vos { position: absolute; right: -11px; bottom: -11px; font-size: 22px; line-height: 1; filter: drop-shadow(0 0 4px #000); }
    .ch09-vault.win { border-color: var(--safe); box-shadow: 0 0 36px var(--safe); }
    .ch09-pipe { fill: none; stroke: #1b2742; stroke-width: 15; stroke-linecap: round; }
    .ch09-core { fill: none; stroke: var(--c); stroke-width: 5; stroke-linecap: round; opacity: .3; transition: stroke .3s; }
    .ch09-drop { fill: var(--c); filter: drop-shadow(0 0 5px var(--c)); }
    .ch09-tap { fill: none; stroke: var(--danger); stroke-width: 1.6; stroke-dasharray: 3 6; opacity: .75; }
    .ch09-node { width: 176px; height: 84px; padding: 8px 9px 8px 14px; border-radius: 14px; display: flex; align-items: center; justify-content: space-between; text-align: left;
      background: var(--panel); border: 1.5px solid color-mix(in srgb, var(--c) 65%, var(--line)); transition: border-color .3s, transform .1s; }
    .ch09-node:hover { transform: translateX(-3px); }
    .ch09-node > span { display: flex; flex-direction: column; gap: 6px; }
    .ch09-node > span > b { font-size: 28px; line-height: 1; font-weight: 400; }
    .ch09-node > span > small { font: 700 13px var(--font); color: var(--dim); }
    .ch09-valve { width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; font-size: 18px; line-height: 1; display: grid; place-items: center;
      background: var(--panel2); border: 2px solid var(--c); box-shadow: 0 0 12px color-mix(in srgb, var(--c) 60%, transparent); transition: transform .15s, border-color .3s, box-shadow .3s; }
    .ch09-valve:hover { transform: scale(1.15); }
    .ch09-loot { left: 808px; top: 172px; }
  `);

  // one toy disk key for the whole chapter (K1 data, K2 tweak) and a separate key for integrity tags
  const K1 = C.unhex('00112233445566778899aabbccddeeff'), K2 = C.unhex('0f1e2d3c4b5a69788796a5b4c3d2e1f0'), MK = C.unhex('a1b2c3d4e5f60718293a4b5c6d7e8f90');
  const ART = 'text:PAY\n$100';
  const hex2 = (b) => b.toString(16).padStart(2, '0');
  const sec = (a, s) => a.subarray(s * 256, s * 256 + 256);
  const blk = (a, b) => a.subarray(b * 16, b * 16 + 16);
  const byteAt = (x, y) => K.img.blockAt(x, y) * 16 + (y & 3) * 4 + (x & 3);                    // picture pixel → disk byte
  const pixOf = (i) => { const r = K.img.blockRect(i >> 4), k = i & 15; return [r.x + (k & 3), r.y + (k >> 2)]; };   // …and back
  /** screen rect of an image-pixel area inside a K.pixels picture (for K.fly / K.burst) */
  const rectIn = (px, x, y, w, hh) => { const r = px.canvas.getBoundingClientRect(), k = r.width / 128; return { left: r.left + x * k, top: r.top + y * k, width: w * k, height: hh * k }; };
  const tileRect = (px, s) => { const q = K.img.sectorRect(s); return rectIn(px, q.x, q.y, 16, 16); };
  const DARK = [5, 7, 12];
  const tint = (kind, v) => { const c = K.RGB[kind]; return `rgb(${DARK.map((g, j) => Math.round(g + ((c[j] - g) * v) / 255))})`; };
  const arrow = () => h('div', { class: 'ch09-ar' }, '➜');

  // ── 1. two images of the same encrypted disk: what changed in between is readable without any key ──
  function sceneDiff(ctx) {
    const N = 64, VID = 12, ICON = { memo: '📄', video: '🎬', del: '🗑' };
    const CLOCK = ['🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚', '🕛'];
    const plain = new Uint8Array(N * 256), disk = new Uint8Array(N * 256), files = [];
    let seq = 0, phase = 'idle', busy = false, secret = null, tick = 0, streak = [];

    // the owner's file system: sector 0 is the index, a memo takes 1 sector, a video 12. Every write goes through XTS.
    const freeList = () => { const u = new Set(files.flatMap((f) => f.sectors)), o = []; for (let i = 1; i < N; i++) if (!u.has(i)) o.push(i); return o; };
    const put = (i, bytes) => { plain.set(bytes, i * 256); disk.set(C.xts.encrypt(bytes, K1, K2, i), i * 256); };
    const putIndex = () => {
      const b = new Uint8Array(256);
      let p = 0;
      for (const f of files) { b[p++] = f.type === 'memo' ? 0x4d : 0x56; b[p++] = f.sectors.length; for (const x of f.sectors) b[p++] = x; }
      put(0, b);
    };
    const can = (type) => (type === 'del' ? files.length > 0 : freeList().length >= (type === 'memo' ? 1 : VID));
    /** one owner action → the sectors it wrote. Deleting rewrites the index and nothing else. */
    function act(type, which) {
      if (type === 'del') { const f = files.splice(which, 1)[0]; putIndex(); return { type, file: f, wrote: [0] }; }
      const f = { id: ++seq, type, sectors: freeList().slice(0, type === 'memo' ? 1 : VID) };
      f.sectors.forEach((x, k) => put(x, type === 'memo' ? C.pad(C.utf8('MEMO #' + f.id), 256) : C.rng(f.id * 977 + k).bytes(256)));
      files.push(f);
      putIndex();
      return { type, file: f, wrote: f.sectors.concat(0) };
    }
    for (let i = 0; i < N; i++) put(i, new Uint8Array(256));
    act('memo'); act('video'); act('memo');
    let snapA = disk.slice(), snapB = null, lit = new Uint8Array(16384);

    // owner: the unlocked view of the files (hidden behind a curtain while acting in secret)
    const own = K.sectors({ n: N, cols: 8, size: 40, gap: 3, t: 'own' });
    const veil = h('div', { class: 'ch09-veil' }, '❓');
    const ownCard = K.card({ t: '💻' }, h('div', { class: 'ch09-own' }, own, veil));
    const paintOwn = () => own.fill((i) => {
      if (i === 0) return { kind: 'meta', text: '📇', hot: false, ghost: false };
      const f = files.find((g) => g.sectors.includes(i));
      return f ? { kind: 'plain', text: ICON[f.type], hot: false, ghost: false } : { kind: 'free', text: '', hot: false, ghost: false };
    });
    /** replay an action in the owner's view: written sectors light up; a deleted file's sectors were never touched */
    async function show(r) {
      paintOwn();
      if (r.type === 'del') r.file.sectors.forEach((i) => own.set(i, { kind: 'plain', ghost: true, text: ICON[r.file.type] }));
      for (const i of r.wrote) { own.set(i, { hot: true, pop: true }); await ctx.sleep(r.wrote.length > 3 ? 35 : 120); }
      await ctx.sleep(650);
      paintOwn();
    }

    // attacker: two raw images and their difference
    const pa = K.pixels(K.img.fromDisk(snapA), { kind: 'cipher', scale: 1, grid: 16 }), pb = K.pixels(new Uint8Array(16384), { kind: 'cipher', scale: 1, grid: 16 });
    pb.classList.add('ch09-none');
    const la = h('span', '📸' + CLOCK[0]), lb = h('span', '📸'), sign = h('div', { class: 'ch09-sign' }, '=');
    const diff = K.pixels(new Uint8Array(16384), { scale: 3, kind: (i) => (lit[i] ? 'danger' : 'cipher'), grid: 16, t: 'diff' });
    const nBlk = h('span'), slots = [h('i'), h('i')];
    const chips = Object.keys(ICON).map((a) => h('button', { class: 'ch09-guess', t: 'guess-' + a, onclick: () => guess(a) }, ICON[a]));
    const loot = K.card({ t: ['🦹', h('span', { class: 'ch09-count k-danger' }, '■', nBlk), h('span', { class: 'ch09-tray' }, slots)], kind: 'danger' }, diff, h('div', { class: 'ch09-guessrow' }, chips));
    function showDiff(list) {
      const base = snapB || snapA, v = base.map((b) => b * 0.26), d = new Uint8Array(16384);
      for (const i of list) { v.set(sec(base, i), i * 256); d.fill(255, i * 256, i * 256 + 256); }
      lit = K.img.fromDisk(d);
      diff.update(K.img.fromDisk(v));
      diff.clearBoxes();
      for (const i of list) { const r = K.img.sectorRect(i); diff.box(r.x, r.y, 16, 16, 'danger'); }
      nBlk.textContent = '×' + list.length;
      diff.dataset.n = list.length;
    }

    const paint = () => {
      const idle = phase === 'idle' && !busy;
      btn.memo.disabled = !idle || !can('memo');
      btn.video.disabled = !idle || !can('video');
      btn.del.disabled = !idle || !can('del');
      btn.secret.disabled = !idle;
      btn.snap.disabled = busy || phase === 'guess';
      btn.snap.classList.toggle('pulse', phase === 'dirty' && !busy);
      chips.forEach((c) => { c.disabled = busy || phase !== 'guess'; });
      veil.classList.toggle('on', !!secret);
      slots.forEach((s, i) => { const a = streak[streak.length - 2 + i] || (streak.length < 2 && streak[i]); s.textContent = a ? ICON[a] : ''; s.classList.toggle('on', !!a); });
    };
    async function open(type) {                           // the owner acts in plain sight
      if (busy || phase !== 'idle' || !can(type)) return;
      busy = true; paint();
      await show(act(type, files.length - 1));
      phase = 'dirty'; busy = false; paint();
    }
    async function hide() {                               // …or behind the curtain: one random action
      if (busy || phase !== 'idle') return;
      busy = true; secret = { type: null }; paint();
      await ctx.sleep(420);
      const opts = Object.keys(ICON).filter(can);
      secret = act(opts[Math.floor(Math.random() * opts.length)], Math.floor(Math.random() * files.length));
      K.kick(veil, 'ch09-thump');
      await ctx.sleep(380);
      phase = 'dirty'; busy = false; paint();
    }
    async function snap() {                               // the attacker images the whole disk again
      if (busy || phase === 'guess') return;
      busy = true; paint();
      if (snapB) {
        await ctx.fly(pb, pa, { kind: 'cipher', ms: 260 });
        snapA = snapB;
        pa.update(K.img.fromDisk(snapA));
        la.textContent = '📸' + CLOCK[tick % 12];
      }
      tick++;
      showDiff([]);
      sign.textContent = '=';
      sign.classList.remove('on');
      await ctx.fly(ownCard, pb, { kind: 'cipher', text: '💽', ms: 420, w: 64, h: 64 });
      snapB = disk.slice();
      lb.textContent = '📸' + CLOCK[tick % 12];
      pb.classList.remove('ch09-none');
      const got = new Uint8Array(16384);
      for (let r = 0; r < 8; r++) { got.set(snapB.subarray(r * 2048, r * 2048 + 2048), r * 2048); pb.update(K.img.fromDisk(got)); await ctx.sleep(26); }
      const list = [];
      for (let i = 0; i < N; i++) if (!C.eq(sec(snapA, i), sec(snapB, i))) list.push(i);       // the whole attack: compare two piles of noise
      sign.textContent = list.length ? '≠' : '=';
      sign.classList.toggle('on', list.length > 0);
      for (let k = 1; k <= list.length; k++) { showDiff(list.slice(0, k)); await ctx.sleep(list.length > 3 ? 32 : 130); }
      phase = secret ? 'guess' : 'idle';
      busy = false; paint();
    }
    async function guess(a) {
      if (busy || phase !== 'guess') return;
      const r = secret, ok = a === r.type, chip = chips[Object.keys(ICON).indexOf(a)], right = chips[Object.keys(ICON).indexOf(r.type)];
      busy = true; secret = null;
      if (ok) { streak.push(a); K.burst(chip, { kind: 'danger', n: 14, spread: 50 }); } else { streak = []; K.kick(chip); K.kick(loot); }
      paint();
      right.classList.add('was');
      if (streak.length >= 2) ctx.done();
      await show(r);                                      // the curtain opens: this is what really happened
      right.classList.remove('was');
      phase = 'idle'; busy = false; paint();
    }

    const btn = {
      memo: K.button('메모', () => open('memo'), { icon: ICON.memo, t: 'memo' }),
      video: K.button('영상', () => open('video'), { icon: ICON.video, t: 'video' }),
      del: K.button('삭제', () => open('del'), { icon: ICON.del, t: 'del' }),
      secret: K.button('몰래', hide, { icon: '🎲', t: 'secret' }),
      snap: K.button('스냅샷', snap, { icon: '📸', kind: 'danger', t: 'snap' }),
    };
    ctx.stage.append(ownCard, h('div', { class: 'ch09-snaps' }, la, pa, sign, pb, lb), loot);
    ctx.dock.append(btn.memo, btn.video, btn.del, btn.secret, h('div', { class: 'dock-sep' }), btn.snap);
    paintOwn();
    showDiff([]);
    paint();
  }

  // ── 2. no integrity: a flipped ciphertext bit decrypts "fine" — one garbage block (XTS), plus one chosen bit in the next block (CBC) ──
  function sceneFlip(ctx) {
    const plain0 = K.img.toDisk(K.art(ART)), RK2 = C.aes.expandKey(K2);
    const ivOf = (s) => C.aes.encryptBlock(C.xts.sectorTweak(s), RK2);                       // CBC: per-sector IV from the sector number
    const MODE = {
      xts: { enc: (p, s) => C.xts.encrypt(p, K1, K2, s), dec: (c, s) => C.xts.decrypt(c, K1, K2, s) },
      cbc: { enc: (p, s) => C.cbc.encrypt(p, K1, ivOf(s)), dec: (c, s) => C.cbc.decrypt(c, K1, ivOf(s)) },
    };
    const base = {};
    const fresh = (m) => {
      if (!base[m]) { base[m] = new Uint8Array(16384); for (let s = 0; s < 64; s++) base[m].set(MODE[m].enc(sec(plain0, s), s), s * 256); }
      return base[m].slice();
    };
    let mode = 'xts', cipher = fresh(mode), plain = plain0.slice(), cur = byteAt(34, 44) >> 4;
    const flips = new Set(), seen = {};
    const dmg = (b) => C.bitDiff(blk(plain, b), blk(plain0, b));
    const hasFlip = (b) => { for (const i of flips) if (i >> 4 === b) return true; return false; };

    const cpx = K.pixels(new Uint8Array(16384), { scale: 2.25, kind: 'cipher', t: 'cview', onPick: (x, y) => flip(byteAt(x, y)) });
    const ppx = K.pixels(new Uint8Array(16384), { scale: 2.25, t: 'pview' });
    const badge = K.tag('OK', 'meta');                     // the read "succeeds": no error — but nothing was checked (no ✓, no green)
    badge.classList.add('ch09-badge');

    // the lens: the picked block and the one after it, ciphertext above, what the owner gets below
    function lensBlock(kind, left, top, onClick) {
      const cells = Array.from({ length: 16 }, (_, k) => h('i', onClick ? { onclick: () => onClick(k) } : {}));
      const el = h('div', { class: 'ch09-blk mono k-' + kind + (onClick ? ' click' : ''), style: { left: left + 'px', top: top + 'px' } }, cells);
      el.set = (b, cls) => {
        for (let k = 0; k < 16; k++) {
          cells[k].style.background = tint(kind, b[k]);
          cells[k].style.color = b[k] > 127 ? '#05070c' : `rgb(${K.RGB[kind]})`;
          cells[k].textContent = hex2(b[k]);
          cells[k].className = cls(k);
        }
      };
      return el;
    }
    const X = [53.5, 190.5], Y0 = 99, Y1 = 179;
    const lc = [0, 1].map((j) => lensBlock('cipher', j * 137, 0, (k) => flip((cur + j) * 16 + k, true)));
    const lp = [0, 1].map((j) => lensBlock('plain', j * 137, Y1));
    lc.forEach((el, j) => el.setAttribute('data-t', 'lens-' + j));
    const wires = sv('svg', { width: 244, height: 278, viewBox: '0 0 244 278' });
    const wnode = (txt, x, y, o = {}) => sv('g', { class: 'ch09-wn' + (o.kind ? ' k-' + o.kind : '') + (o.hot ? ' hot' : ''), transform: `translate(${x},${y})` },
      o.box ? sv('rect', { x: -o.box / 2, y: -11, width: o.box, height: 22, rx: 6 }) : sv('circle', { r: 9 }), sv('text', txt));
    const wire = (d, cls) => sv('path', { class: 'ch09-w ' + (cls || ''), d });
    const head = (x, y, right, cls) => sv('polygon', { class: 'ch09-wa ' + (cls || ''), points: right ? `${x - 7},${y - 5} ${x - 7},${y + 5} ${x},${y}` : `${x - 5},${y - 7} ${x + 5},${y - 7} ${x},${y}` });
    function paintLens() {
      const bs = [cur, cur + 1 < 1024 ? cur + 1 : -1], same = bs[1] >= 0 && bs[0] >> 4 === bs[1] >> 4, out = [];
      bs.forEach((b, j) => {
        lc[j].classList.toggle('none', b < 0);
        lp[j].classList.toggle('none', b < 0);
        if (b < 0) return;
        const n = dmg(b), x = X[j], hot = hasFlip(b) ? 'hot' : '';
        lc[j].set(blk(cipher, b), (k) => (flips.has(b * 16 + k) ? 'hit' : ''));
        lp[j].set(blk(plain, b), (k) => (n && n <= 8 && plain[b * 16 + k] !== plain0[b * 16 + k] ? 'ring' : ''));
        lp[j].classList.toggle('bad', n > 8);
        out.push(wire(`M${x},${Y0} V${Y1 - 8}`, hot), head(x, Y1 - 1, false, hot));
        if (mode === 'xts') {                              // ⊕T → AES⁻¹ → ⊕T : each block only ever meets its own tweak
          out.push(wire(`M${x + 30},131 L${x + 8},115 M${x + 30},147 L${x + 8},163`, 'k-tweak'),
            wnode('⊕', x, 113, { hot }), wnode('🔑', x, 139, { box: 30, hot }), wnode('⊕', x, 165, { hot }), wnode('T', x + 36, 139, { box: 20, kind: 'tweak' }));
        } else {                                           // AES⁻¹ → ⊕ previous ciphertext block (or the IV at the start of a sector)
          const chain = j === 1 && same, first = (b & 15) === 0, ch = chain && hasFlip(bs[0]) ? 'hot' : '';
          if (chain) out.push(wire(`M${X[0]},108 H122 V160 H${x - 17}`, 'k-cipher ' + ch), sv('circle', { class: 'ch09-wa k-cipher ' + ch, cx: X[0], cy: 108, r: 3.5 }), head(x - 10, 160, true, 'k-cipher ' + ch));
          else out.push(wire(`M${x - 40},160 H${x - 17}`, 'dash ' + (first ? 'k-tweak' : 'k-cipher')), head(x - 10, 160, true, first ? 'k-tweak' : 'k-cipher'));
          out.push(wnode('🔑', x, 128, { box: 30, hot }), wnode('⊕', x, 160, { hot: hot || ch }));
        }
      });
      if (bs[1] >= 0 && !same) out.push(wire('M122,-4 V282', 'dash k-tweak'));      // sector boundary
      wires.replaceChildren(...out);
    }
    function paint() {
      cpx.update(K.img.fromDisk(cipher));
      ppx.update(K.img.fromDisk(plain));
      cpx.clearBoxes(); ppx.clearBoxes();
      for (const i of flips) { const [x, y] = pixOf(i); cpx.box(x - 1, y - 1, 3, 3, 'danger'); }
      for (let b = 0; b < 1024; b++) {
        const n = dmg(b);
        if (!n) continue;
        const r = K.img.blockRect(b);
        if (n > 8) { ppx.box(r.x - 1, r.y - 1, 6, 6, 'danger'); continue; }
        for (let k = 0; k < 16; k++) if (plain[b * 16 + k] !== plain0[b * 16 + k]) ppx.box(r.x + (k & 3) - 1, r.y + (k >> 2) - 1, 3, 3).classList.add('pulse');
      }
      const r = K.img.blockRect(cur);
      cpx.box(r.x - 1, r.y - 1, cur + 1 < 1024 && cur >> 4 === (cur + 1) >> 4 && (cur & 3) < 3 ? 10 : 6, 6);
      paintLens();
      undo.disabled = !flips.size;
      [seen.xts, seen.cbc].forEach((ok, i) => seg.children[i].classList.toggle('ch09-seen', !!ok));
    }
    function flip(i, keep) {
      cipher[i] ^= 0x80;                                   // the attacker's whole move: one bit of ciphertext
      if (!flips.delete(i)) flips.add(i);
      const s = i >> 8;
      plain.set(MODE[mode].dec(sec(cipher, s), s), s * 256);   // the owner reads the sector — no error, whatever comes out
      if (!keep) cur = i >> 4;
      paint();
      const [x, y] = pixOf(i);
      K.burst(rectIn(cpx, x, y, 1, 1), { kind: 'danger', n: 8, spread: 26 });
      ctx.fly(tileRect(cpx, s), tileRect(ppx, s), { kind: 'cipher', ms: 300 });
      K.kick(badge, 'ch09-pop');
      let junk = false, exact = false;
      for (let b = s * 16; b < s * 16 + 16; b++) { const n = dmg(b); if (n > 8) junk = true; else if (n) exact = true; }
      if (mode === 'xts' && junk) seen.xts = true;
      if (mode === 'cbc' && junk && exact) seen.cbc = true;
      paint();
      if (seen.xts && seen.cbc) ctx.done();
    }
    const reset = () => { cipher = fresh(mode); plain = plain0.slice(); flips.clear(); paint(); };
    const seg = K.seg([{ value: 'xts', label: 'XTS' }, { value: 'cbc', label: 'CBC' }], mode, (v) => { if (v !== mode) { mode = v; reset(); } }, { t: 'mode' });
    const undo = K.button('', reset, { icon: '↺', t: 'undo' });

    ctx.stage.append(K.card({ t: ['🦹', h('span', { class: 'ch09-count k-danger' }, '1 bit')], kind: 'danger' }, cpx),
      K.card({ t: '🔍' }, h('div', { class: 'ch09-lens' }, wires, lc, lp)),
      K.card({ t: ['💻', badge] }, ppx));
    ctx.dock.append(seg, undo);
    paint();
  }

  // ── 3. a keyed tag per sector turns silent garbage into a read error — for a little space and slower writes ──
  function sceneTag(ctx) {
    const TAG = 8;
    const plain0 = K.img.toDisk(K.art(ART)), cipher0 = C.xts.encryptDisk(plain0, K1, K2);
    const macOf = (s) => C.hmac(MK, C.concat(C.xts.sectorTweak(s).subarray(0, 8), sec(cipher, s))).subarray(0, TAG);   // tag = HMAC(key, sector# ‖ ciphertext)
    const tagAt = (s) => tags.subarray(s * TAG, s * TAG + TAG);
    const tags = new Uint8Array(64 * TAG);                 // the extra area on disk
    let integ = false, busy = false, cipher = cipher0.slice(), plain = plain0.slice(), cur = -1, calc = null;
    const flips = new Set(), tflips = new Set(), bad = new Set(), seen = {};

    const cpx = K.pixels(new Uint8Array(16384), { scale: 2.25, kind: 'cipher', grid: 16, t: 'cview', onPick: (x, y) => hit(byteAt(x, y)) });
    const ppx = K.pixels(new Uint8Array(16384), { scale: 2.25, grid: 16, t: 'pview' });
    const chips = Array.from({ length: 64 }, (_, s) => h('i', { t: 'tag-' + s, onclick: () => hitTag(s) }));
    const strip = h('div', { class: 'ch09-strip' }, chips);
    const badge = K.tag('OK', 'meta');
    badge.classList.add('ch09-badge');
    const stored = K.bytes(new Uint8Array(TAG), { cols: 8, kind: 'meta', flash: false }), fresh = K.bytes(new Uint8Array(TAG), { cols: 8, kind: 'meta' });
    const eq = h('div', { class: 'ch09-eq' }, '=');
    const gate = K.card({ t: ['🏷', h('span', { class: 'ch09-count k-tweak' })], class: 'ch09-gate off' },
      h('div', { class: 'ch09-grow' }, h('span', '💽'), stored), eq, h('div', { class: 'ch09-grow' }, h('span', '🔑'), fresh));
    const secNo = gate.querySelector('.ch09-count');
    const mSpace = K.meter({ label: '공간', kind: 'meta' }), mSpeed = K.meter({ label: '쓰기', kind: 'text' });
    const cost = K.card({ t: '💰', class: 'ch09-cost' }, mSpace, mSpeed);

    /** the owner reads sector s. With tags: recompute, compare, refuse on mismatch. Without: decrypt whatever is there. */
    function read(s) {
      cur = s;
      calc = integ ? macOf(s) : null;
      if (integ && !C.eq(calc, tagAt(s))) { bad.add(s); return false; }
      bad.delete(s);
      plain.set(C.xts.decrypt(sec(cipher, s), K1, K2, s), s * 256);
      return true;
    }
    function paint() {
      const v = plain.slice();
      for (const s of bad) v.fill(0, s * 256, s * 256 + 256);          // an error returns no data at all
      cpx.update(K.img.fromDisk(cipher));
      ppx.update(K.img.fromDisk(v));
      cpx.clearBoxes(); ppx.clearBoxes();
      for (const i of flips) { const [x, y] = pixOf(i); cpx.box(x - 1, y - 1, 3, 3, 'danger'); }
      for (const s of bad) { const r = K.img.sectorRect(s), b = ppx.box(r.x, r.y, 16, 16, 'danger'); b.classList.add('ch09-alarm'); b.textContent = '🚨'; }
      for (let b = 0; b < 1024; b++) if (!bad.has(b >> 4) && !C.eq(blk(plain, b), blk(plain0, b))) { const r = K.img.blockRect(b); ppx.box(r.x - 1, r.y - 1, 6, 6, 'danger'); }
      chips.forEach((c, s) => { c.className = (integ && (busy ? c.classList.contains('on') : true) ? 'on' : '') + (tflips.has(s) ? ' hit' : '') + (bad.has(s) ? ' bad' : '') + (s === cur && integ ? ' cur' : ''); });
      const on = integ && cur >= 0 && !busy, ok = on && !bad.has(cur);
      gate.className = 'card ch09-gate ' + (!on ? 'off' : ok ? 'ok' : 'no');
      stored.update(on ? tagAt(cur) : new Uint8Array(TAG));
      fresh.update(on ? calc : new Uint8Array(TAG), { kind: !on ? 'meta' : ok ? 'safe' : 'danger', diff: on ? tagAt(cur) : null });
      eq.textContent = on && !ok ? '≠' : '=';
      secNo.textContent = on ? '#' + cur : '';
      badge.textContent = bad.size ? '🚨 ×' + bad.size : integ ? '✓ OK' : 'OK';            // ✓ only when the tags vouch for it
      badge.className = 'tag ch09-badge k-' + (bad.size ? 'danger' : integ ? 'safe' : 'meta');
      mSpace.set(integ ? TAG / 256 : 0, integ ? '+' + Math.round((TAG / 256) * 100) + '%' : '+0%');
      mSpeed.set(integ ? 0.5 : 1, integ ? '×½' : '×1');
      undo.disabled = busy || (!flips.size && !tflips.size);
    }
    function after(s, from) {                              // re-read the touched sector and show what the owner gets
      const ok = read(s);
      paint();
      ctx.fly(from, integ ? gate : tileRect(ppx, s), { kind: 'cipher', ms: 300, w: 36, h: 36 });
      K.kick(badge, 'ch09-pop');
      if (!ok) { K.kick(gate); seen.alarm = true; }
      else if (!integ && !C.eq(sec(plain, s), sec(plain0, s))) seen.silent = true;
      if (seen.alarm && seen.silent) ctx.done();
    }
    function hit(i) {                                      // flip one ciphertext bit
      if (busy) return;
      cipher[i] ^= 0x80;
      if (!flips.delete(i)) flips.add(i);
      const [x, y] = pixOf(i);
      K.burst(rectIn(cpx, x, y, 1, 1), { kind: 'danger', n: 8, spread: 26 });
      after(i >> 8, tileRect(cpx, i >> 8));
    }
    function hitTag(s) {                                   // …or one bit of a stored tag
      if (busy || !integ) return;
      tags[s * TAG] ^= 0x80;
      if (!tflips.delete(s)) tflips.add(s);
      K.burst(chips[s], { kind: 'danger', n: 8, spread: 26 });
      after(s, chips[s]);
    }
    /** (re)format: the owner writes every sector afresh — with tags, each write also computes and stores one */
    async function format(v) {
      integ = v; busy = true;
      cipher = cipher0.slice(); plain = plain0.slice(); cur = -1;
      flips.clear(); tflips.clear(); bad.clear(); tags.fill(0);
      chips.forEach((c) => { c.className = ''; });
      paint();
      if (v) for (let s = 0; s < 64; s++) {
        tags.set(macOf(s), s * TAG);
        chips[s].className = 'on';
        if (s % 4 === 0) ctx.fly(tileRect(cpx, s), chips[s], { kind: 'meta', ms: 260 });
        if (s % 2) await ctx.sleep(24);
      }
      busy = false;
      paint();
    }
    const tg = K.toggle('🏷 무결성', false, (v) => { if (busy) return tg.set(integ, true); format(v); }, { t: 'integ', kind: 'safe' });
    const undo = K.button('', () => { if (!busy) format(integ); }, { icon: '↺', t: 'undo' });

    ctx.stage.append(K.card({ t: ['🦹', h('span', { class: 'ch09-count k-danger' }, '1 bit')], kind: 'danger' }, cpx, strip),
      h('div', { class: 'ch09-mid' }, gate, h('div', { class: 'row' }, h('span', { class: 'ch09-pill k-key' }, '🔑'), arrow()), cost),
      K.card({ t: ['💻', badge] }, ppx));
    ctx.dock.append(tg, undo);
    paint();
  }

  // ── 4. flash never overwrites in place: every rewrite lands in a fresh cell and the old one keeps its content ──
  function sceneSsd(ctx) {
    const NL = 8, NP = 14, PITCH = 35, TOPF = 36, TOPL = TOPF + ((NP - NL) * PITCH) / 2;
    const R = K.art('penguin'), RC = K.img.fromDisk(C.xts.encryptDisk(K.img.toDisk(R), K1, K2));     // one band = 8 sectors = one picture row of tiles
    const band = (kind, L) => (kind === 'plain' ? R : RC).subarray(L * 2048, L * 2048 + 2048);
    let cells, map, lkind, staleQ, ptr, enc = false, busy = false, got = new Array(NL).fill(null);

    const mkRow = (top) => {
      const px = K.pixels(new Uint8Array(2048), { w: 128, h: 16, scale: 2 }), no = h('b', { class: 'mono' });
      const el = h('div', { class: 'ch09-cell free', style: { top: top + 'px' } }, px, no);
      el.show = (kind, L, state) => {
        if (kind) px.update(band(kind, L), kind);
        no.textContent = kind ? String(L) : '';
        el.className = 'ch09-cell ' + (kind ? 'k-' + kind + ' ' + state : 'free');
      };
      return el;
    };
    const lrow = Array.from({ length: NL }, (_, i) => mkRow(TOPF + i * PITCH)), crow = Array.from({ length: NP }, (_, j) => mkRow(TOPF + j * PITCH));
    const ftl = sv('svg', { class: 'ch09-ftl', width: 104, height: 535, style: { left: '280px', top: 0 } });
    const apx = K.pixels(new Uint8Array(16384), { scale: 1.5, kind: (i) => got[i >> 11] || 'free', t: 'loot' });
    const loot = K.card({ t: '🦹', kind: 'danger' }, apx);

    function paint() {
      lrow.forEach((el, L) => el.show(lkind[L], L, 'live'));
      crow.forEach((el, j) => el.show(cells[j].kind, cells[j].L, cells[j].state));
      ftl.replaceChildren(...map.map((j, L) => {
        if (j < 0) return null;
        const y1 = TOPL + L * PITCH + 16, y2 = TOPF + j * PITCH + 16;
        return sv('g', { class: 'k-' + cells[j].kind }, sv('path', { d: `M4,${y1} C52,${y1} 52,${y2} 100,${y2}` }), sv('circle', { cx: 4, cy: y1, r: 3.5 }), sv('circle', { cx: 100, cy: y2, r: 3.5 }));
      }));
      const v = new Uint8Array(16384);
      got.forEach((k, L) => { if (k) v.set(band(k, L), L * 2048); });
      apx.update(v);
      save.disabled = chip.disabled = undo.disabled = busy;
    }
    /** the OS writes logical sector L; the SSD picks a fresh cell, repoints the map, and merely forgets the old cell */
    async function write(L, kind) {
      lkind[L] = kind;
      paint();
      let j = -1;
      for (let k = 0; k < NP && j < 0; k++) if (!cells[(ptr + k) % NP].kind) j = (ptr + k) % NP;
      if (j < 0) {                                         // no erased cell left: garbage-collect the oldest leftover
        j = staleQ.shift();
        crow[j].classList.add('gc');
        await ctx.sleep(170);
        cells[j] = {};
        paint();
      }
      await ctx.fly(lrow[L], crow[j], { kind, ms: 150 });
      if (map[L] >= 0) { cells[map[L]].state = 'stale'; staleQ.push(map[L]); }
      cells[j] = { kind, L, state: 'live' };
      map[L] = j;
      ptr = (j + 1) % NP;
      paint();
    }
    const reset = () => {
      cells = Array.from({ length: NP }, () => ({}));
      map = new Array(NL).fill(-1); lkind = new Array(NL).fill(null); staleQ = []; ptr = 0; enc = false;
      got = new Array(NL).fill(null);
      encTg.set(false, true);
      paint();
    };
    const save = K.button('저장', async () => {
      if (busy) return;
      busy = true;
      for (let L = 0; L < NL; L++) await write(L, enc ? 'cipher' : 'plain');
      busy = false; paint();
    }, { icon: '🐧', t: 'save' });
    const encTg = K.toggle('🔐 암호화', false, async (v) => {
      if (busy) return encTg.set(enc, true);
      enc = v; busy = true;
      for (let L = 0; L < NL; L++) if (lkind[L]) await write(L, v ? 'cipher' : 'plain');     // in-place conversion = rewrite every sector
      busy = false; paint();
    }, { t: 'enc', kind: 'cipher' });
    const chip = K.button('칩 분리', async () => {        // chip-off: read every physical cell, mapped or not
      if (busy) return;
      busy = true;
      got = new Array(NL).fill(null);
      paint();
      const dst = (L) => rectIn(apx, 0, L * 16, 128, 16);
      for (let j = 0; j < NP; j++) {
        const c = cells[j];
        crow[j].classList.add('scan');
        if (c.kind) {
          ctx.fly(crow[j], dst(c.L), { kind: c.kind, ms: 320 });
          ctx.after(320, () => { if (c.kind === 'plain' || !got[c.L]) got[c.L] = c.kind; paint(); });
        }
        await ctx.sleep(75);
        crow[j].classList.remove('scan');
      }
      await ctx.sleep(380);
      busy = false; paint();
      if (!got.includes('plain')) return;
      if (lkind.every((k) => k === 'cipher')) { K.burst(apx, { kind: 'danger', n: 22, spread: 90 }); ctx.done(); } else K.kick(loot);
    }, { icon: '🔬', kind: 'danger', t: 'chip' });
    const undo = K.button('', () => { if (!busy) reset(); }, { icon: '↺', t: 'undo' });

    const H = TOPF + NP * PITCH - 3 + 12, HL = TOPF + NL * PITCH - 3 + 12;
    const panL = h('div', { class: 'ch09-pan', style: { left: 0, top: TOPL - TOPF + 'px', width: '280px', height: HL + 'px' } }, h('b', '💽 섹터'), lrow);
    const panF = h('div', { class: 'ch09-pan', style: { left: '384px', top: 0, width: '280px', height: H + 'px' } }, h('b', '⚡ 플래시'), crow);
    ctx.stage.append(h('div', { class: 'ch09-ssd' }, panL, ftl, panF), loot);
    ctx.dock.append(save, encTg, h('div', { class: 'dock-sep' }), chip, undo);
    reset();
  }

  // ── 5. the volume protects what stays inside: every copy that leaves is plaintext unless that channel is protected too ──
  function sceneEscape(ctx) {
    const CH = [['sync', '☁️', '동기화'], ['backup', '💾', '백업'], ['swap', '💤', 'swap'], ['usb', '🔌', 'USB'], ['mail', '📧', '메일']];
    const R = K.art('penguin'), P = K.img.toDisk(R), RC = K.img.fromDisk(C.xts.encryptDisk(P, K1, K2));
    const VT = 0.36, bez = (p, t) => { const u = 1 - t; return [0, 1].map((a) => u * u * u * p[0][a] + 3 * u * u * t * p[1][a] + 3 * u * t * t * p[2][a] + t * t * t * p[3][a]); };
    let won = false, leaked = false;

    const pipes = sv('g'), taps = sv('g'), drops = sv('g');
    const ch = CH.map(([id, icon, label], k) => {
      const y0 = 280 + (k - 2) * 34, y1 = 60 + k * 110, y2 = 280 + (k - 2) * 26;
      const c = { id, k, sealed: false, got: 0, cipher: null, pipe: [[282, y0], [400, y0], [410, y1], [528, y1]], tap: [[706, y1], [760, y1], [756, y2], [806, y2]] };
      const d = (p) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`;
      c.core = sv('path', { class: 'ch09-core', d: d(c.pipe) });
      pipes.append(sv('path', { class: 'ch09-pipe', d: d(c.pipe) }), c.core);
      taps.append(sv('path', { class: 'ch09-tap', d: d(c.tap) }));
      c.drops = [0, 1, 2].map((n) => { const el = sv('circle', { class: 'ch09-drop', r: 6 }); drops.append(el); return { el, ph: n / 3 + k * 0.13, turn: 0 }; });
      c.dots = [0, 1].map((n) => { const el = sv('circle', { class: 'ch09-drop', r: 3.5 }); drops.append(el); return { el, ph: n / 2 + k * 0.17 }; });
      c.thumb = K.pixels(new Uint8Array(16384), { scale: 0.5, kind: (i) => ((i >> 11) < c.got ? (c.sealed ? 'cipher' : 'plain') : 'free') });
      c.node = h('button', { class: 'ch09-node', t: 'ch-' + id, style: { left: '530px', top: y1 - 42 + 'px' }, onclick: () => toggle(c) }, h('span', h('b', icon), h('small', label)), c.thumb);
      const [vx, vy] = bez(c.pipe, VT);
      c.valve = h('button', { class: 'ch09-valve', t: 'valve-' + id, style: { left: vx + 'px', top: vy + 'px' }, onclick: () => toggle(c) });
      return c;
    });
    const vault = h('div', { class: 'ch09-vault' }, K.pixels(RC, { kind: 'cipher', scale: 2 }), h('div', { class: 'ch09-win' }, K.pixels(R, { scale: 1.5 }), h('span', { class: 'ch09-vos' }, '💻')), h('span', { class: 'ch09-vlock' }, '🔐'));
    const kinds = new Array(8).fill('free');
    const apx = K.pixels(new Uint8Array(16384), { scale: 1.25, kind: (i) => kinds[i >> 11], t: 'loot' });
    const loot = K.card({ t: '🦹', kind: 'danger', class: 'ch09-loot' }, apx);

    /** what sits at a destination: the copy as it left the pipe — the picture itself, or (sealed) its ciphertext under that channel's own key */
    const copyOf = (c) => (c.sealed ? c.cipher || (c.cipher = K.img.fromDisk(C.xts.encryptDisk(P, C.sha256(C.utf8(c.id)).subarray(0, 16), K2))) : R);
    function paint() {
      const v = new Uint8Array(16384);
      for (let b = 0; b < 8; b++) {                        // the attacker takes the best copy within reach, band by band
        const src = ch.find((c) => !c.sealed && c.got > b) || ch.find((c) => c.got > b);
        kinds[b] = src ? (src.sealed ? 'cipher' : 'plain') : 'free';
        if (src) v.set(copyOf(src).subarray(b * 2048, b * 2048 + 2048), b * 2048);
      }
      apx.update(v);
      if (kinds.includes('plain')) leaked = true;          // the thief has held a readable copy at least once
      for (const c of ch) {
        const kind = c.sealed ? 'cipher' : 'plain', t = new Uint8Array(16384);
        t.set(copyOf(c).subarray(0, c.got * 2048));
        c.thumb.update(t);
        c.node.className = 'ch09-node k-' + kind;
        c.valve.className = 'ch09-valve k-' + (c.sealed ? 'cipher' : 'danger');
        c.valve.textContent = c.sealed ? '🔒' : '🔓';
        c.core.setAttribute('class', 'ch09-core k-' + kind);
      }
      const all = leaked && ch.every((c) => c.sealed && c.got >= 8);
      vault.classList.toggle('win', all);
      if (all && !won) { won = true; K.burst(vault, { n: 26, spread: 130 }); ctx.done(); }
      if (!all) won = false;
    }
    function toggle(c) {
      c.sealed = !c.sealed;
      c.got = 0;                                           // the copy at the destination is made again, this time through the lock (or without it)
      K.burst(c.valve, { kind: c.sealed ? 'cipher' : 'danger', n: 10, spread: 34 });
      K.kick(c.valve, 'ch09-pop');
      paint();
    }
    ctx.frame((dt, t) => {
      let dirty = false;
      for (const c of ch) {
        for (const d of c.drops) {
          const u = t / 1.5 + d.ph, turn = Math.floor(u), f = u - turn, [x, y] = bez(c.pipe, f);
          if (d.turn && turn !== d.turn && c.got < 8) { c.got++; dirty = true; }      // a drop arrived: one more band of the picture is out
          d.turn = turn;
          d.el.setAttribute('cx', x); d.el.setAttribute('cy', y);
          d.el.setAttribute('class', 'ch09-drop k-' + (c.sealed && f > VT ? 'cipher' : 'plain'));
        }
        for (const d of c.dots) {
          const u = t / 1.1 + d.ph, [x, y] = bez(c.tap, u - Math.floor(u));
          d.el.setAttribute('cx', x); d.el.setAttribute('cy', y);
          d.el.setAttribute('class', 'ch09-drop k-' + (c.sealed ? 'cipher' : 'plain'));
          d.el.style.display = c.got ? '' : 'none';
        }
      }
      if (dirty) paint();
    });

    ctx.stage.append(h('div', { class: 'ch09-esc' }, sv('svg', { width: 1000, height: 560 }, pipes, taps, drops), vault, ch.map((c) => [c.node, c.valve]), loot));
    ctx.dock.append(K.button('', () => { ch.forEach((c) => { c.sealed = false; c.got = 0; }); paint(); }, { icon: '↺', t: 'undo' }));
    paint();
  }

  Lab.chapter({
    id: 'leaks', num: 9, group: 3, icon: '💧', title: '누수·변조',
    scenes: [
      { id: 'diff', title: '스냅샷', mission: 'diff로 행동을 맞혀라', insight: '내용은 숨겨도 변화는 보인다', mount: sceneDiff },
      { id: 'flip', title: '비트 뒤집기', mission: '들키지 않고 망가뜨려라', insight: '암호화 ≠ 변조 방지', mount: sceneFlip },
      { id: 'tag', title: '무결성', mission: '변조를 경보로 바꿔라', insight: '태그가 있어야 들킨다', mount: sceneTag },
      { id: 'ssd', title: 'SSD 잔재', mission: '평문 잔재를 찾아라', insight: '나중 암호화는 평문을 남긴다', mount: sceneSsd },
      { id: 'escape', title: '탈출', mission: '새는 곳을 모두 막아라', insight: '디스크 밖은 보호 밖', mount: sceneEscape },
    ],
  });
})();
