/* 03 · AES 블록 — one 16-byte block through a keyed, reversible scrambler: the 4×4 state, the four round operations,
   ten rounds with their round keys, the avalanche, and why an almost-right key is worth nothing. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h, s = K.s;

  K.css('ch03', `
    /* shared: the 4×4 state (filled column by column) and the same 16 bytes as a readable strip */
    .ch03-g { display: grid; grid-template-rows: repeat(4, var(--sz)); grid-auto-columns: var(--sz); grid-auto-flow: column; gap: var(--gp); }
    .ch03-c { position: relative; display: grid; place-items: center; border-radius: calc(var(--sz) * .16); color: var(--c); font: 600 calc(var(--sz) * .36)/1 var(--mono);
      background: color-mix(in srgb, var(--c) 13%, #0c1220); border: 1px solid color-mix(in srgb, var(--c) 38%, transparent); transition: background .25s, color .25s, border-color .25s; }
    .ch03-c b { font-weight: 600; }
    .ch03-c small { position: absolute; left: 5px; top: 4px; font-size: calc(var(--sz) * .21); opacity: .8; }
    .ch03-c.empty { background: none; border: 1px dashed var(--line); }
    .ch03-c.diff { background: var(--c); color: #0a0e16; }
    .ch03-c.click { cursor: pointer; } .ch03-c.click:hover { border-color: var(--c); }
    .ch03-c.sel { outline: 2px solid #fff; outline-offset: 1px; z-index: 1; }
    .ch03-c.pop { animation: ch03pop .35s; }
    .ch03-c.xor { animation: ch03xor .6s; }
    @keyframes ch03pop { 0% { transform: scale(.4); } 60% { transform: scale(1.16); } }
    @keyframes ch03xor { 0%, 25% { background: var(--key); color: #0a0e16; transform: scale(1.1); } }
    .ch03-blk { position: relative; display: flex; flex-direction: column; gap: 8px; }
    .ch03-blk.ok .ch03-g { outline: 2px solid var(--safe); outline-offset: 5px; border-radius: 12px; box-shadow: 0 0 22px color-mix(in srgb, var(--safe) 35%, transparent); }
    .ch03-tape { display: grid; grid-template-columns: repeat(16, 1fr); gap: 1px; }
    .ch03-tape i { font: normal 700 13px/22px var(--mono); height: 22px; text-align: center; border-radius: 3px; color: var(--c);
      background: color-mix(in srgb, var(--c) 10%, transparent); transition: color .25s, background .25s; }
    .ch03-tape i.dot { color: color-mix(in srgb, var(--c) 38%, transparent); }
    .ch03-tape i.none { background: none; box-shadow: inset 0 0 0 1px var(--line); }
    .ch03-tape.big i { font-size: 18px; line-height: 32px; height: 32px; border-radius: 5px; }

    /* 1 · block */
    .ch03-b { display: grid; grid-template-columns: 236px 100px 236px 100px 236px; column-gap: 20px; row-gap: 12px; justify-items: center; align-items: center; }
    .ch03-chips { grid-area: 1 / 1; align-self: end; display: flex; flex-direction: column; gap: 6px; width: 100%; margin-bottom: 6px; }
    .ch03-chip { display: grid; grid-template-columns: repeat(16, 1fr); height: 32px; align-items: center; padding: 0 6px; border-radius: 9px; text-align: center;
      background: var(--panel); border: 1px solid var(--line); font: 700 13px var(--mono); color: var(--dim); transition: all .15s; }
    .ch03-chip i { font-style: normal; }
    .ch03-chip:hover { border-color: var(--plain); color: var(--plain); }
    .ch03-chip.on { border-color: var(--plain); color: var(--plain); background: color-mix(in srgb, var(--plain) 12%, var(--panel)); box-shadow: 0 0 12px color-mix(in srgb, var(--plain) 30%, transparent); }
    .ch03-rig { grid-area: 1 / 2 / 2 / 5; align-self: end; display: flex; flex-direction: column; align-items: center; --kc: color-mix(in srgb, var(--key) 40%, var(--line)); }
    .ch03-keybox { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; background: var(--panel); border: 1px solid var(--kc); }
    .ch03-keybox > span { font-size: 28px; line-height: 1; }
    .ch03-stem { width: 2px; height: 14px; background: var(--kc); }
    .ch03-pipe { display: flex; width: 378px; height: 34px; margin-bottom: -12px; }
    .ch03-pipe i { flex: 1; border-top: 2px solid var(--kc); transition: all .2s; }
    .ch03-pipe i:first-child { border-left: 2px solid var(--kc); border-radius: 14px 0 0 0; }
    .ch03-pipe i:last-child { border-right: 2px solid var(--kc); border-radius: 0 14px 0 0; }
    .ch03-pipe i.hot { --kc: var(--key); filter: drop-shadow(0 0 5px var(--key)); }
    .ch03-m { width: 100px; height: 236px; border-radius: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;
      background: linear-gradient(180deg, #1a2540, #111a2c); border: 2px solid var(--line); transition: border-color .2s, opacity .2s, box-shadow .2s; }
    .ch03-m:disabled { opacity: .45; cursor: default; }
    .ch03-m.ready { border-color: var(--text); animation: ch03ready 1.2s ease-in-out infinite; }
    .ch03-m.run { opacity: 1; border-color: var(--key); box-shadow: 0 0 24px color-mix(in srgb, var(--key) 55%, transparent); }
    @keyframes ch03ready { 50% { box-shadow: 0 0 22px rgba(228, 236, 249, .6); } }
    .ch03-mi { font-size: 40px; line-height: 1; }
    .ch03-ml { font: 700 12px var(--mono); letter-spacing: .14em; color: var(--dim); }
    .ch03-mp { display: grid; grid-template-columns: repeat(5, 9px); gap: 4px; }
    .ch03-mp i { width: 9px; height: 9px; border-radius: 50%; background: var(--line); transition: background .1s; }
    .ch03-mp i.on { background: var(--key); box-shadow: 0 0 6px var(--key); }

    /* 2 · round */
    .ch03-rows { display: grid; grid-template-rows: repeat(4, var(--sz)); gap: var(--gp); width: 30px; }
    .ch03-rows i { display: grid; place-items: center; font: normal 800 15px var(--mono); letter-spacing: -3px; color: var(--mute); transition: all .2s; }
    .ch03-rows i.on { color: #fff; text-shadow: 0 0 8px #fff; transform: translateX(-4px); }
    .ch03-pips { display: inline-flex; gap: 4px; }
    .ch03-pips i { width: 8px; height: 8px; border-radius: 50%; background: var(--line); transition: all .2s; }
    .ch03-pips i.on { background: var(--text); box-shadow: 0 0 6px var(--text); }
    .ch03-pips i.skip { visibility: hidden; }
    .ch03-tool { transition: opacity .3s, transform .3s; }
    .ch03-tool.idle { opacity: .32; }
    .ch03-sbc.idle { transform: scale(.84); }
    .ch03-g:not(.ch03-look) .ch03-c.click { cursor: default; pointer-events: none; }
    .ch03-sb { position: relative; display: grid; grid-template-columns: repeat(17, 20px); grid-auto-rows: 20px; gap: 1px; font: 9.5px/20px var(--mono); text-align: center; }
    .ch03-sb i { position: relative; font-style: normal; border-radius: 2px; color: var(--mute); background: color-mix(in srgb, var(--meta) var(--a, 0%), transparent); transition: transform .12s; }
    .ch03-sb i.hd { font-size: 11px; font-weight: 700; color: var(--dim); }
    .ch03-sb i.hd.on { color: #fff; background: rgba(228, 236, 249, .28); }
    .ch03-sb i.was { background: color-mix(in srgb, var(--c) 62%, #0c1220); color: #0a0e16; font-weight: 700; }
    .ch03-sb i.hit { background: var(--c); color: #0a0e16; font-weight: 700; transform: scale(2); z-index: 3; border-radius: 4px; box-shadow: 0 0 12px var(--c); }
    .ch03-sb u { position: absolute; left: 0; top: 0; background: rgba(228, 236, 249, .14); border-radius: 3px; pointer-events: none; opacity: 0; transition: transform .16s ease-out, opacity .2s; }
    .ch03-sb u.r { width: 100%; height: 20px; } .ch03-sb u.c { height: 100%; width: 20px; }
    .ch03-sb.aim u { opacity: 1; }
    .ch03-rd { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; font: 700 13px var(--mono); visibility: hidden; text-transform: none; color: var(--dim); }
    .ch03-rd.on { visibility: visible; }
    .ch03-rd b { padding: 2px 7px; border-radius: 5px; color: var(--c); background: color-mix(in srgb, var(--c) 16%, transparent); }
    .ch03-rd b:last-child { background: var(--c); color: #0a0e16; }

    /* 3 · rounds */
    .ch03-wheel { position: relative; width: 280px; height: 280px; }
    .ch03-ring, .ch03-hand { position: absolute; inset: 74px; border-radius: 50%; }
    .ch03-ring { border: 2px dashed var(--line); }
    .ch03-hand { transition: transform .2s ease-out; }
    .ch03-hand::after { content: ""; position: absolute; left: 50%; top: -8px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: #fff; box-shadow: 0 0 12px #fff; }
    .ch03-orbit { position: absolute; inset: 30px; }
    .ch03-op { position: absolute; width: 60px; height: 60px; margin: -30px; border-radius: 16px; display: grid; place-items: center; font-size: 24px; line-height: 1;
      background: var(--panel); border: 1.5px solid var(--line); color: var(--dim); transition: all .15s; --c: var(--text); }
    .ch03-op.k-key { --c: var(--key); }
    .ch03-op.on { color: #fff; border-color: var(--c); background: color-mix(in srgb, var(--c) 28%, var(--panel)); box-shadow: 0 0 18px var(--c); transform: scale(1.16); }
    .ch03-op.skip { opacity: .2; }
    .ch03-hub { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; pointer-events: none; }
    .ch03-hub b { font: 800 52px/1 var(--font); }
    .ch03-hub small { font: 700 13px var(--mono); color: var(--dim); }
    .ch03-score { display: flex; align-items: flex-end; gap: 9px; }
    .ch03-grp { display: flex; flex-direction: column; align-items: center; gap: 7px; }
    .ch03-grp > span { font-size: 22px; line-height: 33px; }
    .ch03-kt { display: grid; grid-template-rows: repeat(4, 6px); grid-auto-columns: 6px; grid-auto-flow: column; gap: 1px; padding: 3px; border-radius: 6px;
      border: 1px solid color-mix(in srgb, var(--key) 35%, transparent); opacity: .4; transition: all .15s; }
    .ch03-kt i { background: color-mix(in srgb, var(--key) var(--a), #0c1220); border-radius: 1px; }
    .ch03-kt.used { opacity: 1; }
    .ch03-kt.on { opacity: 1; border-color: var(--key); box-shadow: 0 0 14px var(--key); transform: scale(1.3); }
    .ch03-ticks { display: flex; gap: 2px; }
    .ch03-tk { width: 17px; height: 26px; border-radius: 4px; background: color-mix(in srgb, var(--c) 20%, #0c1220); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); transition: all .12s; }
    .ch03-tk:hover { border-color: var(--c); }
    .ch03-tk.past { background: color-mix(in srgb, var(--c) 75%, #0c1220); }
    .ch03-tk.on { background: var(--c); box-shadow: 0 0 12px var(--c); outline: 2px solid #fff; outline-offset: 1px; }
    .ch03-grp small { font: 10px var(--mono); color: var(--mute); }
    .ch03-grp.on small { color: var(--text); }

    /* 4 · avalanche */
    .ch03-bits .bits { width: 322px; }
    .ch03-bits .bt { width: 18px; height: 18px; }
    .ch03-dms { display: flex; gap: 11px; align-items: flex-end; }
    .ch03-dm { display: flex; flex-direction: column; align-items: center; gap: 5px; }
    .ch03-dm small { font: 10px var(--mono); color: var(--mute); }
    .ch03-dm b { font: 700 14px/16px var(--mono); color: var(--c); height: 16px; }
    .ch03-dg { display: grid; grid-template-rows: repeat(4, auto); grid-auto-flow: column; gap: 3px; padding: 5px; border-radius: 8px; background: #0b111d; border: 1px solid var(--line); transition: border-color .2s, box-shadow .2s; }
    .ch03-dm.lit .ch03-dg { border-color: color-mix(in srgb, var(--c) 60%, var(--line)); }
    .ch03-dg div { display: grid; grid-template-columns: repeat(2, 6px); gap: 1px; }
    .ch03-dg i { width: 6px; height: 6px; border-radius: 1.5px; background: #18233a; }
    .ch03-dg i.on { background: var(--c); box-shadow: 0 0 5px var(--c); }
    .ch03-out { display: grid; grid-template-columns: auto auto; gap: 6px 10px; align-items: center; }
    .ch03-count { width: 250px; display: flex; flex-direction: column; gap: 8px; }
    .ch03-count > span { font-size: 12px; font-weight: 700; color: var(--dim); }
    .ch03-count b { font: 800 44px/1 var(--mono); color: var(--cipher); }
    .ch03-count b small { font-size: 16px; color: var(--dim); }
    .ch03-count div { position: relative; height: 16px; border-radius: 8px; background: var(--line); overflow: hidden; }
    .ch03-count div i { display: block; height: 100%; width: 0; background: var(--cipher); box-shadow: 0 0 8px var(--cipher); transition: width .15s; }
    .ch03-count div::after { content: ""; position: absolute; left: 50%; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #fff; }

    /* 5 · wrong key */
    .ch03-pic { position: relative; line-height: 0; }
    .ch03-lock { position: absolute; left: 10px; top: 10px; width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; font-size: 24px; line-height: 1;
      background: rgba(9, 13, 21, .8); border: 1px solid var(--line); }
    .ch03-rest { opacity: .4; }
    .ch03-rest .bits { width: 478px; gap: 4px; }
    .ch03-rest .bt { width: 7px; height: 7px; border-radius: 2px; } .ch03-rest .byte { gap: 1px; }
    .ch03-hist { display: flex; gap: 6px; height: 76px; width: 478px; }
    .ch03-try { display: flex; flex-direction: column; gap: 4px; animation: fadein .3s both; }
    .ch03-try u { height: 5px; border-radius: 3px; background: var(--line); overflow: hidden; }
    .ch03-try u i { display: block; height: 100%; background: var(--plain); box-shadow: 0 0 6px var(--plain); }
    .ch03-try span { display: flex; gap: 2px; justify-content: center; height: 5px; }
    .ch03-try span i { width: 5px; height: 5px; border-radius: 50%; background: var(--key); }
    .ch03-m2 .meter-b { height: 14px; border-radius: 7px; }
    .ch03-m2 > span:first-child { min-width: 78px; }
    .ch03-m2 .meter-v { min-width: 62px; }
  `);

  const KEY = C.unhex('2b7e151628aed2a6abf7158809cf4f3c'), PT = C.utf8('ATTACK AT DAWN!!');
  const hex2 = (b) => b.toString(16).padStart(2, '0');
  const readable = (b) => b >= 32 && b < 127;
  /** colour of a state that is p (0..1) of the way from plaintext to ciphertext: amber only while it still IS the plaintext (p = 0);
      from the first key-mix on it is neither — white, setting into cyan step by step */
  const mix = (p) => (p <= 0 ? 'var(--plain)' : p >= 1 ? 'var(--cipher)' : `color-mix(in srgb, #eef3fc ${Math.round(100 - p * 100)}%, var(--cipher))`);
  const kindAt = (p) => (p <= 0 ? 'plain' : p > 0.66 ? 'cipher' : 'text');

  /** 4×4 AES state. Byte i sits at row i % 4, column i >> 2 — the CSS grid fills column by column, so DOM order = byte order.
      o: {sz, gp, kind, chars: small readable character in the corner, t, onClick:(i)=>}
      → g.set(bytes|null, {color, diff: bytes to compare with, pop}), g.put(i, byte|null, {diff, pop}), g.cell(i) */
  function grid(o = {}) {
    const root = h('div', { class: 'ch03-g mono k-' + (o.kind || 'plain'), style: { '--sz': (o.sz || 56) + 'px', '--gp': (o.gp || 4) + 'px' }, t: o.t });
    const cells = [];
    for (let i = 0; i < 16; i++) {
      const c = h('div', { class: 'ch03-c empty' + (o.onClick ? ' click' : ''), t: o.t ? o.t + '-' + i : null }, h('b'), o.chars ? h('small') : null);
      if (o.onClick) c.addEventListener('click', () => o.onClick(i));
      cells.push(c);
      root.appendChild(c);
    }
    root.put = (i, b, p = {}) => {
      const c = cells[i], none = b == null;
      c.firstChild.textContent = none ? '' : hex2(b);
      if (o.chars) c.lastChild.textContent = none || !readable(b) ? '' : String.fromCharCode(b);
      c.classList.toggle('empty', none);
      c.classList.toggle('diff', !!p.diff && !none);
      if (p.pop) K.kick(c, 'pop');
    };
    root.set = (d, p = {}) => {
      if (p.color) root.style.setProperty('--c', p.color);
      for (let i = 0; i < 16; i++) root.put(i, d ? d[i] : null, { diff: p.diff && d && p.diff[i] !== d[i], pop: p.pop });
      return root;
    };
    root.cell = (i) => cells[i];
    return root;
  }
  /** the same 16 bytes read as characters (unreadable bytes are dots) → t.set(bytes|null, color), t.put(i, byte|null) */
  function tape(o = {}) {
    const root = h('div', { class: 'ch03-tape mono k-' + (o.kind || 'plain') + (o.big ? ' big' : '') });
    const cells = Array.from({ length: 16 }, () => root.appendChild(h('i', { class: 'none' })));
    root.put = (i, b) => {
      cells[i].textContent = b == null ? '' : readable(b) ? String.fromCharCode(b) : '·';
      cells[i].className = b == null ? 'none' : readable(b) ? '' : 'dot';
    };
    root.set = (d, color) => {
      if (color) root.style.setProperty('--c', color);
      for (let i = 0; i < 16; i++) root.put(i, d ? d[i] : null);
      return root;
    };
    return root;
  }
  /** a state grid with its readable strip underneath */
  function block(o = {}) {
    const g = grid(o), tp = tape(o), root = h('div', { class: 'ch03-blk' }, g, tp);
    root.set = (d, p = {}) => { g.set(d, p); tp.set(d, p.color); return root; };
    root.put = (i, b, p) => { g.put(i, b, p); tp.put(i, b); };
    root.cell = g.cell;
    root.grid = g;
    return root;
  }

  // line icons for the four round operations — one vocabulary for the dock buttons (scene 2) and the round wheel (scene 3)
  const ico = (z, ...kids) => s('svg', { viewBox: '0 0 24 24', width: z, height: z, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, ...kids);
  const OPS = [
    { id: 'sub', name: 'SubBytes', icon: (z = 18) => ico(z, s('rect', { x: 2, y: 7, width: 7, height: 10, rx: 2 }), s('path', { d: 'M11.5 12h2.5' }), s('rect', { x: 16, y: 7, width: 6, height: 10, rx: 2, fill: 'currentColor' })) },
    { id: 'shift', name: 'ShiftRows', icon: (z = 18) => ico(z, s('path', { d: 'M8 4h14M6 9.3h14M4 14.6h14M2 20h14' })) },
    { id: 'mix', name: 'MixColumns', icon: (z = 18) => ico(z, s('rect', { x: 8, y: 2, width: 8, height: 20, rx: 2, fill: 'currentColor', 'fill-opacity': 0.3 }), s('path', { d: 'M8 7h8M8 12h8M8 17h8' })) },
    { id: 'ark', name: 'AddRoundKey', icon: () => '🔑' },
  ];

  // ── 1. sixteen bytes in, sixteen bytes out — and back again with the same key ──
  const TEXTS = ['ATTACK AT DAWN!!', 'PIN:0421 PW:1234', 'MEET ME AT 9 PM.'];
  function sceneBlock(ctx) {
    let key = KEY, seed = 0, pt = null, ct = null, out = null, busy = false;
    const bP = block({ kind: 'plain', chars: true, t: 'pt' }), bC = block({ kind: 'cipher', chars: true, t: 'ct' }), bO = block({ kind: 'plain', chars: true, t: 'out' });
    const gK = grid({ sz: 26, gp: 3, kind: 'key', t: 'key' }).set(key);
    const chips = TEXTS.map((txt, i) => h('button', { class: 'ch03-chip mono', t: 'text-' + i, onclick: () => pour(i) }, [...txt].map((ch) => h('i', ch))));
    const machine = (icon, t, fn) => {
      const pips = Array.from({ length: 10 }, () => h('i'));     // ten rounds inside (scene 3 opens the box)
      const el = h('button', { class: 'ch03-m', t, onclick: fn }, h('span', { class: 'ch03-mi' }, icon), h('span', { class: 'ch03-ml mono' }, 'AES'), h('span', { class: 'ch03-mp' }, pips));
      el.pips = pips;
      return el;
    };
    const mL = machine('🔒', 'lock', () => run(true)), mU = machine('🔓', 'unlock', () => run(false));
    const pipeL = h('i'), pipeR = h('i');
    const dice = K.button('', () => roll(), { icon: '🎲', t: 'roll' });

    const paint = () => {
      bC.set(ct);
      bO.set(out);
      bP.classList.toggle('ok', !!out);
      bO.classList.toggle('ok', !!out);
      mL.disabled = busy || !pt || !!ct;
      mU.disabled = busy || !ct || !!out;
      mL.classList.toggle('ready', !mL.disabled);
      mU.classList.toggle('ready', !mU.disabled);
      dice.disabled = busy;
    };
    // the text chip pours into the state column by column
    async function pour(n) {
      if (busy) return;
      busy = true;
      pt = ct = out = null;
      bP.set(null);
      paint();
      chips.forEach((c, i) => c.classList.toggle('on', i === n));
      const bytes = C.utf8(TEXTS[n]);
      for (let i = 0; i < 16; i++) {
        ctx.fly(chips[n].children[i], bP.cell(i), { kind: 'plain', text: TEXTS[n][i], ms: 280 }).then(() => bP.put(i, bytes[i], { pop: true }));
        await ctx.sleep(42);
      }
      await ctx.sleep(320);
      pt = bytes;
      busy = false;
      paint();
    }
    async function roll() {
      if (busy) return;
      busy = true;
      key = C.rng(++seed * 7919).bytes(16);
      ct = out = null;
      paint();
      for (let i = 0; i < 16; i++) { gK.put(i, key[i], { pop: true }); await ctx.sleep(22); }
      busy = false;
      paint();
    }
    // the block goes through the machine: 🔒 with the key → unreadable, 🔓 with the same key → the original bytes
    async function run(enc) {
      const m = enc ? mL : mU, src = enc ? bP : bC, dst = enc ? bC : bO, data = enc ? pt : ct;
      if (busy || !data || (enc ? ct : out)) return;
      busy = true;
      paint();
      const rk = C.aes.expandKey(key), res = enc ? C.aes.encryptBlock(data, rk) : C.aes.decryptBlock(data, rk);
      const pipe = enc ? pipeL : pipeR, sz = src.cell(0).getBoundingClientRect().width * 0.7;
      pipe.classList.add('hot');
      await ctx.fly(gK, m, { kind: 'key', text: '🔑', w: sz, h: sz, ms: 420 });
      m.classList.add('run');
      for (let i = 0; i < 16; i++) {
        ctx.fly(src.cell(i), m, { kind: enc ? 'plain' : 'cipher', text: hex2(data[i]), w: sz, h: sz, ms: 300 });
        await ctx.sleep(24);
      }
      await ctx.sleep(300);
      for (let r = 0; r < 10; r++) { m.pips[enc ? r : 9 - r].classList.add('on'); await ctx.sleep(60); }
      for (let i = 0; i < 16; i++) {
        ctx.fly(m, dst.cell(i), { kind: enc ? 'cipher' : 'plain', text: hex2(res[i]), ms: 300 }).then(() => dst.put(i, res[i], { pop: true }));
        await ctx.sleep(36);
      }
      await ctx.sleep(340);
      m.pips.forEach((p) => p.classList.remove('on'));
      m.classList.remove('run');
      pipe.classList.remove('hot');
      if (enc) ct = res; else out = res;
      busy = false;
      paint();
      if (!enc) { K.burst(bO.grid, { kind: 'plain', n: 24 }); ctx.done(); }
    }

    ctx.stage.append(h('div', { class: 'ch03-b' },
      h('div', { class: 'ch03-chips' }, chips),
      h('div', { class: 'ch03-rig' }, h('div', { class: 'ch03-keybox' }, h('span', '🔑'), gK, dice), h('div', { class: 'ch03-stem' }), h('div', { class: 'ch03-pipe' }, pipeL, pipeR)),
      h('div', { style: { gridArea: '2 / 1' } }, bP), h('div', { style: { gridArea: '2 / 2' } }, mL), h('div', { style: { gridArea: '2 / 3' } }, bC),
      h('div', { style: { gridArea: '2 / 4' } }, mU), h('div', { style: { gridArea: '2 / 5' } }, bO)));
    paint();
    pour(0);
  }

  // ── 2. one round by hand: substitute, shift, mix, add the round key ──
  function sceneRound(ctx) {
    const rk = C.aes.expandKey(KEY), SZ = 64, GP = 5;
    // round 0 is the key alone: the plaintext meets K0 before any S-box (step 3 = AddRoundKey), then rounds 1… run all four operations
    let st = PT.slice(), prev = null, step = 3, round = 0, n = 0, busy = false;   // n = operations applied so far (drives the colour)
    let view = 0, lit = 0;                                         // round and progress on display: they stay on the finished round until the next one starts

    const gB = grid({ sz: 38, gp: 3 });
    const gA = grid({ sz: SZ, gp: GP, t: 'state', onClick: (i) => probe(i) });
    const gK = grid({ sz: 38, gp: 3, kind: 'key', t: 'rkey' });
    const rows = h('div', { class: 'ch03-rows mono', style: { '--sz': SZ + 'px', '--gp': GP + 'px' } }, ['', '‹', '‹‹', '‹‹‹'].map((a) => h('i', a)));
    const pips = OPS.map(() => h('i')), rTag = K.tag('R0'), kTag = h('span', 'K0');
    const rdIn = h('b'), rdOut = h('b'), rd = h('span', { class: 'ch03-rd mono' }, rdIn, '➜', rdOut);

    // the S-box: a fixed public 16×16 table. row = high nibble, column = low nibble
    const sb = h('div', { class: 'ch03-sb mono', t: 'sbox' }), sbCells = [], hdR = [], hdC = [];
    const barR = h('u', { class: 'r' }), barC = h('u', { class: 'c' });
    sb.append(barR, barC, h('i', { class: 'hd' }));
    for (let c = 0; c < 16; c++) hdC.push(sb.appendChild(h('i', { class: 'hd' }, c.toString(16))));
    for (let r = 0; r < 16; r++) {
      hdR.push(sb.appendChild(h('i', { class: 'hd' }, r.toString(16))));
      for (let c = 0; c < 16; c++) { const v = C.aes.SBOX[r * 16 + c]; sbCells.push(sb.appendChild(h('i', { style: { '--a': Math.round(3 + (v / 255) * 30) + '%' } }, hex2(v)))); }
    }
    let aim = -1;
    const aimAt = (b, keep) => {                                   // cross-hair on byte b; keep = leave a mark where the last one was
      if (aim >= 0) { sbCells[aim].classList.remove('hit'); if (keep) sbCells[aim].classList.add('was'); hdR[aim >> 4].classList.remove('on'); hdC[aim & 15].classList.remove('on'); }
      aim = b;
      sb.classList.toggle('aim', b >= 0);
      rd.classList.toggle('on', b >= 0);
      if (b < 0) return;
      barR.style.transform = `translateY(${((b >> 4) + 1) * 21}px)`;
      barC.style.transform = `translateX(${((b & 15) + 1) * 21}px)`;
      sbCells[b].classList.add('hit');
      hdR[b >> 4].classList.add('on');
      hdC[b & 15].classList.add('on');
      rdIn.textContent = hex2(b);
      rdOut.textContent = hex2(C.aes.SBOX[b]);
    };
    const clearAim = () => {
      aimAt(-1);
      sbCells.forEach((c) => c.classList.remove('was'));
      for (let i = 0; i < 16; i++) gA.cell(i).classList.remove('sel');
    };
    const probe = (i) => {                                         // click a byte while SubBytes is next: where will it send it?
      if (busy || step) return;
      clearAim();
      gA.cell(i).classList.add('sel');
      aimAt(st[i]);
    };
    const done = (anims) => ctx.live(Promise.all(anims.map((a) => a.finished)));

    const ANIM = [
      // SubBytes — every byte is replaced by its S-box entry (the first lookup slowly, the rest as a volley)
      async (a, b) => {
        for (let i = 0; i < 16; i++) {
          const first = i === 0, cell = gA.cell(i);
          cell.classList.add('sel');
          aimAt(a[i], true);
          await ctx.sleep(first ? 700 : 80);
          const land = ctx.fly(sbCells[a[i]], cell, { kind: kindAt(n / 40), text: hex2(b[i]), ms: first ? 450 : 230 })
            .then(() => { gA.put(i, b[i], { diff: true, pop: true }); cell.classList.remove('sel'); });
          if (first) await land;
        }
        await ctx.sleep(320);
        aimAt(-1, true);
      },
      // ShiftRows — row r slides r cells to the left; what falls off the left edge comes back in on the right
      async (a, b) => {
        const dx = gA.cell(4).offsetLeft - gA.cell(0).offsetLeft;
        for (let r = 0; r < 4; r++) {
          rows.children[r].classList.add('on');
          if (!r) { await ctx.sleep(260); continue; }
          const anims = [0, 1, 2, 3].map((c) => {
            const to = (c - r + 4) % 4, x = (to - c) * dx, el = gA.cell(r + 4 * c);
            el.style.zIndex = to > c ? 2 : 1;
            return el.animate(to > c ? [{ transform: 'none' }, { transform: `translate(${x / 2}px,${-SZ * 0.45}px) scale(.8)` }, { transform: `translate(${x}px,0)` }]
              : [{ transform: 'none' }, { transform: `translate(${x}px,0)` }], { duration: 420 + r * 70, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
          });
          await done(anims);
          for (let c = 0; c < 4; c++) { const i = r + 4 * c; gA.put(i, b[i], { diff: true }); gA.cell(i).style.zIndex = ''; }
          anims.forEach((an) => an.cancel());
        }
        await ctx.sleep(200);
        for (const el of rows.children) el.classList.remove('on');
      },
      // MixColumns — the four bytes of a column melt together and come out as four new bytes, each a blend of all four
      async (a, b) => {
        const dy = gA.cell(1).offsetTop - gA.cell(0).offsetTop;
        for (let c = 0; c < 4; c++) {
          const els = [0, 1, 2, 3].map((r) => gA.cell(4 * c + r));
          const merged = (r) => ({ transform: `translateY(${(1.5 - r) * dy}px) scale(.6)`, filter: 'brightness(2.4)' });
          const inn = els.map((el, r) => el.animate([{ transform: 'none', filter: 'none' }, merged(r)], { duration: 280, easing: 'ease-in', fill: 'forwards' }));
          await done(inn);
          els.forEach((el, r) => gA.put(4 * c + r, b[4 * c + r], { diff: true }));
          const outn = els.map((el, r) => el.animate([merged(r), { transform: 'none', filter: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,.7,.2,1)' }));
          inn.forEach((an) => an.cancel());
          await done(outn);
        }
      },
      // AddRoundKey — the round key drops onto the state, byte on byte, and is XORed in
      async (a, b) => {
        const k = C.aes.roundKey(rk, round);
        await Promise.all(Array.from(k, (v, i) => ctx.fly(gK.cell(i), gA.cell(i), { kind: 'key', text: hex2(v), ms: 650 })));
        gA.style.setProperty('--c', mix((n + 1) / 40));             // K0 on the plaintext: from here on it is no longer amber
        for (let i = 0; i < 16; i++) { gA.put(i, b[i], { diff: true }); K.kick(gA.cell(i), 'xor'); }
        await ctx.sleep(600);
      },
    ];
    const FN = [(x) => C.aes.subBytes(x), (x) => C.aes.shiftRows(x), (x) => C.aes.mixColumns(x), (x) => C.aes.addRoundKey(x, rk, round)];

    const btns = OPS.map((op, i) => K.button(op.name, () => apply(i), { icon: op.icon(), t: op.id, kind: op.id === 'ark' ? 'key' : null }));
    const reset = K.button('', () => {
      if (busy) return;
      st = PT.slice(); prev = null; step = 3; round = 0; n = 0; view = 0; lit = 0;
      clearAim();
      gA.set(st, { color: mix(0) });
      paint();
    }, { icon: '↺', t: 'again' });
    const paint = () => {
      gB.set(prev, { color: mix(Math.max(0, n - 1) / 40) });
      gK.set(C.aes.roundKey(rk, view));
      kTag.textContent = 'K' + view;
      rTag.textContent = 'R' + view;
      pips.forEach((p, i) => { p.classList.toggle('on', i < lit); p.classList.toggle('skip', !view && i < 3); });   // round 0 has no sub/shift/mix
      btns.forEach((b, i) => { b.disabled = busy || i !== step || round > 9; b.classList.toggle('pulse', !b.disabled); });
      reset.disabled = busy;
      gA.classList.toggle('ch03-look', !busy && !step);             // bytes can be probed only while the S-box is the next tool
      sbCard.classList.toggle('idle', step !== 0);                  // the tool of the next operation is lit, the others step back
      kCard.classList.toggle('idle', step !== 3);
    };
    async function apply(i) {
      if (busy || i !== step || round > 9) return;
      busy = true;
      clearAim();
      const before = st, next = FN[i](st);
      prev = before;
      view = round;
      lit = i;
      paint();
      const col = mix((n + 1) / 40);
      gB.set(before, { color: mix(n / 40) });
      gA.set(before, { color: n ? col : mix(0) });                  // drop the previous highlights (the plaintext stays amber until K0 lands)
      sb.style.setProperty('--c', col);
      rd.style.setProperty('--c', col);
      await ANIM[i](before, next);
      st = next;
      n++;
      lit = i + 1;
      if (++step === 4) {
        step = 0;
        if (round++) { K.burst(gA, { kind: kindAt(n / 40), n: 24 }); ctx.done(); }   // K0 alone (round 0) is not a round yet
      }
      busy = false;
      paint();
    }

    sb.style.setProperty('--c', mix(0));
    rd.style.setProperty('--c', mix(0));
    gA.set(st, { color: mix(0) });
    const kCard = K.card({ t: ['🔑 ', kTag], kind: 'key', class: 'ch03-tool' }, gK), sbCard = K.card({ t: ['S-box', rd], class: 'ch03-tool ch03-sbc' }, sb);
    ctx.stage.append(
      K.col(K.card('전', gB), kCard),
      h('div', { class: 'arrow' }, '➜'),
      K.card({ t: ['후', rTag, h('span', { class: 'ch03-pips' }, pips)] }, K.row(rows, gA)),
      sbCard);
    ctx.dock.append(...btns, reset);
    paint();
  }

  // ── 3. the same round ten times, each with its own round key ──
  function sceneRounds(ctx) {
    const tr = C.aes.trace(PT, KEY), rk = C.aes.expandKey(KEY), LAST = tr.length - 1;
    const ANG = { in: -90, ark: 270, sub: 0, shift: 90, mix: 180 }, POS = { sub: [50, 0], shift: [100, 50], mix: [50, 100], ark: [0, 50] };
    const NAME = { in: '평문', sub: 'SubBytes', shift: 'ShiftRows', mix: 'MixColumns', ark: 'AddRoundKey' };
    let at = 0, playing = false;
    const seen = new Set();

    const ref = block({ sz: 48, gp: 4, kind: 'plain' }).set(PT);
    const live = block({ sz: 68, gp: 5, big: true, t: 'state' });

    // the round as a wheel: one turn = one round
    const nodes = {}, hand = h('div', { class: 'ch03-hand' }), num = h('b', '0'), opTag = K.tag('', 'meta');
    const orbit = h('div', { class: 'ch03-orbit' }, OPS.map((op) => (nodes[op.id] = h('div', { class: 'ch03-op' + (op.id === 'ark' ? ' k-key' : ''), style: { left: POS[op.id][0] + '%', top: POS[op.id][1] + '%' } }, op.icon(28)))));
    const wheel = h('div', { class: 'ch03-wheel' }, h('div', { class: 'ch03-ring' }), hand, orbit, h('div', { class: 'ch03-hub' }, num, h('small', '/10')));

    // the whole cipher as a score: 41 steps in 11 groups, the round key of each group above it
    const ticks = [], tiles = [], groups = [];
    for (let r = 0; r <= 10; r++) {
      const tile = h('div', { class: 'ch03-kt' }, Array.from(C.aes.roundKey(rk, r), (v) => h('i', { style: { '--a': Math.round(10 + (v / 255) * 90) + '%' } })));
      const row = h('div', { class: 'ch03-ticks' });
      tiles.push(tile);
      groups.push(h('div', { class: 'ch03-grp' }, tile, row, h('small', String(r))));
    }
    tr.forEach((st, i) => {
      const tk = h('button', { class: 'ch03-tk k-' + (st.op === 'in' ? 'plain' : st.op === 'ark' ? 'key' : 'meta'), t: 'tick-' + i, onclick: () => { playing = false; show(i); } });
      ticks.push(tk);
      groups[st.round].children[1].appendChild(tk);
    });

    const first = K.button('', () => { playing = false; show(0); }, { icon: '⏮', t: 'first' });
    const back = K.button('', () => { playing = false; show(at - 1); }, { icon: '◀', t: 'back' });
    const play = K.button('', () => { if (!playing && at === LAST) show(0); playing = !playing; show(at); }, { icon: '▶', kind: 'primary', t: 'play' });
    const fwd = K.button('', () => { playing = false; show(at + 1); }, { icon: '▶', t: 'fwd' });
    fwd.querySelector('.ico').after(h('span', { class: 'mono' }, '|'));

    function show(i) {
      const moved = i !== at;
      at = Math.max(0, Math.min(LAST, i));
      const st = tr[at], col = mix(at / LAST);
      live.set(st.state, { color: col });
      ticks.forEach((tk, k) => { tk.classList.toggle('past', k < at); tk.classList.toggle('on', k === at); });
      tiles.forEach((tl, r) => { tl.classList.toggle('on', st.op === 'ark' && r === st.round); tl.classList.toggle('used', r < st.round || (r === st.round && st.op === 'ark')); });
      groups.forEach((g, r) => g.classList.toggle('on', r === st.round));
      OPS.forEach((op) => { nodes[op.id].classList.toggle('on', op.id === st.op); nodes[op.id].classList.toggle('skip', op.id === 'mix' && st.round === 10); });
      hand.style.transform = `rotate(${(Math.max(st.round, 1) - 1) * 360 + ANG[st.op] - (st.round === 0 ? 360 : 0)}deg)`;
      num.textContent = st.round;
      opTag.textContent = NAME[st.op];
      opTag.className = 'tag k-' + (st.op === 'in' ? 'plain' : st.op === 'ark' ? 'key' : 'meta');
      seen.add(st.round);
      if (at === LAST) playing = false;
      first.disabled = back.disabled = at === 0;
      fwd.disabled = at === LAST;
      play.querySelector('.ico').textContent = playing ? '⏸' : '▶';
      if (at === LAST && moved && seen.size === 11) {               // every round was actually visited on the way
        K.burst(live.grid, { kind: 'cipher', n: 24 });
        ctx.done();
      }
    }
    ctx.every(130, () => { if (playing) show(at + 1); });

    ctx.stage.append(K.col({ class: 'center', style: { gap: '22px' } },
      K.row({ style: { gap: '26px' } }, ref, h('div', { class: 'arrow' }, '➜'), live, K.col({ class: 'center', style: { gap: '6px' } }, wheel, opTag)),
      K.card(null, h('div', { class: 'ch03-score' }, h('div', { class: 'ch03-grp' }, h('span', '🔑'), h('div', { class: 'ch03-ticks', style: { height: '26px' } }), h('small', ' ')), groups))));
    ctx.dock.append(first, back, play, fwd);
    show(0);
  }

  // ── 4. avalanche: flip one input bit, about half of the output bits flip ──
  function sceneAvalanche(ctx) {
    const arks = (pt, key) => C.aes.trace(pt, key).filter((st) => st.op === 'ark').map((st) => st.state);   // the state after round 0 … 10
    const A = arks(PT, KEY);
    let flip = null, gen = 0;                                      // flip = {key: bool, i: bit}
    const pick = (key, i) => { flip = flip && flip.key === key && flip.i === i ? null : { key, i }; run(); };
    const bP = K.bits(PT, { kind: 'plain', t: 'pb', onToggle: (i) => pick(false, i) });
    const bK = K.bits(KEY, { kind: 'key', t: 'kb', onToggle: (i) => pick(true, i) });

    // difference map of one round: 16 bytes in state order (column by column), 8 bits per byte; lit = this bit differs
    const maps = A.map((_, r) => {
      const cells = [], num = h('b');
      const g = h('div', { class: 'ch03-dg' }, Array.from({ length: 16 }, () => h('div', Array.from({ length: 8 }, () => { const c = h('i'); cells.push(c); return c; }))));
      const root = h('div', { class: 'ch03-dm mono', style: { '--c': mix((4 * r + 1) / 41) } }, h('small', String(r)), g, num);
      root.set = (d, n) => {
        cells.forEach((c, i) => c.classList.toggle('on', !!d && C.getBit(d, i) === 1));
        num.textContent = d ? n : '';
        root.classList.toggle('lit', !!d);
      };
      root.cell = (i) => cells[i];
      return root;
    });
    const rowA = K.bytes(A[10], { kind: 'cipher', size: 'l' }), rowB = K.bytes(A[10], { kind: 'cipher', size: 'l', t: 'after' });
    const cNum = h('span', '0'), cBar = h('i');
    const count = h('div', { class: 'ch03-count', t: 'count' }, h('span', '뒤집힌 비트'), h('b', { class: 'mono' }, cNum, h('small', '/128')), h('div', cBar));
    const setCount = (n) => { cNum.textContent = n; cBar.style.width = (n / 128) * 100 + '%'; };

    async function run() {
      const g = ++gen;
      const pt = flip && !flip.key ? C.flipBit(PT, flip.i) : PT, key = flip && flip.key ? C.flipBit(KEY, flip.i) : KEY;
      bP.update(pt, { diff: PT });
      bK.update(key, { diff: KEY });
      maps.forEach((m) => m.set(null));
      setCount(0);
      rowB.update(A[10], { diff: A[10], flash: false });            // nothing flipped yet: both encryptions agree
      if (!flip) return;
      const B = arks(pt, key);                                      // the second encryption, real, round by round
      const from = (flip.key ? bK : bP).querySelector(`[data-t="${flip.key ? 'kb' : 'pb'}-${flip.i}"]`);
      await ctx.fly(from, maps[0].cell(flip.i), { kind: flip.key ? 'key' : 'plain', ms: 380, w: 14, h: 14 });
      if (g !== gen) return;
      for (let r = 0; r <= 10; r++) {
        const n = C.bitDiff(A[r], B[r]);
        maps[r].set(C.xor(A[r], B[r]), n);
        setCount(n);
        await ctx.sleep(r < 3 ? 320 : 120);
        if (g !== gen) return;
      }
      rowB.update(B[10], { diff: A[10], flash: true });
      K.burst(maps[10], { kind: 'cipher' });
      if (C.bitDiff(A[10], B[10]) >= 40) ctx.done();
    }

    ctx.stage.append(K.col({ class: 'center', style: { gap: '14px' } },
      K.row({ style: { gap: '20px' } }, K.card({ t: '평문', kind: 'plain', class: 'ch03-bits' }, bP), K.card({ t: '🔑', kind: 'key', class: 'ch03-bits' }, bK)),
      K.card(null, h('div', { class: 'ch03-dms' }, maps)),
      K.row({ style: { gap: '24px' } }, K.card(null, h('div', { class: 'ch03-out' }, K.tag('전'), rowA, K.tag('후'), rowB)), count)));
    ctx.dock.append(
      K.button('', () => { const key = Math.random() < 0.5; let i = Math.floor(Math.random() * 128); if (flip && flip.key === key && flip.i === i) i = (i + 1) % 128; pick(key, i); }, { icon: '🎲', t: 'rand' }),
      K.button('', () => { flip = null; run(); }, { icon: '↺', t: 'clear' }));
  }

  // ── 5. a key with one wrong bit is as useless as a random one ──
  function sceneWrongKey(ctx) {
    const k2 = C.unhex('0f1e2d3c4b5a69788796a5b4c3d2e1f0');
    const shown = new Uint8Array(K.geo.DISK), rowKind = new Array(8).fill('cipher');
    let plain, cipher, start, cur, gen = 0;
    const px = K.pixels(shown, { scale: 3, kind: 'cipher', t: 'pic' });
    const lock = h('div', { class: 'ch03-lock' }, '🔒');
    const kb = K.bits(new Uint8Array(2), { kind: 'key', size: 'l', t: 'kb', onToggle: (i) => { cur = C.flipBit(cur, i); attempt(true); } });
    const hist = h('div', { class: 'ch03-hist' });
    const right = K.meter({ label: '🔑 맞은 비트', kind: 'key', t: 'right' }), sim = K.meter({ label: '🐧 닮은 정도', kind: 'plain', t: 'sim' });
    right.classList.add('ch03-m2');
    sim.classList.add('ch03-m2');

    // every click decrypts the whole disk again with the key as it now stands
    async function attempt(tried) {
      const g = ++gen, ok = C.eq(cur, KEY), kind = ok ? 'plain' : 'cipher';
      kb.update(cur.subarray(0, 2), { diff: start.subarray(0, 2) });
      const out = C.xts.decryptDisk(cipher, cur, k2), raster = K.img.fromDisk(out);
      let same = 0;
      for (let i = 0; i < out.length; i++) if (out[i] === plain[i]) same++;
      const like = same / out.length, wrong = C.bitDiff(cur, KEY);
      right.set((128 - wrong) / 128, 128 - wrong + '/128');         // how close the key is…
      sim.set(like, Math.round(like * 100) + '%');                  // …and how close the picture is
      lock.textContent = ok ? '🔓' : '🔒';
      if (tried && !ok) K.kick(lock);
      hist.appendChild(h('div', { class: 'ch03-try' }, K.pixels(raster, { scale: 0.4375, kind }), h('u', h('i', { style: { width: like * 100 + '%' } })),
        h('span', Array.from({ length: Math.min(8, wrong) }, () => h('i')))));                     // pink dots = wrong key bits in this attempt
      if (hist.children.length > 7) hist.firstChild.remove();
      for (let r = 0; r < 8; r++) {                                 // sector row by sector row
        shown.set(raster.subarray(r * 2048, (r + 1) * 2048), r * 2048);
        rowKind[r] = kind;
        px.update(shown, (i) => rowKind[i >> 11]);
        await ctx.sleep(22);
        if (g !== gen) return;
      }
      if (ok) { K.burst(px, { kind: 'plain', n: 36, spread: 170 }); ctx.done(); }
    }
    function deal() {
      plain = K.img.toDisk(K.art(K.ART_NAMES[Math.floor(Math.random() * K.ART_NAMES.length)]));
      cipher = C.xts.encryptDisk(plain, KEY, k2);
      start = cur = C.flipBit(KEY, Math.floor(Math.random() * 16));   // 127 of 128 key bits are right
      hist.replaceChildren();
      attempt();
    }

    ctx.stage.append(
      K.card({ t: '🐧' }, h('div', { class: 'ch03-pic' }, px, lock)),           // what the OS sees after decrypting; the disk itself stays ciphertext
      K.col({ style: { gap: '16px' } },
        K.card({ t: '🔑', kind: 'key' }, kb, h('div', { class: 'ch03-rest' }, K.bits(KEY.subarray(2), { kind: 'key' })), right),
        K.card(null, hist, sim)));
    ctx.dock.append(K.button('', deal, { icon: '🎲', t: 'new' }));
    deal();
  }

  Lab.chapter({
    id: 'aes', num: 3, group: 1, icon: '🧱', title: 'AES 블록',
    scenes: [
      { id: 'block', title: '블록', mission: '잠갔다가 다시 열어라', insight: '16바이트 ↔ 16바이트', mount: sceneBlock },
      { id: 'round', title: '라운드', mission: '1라운드를 완주하라', insight: '바꾸고 · 밀고 · 섞고 · 키', mount: sceneRound },
      { id: 'rounds', title: '10라운드', mission: '10라운드 끝까지', insight: '같은 동작을 10번', mount: sceneRounds },
      { id: 'avalanche', title: '눈사태', mission: '1비트로 절반 뒤집기', insight: '1비트 → 절반이 바뀐다', mount: sceneAvalanche },
      { id: 'wrongkey', title: '틀린 키', mission: '맞는 키를 찾아라', insight: '거의 맞는 키는 없다', mount: sceneWrongKey },
    ],
  });
})();
