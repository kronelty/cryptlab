/* 14 · 보스전 — the finale: the whole pipeline in one map, a design-your-own siege, attack↔defence recall, and a budgeted hard mode. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h, s = K.s;

  K.css('ch14', `
    .ch14-tour { width: 1000px; display: flex; flex-direction: column; gap: 14px; }
    .ch14-map .fn rect.ch14-ring { fill: none; stroke: #fff; stroke-width: 3; opacity: 0; pointer-events: none; filter: none; }
    .ch14-map .fn[data-sel] rect.ch14-ring { opacity: 1; }
    .ch14-map .fn rect.ch14-ring.hit { animation: ch14hit .45s; }
    .ch14-map .fn rect.ch14-ring.guard { animation: ch14guard .7s; }
    @keyframes ch14hit { 0% { opacity: 1; stroke: var(--danger); stroke-width: 9; } 100% { opacity: 1; stroke: #fff; } }
    @keyframes ch14guard { 0% { opacity: 1; stroke: var(--safe); stroke-width: 9; } 100% { opacity: 1; stroke: #fff; } }
    .ch14-dot { fill: #fff; filter: drop-shadow(0 0 5px #fff); animation: ch14blink 1.1s ease-in-out infinite; pointer-events: none; }
    @keyframes ch14blink { 50% { opacity: .25; } }
    .ch14-ok { pointer-events: none; } .ch14-ok circle { fill: var(--safe); } .ch14-ok text { font: 900 12px var(--font); fill: #062; text-anchor: middle; dominant-baseline: central; }
    .ch14-ram { fill: color-mix(in srgb, var(--meta) 5%, transparent); stroke: var(--line); stroke-width: 1.5; stroke-dasharray: 7 6; transition: all .3s; }
    .ch14-ram.hot { stroke: var(--key); fill: color-mix(in srgb, var(--key) 9%, transparent); filter: drop-shadow(0 0 8px var(--key)); }
    .ch14-low { display: flex; gap: 16px; height: 218px; }
    .ch14-dos { flex: 1; flex-direction: row; gap: 14px; align-items: stretch; }
    .ch14-who { width: 116px; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
      background: color-mix(in srgb, var(--c) 12%, #0c1220); border: 1px solid color-mix(in srgb, var(--c) 50%, var(--line)); transition: all .25s; }
    .ch14-who b { font-size: 60px; line-height: 1; }
    .ch14-pips { display: flex; gap: 5px; } .ch14-pips i { width: 7px; height: 7px; border-radius: 50%; background: var(--line); transition: all .2s; }
    .ch14-pips i.on { background: #fff; box-shadow: 0 0 6px #fff; }
    .ch14-lines { flex: 1; display: flex; flex-direction: column; justify-content: space-between; min-width: 0; }
    .ch14-line { display: flex; align-items: center; gap: 12px; height: 56px; padding: 0 10px; border-radius: 12px; background: color-mix(in srgb, var(--c) 6%, transparent); }
    .ch14-lead { font-size: 30px; line-height: 1; width: 40px; text-align: center; flex: none; }
    .ch14-chips { display: flex; gap: 8px; align-items: center; min-width: 0; }
    .ch14-chip { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 13px 0 10px; border-radius: 11px; font-weight: 700; font-size: 14px; white-space: nowrap;
      color: var(--c); background: color-mix(in srgb, var(--c) 15%, #0c1220); border: 1px solid color-mix(in srgb, var(--c) 50%, transparent); }
    .ch14-chip b { font-size: 21px; line-height: 1; font-weight: 400; }
    .ch14-view { padding: 12px; position: relative; transition: border-color .3s, box-shadow .3s; }
    .ch14-view.open { box-shadow: 0 0 22px color-mix(in srgb, var(--plain) 35%, transparent); }
    .ch14-views { display: flex; align-items: center; gap: 8px; }
    .ch14-badge { position: absolute; left: -9px; top: -11px; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-size: 21px; line-height: 1;
      background: var(--bg2); border: 2px solid color-mix(in srgb, var(--c, var(--line)) 70%, var(--line)); z-index: 2; }
    .ch14-dec { font-size: 26px; line-height: 1; opacity: .35; transition: opacity .2s, transform .2s; }
    .ch14-dec.hot { opacity: 1; transform: scale(1.2); filter: drop-shadow(0 0 8px var(--key)); }
    .ch14-siege { display: flex; gap: 24px; align-items: center; }
    .ch14-vault { width: 280px; display: flex; flex-direction: column; gap: 10px; }
    .ch14-loot { padding: 11px; align-items: center; transition: border-color .3s, box-shadow .3s; }
    .ch14-loot.k-danger { box-shadow: 0 0 26px color-mix(in srgb, var(--danger) 50%, transparent); }
    .ch14-loot.k-safe { box-shadow: 0 0 26px color-mix(in srgb, var(--safe) 45%, transparent); }
    .ch14-lock { position: absolute; right: 2px; bottom: 2px; width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; font-size: 28px; line-height: 1;
      background: var(--bg2); border: 2px solid color-mix(in srgb, var(--c) 70%, var(--line)); z-index: 2; }
    .ch14-lock::before { content: "🔒"; } .ch14-lock.k-danger::before { content: "🔓"; }
    .ch14-field { width: 720px; display: flex; flex-direction: column; gap: 6px; }
    .ch14-row { display: flex; height: 54px; }
    .ch14-def { width: 366px; flex: none; display: flex; align-items: center; gap: 6px; padding-left: 10px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line);
      position: relative; transition: border-color .2s, background .2s; }
    .ch14-def[data-v="safe"] { border-color: var(--safe); background: color-mix(in srgb, var(--safe) 7%, var(--panel)); }
    .ch14-def[data-v="danger"] { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 10%, var(--panel)); }
    .ch14-dico { width: 32px; font-size: 23px; line-height: 1; text-align: center; flex: none; }
    .ch14-def .seg { border: 0; background: none; padding: 0; transition: opacity .2s; }
    .ch14-def .seg button { height: 40px; padding: 0 12px; font-size: 14px; }
    .ch14-def .seg button > span > span { display: inline-flex; align-items: center; gap: 5px; }
    .ch14-def .seg b { font-size: 21px; font-weight: 400; line-height: 1; }
    .ch14-def.na .seg, .ch14-def.na .ch14-dico { opacity: .3; }
    .ch14-pp { display: inline-flex; gap: 2px; }
    .ch14-pp i { width: 6px; height: 6px; border-radius: 50%; background: var(--text); opacity: .8; }
    .ch14-gate { --c: var(--mute); position: absolute; right: -24px; top: 3px; width: 46px; height: 46px; border-radius: 16px; border: 4px solid var(--c); background: var(--bg);
      display: grid; place-items: center; font-size: 21px; line-height: 1; z-index: 2; transition: border-color .2s, background .2s, transform .2s, box-shadow .2s; }
    .ch14-row:not(:last-child) .ch14-gate::after { content: ""; position: absolute; left: 50%; top: calc(100% + 4px); width: 6px; height: 14px; margin-left: -3px; border-radius: 3px; background: var(--c); }
    .ch14-gate.block::before { content: "🛡"; } .ch14-gate.break::before { content: "💥"; }
    .ch14-gate.block { --c: var(--safe); background: color-mix(in srgb, var(--safe) 18%, var(--bg)); box-shadow: 0 0 12px color-mix(in srgb, var(--safe) 60%, transparent); }
    .ch14-gate.break { --c: var(--danger); border-style: dashed; background: color-mix(in srgb, var(--danger) 22%, var(--bg)); transform: rotate(-11deg); box-shadow: 0 0 12px color-mix(in srgb, var(--danger) 60%, transparent); }
    .ch14-pop { animation: ch14pop .35s; }
    .ch14-def .seg button.ch14-bad { animation: ch14bad 1.1s; } .ch14-def .seg button.ch14-good { animation: ch14good 1.1s; }
    @keyframes ch14bad { 0%, 55% { transform: scale(1.12); box-shadow: 0 0 0 3px var(--danger), 0 0 18px var(--danger); } }
    @keyframes ch14good { 0%, 55% { transform: scale(1.12); box-shadow: 0 0 0 3px var(--safe), 0 0 18px var(--safe); } }
    @keyframes ch14pop { 0% { transform: scale(.3); } 60% { transform: scale(1.3); } }
    .ch14-lane { flex: 1; position: relative; margin-left: 24px; }
    .ch14-lane::before { content: ""; position: absolute; left: 8px; right: 0; top: 50%; border-top: 2px dashed var(--line); }
    .ch14-atk { position: absolute; right: 0; top: 7px; height: 40px; padding: 0 12px 0 9px; border-radius: 11px; display: inline-flex; align-items: center; gap: 7px; font-weight: 700; font-size: 13px;
      white-space: nowrap; color: var(--danger); background: color-mix(in srgb, var(--danger) 16%, #0c1220); border: 1px solid color-mix(in srgb, var(--danger) 55%, transparent); transition: opacity .2s, background .2s, box-shadow .15s; }
    .ch14-atk b { font-size: 21px; font-weight: 400; line-height: 1; }
    .ch14-atk:hover { box-shadow: 0 0 14px color-mix(in srgb, var(--danger) 60%, transparent); }
    .ch14-atk.won { background: color-mix(in srgb, var(--danger) 50%, #0c1220); color: #fff; }
    .ch14-atk.lost { opacity: .45; }
    .ch14-atk.in { opacity: 0; }
    .ch14-row.idle .ch14-atk { display: none; } .ch14-row.idle .ch14-lane::before, .ch14-row.idle .ch14-gate { opacity: .3; }
    .ch14-scen { display: grid; grid-template-columns: 42px 1fr; align-items: center; gap: 3px 8px; padding: 8px 10px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line);
      text-align: left; position: relative; transition: all .15s; }
    .ch14-scen > b { grid-row: 1 / 3; font-size: 32px; line-height: 1; font-weight: 400; text-align: center; }
    .ch14-scen > span { font-weight: 700; font-size: 14px; color: var(--dim); }
    .ch14-scen > small { display: flex; gap: 3px; font-size: 14px; line-height: 1; }
    .ch14-scen > small i { font-style: normal; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 7px; border: 1px solid transparent; }
    .ch14-scen > small i[class] { border-color: var(--c); background: color-mix(in srgb, var(--c) 22%, transparent); }
    .ch14-scen:hover { border-color: var(--dim); }
    .ch14-scen.on { background: var(--panel2); border-color: var(--text); } .ch14-scen.on > span { color: var(--text); }
    .ch14-scen.won { border-color: var(--safe); box-shadow: 0 0 14px color-mix(in srgb, var(--safe) 35%, transparent); }
    .ch14-scen.won::after { content: "✓"; position: absolute; right: 11px; top: 6px; color: var(--safe); font-weight: 900; font-size: 18px; }
    .ch14-faces { display: flex; justify-content: center; gap: 5px; font-size: 25px; line-height: 1; padding: 8px 6px; border-radius: 12px; border: 1px solid var(--line); background: var(--panel); transition: border-color .2s; }
    .ch14-faces i { font-style: normal; transition: transform .2s; } .ch14-faces i.spent, .ch14-faces i.over { transform: scale(.82); }
    .ch14-faces i::before { content: "😌"; } .ch14-faces i.spent::before { content: "😫"; } .ch14-faces i.over::before { content: "🤯"; }
    .ch14-faces.over { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 12%, var(--panel)); }
    .ch14-match { position: relative; width: 1000px; height: 560px; }
    .ch14-match > svg { position: absolute; left: 0; top: 0; pointer-events: none; overflow: visible; }
    .ch14-link { fill: none; stroke: var(--safe); stroke-width: 5; stroke-linecap: round; filter: drop-shadow(0 0 7px var(--safe)); transition: stroke-dashoffset .45s ease-out; }
    .ch14-tile { position: absolute; width: 340px; height: 76px; display: flex; align-items: center; gap: 14px; padding: 0 16px; border-radius: 16px; font-weight: 800; font-size: 17px; text-align: left;
      color: var(--text); background: color-mix(in srgb, var(--c) 11%, var(--panel)); border: 2px solid color-mix(in srgb, var(--c) 55%, var(--line));
      transition: transform .12s, box-shadow .15s, border-color .2s, background .2s, top .35s; }
    .ch14-tile > b { width: 60px; height: 60px; display: grid; place-items: center; font-size: 34px; font-weight: 400; line-height: 1; flex: none; white-space: nowrap; letter-spacing: -4px; position: relative; }
    .ch14-tile > b .px { border-radius: 9px; }
    .ch14-tile.d { flex-direction: row-reverse; text-align: right; }
    .ch14-tile:hover:not(.linked) { transform: scale(1.03); }
    .ch14-tile.sel { border-color: #fff; box-shadow: 0 0 0 4px rgba(255, 255, 255, .18), 0 0 26px var(--c); transform: scale(1.04); }
    .ch14-tile.linked { cursor: default; --c: var(--safe); box-shadow: 0 0 16px color-mix(in srgb, var(--safe) 40%, transparent); }
    .ch14-tile.a.linked > b { filter: grayscale(1) opacity(.55); }
    .ch14-tile.a.linked::after { content: "🛡"; position: absolute; left: 52px; top: 38px; font-size: 24px; line-height: 1; animation: ch14pop .35s; }
    .ch14-tile.no { --c: var(--danger); border-color: var(--danger); }
  `);

  // ───────── real bytes shared by every scene (made once per page load) ─────────
  const hx = (b, n = 4) => C.hex(b.subarray(0, n), ' ') + '…';
  const half = (k) => [k.subarray(0, 16), k.subarray(16, 32)];
  const KDF_ITERS = 200;
  let vaultCache = null;
  /** one freshly formatted disk: random DEK wrapped twice (password slot, TPM slot), the penguin as its contents */
  function vault() {
    if (vaultCache) return vaultCache;
    const pw = 'dragon1', salt = C.rand(8), dek = C.rand(32), kekT = C.rand(32);
    const kek = C.pbkdf2(C.utf8(pw), salt, KDF_ITERS, 32);
    const wrap = (k) => C.xts.encrypt(dek, ...half(k), 0);
    return (vaultCache = { pw, salt, dek, kekT, box: wrap(kek), boxT: wrap(kekT), plain: K.img.toDisk(K.art('penguin')), enc: {} });
  }
  /** the disk as it sits on the platter under a given mode (real AES; CBC uses an encrypted-sector-number IV per sector) */
  function cipherOf(mode) {
    const v = vault();
    if (v.enc[mode]) return v.enc[mode];
    const [k1, k2] = half(v.dek);
    let out;
    if (mode === 'ecb') out = C.ecb.encrypt(v.plain, k1);
    else if (mode === 'xts') out = C.xts.encryptDisk(v.plain, k1, k2);
    else {
      const rk2 = C.aes.expandKey(k2);
      out = new Uint8Array(v.plain.length);
      for (let n = 0; n < K.geo.SECTORS; n++) out.set(C.cbc.encrypt(v.plain.subarray(n * 256, n * 256 + 256), k1, C.aes.encryptBlock(C.xts.sectorTweak(n), rk2)), n * 256);
    }
    return (v.enc[mode] = out);
  }
  const chapterOf = (id) => Lab.chapters.find((c) => c.id === id);
  const chapterDone = (id) => { const c = chapterOf(id); return !!c && c.scenes.length > 0 && c.scenes.every((sc) => Lab.isDone(id + '/' + sc.id)); };

  // ── 1. the whole machine in one picture ──
  // every part: the nodes that belong to it, who attacks it, what protects it, which chapters cover it
  const PARTS = [
    { id: 'pw', nodes: ['pw'], kind: 'plain', icon: '🔤', atk: [['🔨', '무차별'], ['📖', '사전']], def: [['🎲', '무작위']], ch: ['attacks'] },
    { id: 'kdf', nodes: ['kdf', 'salt', 'kek'], kind: 'meta', icon: '⚙️', atk: [['📖', '사전'], ['🗂', '미리 계산']], def: [['🐢', '느린 KDF'], ['🧂', 'salt']], ch: ['keys', 'bdmath'] },
    { id: 'tpm', nodes: ['tpm'], kind: 'meta', icon: '🧿', atk: [['🧹', '이블 메이드'], ['🚕', '통째 도난']], def: [['📏', '부팅 측정'], ['🔢', 'PIN']], ch: ['boot'] },
    { id: 'slot', nodes: ['slot', 'hdr'], kind: 'cipher', icon: '📦', atk: [['🕳', '숨은 슬롯'], ['💥', '손상']], def: [['🔍', '점검'], ['💾', '백업']], ch: ['keys', 'bdkeys', 'detective'] },
    { id: 'dek', nodes: ['dek', 'rng'], kind: 'key', icon: '🔑', atk: [['🎰', '약한 난수'], ['🗑', '폐기']], def: [['✅', '검증 RNG'], ['🧨', '키 삭제']], ch: ['xor', 'erase', 'bdmath'] },
    { id: 'ram', nodes: ['ram'], kind: 'key', icon: '🧠', atk: [['❄️', '콜드 부트']], def: [['⏻', '완전 종료']], ch: ['attacks'] },
    { id: 'xts', nodes: ['xts', 'sec'], kind: 'tweak', icon: '🔐', atk: [['🐧', 'ECB 패턴'], ['🔀', '옮겨심기']], def: [['#', '섹터 트윅']], ch: ['aes', 'modes', 'xts'] },
    { id: 'disk', nodes: ['disk'], kind: 'cipher', icon: '💽', atk: [['🦹', '도난'], ['✂️', '비트 뒤집기']], def: [['🔐', '암호화'], ['🏷', '무결성']], ch: ['sectors', 'leaks'] },
  ];

  function sceneTour(ctx) {
    const v = vault(), cipher = cipherOf('xts');
    const Y = 150, X = [58, 205, 352, 499, 646, 793, 940];
    const f = K.flow({
      w: 1000, h: 284, t: 'map',
      nodes: [
        { id: 'pw', x: X[0], y: Y, icon: '🔤', label: '비밀번호', kind: 'plain' },
        { id: 'kdf', x: X[1], y: Y, icon: '⚙️', label: 'KDF', kind: 'meta' },
        { id: 'salt', x: X[1], y: 256, icon: '🧂', kind: 'tweak', w: 60, h: 40 },
        { id: 'kek', x: X[2], y: Y, icon: '🗝', label: 'KEK', kind: 'key' },
        { id: 'tpm', x: X[2], y: 40, icon: '🧿', label: 'TPM', kind: 'meta' },
        { id: 'slot', x: X[3], y: Y, icon: '📦', label: '슬롯', kind: 'cipher' },
        { id: 'hdr', x: X[3], y: 40, icon: '📇', label: '헤더', kind: 'meta' },
        { id: 'dek', x: X[4], y: Y, icon: '🔑', label: 'DEK', kind: 'key' },
        { id: 'rng', x: X[4], y: 44, icon: '🎲', kind: 'meta', w: 60, h: 40 },
        { id: 'xts', x: X[5], y: Y, icon: '🔐', label: 'XTS', kind: 'meta' },
        { id: 'sec', x: X[5], y: 44, icon: '#', kind: 'tweak', w: 70, h: 40 },
        { id: 'disk', x: X[6], y: Y, icon: '💽', kind: 'cipher' },
        { id: 'ram', x: 742, y: 222, icon: '🧠', kind: 'meta', w: 56, h: 36, sub: 'RAM' },
      ],
      edges: [
        { from: 'pw', to: 'kdf', kind: 'plain' }, { from: 'salt', to: 'kdf', kind: 'tweak' }, { from: 'kdf', to: 'kek', kind: 'key' },
        { from: 'tpm', to: 'kek', kind: 'key', dash: true }, { from: 'kek', to: 'slot', kind: 'key' }, { from: 'hdr', to: 'slot', kind: 'meta', dash: true },
        { from: 'slot', to: 'dek', kind: 'key' }, { from: 'rng', to: 'dek', kind: 'key', dash: true }, { from: 'dek', to: 'xts', kind: 'key' },
        { from: 'sec', to: 'xts', kind: 'tweak' }, { from: 'xts', to: 'disk', kind: 'cipher' },
      ],
    });
    f.classList.add('ch14-map');
    const ramBox = s('rect', { class: 'ch14-ram', x: 586, y: 98, width: 270, height: 124, rx: 18 });   // where the keys live while the machine is on
    f.insertBefore(ramBox, f.firstChild);

    // bottom right: the platter (cyan for ever) → 🔐 decrypt on read → what the OS sees (dark until unlocked)
    const BLANK = new Uint8Array(K.geo.DISK);
    const diskPx = K.pixels(K.img.fromDisk(cipher), { kind: 'cipher', scale: 1.25, grid: 16, t: 'platter' });
    const px = K.pixels(BLANK, { kind: 'plain', scale: 1.25, grid: 16, t: 'view' });
    const dec = h('span', { class: 'ch14-dec' }, '🔐');
    const viewCard = K.card({ class: 'ch14-view', kind: 'meta' }, px, h('span', { class: 'ch14-badge' }, '🖥'));
    const views = h('div', { class: 'ch14-views' }, K.card({ class: 'ch14-view', kind: 'cipher' }, diskPx, h('span', { class: 'ch14-badge k-cipher' }, '💽')), dec, viewCard);
    const who = h('b', '🏰'), pips = PARTS.map(() => h('i'));
    const whoBox = h('div', { class: 'ch14-who k-meta' }, who, h('div', { class: 'ch14-pips' }, pips));
    const atkBox = h('div', { class: 'ch14-chips' }), defBox = h('div', { class: 'ch14-chips' }), chBox = h('div', { class: 'ch14-chips' });
    const atkLead = h('span', { class: 'ch14-lead' }, '🦹');
    const dossier = K.card({ class: 'ch14-dos' }, whoBox, h('div', { class: 'ch14-lines' },
      h('div', { class: 'ch14-line k-danger' }, atkLead, atkBox),
      h('div', { class: 'ch14-line k-safe' }, h('span', { class: 'ch14-lead' }, '🛡'), defBox),
      h('div', { class: 'ch14-line k-meta' }, h('span', { class: 'ch14-lead' }), chBox)));
    const chip = (kind, icon, name) => h('span', { class: 'ch14-chip fadein k-' + kind }, h('b', icon), name);

    // per-part decorations on the map: selection ring, unread dot, ✓ when its chapters are finished
    const seen = new Set();
    let selTok = 0;
    PARTS.forEach((p, pi) => {
      const g = f.node(p.nodes[0]), r = g.querySelector('rect'), w = +r.getAttribute('width'), hh = +r.getAttribute('height');
      p.ring = s('rect', { class: 'ch14-ring', x: -w / 2 - 5, y: -hh / 2 - 5, width: w + 10, height: hh + 10, rx: 16 });
      p.dot = s('circle', { class: 'ch14-dot', cx: w / 2 - 3, cy: -hh / 2 + 3, r: 5 });
      g.insertBefore(p.ring, g.firstChild);
      g.append(p.dot);
      if (p.ch.every(chapterDone)) g.append(s('g', { class: 'ch14-ok', transform: `translate(${-w / 2 + 3},${-hh / 2 + 3})` }, s('circle', { r: 9 }), s('text', '✓')));
      p.nodes.forEach((id) => f.on(id, () => select(p, pi)));
    });
    async function select(p, pi) {
      const tok = ++selTok, target = f.node(p.nodes[0]);
      PARTS.forEach((q) => { const g = f.node(q.nodes[0]); if (q === p) g.dataset.sel = '1'; else delete g.dataset.sel; });
      who.textContent = p.icon;
      whoBox.className = 'ch14-who k-' + p.kind;
      atkBox.replaceChildren();
      defBox.replaceChildren();
      chBox.replaceChildren(...p.ch.map((id) => {
        const c = chapterOf(id), ok = chapterDone(id);
        return c ? K.button('', () => Lab.go(id), { icon: c.icon, kind: ok ? 'safe' : null, t: 'go-' + id, title: c.num + ' ' + c.title }) : null;
      }));
      if (!seen.has(p.id)) {
        seen.add(p.id);
        p.dot.remove();
        pips[pi].classList.add('on');
        if (seen.size === PARTS.length) ctx.done();
      }
      for (const [icon, name] of p.atk) {                        // the attackers arrive one by one…
        const c = chip('danger', icon, name);
        atkBox.append(c);
        await ctx.fly(atkLead, target, { kind: 'danger', text: icon, w: 34 * Lab.scale, h: 34 * Lab.scale, ms: 360 });
        if (tok !== selTok) return;
        K.kick(p.ring, 'hit');
        K.burst(target, { kind: 'danger', n: 8, spread: 34 });
      }
      for (const [icon, name] of p.def) {                        // …and meet what protects this part
        defBox.append(chip('safe', icon, name));
        await ctx.sleep(150);
        if (tok !== selTok) return;
      }
      p.ring.classList.remove('hit');
      K.kick(p.ring, 'guard');
      K.burst(target, { kind: 'safe', n: 12, spread: 44 });
    }

    // ▶ a real unlock, end to end
    let busy = false, path = 'pw';
    const go = (id, o) => ctx.live(f.pulse(id, Object.assign({ ms: 380 }, o)));
    const lit = ['pw', 'kdf', 'salt', 'kek', 'tpm', 'slot', 'hdr', 'dek', 'rng', 'xts', 'sec', 'disk', 'ram'];
    function lock() {
      lit.forEach((id) => f.set(id, { hot: false }));
      f.set('pw', { sub: '' }).set('kek', { sub: '' }).set('dek', { sub: '' }).set('slot', { kind: 'cipher', sub: hx(path === 'tpm' ? v.boxT : v.box) })
        .set('salt', { sub: hx(v.salt, 3) }).set('sec', { icon: '#' }).set('tpm', { kind: 'meta' }).set('ram', { kind: 'meta' });
      ['pw>kdf', 'salt>kdf', 'kdf>kek'].forEach((e) => f.setEdge(e, { off: path === 'tpm' }));
      ['pw', 'kdf', 'salt'].forEach((id) => f.set(id, { off: path === 'tpm' }));
      f.setEdge('tpm>kek', { off: path !== 'tpm' }).set('tpm', { off: path !== 'tpm' });
      ramBox.classList.remove('hot');
      dec.classList.remove('hot');
      diskPx.clearBoxes();
      px.update(BLANK, 'plain');                                  // no key in RAM → the OS reads nothing
      viewCard.className = 'card ch14-view k-meta';
    }
    async function run() {
      if (busy) return;
      busy = true;
      paint();
      lock();
      let kek;
      if (path === 'pw') {
        f.set('pw', { hot: true, sub: v.pw }).set('salt', { hot: true });
        await Promise.all([go('pw>kdf', { text: v.pw }), go('salt>kdf')]);
        f.set('kdf', { hot: true });
        kek = C.pbkdf2(C.utf8(v.pw), v.salt, KDF_ITERS, 32);
        await go('kdf>kek', { n: 3 });
      } else {
        f.set('tpm', { hot: true, kind: 'safe' });
        kek = v.kekT;
        await go('tpm>kek', { n: 3 });
      }
      f.set('kek', { hot: true, sub: hx(kek) });
      await go('kek>slot');
      const dek = C.xts.decrypt(path === 'tpm' ? v.boxT : v.box, ...half(kek), 0);      // unwrap the slot
      f.set('slot', { hot: true, kind: 'safe' }).set('hdr', { hot: true });
      await go('slot>dek', { n: 3 });
      f.set('dek', { hot: true, sub: hx(dek) }).set('ram', { hot: true, kind: 'key' });
      ramBox.classList.add('hot');
      await go('dek>xts');
      f.set('xts', { hot: true }).set('sec', { hot: true }).set('disk', { hot: true });
      dec.classList.add('hot');
      const [k1, k2] = half(dek), cur = new Uint8Array(K.geo.DISK);   // the platter is only READ: its bytes never change
      let box = null;
      for (let n = 0; n < K.geo.SECTORS; n++) {                   // sector by sector, each with its own number as tweak
        cur.set(C.xts.decrypt(cipher.subarray(n * 256, n * 256 + 256), k1, k2, n), n * 256);
        f.set('sec', { icon: '#' + n });
        if (box) box.remove();
        const r = K.img.sectorRect(n);
        box = diskPx.box(r.x, r.y, r.w, r.h, 'tweak');
        if (n % 8 === 0) {
          go('sec>xts', { ms: 240 });
          ctx.fly(box, dec, { kind: 'cipher', w: 20 * Lab.scale, h: 20 * Lab.scale, ms: 220 }).then(() => ctx.alive && ctx.fly(dec, viewCard, { kind: 'plain', w: 20 * Lab.scale, h: 20 * Lab.scale, ms: 220 }));
        }
        if (n % 2) {
          px.update(K.img.fromDisk(cur), 'plain');
          await ctx.sleep(22);
        }
      }
      if (box) box.remove();
      viewCard.className = 'card ch14-view k-plain open';
      K.burst(px, { kind: 'plain', n: 18 });
      busy = false;
      paint();
    }
    const pathSeg = K.seg([{ value: 'pw', icon: '🔤' }, { value: 'tpm', icon: '🧿' }], path, (val) => {
      if (busy) return pathSeg.set(path, true);
      path = val;
      lock();
    }, { t: 'path' });
    const goBtn = K.button('열기', run, { icon: '▶', kind: 'primary', t: 'go' });
    const offBtn = K.button('', () => { if (!busy) lock(); }, { icon: '⏻', t: 'off' });
    const paint = () => { goBtn.disabled = offBtn.disabled = busy; pathSeg.lock(busy); };

    ctx.stage.append(h('div', { class: 'ch14-tour' }, f, h('div', { class: 'ch14-low' }, dossier, views)));
    ctx.dock.append(pathSeg, goBtn, offBtn);
    lock();
  }

  // ── 2 + 4. design a setup, then let the attackers at it ──
  // the build panel: one picker per component. opts: [value, label, convenience price, kind]
  const mono = (t) => h('span', { class: 'mono' }, t), ico = (t) => h('b', t);
  const DEFS = [
    { key: 'mode', icon: '🔐', opts: [['ecb', 'ECB'], ['cbc', 'CBC'], ['xts', 'XTS']] },
    { key: 'pw', icon: '🔤', opts: [['pin', () => mono('1234')], ['word', () => mono('iloveyou7'), 1], ['rand', () => mono('x7#Kq9!v'), 2]] },
    { key: 'kdf', icon: '⚙️', opts: [['fast', () => ico('⚡')], ['slow', () => ico('🐢🧂'), 1]] },
    { key: 'unlock', icon: '🔓', opts: [['pw', () => ico('🔤')], ['tpm', () => ico('🧿')], ['pin', () => ico('🧿🔢'), 1]] },
    { key: 'habit', icon: '💻', opts: [['sleep', () => ico('💤')], ['off', () => ico('⏻'), 2]] },
    { key: 'tag', icon: '🏷', opts: [['off', () => ico('∅')], ['on', () => ico('🏷'), 2]] },
    { key: 'impl', icon: '🏭', opts: [['closed', '비공개'], ['open', '공개', 1]] },
    { key: 'rng', icon: '🎲', opts: [['unk', () => ico('❓')], ['ok', () => ico('✅'), 1]] },
    { key: 'backup', icon: '💾', opts: [['plain', '평문', 0, 'plain'], ['enc', '암호화', 1, 'cipher']] },
  ];
  // the rules: attack → verdict over the design ({ok: blocked?, by: the component(s) that decided it}); listed in the order of DEFS, one lane each.
  // deps = the components the verdict reads (changing one sends that attacker again). Orders of magnitude behind the password rules:
  //   1234 = 10⁴ guesses (seconds even through a slow KDF) · iloveyou7 = 36⁹ ≈ 10¹⁴ but word+digit, one of the first rule guesses ·
  //   x7#Kq9!v = 94⁸ ≈ 6×10¹⁵, in no word list. Fast unsalted hash: a GPU farm tries ~10¹²/s and precomputed tables cover every
  //   8-char string → 36⁹ in minutes, 94⁸ in hours / by lookup. Slow salted KDF (~10⁴/s for the same farm, no table can be reused):
  //   36⁹ ≈ 300 years, 94⁸ ≈ 20 000 years — but a word list still finds iloveyou7 within its first guesses.
  //   TPM+PIN: the key is sealed in the chip, guesses go through it and it locks out → no offline guessing at all, but the very first
  //   guesses (1234, iloveyou7) still land. TPM alone: no secret to guess, but the machine unlocks itself at power-on.
  const ATK = [
    { id: 'thief', icon: '🦹', name: '도둑', deps: ['mode'], test: (c) => ({ ok: c.mode !== 'ecb', by: 'mode' }) },          // ECB: the picture shows through
    { id: 'brute', icon: '🔨', name: '무차별', deps: ['unlock', 'pw', 'kdf'],
      test: (c) => (c.unlock !== 'pw' ? { ok: true, by: 'unlock' } : c.pw === 'pin' ? { ok: false, by: 'pw' } : c.kdf === 'slow' ? { ok: true, by: ['pw', 'kdf'] } : { ok: false, by: 'kdf' }) },
    { id: 'dict', icon: '📖', name: '사전', deps: ['unlock', 'pw', 'kdf'],
      test: (c) => (c.unlock === 'tpm' ? { ok: true, by: 'unlock' } : c.pw !== 'rand' ? { ok: false, by: 'pw' }
        : c.unlock === 'pin' ? { ok: true, by: ['pw', 'unlock'] } : c.kdf === 'slow' ? { ok: true, by: ['pw', 'kdf'] } : { ok: false, by: 'kdf' }) },
    { id: 'maid', icon: '🧹', name: '메이드', deps: ['unlock'], test: (c) => ({ ok: c.unlock !== 'pw', by: 'unlock' }) },       // a patched bootloader: only TPM measurement notices
    { id: 'cold', icon: '❄️', name: '콜드 부트', deps: ['habit', 'unlock'],
      test: (c) => (c.habit !== 'off' ? { ok: false, by: 'habit' } : c.unlock === 'tpm' ? { ok: false, by: 'unlock' } : { ok: true, by: 'habit' }) },
    { id: 'tamper', icon: '✂️', name: '변조', deps: ['tag', 'mode'],                                                              // no mode detects it; ECB/CBC even let it aim
      test: (c) => (c.tag === 'on' ? { ok: true, by: 'tag' } : { ok: false, by: c.mode === 'xts' ? 'tag' : ['tag', 'mode'] }) },
    { id: 'maker', icon: '🕳', name: '백도어', deps: ['impl'], test: (c) => ({ ok: c.impl === 'open', by: 'impl' }) },
    { id: 'rng', icon: '🎲', name: '난수', deps: ['rng'], test: (c) => ({ ok: c.rng === 'ok', by: 'rng' }) },
    { id: 'backup', icon: '💾', name: '백업', deps: ['backup'], test: (c) => ({ ok: c.backup === 'enc', by: 'backup' }) },
  ];
  const SCEN = [
    { id: 'taxi', icon: '🚕', name: '분실', atk: ['thief', 'brute', 'dict', 'cold'] },
    { id: 'border', icon: '🛂', name: '국경', atk: ['thief', 'maid', 'cold', 'rng'] },
    { id: 'repair', icon: '🔧', name: '수리점', atk: ['thief', 'tamper', 'maker', 'backup'] },
  ];
  const BUDGET = 5;

  function mountSiege(ctx, hard) {
    const v = vault(), cfg = {}, rows = {}, won = new Set();
    let wave = 0, scen = null, finished = false;
    const raster = (mode) => (v.ras = v.ras || {})[mode] || (v.ras[mode] = K.img.fromDisk(mode === 'plain' ? v.plain : cipherOf(mode)));

    // left: the vault — what an attacker walks away with
    const px = K.pixels(raster('ecb'), { kind: 'cipher', scale: hard ? 1.25 : 2, grid: 16, t: 'loot' });
    const lock = h('div', { class: 'ch14-lock' });
    const loot = K.card({ class: 'ch14-loot' }, px, lock, h('span', { class: 'ch14-badge k-danger' }, '🦹'));   // the attacker's view, never the 💽 itself
    const faces = hard ? h('div', { class: 'ch14-faces', t: 'budget' }, Array.from({ length: BUDGET }, () => h('i'))) : null;

    // right: nine rows — picker · gate (a chain link) · lane with its attacker
    const atks = ATK.map((a, i) => {
      const d = DEFS[i], st = Object.assign({ res: null, busy: false, active: true, key: d.key }, a);
      const seg = K.seg(d.opts.map(([value, label, price, kind]) => ({ value, kind,
        label: h('span', typeof label === 'function' ? label() : label, hard && price ? h('span', { class: 'ch14-pp' }, Array.from({ length: price }, () => h('i'))) : null) })),
      d.opts[0][0], (val) => pick(d.key, val), { t: d.key });
      cfg[d.key] = d.opts[0][0];
      st.gate = h('div', { class: 'ch14-gate' });
      const def = h('div', { class: 'ch14-def' }, h('span', { class: 'ch14-dico' }, d.icon), seg, st.gate);
      rows[d.key] = { el: def, seg, d };
      st.chip = h('button', { class: 'ch14-atk', t: 'atk-' + a.id, onclick: () => march(st) }, h('b', a.icon), hard ? null : a.name);   // hard mode: the cast is known by now
      st.lane = h('div', { class: 'ch14-lane' }, st.chip);
      st.row = h('div', { class: 'ch14-row' }, def, st.lane);
      return st;
    });
    const byId = (id) => atks.find((a) => a.id === id);
    const price = (key) => { const o = rows[key].d.opts.find((x) => x[0] === cfg[key]); return (o && o[2]) || 0; };
    const na = (key) => (key === 'pw' && cfg.unlock === 'tpm') || (key === 'kdf' && cfg.unlock !== 'pw');   // no password with TPM alone; with TPM+PIN the chip, not a KDF, guards it
    const cost = () => DEFS.reduce((n, d) => n + (na(d.key) ? 0 : price(d.key)), 0);

    const cards = hard ? SCEN.map((sc) => {
      sc = Object.assign({}, sc);
      sc.minis = sc.atk.map((id) => h('i', byId(id).icon));
      sc.el = h('button', { class: 'ch14-scen', t: 'sc-' + sc.id, onclick: () => choose(sc) }, h('b', sc.icon), h('span', sc.name), h('small', sc.minis));
      return sc;
    }) : [];
    scen = cards[0] || null;

    function paint() {
      const act = atks.filter((a) => a.active), broke = act.filter((a) => a.res === 'break');
      const keyOut = broke.some((a) => a.id !== 'thief' && a.id !== 'tamper'), sealed = act.every((a) => a.res === 'block');
      ['pw', 'kdf'].forEach((k) => { rows[k].el.classList.toggle('na', na(k)); if (na(k)) delete rows[k].el.dataset.v; });
      atks.forEach((a) => {
        a.gate.className = 'ch14-gate' + (a.res ? ' ' + a.res : '');
        a.chip.classList.toggle('won', a.res === 'break');
        a.chip.classList.toggle('lost', a.res === 'block');
        a.row.classList.toggle('idle', !a.active);
      });
      // a recovered key shows the plaintext; otherwise the attacker holds the platter bytes under the chosen mode
      px.update(raster(keyOut ? 'plain' : cfg.mode), keyOut ? 'plain' : 'cipher');
      px.clearBoxes();
      if (byId('tamper').res === 'break') { const r = K.img.sectorRect(27); px.box(r.x, r.y, r.w, r.h, 'danger'); }
      loot.className = 'card ch14-loot' + (broke.length ? ' k-danger' : sealed ? ' k-safe' : '');
      lock.className = 'ch14-lock' + (broke.length ? ' k-danger' : sealed ? ' k-safe' : ' k-meta');
      if (hard) {
        const spent = cost();
        faces.classList.toggle('over', spent > BUDGET);
        [...faces.children].forEach((f, i) => { f.className = spent > BUDGET ? 'over' : i < BUDGET - spent ? '' : 'spent'; });   // one face per comfort point
        cards.forEach((sc) => {
          sc.el.className = 'ch14-scen' + (sc === scen ? ' on' : '') + (won.has(sc.id) ? ' won' : '');
          sc.minis.forEach((m, i) => { const r = sc === scen ? byId(sc.atk[i]).res : null; if (r) m.className = r === 'block' ? 'k-safe' : 'k-danger'; else m.removeAttribute('class'); });
        });
      }
    }
    function setRes(a, r) {
      a.res = r;
      paint();
      K.kick(a.gate, 'ch14-pop');
    }
    function home(a) { a.busy = false; a.chip.style.transform = ''; a.chip.classList.remove('in'); }
    const over = () => hard && cost() > BUDGET;

    async function march(a) {
      if (a.busy || !a.active) return;
      if (over()) return K.kick(faces);
      const w = wave, dist = a.lane.clientWidth - a.chip.offsetWidth - 8;
      const slide = (from, to, ms, ease) => ctx.tween(ms, (t) => { if (w === wave) a.chip.style.transform = `translateX(${-dist * (from + (to - from) * t)}px)`; }, ease);
      a.busy = true;
      if (a.res) setRes(a, null);
      await slide(0, 1, 380, K.ease.inOut);
      if (w !== wave) return;
      const vd = a.test(cfg);                                      // the verdict is decided at the wall, by the design as it stands now
      [].concat(vd.by).forEach((k) => blame(a, k, vd.ok));
      if (vd.ok) {
        setRes(a, 'block');
        K.burst(a.gate, { kind: 'safe', n: 10, spread: 40 });
        await slide(1, 0, 320, K.ease.out);
      } else {
        K.burst(a.gate, { kind: 'danger', n: 12, spread: 50 });
        a.chip.classList.add('in');                                // …and walks straight through to the vault
        a.gate.className = 'ch14-gate break';
        await ctx.fly(a.gate, px, { kind: 'danger', text: a.icon, w: 44 * Lab.scale, h: 44 * Lab.scale, ms: 420 });
        if (w !== wave) return;
        setRes(a, 'break');
        K.kick(loot);
      }
      if (w !== wave) return;
      home(a);
      if (a.again) { a.again = false; return march(a); }            // the design changed while it was out: try the new wall
      check();
    }
    // the component(s) that decided a verdict light up — a chip flies there when it is another row than the attacker's own
    function blame(a, k, ok) {
      const row = rows[k], btn = row.seg.querySelector('button.on') || row.el;
      row.el.dataset.v = ok ? 'safe' : 'danger';
      btn.classList.remove('ch14-good', 'ch14-bad');                // both left on → the later rule would win whatever the verdict
      K.kick(btn, ok ? 'ch14-good' : 'ch14-bad');
      if (!ok) K.kick(row.el);
      if (k !== a.key) ctx.fly(a.gate, btn, { kind: ok ? 'safe' : 'danger', text: ok ? '🛡' : a.icon, w: 30 * Lab.scale, h: 30 * Lab.scale, ms: 380 });
    }
    function check() {
      const act = atks.filter((a) => a.active);
      if (!act.every((a) => a.res === 'block') || over()) return;
      if (!hard) {
        if (!finished) K.burst(loot, { n: 26, spread: 120 });
        finished = true;
        return ctx.done();
      }
      if (!won.has(scen.id)) K.burst(scen.el, { n: 20, spread: 90 });
      won.add(scen.id);
      paint();
      if (won.size === SCEN.length) ctx.done();
    }
    function launch(list) { list.forEach((a, k) => ctx.after(k * 190, () => march(a))); }
    function siege() {
      if (over()) return K.kick(faces);
      const act = atks.filter((a) => a.active && !a.busy), todo = act.filter((a) => !a.res);
      launch(todo.length ? todo : act);
    }
    function pick(key, val) {
      const was = cost();
      cfg[key] = val;
      delete rows[key].el.dataset.v;
      if (hard && cost() !== was) {                                 // every wall is paid for in comfort
        const on = rows[key].seg.querySelector('button.on'), up = cost() > was, o = { kind: 'meta', text: up ? '😫' : '😌', w: 34 * Lab.scale, h: 34 * Lab.scale, ms: 340 };
        ctx.fly(up ? on : faces, up ? faces : on, o);
      }
      const hit = atks.filter((a) => a.active && a.deps.includes(key));          // every attacker that reads this component tries it again
      hit.forEach((a) => { if (a.busy) a.again = true; else a.res = null; });
      paint();
      if (over()) K.kick(faces); else launch(hit.filter((a) => !a.busy));
    }
    function clear() {
      wave++;
      atks.forEach((a) => { a.res = null; a.again = false; home(a); a.active = !scen || scen.atk.includes(a.id); });
      DEFS.forEach((d) => { delete rows[d.key].el.dataset.v; });
    }
    function choose(sc) {
      if (sc === scen) return;
      scen = sc;
      clear();
      paint();
    }
    function reset() {
      clear();
      DEFS.forEach((d) => { cfg[d.key] = d.opts[0][0]; rows[d.key].seg.set(cfg[d.key], true); });
      paint();
    }

    ctx.stage.append(h('div', { class: 'ch14-siege' },
      h('div', { class: 'ch14-vault' }, cards.map((sc) => sc.el), faces, loot),
      h('div', { class: 'ch14-field' }, atks.map((a) => a.row))));
    ctx.dock.append(K.button('공성', siege, { icon: '⚔️', kind: 'danger', t: 'siege' }), K.button('', reset, { icon: '↺', t: 'reset' }));
    clear();
    paint();
  }

  // ── 3. which shield answers which attack ──
  const PAIRS = [
    { id: 'ecb', a: ['ecb', 'ECB 패턴'], d: ['xts', 'XTS'] },
    { id: 'dict', a: ['📖', '사전 공격'], d: ['🐢🧂', '느린 KDF+salt'] },
    { id: 'maid', a: ['🧹', '이블 메이드'], d: ['🧿', 'TPM 측정'] },
    { id: 'cold', a: ['❄️', '콜드 부트'], d: ['⏻', '완전 종료'] },
    { id: 'flip', a: ['✂️', '비트 뒤집기'], d: ['🏷', '무결성 태그'] },
    { id: 'trash', a: ['🗑', '폐기'], d: ['🧨🔑', '키 삭제'] },
  ];
  function sceneMatch(ctx) {
    const TOP = 20, PITCH = 89, XA = 40, XD = 620, TW = 340, TH = 76;
    const svg = s('svg', { width: 1000, height: 560, viewBox: '0 0 1000 560' });
    const board = h('div', { class: 'ch14-match' }, svg);
    let order;                                                         // defences shuffled so that no pair sits on one line
    do order = C.rng((Math.random() * 1e9) | 0).shuffle(PAIRS.map((_, i) => i)); while (order.some((p, i) => p === i));
    // the ECB / XTS tiles show the real ciphertext of the penguin instead of an emoji: one pixel per 16-byte block (its first byte)
    const blockMap = (mode) => {
      const r = K.img.fromDisk(cipherOf(mode)), o = new Uint8Array(1024);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) o[y * 32 + x] = r[y * 4 * 128 + x * 4];
      return o;
    };
    const icon = (x) => (x === 'ecb' || x === 'xts' ? K.pixels(blockMap(x), { w: 32, h: 32, kind: 'cipher', scale: 1.875 }) : x);
    let selA = null, selD = null, linked = 0, busy = false;
    const tiles = PAIRS.map((p, i) => {
      const slot = order.indexOf(i);
      p = { id: p.id, ya: TOP + i * PITCH + TH / 2, yd: TOP + slot * PITCH + TH / 2, done: false };
      p.a = h('button', { class: 'ch14-tile a k-danger', t: 'a-' + p.id, style: { left: XA + 'px', top: TOP + i * PITCH + 'px' }, onclick: () => pick('a', p) }, h('b', icon(PAIRS[i].a[0])), h('span', PAIRS[i].a[1]));
      p.d = h('button', { class: 'ch14-tile d k-safe', t: 'd-' + p.id, style: { left: XD + 'px', top: TOP + slot * PITCH + 'px' }, onclick: () => pick('d', p) }, h('b', icon(PAIRS[i].d[0])), h('span', PAIRS[i].d[1]));
      board.append(p.a, p.d);
      return p;
    });
    const paint = () => tiles.forEach((p) => { p.a.classList.toggle('sel', p === selA); p.d.classList.toggle('sel', p === selD); });
    async function pick(side, p) {
      if (busy || p.done) return;
      if (side === 'a') selA = selA === p ? null : p; else selD = selD === p ? null : p;
      paint();
      if (!selA || !selD) return;
      const a = selA, d = selD;
      selA = selD = null;
      busy = true;
      if (a !== d) {                                                   // wrong shield: the attack shrugs it off
        [a.a, d.d].forEach((el) => { el.classList.add('no'); K.kick(el); });
        await ctx.sleep(420);
        [a.a, d.d].forEach((el) => el.classList.remove('no'));
      } else {
        a.done = true;
        const x1 = XD, x2 = XA + TW, path = s('path', { class: 'ch14-link', d: `M${x1},${a.yd} C${x1 - 120},${a.yd} ${x2 + 120},${a.ya} ${x2},${a.ya}` });
        svg.append(path);
        const len = path.getTotalLength();
        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = len;
        void path.getBoundingClientRect();
        path.style.strokeDashoffset = 0;                               // the shield reaches out to its attack
        a.d.classList.add('linked');
        await ctx.sleep(430);
        a.a.classList.add('linked');
        K.burst(a.a, { kind: 'safe', n: 14, spread: 60 });
        if (++linked === PAIRS.length) ctx.done();
      }
      busy = false;
      paint();
    }
    ctx.stage.append(board);
  }

  Lab.chapter({
    id: 'boss', num: 14, group: 5, icon: '🏰', title: '보스전',
    scenes: [
      { id: 'tour', title: '전체 지도', mission: '모든 부품을 눌러 봐라', insight: '부품마다 지키는 것이 다르다', mount: sceneTour },
      { id: 'siege', title: '공성전', mission: '아홉 공격을 모두 막아라', insight: '사슬은 가장 약한 고리만큼', mount: (ctx) => mountSiege(ctx, false) },
      { id: 'match', title: '짝짓기', mission: '여섯 쌍을 이어라', insight: '공격마다 맞는 방패가 있다', mount: sceneMatch },
      { id: 'budget', title: '하드 모드', mission: '세 시나리오를 모두 막아라', insight: '위협에 맞춰 고른다', mount: (ctx) => mountSiege(ctx, true) },
    ],
  });
})();
