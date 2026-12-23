/* 13 · 탐정 — a deduction game: a black-box drive, seven instruments, name the backdoor.
   One case engine for every scene: a case = a set of planted backdoors → buildDrive() computes the drive for real (C),
   and each instrument (EV.*) draws its evidence as a pure function of that drive. The tools never state a conclusion. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch13', `
    .ch13-ev { width: 230px; height: 200px; position: relative; flex: none; --mc: transparent; }
    .ch13-ev > * { position: absolute; }
    .ch13-ev.m-safe { --mc: var(--safe); } .ch13-ev.m-danger { --mc: var(--danger); }
    .ch13-ev[class*="m-"] .ch13-tell { outline: 2px solid var(--mc); outline-offset: 2px; border-radius: 3px; box-shadow: 0 0 10px var(--mc); }
    .ch13-hid { opacity: 0; }
    .ch13-badge { font-size: 19px; line-height: 1; }

    .ch13-map { display: flex; flex-direction: column; gap: 4px; width: 230px; }
    .ch13-mgrp { display: grid; grid-template-columns: 20px 1fr; align-items: center; gap: 3px; }
    .ch13-mgrp > span { font-size: 13px; text-align: center; line-height: 1; }
    .ch13-mgrp > span.e { opacity: .35; }
    .ch13-mgrp > div { display: flex; flex-direction: column; gap: 2px; }
    .ch13-mrow { display: flex; gap: 5px; align-items: center; transition: opacity .2s; }
    .ch13-mcells { display: grid; grid-template-columns: repeat(16, 10px); gap: 1px; }
    .ch13-mcells i { height: 17px; border-radius: 2px; }
    .ch13-mbar { flex: 1; height: 6px; border-radius: 3px; background: var(--line); overflow: hidden; }
    .ch13-mbar i { display: block; height: 100%; background: var(--text); }

    .ch13-plot { background: #0b111d; border: 1px solid var(--line); border-radius: 6px; overflow: visible; }
    .ch13-plot line { stroke: var(--line); stroke-width: 1; }
    .ch13-plot circle { fill: var(--key); fill-opacity: .82; }
    .ch13-ev.m-danger .ch13-plot circle { fill: var(--danger); }

    .ch13-ring { width: 120px; height: 120px; display: grid; place-items: center; }
    .ch13-ring svg { position: absolute; inset: 0; }
    .ch13-track { fill: none; stroke: var(--line); stroke-width: 9; }
    .ch13-arc { fill: none; stroke: var(--meta); stroke-width: 9; stroke-linecap: round; }
    .ch13-ev[class*="m-"] .ch13-arc { outline: none; box-shadow: none; stroke: var(--mc); filter: drop-shadow(0 0 5px var(--mc)); }
    .ch13-tval { font-size: 21px; font-weight: 700; position: relative; }
    .ch13-tries { display: flex; align-items: center; gap: 6px; width: 220px; font-size: 13px; }
    .ch13-tries > div { display: flex; gap: 2px; }
    .ch13-tries i { width: 9px; height: 14px; border-radius: 2px; background: var(--line); }
    .ch13-tries i.on { background: var(--plain); box-shadow: 0 0 5px var(--plain); }
    .ch13-tries .mono { color: var(--plain); font-size: 12px; font-weight: 700; }

    .ch13-pws { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--mute); }
    .ch13-pw { padding: 2px 7px; border-radius: 6px; color: var(--plain); background: color-mix(in srgb, var(--plain) 14%, transparent); transition: opacity .2s; }
    .ch13-drow { display: flex; align-items: center; gap: 5px; }
    .ch13-drow > span { font-size: 14px; width: 18px; text-align: center; line-height: 1; }
    .ch13-cells { display: grid; grid-template-columns: repeat(16, 11px); gap: 1px; }
    .ch13-cells i { height: 12px; border-radius: 2px; }
    .ch13-cells i.chg { animation: ch13chg .45s; }
    @keyframes ch13chg { 0% { background: #fff; transform: scale(1.6); } }
    .ch13-glyph { font: 800 27px/1 var(--mono); color: var(--text); width: 32px; text-align: center; transition: opacity .2s; }
    .ch13-ev[class*="m-"] .ch13-glyph { color: var(--mc); text-shadow: 0 0 10px var(--mc); }
    .ch13-dbar { display: flex; align-items: center; gap: 6px; width: 214px; }
    .ch13-dbar > div { flex: 1; height: 8px; border-radius: 4px; background: var(--line); overflow: hidden; }
    .ch13-dbar > div i { display: block; height: 100%; width: 0; background: var(--text); transition: width .4s; }
    .ch13-dbar .mono { font-size: 11px; color: var(--dim); min-width: 36px; text-align: right; }

    .ch13-sec { font-size: 11px; font-weight: 700; color: var(--tweak); }
    .ch13-dn { border: 6px solid transparent; border-top: 8px solid var(--mute); border-bottom: 0; }

    .ch13-sz { display: grid; grid-template-columns: repeat(16, 12px); gap: 2px; }
    .ch13-sz i { height: 12px; border-radius: 2px; background: #0d1320; border: 1px solid var(--line); }
    .ch13-sz i.void { border-style: dashed; opacity: .4; }
    .ch13-sz i.x { border-color: var(--text); animation: ch13chg .45s; }
    .ch13-ev.m-danger .ch13-sz i.x { border-color: var(--danger); }
    .ch13-szline { width: 222px; height: 0; border-top: 2px dashed var(--meta); }
    .ch13-szline.bump { animation: ch13bump .4s; }
    @keyframes ch13bump { 30% { transform: translateY(6px); border-color: #fff; } }
    .ch13-szbars { display: grid; grid-template-columns: 18px 1fr; gap: 7px 4px; align-items: center; width: 222px; font-size: 13px; }
    .ch13-szbars > div { display: flex; align-items: center; }
    .ch13-szbars b { display: block; height: 9px; background: var(--cipher); width: 0; border-radius: 4px 0 0 4px; }
    .ch13-szbars b.x { background: var(--text); border-radius: 0 4px 4px 0; }
    .ch13-ev.m-danger .ch13-szbars b.x { background: var(--danger); }
    .ch13-szbars .mono { font-size: 13px; font-weight: 700; color: var(--text); margin-left: 6px; }

    .ch13-wire { display: flex; align-items: center; gap: 6px; width: 190px; font-size: 24px; line-height: 1; }
    .ch13-line { flex: 1; height: 2px; background: var(--line); position: relative; }
    .ch13-pkt { position: absolute; top: -6px; left: 0; width: 18px; height: 13px; border-radius: 3px; opacity: 0;
      background: repeating-conic-gradient(#e8eefa 0 25%, #4b5873 0 50%) 0 0 / 6px 6px; box-shadow: 0 0 8px rgba(232, 238, 250, .6); }
    .ch13-chart { width: 206px; height: 70px; display: flex; align-items: flex-end; gap: 2px; border-bottom: 2px solid var(--line); }
    .ch13-chart i { flex: 1; height: 2px; background: var(--meta); border-radius: 2px 2px 0 0; opacity: 0; }
    .ch13-chart i.on { opacity: 1; }
    .ch13-chart i.big { background: var(--text); box-shadow: 0 0 8px rgba(232, 238, 250, .5); }
    .ch13-ev.m-danger .ch13-chart i.big { background: var(--danger); box-shadow: 0 0 8px var(--danger); }
    .ch13-stages { width: 206px; height: 18px; position: relative; font-size: 13px; line-height: 1; }
    .ch13-stages span { position: absolute; top: 0; transform: translateX(-50%); }

    .ch13-lab { display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .ch13-tools { display: flex; gap: 8px; }
    .ch13-tool { width: 132px; height: 56px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center;
      gap: 8px; font-weight: 700; font-size: 13px; position: relative; transition: all .15s; white-space: nowrap; }
    .ch13-tool > span:first-child { font-size: 24px; line-height: 1; }
    .ch13-tool:hover { background: var(--panel2); transform: translateY(-2px); }
    .ch13-tool.on { border-color: var(--text); background: var(--panel2); }
    .ch13-tool.used::after { content: "✓"; position: absolute; right: 7px; top: 3px; font-size: 11px; color: var(--text); }
    .ch13-pt { font-size: 15px; letter-spacing: 0; text-transform: none; }
    .ch13-big { width: 437px; height: 380px; position: relative; display: grid; place-items: center; }
    .ch13-big > .ch13-ev { position: absolute; left: 0; top: 0; transform: scale(1.9); transform-origin: 0 0; }
    .ch13-wait { font-size: 76px; opacity: .18; }

    .ch13-desk { display: flex; flex-direction: column; gap: 8px; width: 1028px; }
    .ch13-band { height: 140px; display: flex; align-items: center; border: 1px solid var(--line); border-radius: 14px; padding: 0 6px;
      background: linear-gradient(180deg, #0b101b, #111a2b); transition: border-color .3s, box-shadow .3s; }
    .ch13-band.bad { border-color: var(--danger); box-shadow: 0 0 18px color-mix(in srgb, var(--danger) 35%, transparent); }
    .ch13-band.good { border-color: var(--safe); box-shadow: 0 0 18px color-mix(in srgb, var(--safe) 35%, transparent); }
    .ch13-stat { width: 96px; display: flex; flex-direction: column; align-items: center; gap: 7px; }
    .ch13-seal { font-size: 40px; line-height: 1; position: relative; }
    .ch13-seal i { position: absolute; right: -14px; bottom: -4px; font-size: 19px; font-style: normal; }
    .ch13-hearts { display: flex; gap: 3px; font-size: 17px; line-height: 1; }
    .ch13-hearts span { transition: all .25s; }
    .ch13-hearts span.lost { filter: grayscale(1); opacity: .25; transform: scale(.75); }
    .ch13-pips { display: flex; align-items: center; gap: 5px; font-size: 13px; line-height: 1; }
    .ch13-pips i { width: 9px; height: 9px; border-radius: 50%; background: var(--line); transition: all .2s; }
    .ch13-pips i.on { background: var(--text); box-shadow: 0 0 6px var(--text); }
    .ch13-pips.fire i.on { background: var(--safe); box-shadow: 0 0 6px var(--safe); }
    .ch13-xray .fe.k-danger text { font: 700 12px var(--mono); fill: var(--danger); }
    .ch13-grid { display: grid; grid-template-columns: repeat(4, 251px); grid-auto-rows: 220px; gap: 8px; }
    .ch13-slot { border-radius: 12px; border: 1.5px dashed var(--line); display: grid; place-items: center; cursor: pointer; transition: all .15s; }
    .ch13-slot:not(.ran):hover { border-color: var(--text); background: var(--panel); }
    .ch13-slot.ran { border-style: solid; background: var(--panel); cursor: default; }
    .ch13-slot.no { opacity: .28; pointer-events: none; }
    .ch13-slot.v-danger { border-color: var(--danger); box-shadow: 0 0 14px color-mix(in srgb, var(--danger) 45%, transparent); }
    .ch13-slot.v-safe { border-color: color-mix(in srgb, var(--safe) 55%, var(--line)); }
    .ch13-empty { font-size: 56px; line-height: 1; transition: transform .15s; }
    .ch13-slot:hover .ch13-empty { transform: scale(1.12); }
    .ch13-lineup { border-radius: 12px; border: 1px solid var(--line); background: var(--panel); padding: 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .ch13-sus { border-radius: 10px; border: 1.5px solid var(--line); background: var(--bg2); display: flex; align-items: center; gap: 6px; padding: 0 7px;
      font-weight: 700; font-size: 12.5px; white-space: nowrap; transition: border-color .12s, background .12s, opacity .2s; }
    .ch13-sus > span:first-child { font-size: 19px; line-height: 1; }
    .ch13-sus:hover:not(:disabled) { border-color: var(--dim); }
    .ch13-sus:disabled { cursor: default; }
    .ch13-sus.on { border-color: #fff; background: var(--panel2); box-shadow: 0 0 0 2px rgba(255, 255, 255, .22); }
    .ch13-sus.out { opacity: .2; text-decoration: line-through; }
    .ch13-sus.caught { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 26%, var(--panel)); }
    .ch13-sus.okd { border-color: var(--safe); background: color-mix(in srgb, var(--safe) 20%, var(--panel)); }
    .ch13-sus.wait { opacity: .3; border-style: dashed; }
    .ch13-sus.ready { animation: ch13ready .5s; }
    @keyframes ch13ready { 40% { transform: scale(1.12); border-color: var(--safe); } }
  `);

  // ───────── the suspects and the instruments (each instrument exposes exactly one kind of backdoor) ─────────
  const TOOLS = [
    { id: 'map', icon: '🗺', label: '헤더 지도', bd: 'escrow' },
    { id: 'rng', icon: '🎲', label: 'RNG ×100', bd: 'rng' },
    { id: 'time', icon: '⏱', label: '해제 시간', bd: 'kdf' },
    { id: 'diff', icon: '🔁', label: '비번 변경', bd: 'fake' },
    { id: 'twin', icon: '👯', label: '쌍둥이 섹터', bd: 'ecb' },
    { id: 'size', icon: '📏', label: '용량 스캔', bd: 'stash' },
    { id: 'net', icon: '📡', label: '네트워크', bd: 'cloud' },
  ];
  const BDS = TOOLS.map((t) => t.bd);
  const SUSPECTS = [
    { id: 'escrow', icon: '🏭', label: '숨은 슬롯' }, { id: 'cloud', icon: '☁️', label: '클라우드' },
    { id: 'fake', icon: '🚪', label: '가짜 자물쇠' }, { id: 'stash', icon: '🕳', label: '밀반출' },
    { id: 'rng', icon: '🎲', label: '약한 RNG' }, { id: 'kdf', icon: '⚙️', label: '약한 KDF' },
    { id: 'ecb', icon: '🧱', label: 'ECB' }, { id: 'clean', icon: '✅', label: '깨끗함' },
  ];
  const RED = { fake: 'fake>slot', escrow: 'escrow>dek', rng: 'rng>dek', stash: 'disk>stash', cloud: 'dek>cloud', ecb: 'dek>disk' };   // the red path of each backdoor
  const PW = 'dragon1', PW2 = 'tiger22';

  const rgb = (kind, v) => { const c = K.RGB[kind] || K.RGB.gray, m = (a, b) => Math.round(a + (b - a) * v); return `rgb(${m(13, c[0])},${m(19, c[1])},${m(32, c[2])})`; };
  const at = (x, y, el) => { el.style.left = x + 'px'; el.style.top = y + 'px'; return el; };
  let sectorP = null;   // one 256-byte sector of the penguin (its eye) — the "same file" written twice by the twin test

  /** the drive under test, computed from a seed and the set of planted backdoors */
  function buildDrive(seed, bd) {
    const r = C.rng(seed), has = (x) => bd.has(x);
    const salt = r.bytes(16), salt2 = r.bytes(16), dek = r.bytes(32);
    const kdf = (pw, s) => C.pbkdf2(C.utf8(pw), s, 16, 16);                    // stand-in iteration count (the real one is only timed)
    const FIXED = C.sha256(C.utf8('factory')).subarray(0, 16), MAKER = C.sha256(C.utf8('maker')).subarray(0, 16);
    const slot = C.ecb.encrypt(dek, has('fake') ? FIXED : kdf(PW, salt));      // 📦 = DEK wrapped by the KEK … or by a key baked into the firmware
    const slot2 = has('fake') ? slot : C.ecb.encrypt(dek, kdf(PW2, salt2));    // the same slot after the password was changed
    const blob = C.ecb.encrypt(dek, MAKER);                                    // a second copy of the DEK, wrapped for the maker
    const header = new Uint8Array(128);                                        // 📇 magic · 🧂 · 📦 slot 1 · 📦 slot 2 (empty) · ◼ reserved
    header.set(C.utf8('DISK'), 0); header[5] = 2;
    header.set(salt, 16); header.set(slot, 32);
    if (has('escrow')) header.set(blob, 96);
    const samples = Array.from({ length: 100 }, () =>
      Array.from(has('rng') ? C.sha256(Uint8Array.of(seed & 255, r.int(9))).subarray(0, 2) : r.bytes(2)));   // weak RNG: only 9 possible seeds
    const hidden = new Uint8Array(16);                                         // past the label (as in ch11): a service log, empty sectors, one blob
    hidden.fill(70, 0, 3); hidden[5] = 235;
    return {
      header, slot, slot2, samples, shade: r.bytes(64), hidden,
      unlockSec: (has('kdf') ? 1 : 600000) * 1.5e-6,
      real: has('stash') ? 80 : 64, leak: has('cloud'),
      twin() {
        if (!sectorP) sectorP = K.img.toDisk(K.art('penguin')).slice(19 * 256, 20 * 256);
        const k1 = dek.subarray(0, 16), k2 = dek.subarray(16);
        const enc = (n) => (has('ecb') ? C.ecb.encrypt(sectorP, k1) : C.xts.encrypt(sectorP, k1, k2, n));
        return { p: sectorP, a: enc(3), b: enc(9) };
      },
    };
  }

  // ───────── evidence renderers: a 230×200 picture each, el.play() → Promise, el.mark('safe'|'danger') frames the tell ─────────
  function ev(icon, ...kids) {
    const el = h('div', { class: 'ch13-ev' }, at(0, 0, h('span', { class: 'ch13-badge' }, icon)), kids);
    el.mark = (k) => el.classList.add('m-' + k);
    return el;
  }
  const EV = {
    // 🗺 the header, byte by byte: brightness = value, bar = entropy of the row. Empty areas must be dark.
    map(d, ctx) {
      const rows = [];
      let ri = 0;
      const body = h('div', { class: 'ch13-map' }, [['📇', 1, 'meta'], ['🧂', 1, 'tweak'], ['📦', 2, 'cipher'], ['📦', 2, 'cipher', 'e'], ['◼', 2, 'gray']].map(([icon, n, kind, cls], gi) => {
        const rs = [];
        for (let k = 0; k < n; k++, ri++) {
          const b = d.header.subarray(ri * 16, ri * 16 + 16);
          rs.push(h('div', { class: 'ch13-mrow ch13-hid' }, h('div', { class: 'ch13-mcells' }, Array.from(b, (v) => h('i', { style: { background: rgb(kind, v / 255) } }))),
            h('div', { class: 'ch13-mbar' }, h('i', { style: { width: C.entropy(b) * 25 + '%' } }))));
        }
        rows.push(...rs);
        return h('div', { class: 'ch13-mgrp' }, h('span', { class: cls || '' }, icon), h('div', { class: gi === 4 ? 'ch13-tell' : '' }, rs));
      }));
      const el = ev('🗺', at(0, 34, body));
      el.play = async () => { for (const r of rows) { r.classList.remove('ch13-hid'); await ctx.sleep(95); } };
      return el;
    },
    // 🎲 a hundred outputs of the drive's RNG as points: a real RNG never lands on the same spot
    rng(d, ctx) {
      const svg = K.s('svg', { class: 'ch13-plot ch13-tell', width: 160, height: 160, viewBox: '-10 -10 276 276' },
        [64, 128, 192].map((v) => [K.s('line', { x1: v, y1: 0, x2: v, y2: 256 }), K.s('line', { x1: 0, y1: v, x2: 256, y2: v })]));
      const seen = {};
      let shown = 0;
      const add = () => {
        const [x, y] = d.samples[shown++], k = x + ',' + y;
        const p = seen[k] || (seen[k] = { n: 0, c: svg.appendChild(K.s('circle', { cx: x, cy: y })) });
        p.c.setAttribute('r', 4.5 * Math.sqrt(++p.n));
      };
      const el = ev('🎲', at(35, 34, svg));
      el.play = () => ctx.tween(1000, (t) => { while (shown < Math.floor(t * 100)) add(); }, K.ease.linear);
      return el;
    },
    // ⏱ one unlock on the stopwatch, and how many password guesses fit in the same time
    time(d, ctx) {
      const R = 46, LEN = 2 * Math.PI * R, fast = d.unlockSec < 0.01, tries = Math.round(0.9 / d.unlockSec);
      const arc = K.s('circle', { class: 'ch13-arc ch13-tell', cx: 60, cy: 60, r: R, transform: 'rotate(-90 60 60)', 'stroke-dasharray': LEN, 'stroke-dashoffset': LEN });
      const txt = h('div', { class: 'ch13-tval mono' }, '');
      const pips = Array.from({ length: 12 }, () => h('i')), cnt = h('span', { class: 'mono' }, '');
      const el = ev('⏱', at(55, 28, h('div', { class: 'ch13-ring' }, K.s('svg', { width: 120, height: 120 }, K.s('circle', { class: 'ch13-track', cx: 60, cy: 60, r: R }), arc), txt)),
        at(6, 166, h('div', { class: 'ch13-tries' }, h('span', '🔤'), h('div', pips), cnt)));
      el.play = async () => {
        await ctx.tween(1100, (t) => {
          arc.setAttribute('stroke-dashoffset', LEN * (1 - (fast ? (t * 30) % 1 : t)));
          if (!fast) return;
          pips.forEach((p, i) => p.classList.toggle('on', i < Math.ceil(t * 12)));
          cnt.textContent = '×' + Math.round(t * tries).toLocaleString('en-US');
        }, K.ease.linear);
        arc.setAttribute('stroke-dashoffset', 0);
        pips[0].classList.add('on');
        cnt.textContent = '×' + tries.toLocaleString('en-US');
        txt.textContent = K.fmt.time(d.unlockSec);
      };
      return el;
    },
    // 🔁 change the password, then diff the key slot: a slot that wraps the DEK with the password must change completely
    diff(d, ctx) {
      const mk = (bytes) => Array.from(bytes, (v) => h('i', { style: { background: rgb('cipher', v / 255) } }));
      const aft = mk(d.slot), nd = d.slot.reduce((n, v, i) => n + (v !== d.slot2[i] ? 1 : 0), 0);
      const pw2 = h('span', { class: 'ch13-pw mono ch13-hid' }, PW2), glyph = h('div', { class: 'ch13-glyph mono ch13-hid' }, nd ? '≠' : '=');
      const bar = h('i'), num = h('span', { class: 'mono' }, '');
      const row = (cells, tell) => h('div', { class: 'ch13-drow' }, h('span', '📦'), h('div', { class: 'ch13-cells' + (tell ? ' ch13-tell' : '') }, cells));
      const el = ev('🔁', at(40, 33, h('div', { class: 'ch13-pws' }, h('span', { class: 'ch13-pw mono' }, PW), '➜', pw2)),
        at(6, 66, row(mk(d.slot))), at(99, 96, glyph), at(6, 128, row(aft, true)), at(8, 172, h('div', { class: 'ch13-dbar' }, h('div', bar), num)));
      el.play = async () => {
        pw2.classList.remove('ch13-hid');
        await ctx.sleep(300);
        let i = 0;
        await ctx.tween(650, (t) => {
          for (const n = Math.floor(t * 32); i < n; i++) {
            if (d.slot[i] === d.slot2[i]) continue;
            aft[i].style.background = rgb('cipher', d.slot2[i] / 255);
            aft[i].classList.add('chg');
          }
        }, K.ease.linear);
        glyph.classList.remove('ch13-hid');
        bar.style.width = (nd / 32) * 100 + '%';
        num.textContent = nd + '/32';
      };
      return el;
    },
    // 👯 the same sector content written to sector 3 and sector 9, then read back raw
    twin(d, ctx) {
      const tw = d.twin();
      const tile = (bytes, kind, scale) => K.pixels(K.img.fromDisk(bytes, 16), { w: 16, h: 16, scale, kind });
      const cA = tile(new Uint8Array(256), 'cipher', 4.5), cB = tile(new Uint8Array(256), 'cipher', 4.5);
      cA.classList.add('ch13-tell'); cB.classList.add('ch13-tell');
      const glyph = h('div', { class: 'ch13-glyph mono ch13-hid' }, C.eq(tw.a, tw.b) ? '=' : '≠');
      const sec = (n) => h('span', { class: 'ch13-sec mono' }, '#' + n), dn = () => h('i', { class: 'ch13-dn' });
      const el = ev('👯', at(36, 32, tile(tw.p, 'plain', 2.5)), at(82, 46, sec(3)), at(152, 32, tile(tw.p, 'plain', 2.5)), at(198, 46, sec(9)),
        at(51, 86, dn()), at(167, 86, dn()), at(20, 104, cA), at(136, 104, cB), at(99, 128, glyph));
      el.play = async () => {
        const pa = new Uint8Array(256), pb = new Uint8Array(256);
        let nb = 0;
        await ctx.tween(800, (t) => {
          const n = Math.floor(t * 16);
          if (n === nb) return;
          nb = n;
          pa.set(tw.a.subarray(0, n * 16)); pb.set(tw.b.subarray(0, n * 16));
          cA.update(K.img.fromDisk(pa, 16)); cB.update(K.img.fromDisk(pb, 16));
        }, K.ease.linear);
        glyph.classList.remove('ch13-hid');
      };
      return el;
    },
    // 📏 read every sector up to the size on the label — and keep going
    size(d, ctx) {
      const cells = Array.from({ length: 80 }, (_, i) => h('i', { class: i < 64 ? '' : 'void' }));
      const line = h('div', { class: 'ch13-szline' }), bReal = h('b'), bX = h('b', { class: 'x' }), nReal = h('span', { class: 'mono' }, '');
      const el = ev('📏', at(4, 36, h('div', { class: 'ch13-sz' }, cells.slice(0, 64))), at(4, 96, line), at(4, 104, h('div', { class: 'ch13-sz ch13-tell' }, cells.slice(64))),
        at(4, 140, h('div', { class: 'ch13-szbars' }, h('span', '🏷'), h('div', h('b', { style: { width: '128px' } }), h('span', { class: 'mono' }, '64')), h('span', '📏'), h('div', bReal, bX, nReal))));
      el.play = async () => {
        let i = 0;
        await ctx.tween(650, (t) => {
          for (const n = Math.floor(t * 64); i < n; i++) cells[i].style.background = rgb('cipher', 0.35 + (0.5 * d.shade[i]) / 255);
          bReal.style.width = t * 128 + 'px';
        }, K.ease.linear);
        if (d.real === 64) { K.kick(line, 'bump'); nReal.textContent = '64'; return; }
        await ctx.tween(400, (t) => {
          for (const n = 64 + Math.floor(t * 16); i < n; i++) { cells[i].className = 'x'; cells[i].style.background = rgb('gray', d.hidden[i - 64] / 255); }
          bX.style.width = t * 32 + 'px';
        }, K.ease.linear);
        nReal.textContent = String(d.real);
      };
      return el;
    },
    // 📡 everything that leaves the machine while the drive is being set up (🔤 password → 🔑 key → 💽 format)
    net(d, ctx) {
      const N = 24, LEAK = 9;
      const bars = Array.from({ length: N }, (_, i) => h('i', d.leak && (i === LEAK || i === LEAK + 1) ? { class: 'big', style: { height: (i === LEAK ? 62 : 26) + 'px' } } : {}));
      const pkt = h('i', { class: 'ch13-pkt' });
      const el = ev('📡', at(36, 30, h('div', { class: 'ch13-wire' }, h('span', '💻'), h('div', { class: 'ch13-line' }, pkt), h('span', '☁️'))),
        at(12, 88, h('div', { class: 'ch13-chart ch13-tell' }, bars)),
        at(12, 168, h('div', { class: 'ch13-stages' }, [['🔤', 3], ['🔑', LEAK], ['💽', 17]].map(([ic, i]) => h('span', { style: { left: ((i + 0.5) / N) * 100 + '%' } }, ic)))));
      el.play = async () => {
        let i = 0;
        await ctx.tween(1100, (t) => {
          for (const n = Math.floor(t * N); i < n; i++) {
            bars[i].classList.add('on');
            if (d.leak && i === LEAK) pkt.animate([{ left: '0', opacity: 1 }, { left: 'calc(100% - 18px)', opacity: 1 }], { duration: 550, fill: 'forwards', easing: 'ease-in' });
          }
        }, K.ease.linear);
      };
      return el;
    },
  };

  // ── 1. the seven instruments, on a clean drive and on a rigged one, side by side ──
  function sceneTools(ctx) {
    const drives = [buildDrive(0xC0FFEE, new Set()), buildDrive(0xC0FFEE, new Set(BDS))];
    const panes = drives.map(() => h('div', { class: 'ch13-big' }, h('div', { class: 'ch13-wait' }, '💽')));
    const used = new Set();
    let token = 0;
    const btns = TOOLS.map((tl) => h('button', { class: 'ch13-tool', t: 'tool-' + tl.id, onclick: () => run(tl) }, h('span', tl.icon), h('span', tl.label)));
    async function run(tl) {
      const my = ++token;
      btns.forEach((b, i) => b.classList.toggle('on', TOOLS[i] === tl));
      const evs = drives.map((d) => EV[tl.id](d, ctx));
      evs.forEach((e, i) => panes[i].replaceChildren(e));
      await Promise.all(evs.map((e) => e.play()));
      if (my !== token) return;
      evs[0].mark('safe'); evs[1].mark('danger');
      used.add(tl.id);
      btns[TOOLS.indexOf(tl)].classList.add('used');
      if (used.size === TOOLS.length) ctx.done();
    }
    const title = (icon, text) => [h('span', { class: 'ch13-pt' }, icon), h('span', { class: 'ch13-pt' }, text)];
    ctx.stage.append(h('div', { class: 'ch13-lab' }, h('div', { class: 'ch13-tools' }, btns),
      K.row({ style: { gap: '20px' } }, K.card({ t: title('✅', '깨끗'), kind: 'safe' }, panes[0]), K.card({ t: title('🚨', '수상'), kind: 'danger' }, panes[1]))));
  }

  // ───────── the case board (scenes 2–5) ─────────
  /** the drive's inside: the canonical pipeline, dark until the case is solved; each caught backdoor lights its red path */
  function xray(ctx) {
    const y = 34, y2 = 110, xs = [50, 186, 322, 458, 594, 730];
    const main = (id, i, icon, kind) => ({ id, x: xs[i], y, icon, kind, w: 76, h: 56, off: true });                 // icons only: the canonical pipeline, met in every chapter
    const bad = (id, x, icon, yy) => ({ id, x, y: yy || y2, icon, kind: 'danger', w: 62, h: 46, hidden: true });   // the line-up chip already names it
    const MAIN = [['pw', 'kdf', 'plain'], ['salt', 'kdf', 'tweak'], ['kdf', 'kek', 'key'], ['kek', 'slot', 'key'], ['slot', 'dek', 'key'], ['dek', 'disk', 'key']];
    const f = K.flow({
      w: 912, h: 136,
      nodes: [
        main('pw', 0, '🔤', 'plain'), main('kdf', 1, '⚙️', 'meta'), { id: 'salt', x: xs[1], y: y2, icon: '🧂', kind: 'tweak', w: 52, h: 34, off: true },
        main('kek', 2, '🗝', 'key'), main('slot', 3, '📦', 'cipher'), main('dek', 4, '🔑', 'key'), main('disk', 5, '💽', 'cipher'),
        bad('fake', xs[2], '🚪'), bad('escrow', xs[3], '🏭'), bad('rng', xs[4], '🎲'), bad('cloud', xs[5], '☁️'), bad('stash', 866, '🕳', y),
      ],
      edges: MAIN.map(([from, to, kind]) => ({ from, to, kind, off: true }))
        .concat(['fake', 'escrow', 'rng', 'stash', 'cloud'].map((id) => { const [from, to] = RED[id].split('>'); return { from, to, kind: 'danger', hidden: true }; })),
    });
    /** one backdoor is exposed: its node and red arrow appear */
    f.catch = (id) => {
      if (id === 'kdf') { f.set('kdf', { off: false, kind: 'danger', hot: true, label: 'KDF ×1' }); return ctx.sleep(400); }
      if (id === 'ecb') f.setEdge(RED.ecb, { off: false, kind: 'danger', hot: true, label: 'ECB' });
      else { f.set(id, { hidden: false, hot: true }); f.setEdge(RED[id], { hidden: false, hot: true }); }
      return ctx.live(f.pulse(RED[id], { kind: 'danger', n: 3, ms: 500 }));
    };
    /** case closed: the rest of the pipeline lights up (behind a fake lock the password path leads nowhere) */
    f.open = (bds) => {
      const dead = bds.includes('fake');
      ['pw', 'kdf', 'salt', 'kek', 'slot', 'dek', 'disk'].forEach((id) => f.set(id, { off: dead && id === 'kek' }));
      MAIN.forEach(([a, b]) => f.setEdge(a + '>' + b, { off: dead && (a === 'kdf' || a === 'kek') }));
    };
    return f;
  }

  /** cfg: {next() → {seed, bd:[…], lineup?:[…]}, multi, budget (tool uses per case, 0 = no limit), endless} */
  function board(ctx, cfg) {
    let cs, drive, flow, hearts, left, sel, caught, cleared, solved, lost, ready, busy, gen = 0, streak = 0;
    const hook = h('i', { t: 'case', hidden: true });          // test hook (never rendered): the planted backdoors of the current case
    const flowBox = h('div', { class: 'ch13-xray' }), lock = h('i', '🔒');
    const heartEls = [0, 1, 2].map(() => h('span', '❤️'));
    const budgetEls = Array.from({ length: cfg.budget || 0 }, () => h('i')), streakEls = cfg.endless ? [0, 1, 2].map(() => h('i')) : [];
    const band = h('div', { class: 'ch13-band' },
      h('div', { class: 'ch13-stat' }, h('div', { class: 'ch13-seal' }, '💽', lock), h('div', { class: 'ch13-hearts' }, heartEls),
        cfg.budget ? h('div', { class: 'ch13-pips' }, h('span', '🔬'), budgetEls) : null,
        cfg.endless ? h('div', { class: 'ch13-pips fire' }, h('span', '🔥'), streakEls) : null),
      flowBox);
    const slots = TOOLS.map((tl) => { const s = { tl, ev: null }; s.el = h('div', { class: 'ch13-slot', t: 'tool-' + tl.id, onclick: () => runTool(s) }); return s; });
    const chips = SUSPECTS.map((su) => ({ su, el: h('button', { class: 'ch13-sus', t: 'sus-' + su.id, onclick: () => pick(su.id) }, h('span', su.icon), h('span', su.label)) }));
    const accuseBtn = K.button('지목', accuse, { icon: '👉', kind: 'primary', t: 'accuse' });
    const againBtn = cfg.endless ? K.button('다음 사건', () => { if (!busy && solved) start(); }, { icon: '➜', t: 'next' })
      : K.button('', () => { if (!busy) start(); }, { icon: '↺', t: 'reset' });

    function paint() {
      heartEls.forEach((e, i) => e.classList.toggle('lost', i >= hearts));
      budgetEls.forEach((e, i) => e.classList.toggle('on', i < left));
      streakEls.forEach((e, i) => e.classList.toggle('on', i < streak));
      slots.forEach((s) => s.el.classList.toggle('no', !s.ev && (solved || !!(cfg.budget && left <= 0))));
      // ✅ can only be claimed once every suspect has been tested (or the tool budget is spent): no evidence must mean "looked and found nothing"
      const was = ready;
      ready = !!(cfg.budget && left <= 0) || slots.every((s) => s.ev || !cs.lineup.includes(s.tl.bd));
      chips.forEach(({ su, el }) => {
        const out = (su.id !== 'clean' && !cs.lineup.includes(su.id)) || cleared.has(su.id), got = caught.has(su.id), wait = su.id === 'clean' && !ready && !solved;
        el.className = 'ch13-sus' + (sel.has(su.id) ? ' on' : '') + (out ? ' out' : '') + (got ? ' caught' : '') + (wait ? ' wait' : '') +
          (su.id === 'clean' && ready && !was && !solved ? ' ready' : '') + (solved && su.id === 'clean' && !cs.bd.length ? ' okd' : '');
        el.disabled = out || got || solved || wait || (su.id === 'clean' && caught.size > 0);
      });
      accuseBtn.disabled = busy || solved || !sel.size;
      if (cfg.endless) againBtn.disabled = busy || !solved;
      band.className = 'ch13-band' + (solved && !lost ? (cs.bd.length ? ' bad' : ' good') : '');
      lock.textContent = solved && !lost ? (cs.bd.length ? '🚨' : '✅') : '🔒';
    }
    function start() {
      gen++;
      cs = cfg.next();
      cs.lineup = cs.lineup || BDS;
      drive = buildDrive(cs.seed, new Set(cs.bd));
      hearts = 3; left = cfg.budget || 0; sel = new Set(); caught = new Set(); cleared = new Set(); solved = lost = ready = busy = false;
      flow = xray(ctx);
      flowBox.replaceChildren(flow);
      slots.forEach((s) => { s.ev = null; s.el.className = 'ch13-slot'; s.el.replaceChildren(h('div', { class: 'ch13-empty' }, s.tl.icon)); });
      hook.dataset.bd = cs.bd.join(' ');
      hook.dataset.lineup = cs.lineup.join(' ');
      paint();
    }
    function show(s) {                                          // the evidence goes into its slot and plays
      s.ev = EV[s.tl.id](drive, ctx);
      s.el.classList.add('ran');
      s.el.classList.remove('no');                              // a tell revealed after the budget ran out must not play greyed out
      s.el.replaceChildren(s.ev);
      return s.ev.play();
    }
    function runTool(s) {
      if (busy || solved || s.ev || (cfg.budget && left <= 0)) return;
      left--;
      show(s);
      paint();
    }
    function pick(id) {
      if (solved) return;
      if (sel.has(id)) sel.delete(id);
      else { if (id === 'clean' || !cfg.multi) sel.clear(); sel.delete('clean'); sel.add(id); }
      paint();
    }
    async function accuse() {
      if (busy || solved || !sel.size) return;
      const picked = [...sel], g = gen;
      sel.clear();
      const right = picked[0] === 'clean' ? !cs.bd.length : picked.every((id) => cs.bd.includes(id));
      busy = true;
      if (!right) {
        hearts--;                                               // an innocent was accused
        if (picked.length === 1) cleared.add(picked[0]);        // a lone wrong name is proven innocent: struck from the line-up
        busy = !hearts;
        paint();
        K.kick(band);
        picked.forEach((id) => K.kick(chips.find((c) => c.su.id === id).el));
        if (hearts) return;
        await ctx.sleep(800);                                   // out of ❤️: the case is over — the truth comes out, then ↺ / ➜
        if (g !== gen) return;
        lost = true;
        cs.bd.forEach((id) => caught.add(id));
      } else picked.forEach((id) => { if (id !== 'clean') caught.add(id); });
      paint();
      for (const id of caught) {
        const s = slots.find((x) => x.tl.bd === id);
        if (s.el.classList.contains('v-danger')) continue;
        if (!s.ev) await show(s);                               // the tell they never looked at — shown now, for free
        s.ev.mark('danger');
        s.el.classList.add('v-danger');
        await flow.catch(id);
      }
      if (caught.size < cs.bd.length) { busy = false; return paint(); }   // right, but an accomplice is still inside: the case stays open
      if (!cs.bd.length) await Promise.all(slots.filter((s) => !s.ev && cs.lineup.includes(s.tl.bd)).map(show));   // a clean drive: every suspect's test, all normal
      busy = false;
      solved = true;
      streak = lost ? 0 : streak + 1;
      flow.open(cs.bd);
      slots.forEach((s) => { if (s.ev && !caught.has(s.tl.bd)) { s.ev.mark('safe'); s.el.classList.add('v-safe'); } });
      paint();
      if (lost) return;
      K.burst(band, { kind: cs.bd.length ? 'danger' : 'safe', n: 24, spread: 120 });
      if (!cfg.endless || streak >= 3) ctx.done();
    }

    ctx.stage.append(h('div', { class: 'ch13-desk' }, band, h('div', { class: 'ch13-grid' }, slots.map((s) => s.el), h('div', { class: 'ch13-lineup' }, chips.map((c) => c.el))), hook));
    ctx.dock.append(accuseBtn, againBtn);
    ctx.every(1800, () => caught.forEach((id) => { if (RED[id]) flow.pulse(RED[id], { kind: 'danger', n: 2, ms: 600 }); }));   // the leak keeps flowing
    start();
  }
  const fixedCase = (seed, bd, multi) => (ctx) => board(ctx, { multi, next: () => ({ seed, bd }) });

  // ── 5. random cases: four suspects in the line-up, four tool uses — pick the instrument that fits each suspect ──
  function sceneEndless(ctx) {
    const r = C.rng(new DataView(C.rand(4).buffer).getUint32(0));
    board(ctx, {
      endless: true, multi: true, budget: 4,
      next() {
        const lineup = r.shuffle(BDS).slice(0, 4);
        return { seed: r.u32(), lineup, bd: r.shuffle(lineup).slice(0, r.pick([0, 1, 1, 1, 2, 2])) };
      },
    });
  }

  Lab.chapter({
    id: 'detective', num: 13, group: 4, icon: '🕵️', title: '탐정',
    scenes: [
      { id: 'tools', title: '도구', mission: '도구 7개 모두 쓰기', insight: '증거는 구조에 남는다', mount: sceneTools },
      { id: 'case1', title: '사건 1', mission: '범인을 지목하라', insight: '비번을 바꿔도 슬롯이 그대로', mount: fixedCase(0x1001, ['fake']) },
      { id: 'case2', title: '사건 2', mission: '범인을 지목하라', insight: '증거 없으면 무죄', mount: fixedCase(0x2002, []) },
      { id: 'case3', title: '사건 3', mission: '공범까지 잡아라', insight: '하나 찾았다고 끝이 아니다', mount: fixedCase(0x3003, ['rng', 'cloud'], true) },
      { id: 'endless', title: '무한', mission: '세 사건을 해결하라', insight: '의심하고 · 실험하고 · 확인하라', mount: sceneEndless },
    ],
  });
})();
