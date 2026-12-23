/* 06 · 키 계층 — 🔤 비밀번호 → ⚙️ KDF(+🧂) → 🗝 KEK → 📦 슬롯 → 🔑 DEK → 💽
   Every scene uses the same toy volume format (a much simplified LUKS1), computed for real with C:
     KEK    = PBKDF2-HMAC-SHA256(password, salt)  → 32 bytes
     slot   = AES-XTS(DEK, KEK, slot#)            → 32 bytes, the "wrapped" DEK
     digest = SHA-256(DEK)[0..8]                  → tells a correct unwrap from garbage
     header = salt(8) | slot(32) | digest(8)      data sectors = AES-XTS(plain, DEK, sector#) */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch06', `
    .ch06-void .hx { color: transparent; background: color-mix(in srgb, var(--c) 7%, transparent); }
    .ch06-pop { animation: ch06pop .4s; }
    @keyframes ch06pop { 0% { transform: scale(.9); } 55% { transform: scale(1.05); } }
    .ch06-ico { width: 28px; flex: none; text-align: center; font-size: 22px; line-height: 1; }
    .ch06-op { color: var(--mute); font-size: 18px; text-align: center; }
    .ch06-root { width: 1012px; gap: 18px; }

    /* 1 · kdf */
    .ch06-user { display: grid; grid-template-columns: 44px 104px 12px 136px 22px 86px 22px 448px 36px; align-items: center; column-gap: 8px; padding: 14px 16px;
      border-radius: 12px; background: var(--panel); border: 1px solid var(--line); transition: border-color .25s, box-shadow .25s; }
    .ch06-user.cracked { border-color: var(--danger); box-shadow: 0 0 18px color-mix(in srgb, var(--danger) 35%, transparent); }
    .ch06-user.guard { border-color: var(--safe); box-shadow: 0 0 18px color-mix(in srgb, var(--safe) 30%, transparent); }
    .ch06-face { font-size: 38px; line-height: 1; text-align: center; }
    .ch06-in { display: flex; align-items: center; gap: 6px; font-size: 20px; }
    .ch06-in b { font-size: 15px; color: var(--c); }
    .ch06-in.off { opacity: .22; }
    .ch06-grind { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .ch06-grind small { font: 11px var(--mono); color: var(--dim); white-space: nowrap; }
    .ch06-gear { width: 62px; height: 62px; border-radius: 50%; display: grid; place-items: center; position: relative; font-size: 31px; line-height: 1;
      background: conic-gradient(var(--meta) calc(var(--p, 0) * 1turn), var(--line) 0); }
    .ch06-gear::before { content: ""; position: absolute; inset: 4px; border-radius: 50%; background: var(--panel); }
    .ch06-gear span { position: relative; }
    .ch06-gear.spin span { animation: ch06spin .5s linear infinite; }
    @keyframes ch06spin { to { transform: rotate(360deg); } }
    .ch06-badge { font-size: 26px; line-height: 1; text-align: center; }
    .ch06-eq { height: 36px; width: 448px; margin: 0 60px 0 auto; display: grid; place-items: center; position: relative; }
    .ch06-eq::before { content: ""; position: absolute; left: 50%; top: 0; bottom: 0; border-left: 2px dashed color-mix(in srgb, var(--c, var(--line)) 60%, transparent); }
    .ch06-eq b { position: relative; width: 58px; height: 28px; border-radius: 14px; display: grid; place-items: center; font: 900 22px/1 var(--mono); color: #0a0e16; background: var(--c); box-shadow: 0 0 14px var(--c); }
    .ch06-eq b:empty { display: none; }
    .ch06-sum { display: flex; align-items: center; justify-content: center; gap: 14px; }
    .ch06-sum .ch06-op { font-size: 26px; color: var(--dim); transition: opacity .25s; }
    .ch06-tile { display: flex; align-items: center; gap: 10px; padding: 9px 20px; border-radius: 12px; font-size: 24px; transition: opacity .25s;
      color: var(--c); background: color-mix(in srgb, var(--c) 10%, var(--panel)); border: 1px solid color-mix(in srgb, var(--c) 45%, var(--line)); }
    .ch06-tile b { font-size: 24px; min-width: 70px; text-align: center; }
    .ch06-sum.table .ch06-cut { opacity: .2; }
    .ch06-atk { display: grid; grid-template-columns: 64px 240px 1fr; align-items: center; gap: 22px; padding: 16px 18px; border-radius: 12px;
      background: var(--panel); border: 1px solid color-mix(in srgb, var(--danger) 45%, var(--line)); }
    .ch06-thief { font-size: 50px; line-height: 1; text-align: center; }
    .ch06-table { display: flex; flex-direction: column; gap: 5px; transition: opacity .3s; }
    .ch06-table.dead { opacity: .25; }
    .ch06-trow { display: grid; grid-template-columns: 62px 14px 102px 22px; align-items: center; gap: 6px; padding: 3px 8px; border-radius: 8px; border: 1px solid transparent; }
    .ch06-trow b { font-size: 14px; }
    .ch06-zap { opacity: 0; font-size: 16px; }
    .ch06-trow.hit { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 16%, transparent); }
    .ch06-trow.hit .ch06-zap { opacity: 1; }
    .ch06-lanes { display: flex; flex-direction: column; gap: 20px; }
    .ch06-lane { display: grid; grid-template-columns: 32px 1fr 132px; align-items: center; gap: 10px; font-size: 24px; line-height: 1; }
    .ch06-lane .mono { font-size: 13px; color: var(--dim); text-align: right; white-space: nowrap; }
    .ch06-track { height: 22px; border-radius: 11px; background: var(--line); overflow: hidden; }
    .ch06-track i { display: block; height: 100%; width: 0; min-width: 4px; border-radius: 11px; background: var(--danger); box-shadow: 0 0 10px var(--danger); }

    /* 2 · wrap */
    .ch06-tries { display: flex; flex-direction: column; gap: 10px; width: 178px; }
    .ch06-pwb { display: grid; grid-template-columns: 30px 1fr 22px; align-items: center; gap: 4px 6px; padding: 12px; border-radius: 12px; text-align: left;
      background: var(--panel); border: 1px solid var(--line); transition: all .15s; }
    .ch06-pwb:hover { border-color: var(--plain); transform: translateX(4px); }
    .ch06-pwb.on { border-color: var(--plain); background: var(--panel2); }
    .ch06-pwb > span:first-child { font-size: 22px; line-height: 1; }
    .ch06-pwb b { font-size: 16px; color: var(--plain); }
    .ch06-pwb i { font: normal 900 18px/1 var(--mono); color: var(--c); text-align: center; }
    .ch06-pwb small { grid-column: 2 / 4; height: 13px; font: 11px/13px var(--mono); color: var(--key); }
    .ch06-tries.busy .ch06-pwb { pointer-events: none; }
    .ch06-tries.busy .ch06-pwb:not(.on) { opacity: .4; }
    .ch06-brow { display: flex; align-items: center; gap: 10px; }
    .ch06-down { padding-left: 38px; text-align: center; color: var(--mute); font-size: 13px; line-height: 1; }
    .ch06-mark { width: 26px; flex: none; text-align: center; font: 900 22px/1 var(--mono); color: var(--c, var(--mute)); }
    .ch06-plat { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 24px; line-height: 1; }

    /* 3 · slots */
    .ch06-boxes { display: grid; grid-template-columns: repeat(4, 163px); gap: 6px; }
    .ch06-slot { position: relative; height: 150px; padding: 8px 6px 6px; border-radius: 10px; border: 1px dashed var(--line);
      display: flex; flex-direction: column; justify-content: space-between; transition: border-color .2s, box-shadow .2s, transform .15s; }
    .ch06-slot > small { position: absolute; left: 7px; top: 4px; font: 9px var(--mono); color: var(--mute); }
    .ch06-slot.full { border: 1px solid color-mix(in srgb, var(--cipher) 40%, var(--line)); background: color-mix(in srgb, var(--cipher) 5%, var(--panel2)); cursor: pointer; }
    .ch06-slot.full:hover { border-color: var(--cipher); transform: translateY(-2px); }
    .ch06-slot.on { border-color: var(--safe); box-shadow: 0 0 14px color-mix(in srgb, var(--safe) 40%, transparent); }
    .ch06-slot:not(.full) > div { visibility: hidden; }
    .ch06-shead { display: flex; align-items: center; justify-content: space-between; height: 56px; padding: 0 4px 0 14px; font-size: 40px; line-height: 1; }
    .ch06-shead sup { font: 700 13px var(--mono); color: var(--plain); }
    .ch06-side { align-items: center; gap: 14px; }
    .ch06-ram { flex-direction: row; align-items: center; gap: 14px; padding: 12px 16px; }
    .ch06-ram > span { font-size: 30px; line-height: 1; }
    .ch06-ram.ghost .hex:not(.ch06-void) { opacity: .22; }
    .ch06-via { display: flex; align-items: center; gap: 7px; min-width: 150px; height: 34px; font-size: 26px; line-height: 1; }
    .ch06-via b { color: var(--safe); font: 900 22px var(--mono); }
    .ch06-via sup { font: 700 12px var(--mono); color: var(--plain); }

    /* 4 · change */
    .ch06-panel { width: 500px; gap: 12px; }
    .ch06-phead { display: flex; align-items: center; justify-content: space-between; font-size: 15px; }
    .ch06-phead span { font: 700 20px var(--mono); color: var(--text); }
    .ch06-sel { outline: 2px solid #fff; outline-offset: 1px; z-index: 2; }
    .ch06-peek { display: grid; grid-template-columns: 46px auto; justify-content: start; align-items: center; gap: 4px 8px; }
    .ch06-peek > span { font: 12px var(--mono); color: var(--dim); text-align: center; }
    .ch06-peek > span.k-tweak { color: var(--c); font-weight: 700; }

    /* 5 · header */
    .ch06-head { display: flex; align-items: center; gap: 10px; padding: 8px; margin: -8px; border-radius: 10px; cursor: pointer; transition: background .15s; }
    .ch06-head:hover { background: color-mix(in srgb, var(--danger) 12%, transparent); }
    .ch06-data { margin-left: 38px; }
    .ch06-usb { width: 176px; align-items: center; transition: border-color .25s; }
    .ch06-usb .ch06-drive { width: 153px; height: 103px; display: grid; place-items: center; border-radius: 8px; border: 1px dashed var(--line); font-size: 40px; }
    .ch06-usb .ch06-drive > span { opacity: .25; }
    .ch06-usb.full .ch06-drive { border-color: transparent; }
    .ch06-usb.full { border-color: color-mix(in srgb, var(--safe) 55%, var(--line)); }
  `);

  // ── the toy volume format ──
  const kdf = (pw, salt, rounds = 200) => C.pbkdf2(C.utf8(pw), salt, rounds, 32);
  const wrap = (dek, kek, n = 0) => C.xts.encrypt(dek, kek.subarray(0, 16), kek.subarray(16), n);
  const unwrap = (box, kek, n = 0) => C.xts.decrypt(box, kek.subarray(0, 16), kek.subarray(16), n);
  const digest = (dek) => C.sha256(dek).subarray(0, 8);
  const seal = (plain, dek) => C.xts.encryptDisk(plain, dek.subarray(0, 16), dek.subarray(16));
  const unseal = (cipher, dek) => C.xts.decryptDisk(cipher, dek.subarray(0, 16), dek.subarray(16));
  const hx = (b, n = 5) => C.hex(b.subarray(0, n), ' ') + '…';
  const hide = (el, on) => el.classList.toggle('ch06-void', on);
  const pop = (el) => K.kick(el, 'ch06-pop');
  const ZERO = new Uint8Array(32);

  /** a freshly formatted disk: random DEK, one slot wrapped under `pw`, the penguin encrypted with the DEK */
  function volume(pw) {
    const dek = C.rand(32), salt = C.rand(8), kek = kdf(pw, salt);
    return { dek, salt, kek, box: wrap(dek, kek), digest: digest(dek), cipher: seal(K.img.toDisk(K.art('penguin')), dek) };
  }

  /** 🖥 the disk as the OS sees it: ciphertext noise until a DEK decrypts each sector as it is read.
      px.disk is the 💽 platter itself — it stays ciphertext for ever; a read head runs over it while the 🖥 fills */
  function picture(ctx, cipher, scale = 2, diskScale = 1) {
    const raw = K.img.fromDisk(cipher);
    const px = K.pixels(raw, { kind: 'cipher', scale, grid: 16, t: 'view' });
    px.disk = K.pixels(raw, { kind: 'cipher', scale: diskScale });
    let run = 0;
    const head = (s) => [px, px.disk].forEach((p) => { p.clearBoxes(); if (s > 0) p.box(((s - 1) & 7) * 16, (s >> 3) * 16, 32, 16, p === px ? 'plain' : 'cipher'); });
    px.lock = () => { run++; head(0); px.update(raw, 'cipher'); };
    px.show = (dek) => { run++; head(0); px.update(K.img.fromDisk(unseal(cipher, dek)), 'plain'); };
    px.open = async (dek) => {
      const id = ++run, plain = unseal(cipher, dek), cur = cipher.slice();
      for (let s = 0; s < K.geo.SECTORS; s++) {
        cur.set(plain.subarray(s * 256, s * 256 + 256), s * 256);
        if (s % 2) {
          px.update(K.img.fromDisk(cur), (i) => ((i >> 11) * 8 + ((i & 127) >> 4) <= s ? 'plain' : 'cipher'));
          head(s);
          await ctx.sleep(16);
          if (id !== run) return;
        }
      }
      head(0);
    };
    return px;
  }

  /** the canonical pipeline, with helpers that walk a key along it */
  function pipeline(ctx) {
    const y = 44, xs = [64, 238, 412, 586, 760, 934];
    const f = K.flow({
      w: 1000, h: 178, t: 'pipe',
      nodes: [
        { id: 'pw', x: xs[0], y, icon: '🔤', label: '비밀번호', kind: 'plain' },
        { id: 'kdf', x: xs[1], y, icon: '⚙️', label: 'KDF', kind: 'meta' },
        { id: 'salt', x: xs[1], y: y + 90, icon: '🧂', kind: 'tweak', w: 60, h: 38 },
        { id: 'kek', x: xs[2], y, icon: '🗝', label: 'KEK', kind: 'key' },
        { id: 'slot', x: xs[3], y, icon: '📦', label: '슬롯', kind: 'cipher' },
        { id: 'dek', x: xs[4], y, icon: '🔑', label: 'DEK', kind: 'key' },
        { id: 'disk', x: xs[5], y, icon: '💽', label: '디스크', kind: 'cipher' },
      ],
      edges: [
        { from: 'pw', to: 'kdf', kind: 'plain' }, { from: 'salt', to: 'kdf', kind: 'tweak' }, { from: 'kdf', to: 'kek', kind: 'key' },
        { from: 'kek', to: 'slot', kind: 'key' }, { from: 'slot', to: 'dek', kind: 'key' }, { from: 'dek', to: 'disk', kind: 'key' },
      ],
    });
    const go = (id, o) => ctx.live(f.pulse(id, Object.assign({ ms: 400 }, o)));
    f.calm = () => {
      ['pw', 'kdf', 'kek', 'dek', 'disk'].forEach((id) => f.set(id, { hot: false, off: false }));
      f.set('slot', { hot: false, kind: 'cipher' }).set('kek', { sub: '' }).set('dek', { sub: '' });
      f.setEdge('slot>dek', { off: false }).setEdge('dek>disk', { off: false });
    };
    /** 🔤 (+🧂) → ⚙️ → 🗝 → reaches 📦 */
    f.toSlot = async (kek, onKek) => {
      f.set('pw', { hot: true });
      await Promise.all([go('pw>kdf'), go('salt>kdf')]);
      f.set('kdf', { hot: true });
      await go('kdf>kek', { n: 2 });
      f.set('kek', { hot: true, sub: hx(kek) });
      if (onKek) onKek();
      await go('kek>slot', { n: 2 });
    };
    /** 📦 opened → 🔑 → 💽 */
    f.toDisk = async (dek) => {
      f.set('slot', { hot: true, kind: 'safe' });
      await go('slot>dek', { n: 2 });
      f.set('dek', { hot: true, sub: hx(dek) });
      await go('dek>disk', { n: 3 });
      f.set('disk', { hot: true });
    };
    /** 📦 gave garbage: the chain ends here */
    f.jam = () => {
      f.set('slot', { hot: true, kind: 'danger' }).set('dek', { off: true }).set('disk', { off: true });
      f.setEdge('slot>dek', { off: true }).setEdge('dek>disk', { off: true });
    };
    f.lit = (kek, dek) => {
      ['pw', 'kdf', 'kek', 'dek', 'disk'].forEach((id) => f.set(id, { hot: true }));
      f.set('slot', { hot: true, kind: 'safe' }).set('kek', { sub: hx(kek) }).set('dek', { sub: hx(dek) });
    };
    return f;
  }

  // ── 1. KDF: slow on purpose (rounds) and unique (salt) ──
  function sceneKdf(ctx) {
    const PW = ['1234', 'dragon', 'qwerty'], DICT = 1e6, HASH = 1e-6, REAL = 6, NONE = new Uint8Array(0);
    let pw = PW[1], salted = false, e = 0, run = 0;
    let phase = 'idle', t = 0, lane = 0, prog = 0, guarded = false;
    const memo = new Map();
    // real PBKDF2 up to 2^6 rounds; above that the bytes are a stand-in (64 + e real rounds) — only the waiting is simulated
    const derive = (p, salt, ex) => {
      const id = p + C.hex(salt) + '/' + ex;
      if (!memo.has(id)) memo.set(id, C.pbkdf2(C.utf8(p), salt, ex <= REAL ? 2 ** ex : 2 ** REAL + ex, 32));
      return memo.get(id);
    };
    const rounds = () => 2 ** e, cost = () => rounds() * HASH;      // seconds per try — the same for the owner and for the thief

    const users = ['👩', '🧑'].map((face, i) => {
      const u = { salt: C.rand(8) };
      u.pw = h('b', { class: 'mono' });
      u.saltBox = h('div', { class: 'ch06-in k-tweak' }, h('span', '🧂'), K.bytes(u.salt, { kind: 'tweak', cols: 4 }));
      u.gear = h('div', { class: 'ch06-gear' }, h('span', '⚙️'));
      u.count = h('small', { class: 'mono' });
      u.hex = K.bytes(ZERO, { kind: 'key', flash: false, t: 'kek-' + i });
      u.badge = h('span', { class: 'ch06-badge' });
      u.row = h('div', { class: 'ch06-user' }, h('span', { class: 'ch06-face' }, face), h('div', { class: 'ch06-in k-plain' }, h('span', '🔤'), u.pw),
        h('span', { class: 'ch06-op' }, '+'), u.saltBox, h('span', { class: 'ch06-op' }, '➜'), h('div', { class: 'ch06-grind' }, u.gear, u.count),
        h('span', { class: 'ch06-op' }, '➜'), h('div', { class: 'ch06-in k-key' }, h('span', '🗝'), u.hex), u.badge);
      u.bar = h('i');
      u.n = h('span', { class: 'mono' });
      u.lane = h('div', { class: 'ch06-lane' }, h('span', face), h('div', { class: 'ch06-track' }, u.bar), u.n);
      return u;
    });
    const eqMark = h('b'), eq = h('div', { class: 'ch06-eq' }, eqMark);
    // the thief's precomputed table: word → key, made once (without salt) and reusable against every disk
    const table = PW.map((p) => {
      const r = { pw: p, hex: K.bytes(ZERO.subarray(0, 4), { kind: 'key', cols: 4, flash: false }) };
      r.el = h('div', { class: 'ch06-trow' }, h('b', { class: 'mono c k-plain' }, p), h('span', { class: 'ch06-op' }, '→'), r.hex, h('span', { class: 'ch06-zap' }, '⚡'));
      return r;
    });
    const tableEl = h('div', { class: 'ch06-table' }, table.map((r) => r.el));
    const sUser = h('b', { class: 'mono' }), sThief = h('b', { class: 'mono' }), thiefTile = h('div', { class: 'ch06-tile k-danger' }, h('span', '🦹'), sThief);
    const sum = h('div', { class: 'ch06-sum' }, h('div', { class: 'ch06-tile k-text' }, h('span', '👤'), sUser),
      h('span', { class: 'ch06-op ch06-cut' }, '×'), h('div', { class: 'ch06-tile k-plain ch06-cut' }, h('span', '📖'), h('b', { class: 'mono' }, K.fmt.num(DICT))),
      h('span', { class: 'ch06-op' }, '='), thiefTile);

    function restart() {
      run++;
      users.forEach((u) => {
        const salt = salted ? u.salt : NONE;
        u.key = derive(pw, salt, e);
        u.churn = [0, 1, 2, 3, 4, 5].map((j) => derive(pw, salt, j));
        u.pw.textContent = pw;
        u.saltBox.classList.toggle('off', !salted);
        u.row.className = 'ch06-user';
        u.badge.textContent = '';
        u.gear.classList.add('spin');
        u.hex.update(u.churn[0], { dim: () => true });
        u.bar.style.display = 'none';
        u.bar.style.width = '0%';
        u.n.textContent = '';
      });
      table.forEach((r) => { r.key = derive(r.pw, NONE, e); r.hex.update(r.key.subarray(0, 4)); r.el.classList.remove('hit'); });
      tableEl.className = 'ch06-table';
      eqMark.textContent = '';
      eq.className = 'ch06-eq';
      sum.classList.toggle('table', !salted);
      sUser.textContent = K.fmt.time(cost());
      sThief.textContent = salted ? K.fmt.time(cost() * DICT) : K.fmt.time(0);
      thiefTile.className = 'ch06-tile k-danger';
      phase = 'grind'; t = 0; lane = 0; prog = 0; guarded = false;
    }
    const crack = (u) => { u.row.classList.add('cracked'); u.badge.textContent = '💥'; u.bar.style.display = ''; u.bar.style.width = '100%'; K.kick(u.row); };
    async function strike(id) {                                    // one table row opens every disk that used that word
      const row = table.find((r) => r.pw === pw);
      row.el.classList.add('hit');
      await Promise.all(users.map((u) => ctx.fly(row.el, u.hex, { kind: 'danger', text: '⚡', w: 70, h: 40, ms: 420 })));
      if (id === run) users.forEach(crack);
    }

    ctx.frame((dt) => {
      dt = Math.max(0, Math.min(dt, 0.1));                         // the first frame can report a negative dt
      if (phase === 'grind') {
        t += dt;
        const p = Math.min(1, t / Math.max(0.15, cost()));           // the owner really waits this long
        users.forEach((u) => {
          u.gear.style.setProperty('--p', p);
          u.count.textContent = '×' + Math.max(1, Math.round(p * rounds())).toLocaleString('en-US');
          if (p < 1) u.hex.update(u.churn[Math.floor(t * 24) % u.churn.length]);
        });
        if (p < 1) return;
        users.forEach((u) => { u.gear.classList.remove('spin'); u.hex.update(u.key, { dim: null }); pop(u.hex); });
        const same = C.eq(users[0].key, users[1].key);
        eqMark.textContent = same ? '=' : '≠';                         // twins: one table row opens both
        eq.className = 'ch06-eq ' + (same ? 'k-danger' : 'k-safe');
        pop(eqMark);
        phase = 'gap'; t = 0;
      } else if (phase === 'gap') {
        t += dt;
        if (t < 0.45) return;
        if (users.some((u) => table.some((r) => C.eq(r.key, u.key)))) { phase = 'idle'; strike(run); }
        else { tableEl.classList.add('dead'); phase = 'lanes'; }
      } else if (phase === 'lanes') {                                // no table fits: every word must go through the KDF, per victim
        const u = users[lane];
        prog = Math.min(1, prog + dt / (cost() * DICT));
        u.bar.style.display = '';
        u.bar.style.width = prog * 100 + '%';
        u.n.textContent = K.fmt.num(Math.floor(prog * DICT + 1e-6)) + ' / ' + K.fmt.num(DICT);
        if (!guarded && cost() >= 0.5 && prog * DICT >= 1) {
          guarded = true;
          thiefTile.className = 'ch06-tile k-safe';                  // the thief's bill is now the owner's defence
          pop(thiefTile);
          users.forEach((v) => { v.row.classList.add('guard'); v.badge.textContent = '⏳'; K.burst(v.badge); });   // slowed, not unbreakable: the lane still runs
          ctx.done();
        }
        if (prog >= 1) { crack(u); prog = 0; if (++lane >= users.length) phase = 'idle'; }
      }
    });

    const pick = K.seg(PW.map((p) => ({ value: p, label: p })), pw, (v) => { pw = v; restart(); }, { t: 'pw' });
    const saltTg = K.toggle('🧂 salt', false, (v) => { salted = v; restart(); }, { t: 'salt', kind: 'tweak' });
    const slider = K.slider({ label: '⚙️', min: 0, max: 20, value: 0, kind: 'meta', t: 'rounds', fmt: (v) => '×' + (2 ** v).toLocaleString('en-US'), onInput: (v) => { e = v; restart(); } });
    ctx.stage.append(K.col({ class: 'ch06-root' }, h('div', users[0].row, eq, users[1].row), sum,
      h('div', { class: 'ch06-atk' }, h('div', { class: 'ch06-thief' }, '🦹'), tableEl, h('div', { class: 'ch06-lanes' }, users.map((u) => u.lane)))));
    ctx.dock.append(h('span', { class: 'big' }, '🔤'), pick, saltTg, slider);
    restart();
  }

  // ── 2. the password only opens the box that holds the real key ──
  function sceneWrap(ctx) {
    const PW = ['dragon', 'Dragon', 'dragon1'], v = volume(PW[2]);
    let busy = false, failed = false;
    const flow = pipeline(ctx).set('salt', { sub: hx(v.salt, 4) }).set('slot', { sub: hx(v.box) });
    const view = picture(ctx, v.cipher, 1.75, 0.5), viewCard = K.card('🖥', view);
    const kekHex = K.bytes(ZERO, { kind: 'key', t: 'kek' }), dekHex = K.bytes(ZERO, { kind: 'key', t: 'dek' });
    const sumHex = K.bytes(ZERO.subarray(0, 8), { kind: 'meta', size: 's', cols: 8 }), mark = h('span', { class: 'ch06-mark' });
    const line = (icon, ...kids) => h('div', { class: 'ch06-brow' }, h('span', { class: 'ch06-ico' }, icon), kids);
    const boxHex = K.bytes(v.box, { kind: 'cipher' });
    const bench = K.card(null, line('🗝', kekHex), line('📦', boxHex), h('div', { class: 'ch06-down' }, '▼'), line('🔑', dekHex),
      line('#', sumHex, mark, K.bytes(v.digest, { kind: 'meta', size: 's', cols: 8 }), h('span', '📇')));
    const tries = PW.map((p, i) => {
      const r = { kek: h('small', { class: 'mono' }), mark: h('i') };
      r.el = h('button', { class: 'ch06-pwb', t: 'pw-' + i, onclick: () => attempt(p, r) }, h('span', '🔤'), h('b', { class: 'mono' }, p), r.mark, r.kek);
      return r;
    });
    const list = h('div', { class: 'ch06-tries' }, tries.map((r) => r.el));
    [kekHex, dekHex, sumHex].forEach((x) => hide(x, true));

    async function attempt(p, r) {
      if (busy) return;
      busy = true;
      tries.forEach((x) => x.el.classList.toggle('on', x === r));
      list.classList.add('busy');
      flow.calm();
      flow.set('pw', { sub: p });
      view.lock();
      [kekHex, dekHex, sumHex].forEach((x) => hide(x, true));
      mark.textContent = '';
      const kek = kdf(p, v.salt), dek = unwrap(v.box, kek), sum = digest(dek), ok = C.eq(sum, v.digest);
      await flow.toSlot(kek, () => {
        kekHex.update(kek);
        hide(kekHex, false);
        r.kek.textContent = hx(kek, 4);
        ctx.fly(kekHex, boxHex, { kind: 'key', text: '🗝', w: 130, h: 36, ms: 400 });   // the KEK goes into the box …
      });
      pop(boxHex);
      dekHex.update(dek, { kind: ok ? 'key' : 'meta' });                // … whatever falls out …
      hide(dekHex, false);
      await ctx.sleep(350);
      sumHex.update(sum);                                               // … is hashed and compared with the digest in the header
      hide(sumHex, false);
      mark.textContent = ok ? '=' : '≠';
      mark.className = 'ch06-mark ' + (ok ? 'k-safe' : 'k-danger');
      r.mark.textContent = ok ? '✓' : '✗';
      r.mark.className = ok ? 'k-safe' : 'k-danger';
      if (ok) {
        await flow.toDisk(dek);
        await view.open(dek);
        K.burst(viewCard, { kind: 'plain', n: 20, spread: 110 });
      } else {
        flow.jam();
        K.kick(bench);
        K.kick(viewCard);
        failed = true;
      }
      busy = false;
      list.classList.remove('busy');
      if (ok && failed) ctx.done();
    }
    ctx.stage.append(K.col({ class: 'ch06-root center' }, flow, K.row({ style: { gap: '18px' } }, list, bench,
      h('div', { class: 'ch06-plat' }, h('span', '💽'), view.disk, h('span', { class: 'arrow' }, '➜')), viewCard)));
  }

  // ── 3. many slots, one DEK ──
  function sceneSlots(ctx) {
    const v = volume('dragon'), TPM = C.rand(32), RECOVERY = Array.from(C.rand(24), (b) => b % 10).join('');
    const CRED = {
      pw: { icon: '🔤', kek: (salt) => kdf('dragon', salt) },
      pw2: { icon: '🔤', n: '2', kek: (salt) => kdf('tiger', salt) },
      rec: { icon: '🧾', kek: (salt) => kdf(RECOVERY, salt) },
      tpm: { icon: '🧿', kek: () => TPM },                              // the chip hands over a key it keeps inside
    };
    const slots = [{ type: 'pw', salt: v.salt, box: v.box }, null, null, null, null, null, null, null];
    let busy = false, ram = null, active = -1;
    const via = [];

    const view = picture(ctx, v.cipher);
    const ramHex = K.bytes(ZERO, { kind: 'key', t: 'ram' }), viaEl = h('div', { class: 'ch06-via' });
    const ramCard = K.card({ kind: 'key', class: 'ch06-ram' }, h('span', '🔑'), ramHex, viaEl);
    hide(ramHex, true);
    const boxes = slots.map((_, i) => {
      const b = { icon: h('span'), hex: K.bytes(ZERO, { kind: 'cipher', cols: 8, size: 's' }) };
      b.del = K.button('', (ev) => { ev.stopPropagation(); remove(i); }, { icon: '🗑', sm: true, t: 'del-' + i });
      b.el = h('div', { class: 'ch06-slot', t: 'slot-' + i, onclick: () => openVia(i) }, h('small', String(i)), h('div', { class: 'ch06-shead' }, b.icon, b.del), b.hex);
      return b;
    });
    const adds = [['pw2', '🔤 비밀번호 2'], ['rec', '🧾 복구키'], ['tpm', '🧿 TPM']].map(([type, label]) =>
      ({ type, btn: K.button(label, () => add(type), { icon: '＋', t: 'add-' + type }) }));

    const paint = () => {
      const n = slots.filter(Boolean).length;
      boxes.forEach((b, i) => {
        const s = slots[i];
        b.el.className = 'ch06-slot k-cipher' + (s ? ' full' : '') + (s && i === active ? ' on' : '') + (s && !ram && !busy ? ' pulse' : '');
        b.icon.replaceChildren(...(s ? [CRED[s.type].icon, CRED[s.type].n ? h('sup', CRED[s.type].n) : ''] : []));
        b.del.disabled = busy || !s || n < 2;                          // the last way in cannot be thrown away here
      });
      adds.forEach((a) => { a.btn.disabled = busy || !ram || slots.some((s) => s && s.type === a.type); });   // a new slot needs the DEK in hand
      ramCard.classList.toggle('ghost', !ram);
      viaEl.replaceChildren(...via.flatMap((type, k) => [k ? h('b', '=') : null, h('span', CRED[type].icon, CRED[type].n ? h('sup', CRED[type].n) : null)]).filter(Boolean));
    };

    // done: the disk stands open through the 🧾 slot and the original password slot is gone
    const check = () => { if (ram && slots[active] && slots[active].type === 'rec' && !slots.some((x) => x && x.type === 'pw')) ctx.done(); };
    async function openVia(i) {
      const s = slots[i], b = boxes[i];
      if (busy || !s) return;
      busy = true;
      ram = null;
      active = i;
      view.lock();
      paint();
      const dek = unwrap(s.box, CRED[s.type].kek(s.salt), i);
      await ctx.fly(b.icon, b.hex, { kind: 'key', text: '🗝', w: 46, h: 30, ms: 380 });
      b.hex.update(dek, { kind: 'key' });                               // the box opened: the same 32 bytes every time
      await ctx.sleep(420);
      await ctx.fly(b.hex, ramHex, { kind: 'key', text: '🔑', w: 150, h: 60, ms: 520 });
      b.hex.update(s.box, { kind: 'cipher' });
      ramHex.update(dek);
      hide(ramHex, false);
      ram = dek;
      if (!via.includes(s.type) && C.eq(dek, v.dek)) via.push(s.type);
      paint();
      pop(ramCard);
      if (via.length > 1) K.burst(viaEl, { kind: 'safe', n: 14 });     // another door, the very same key
      await view.open(dek);
      busy = false;
      paint();
      check();
    }
    async function add(type) {
      const i = slots.indexOf(null);
      if (busy || !ram || i < 0 || slots.some((s) => s && s.type === type)) return;
      busy = true;
      paint();
      const b = boxes[i], salt = C.rand(8), box = wrap(ram, CRED[type].kek(salt), i);
      await ctx.fly(ramHex, b.el, { kind: 'key', text: '🔑', w: 150, h: 60, ms: 520 });
      slots[i] = { type, salt, box };
      b.hex.update(ram, { kind: 'key' });
      paint();
      pop(b.el);
      await ctx.sleep(380);
      await ctx.fly(b.icon, b.hex, { kind: 'key', text: '🗝', w: 46, h: 30, ms: 380 });
      b.hex.update(box, { kind: 'cipher' });                            // same DEK, different wrapping
      busy = false;
      paint();
    }
    function remove(i) {
      if (busy || !slots[i] || slots.filter(Boolean).length < 2) return;
      slots[i] = null;
      if (active === i) active = -1;
      K.burst(boxes[i].el, { kind: 'meta', n: 12 });
      paint();
      check();
    }

    boxes[0].hex.update(v.box);
    ctx.stage.append(K.col({ class: 'ch06-side' }, K.card({ t: '📇 헤더' }, h('div', { class: 'ch06-boxes' }, boxes.map((b) => b.el))), h('div', { class: 'arrow' }, '⬇'), ramCard),
      K.col({ class: 'ch06-side' }, K.card('💽', view.disk), h('div', { class: 'arrow' }, '⬇'), K.card('🖥', view)));
    ctx.dock.append(...adds.map((a) => a.btn));
    paint();
  }

  // ── 4. changing the password: re-wrap 32 bytes, or rewrite the whole disk ──
  function sceneChange(ctx) {
    const N = 128, PW = ['dragon', 'tiger', 'falcon', 'wizard'], HEAD = 0, FULL = 6667;   // FULL: seconds to rewrite a 1 TB disk at 150 MB/s
    const pic = K.img.toDisk(K.art('penguin')), plain = C.concat(pic, pic), dek = C.rand(32);
    let turn = 0, busy = false, sel = 9;
    const make = {
      // the password-derived key encrypts the sectors itself
      direct(pw) { const salt = C.rand(8), key = kdf(pw, salt); return { key, head: C.concat(salt, ZERO.subarray(0, 8)), disk: seal(plain, key) }; },
      // the password-derived KEK only wraps the DEK; the sectors never see it
      tier(pw, old) { const salt = C.rand(8), kek = kdf(pw, salt), box = wrap(dek, kek); return { kek, box, head: C.concat(salt, box.subarray(0, 8)), disk: old ? old.disk : seal(plain, dek) }; },
    };
    const sector = (st, i) => (i === HEAD ? st.head : st.disk.subarray(i * 256, i * 256 + 256));
    const node = (id, x, icon, kind) => ({ id, x, y: 22, w: 52, h: 40, icon, kind });
    const chain = (ids) => ids.slice(1).map((to, k) => ({ from: ids[k], to, kind: to === 'kdf' ? 'plain' : 'key' }));

    const panel = (id, title, nodes) => {
      const p = { id, cur: make[id](PW[0]), prev: null, wrote: 0, n: 0 };
      p.flow = K.flow({ w: 476, h: 64, nodes, edges: chain(nodes.map((n) => n.id)) });
      p.grid = K.sectors({ n: N, cols: 16, size: 26, gap: 4, t: 'g-' + id, onClick: (i) => { sel = i; peek(); } });
      p.count = h('span', { class: 'mono' });
      p.tag = h('span', { class: 'mono k-tweak' });
      p.a = K.bytes(ZERO.subarray(0, 16), { kind: 'cipher' });
      p.b = K.bytes(ZERO.subarray(0, 16), { kind: 'cipher' });
      p.meter = K.meter({ label: '⏱', kind: 'text' });
      p.el = K.card({ class: 'ch06-panel' }, h('div', { class: 'ch06-phead' }, h('b', title), p.count), p.flow, p.grid,
        h('div', { class: 'ch06-peek' }, p.tag, p.a, h('span', '▼'), p.b), p.meter);
      return p;
    };
    const panels = [
      panel('direct', '직접', [node('pw', 34, '🔤', 'plain'), node('kdf', 170, '⚙️'), node('key', 306, '🔑', 'key'), node('disk', 442, '💽', 'cipher')]),
      panel('tier', '계층', [node('pw', 34, '🔤', 'plain'), node('kdf', 116, '⚙️'), node('kek', 197, '🗝', 'key'), node('slot', 279, '📦', 'cipher'), node('dek', 360, '🔑', 'key'), node('disk', 442, '💽', 'cipher')]),
    ];
    const subs = (p) => {
      p.flow.set('pw', { sub: PW[turn % PW.length] });
      if (p.id === 'direct') p.flow.set('key', { sub: hx(p.cur.key, 3) });
      else p.flow.set('kek', { sub: hx(p.cur.kek, 3) }).set('slot', { sub: hx(p.cur.box, 3) }).set('dek', { sub: hx(unwrap(p.cur.box, p.cur.kek), 3) });
    };
    const cell = (p, i, s) => { p.grid.set(i, s); if (i === sel) p.grid.cell(i).classList.add('ch06-sel'); };
    const readout = (p) => {
      const sec = p.id === 'direct' ? (p.n / N) * FULL : p.n;          // the tiered change costs one KDF run and one header write
      p.count.textContent = '✍️ ' + p.n + '/' + N;
      p.meter.set(sec / FULL, p.n ? K.fmt.time(sec) : '');
    };
    /** before/after bytes of the selected sector, as they are on the platter right now */
    function peek() {
      panels.forEach((p) => {
        for (let i = 0; i < N; i++) p.grid.cell(i).classList.toggle('ch06-sel', i === sel);
        const kinds = sel === HEAD ? (i) => (i < 8 ? 'tweak' : p.id === 'tier' ? 'cipher' : 'free') : () => 'cipher';
        const before = sector(p.prev || p.cur, sel).subarray(0, 16), now = sector(p.prev && sel >= p.wrote ? p.prev : p.cur, sel).subarray(0, 16);
        p.tag.textContent = '#' + sel;
        p.a.update(before, { kinds });
        p.b.update(now, { kinds, diff: before });
        hide(p.b, !p.prev);
      });
    }
    function write(p, i) {
      const changed = !C.eq(sector(p.prev, i), sector(p.cur, i));
      p.wrote = Math.max(p.wrote, i + 1);
      p.n++;
      cell(p, i, i === HEAD ? { kind: 'cipher', hot: changed, pop: true } : { hot: changed, pop: true });   // 📇 glows like any freshly written sector
      readout(p);
      if (i === sel) peek();
    }
    async function runDirect(p) {
      const f = p.flow, go = (id, o) => ctx.live(f.pulse(id, o));
      f.set('pw', { hot: true });
      await go('pw>kdf', { ms: 380 });
      f.set('kdf', { hot: true });
      await go('kdf>key', { ms: 380, n: 2 });
      subs(p);
      f.set('key', { hot: true }).set('disk', { hot: true });
      f.pulse('key>disk', { n: N / 4, gap: 120, ms: 420 });             // a new key: every sector must be read, decrypted, re-encrypted, written
      for (let i = 0; i < N; i++) { write(p, i); await ctx.sleep(30); }
    }
    async function runTier(p) {
      const f = p.flow, go = (id, o) => ctx.live(f.pulse(id, o));
      f.set('pw', { hot: true });
      await go('pw>kdf', { ms: 380 });
      f.set('kdf', { hot: true });
      await go('kdf>kek', { ms: 380, n: 2 });
      subs(p);
      f.set('kek', { hot: true });
      await go('kek>slot', { ms: 380, n: 2 });
      f.set('slot', { hot: true });
      write(p, HEAD);                                                   // a new KEK: only the slot is wrapped again — DEK and sectors stay
      p.wrote = N;
      K.burst(p.grid.cell(HEAD), { kind: 'safe' });
    }
    const btn = K.button('비번 변경', async () => {
      if (busy) return;
      busy = true;
      btn.disabled = true;
      const pw = PW[++turn % PW.length];
      panels.forEach((p) => {
        p.prev = p.cur;
        p.cur = make[p.id](pw, p.prev);
        p.wrote = p.n = 0;
        for (let i = 0; i < N; i++) cell(p, i, i === HEAD ? { kind: 'meta', hot: false } : { hot: false });
        ['pw', 'kdf', 'key', 'kek', 'slot', 'dek', 'disk'].forEach((id) => p.flow.set(id, { hot: false }));
        p.flow.set('pw', { sub: pw });
        readout(p);
      });
      peek();
      await Promise.all([runDirect(panels[0]), runTier(panels[1])]);
      peek();
      busy = false;
      btn.disabled = false;
      ctx.done();
    }, { icon: '🔤', kind: 'primary', t: 'change' });

    panels.forEach((p) => {
      p.grid.fill((i) => (i === HEAD ? { kind: 'meta', text: '📇' } : { kind: 'cipher' }));
      subs(p);
      readout(p);
    });
    peek();
    ctx.stage.append(...panels.map((p) => p.el));
    ctx.dock.append(btn);
  }

  // ── 5. the header is the single point of failure ──
  function sceneHeader(ctx) {
    const PWD = 'dragon', v = volume(PWD), pristine = C.concat(v.salt, v.box, v.digest), hdr = pristine.slice();
    let backup = null, dead = false, gone = 0, open = true, lost = false, revived = false, busy = false;
    const kinds = (i) => (i < 8 ? 'tweak' : i < 8 + gone ? 'free' : i < 40 ? 'cipher' : 'meta');

    const flow = pipeline(ctx).set('salt', { sub: hx(v.salt, 4) }).set('pw', { sub: PWD });
    const view = picture(ctx, v.cipher), viewCard = K.card('🖥', view);
    const hdrHex = K.bytes(hdr, { kinds, t: 'hdr' });
    const head = h('div', { class: 'ch06-head', t: 'header', onclick: () => destroy() }, h('span', { class: 'ch06-ico' }, '📇'), hdrHex);
    const data = K.sectors({ n: 64, cols: 16, size: 23, gap: 3 }).fill(() => ({ kind: 'cipher' }));
    const bakHex = K.bytes(pristine, { kinds: (i) => (i < 8 ? 'tweak' : i < 40 ? 'cipher' : 'meta'), size: 's', cols: 8 });
    const drive = h('div', { class: 'ch06-drive' }, h('span', '💾'));
    const usb = K.card({ t: '💾', class: 'ch06-usb' }, drive);

    const bBackup = K.button('백업', async () => {
      if (busy || dead) return;
      busy = true;
      paint();
      await ctx.fly(head, drive, { kind: 'meta', text: '📇', w: 120, h: 50, ms: 600 });
      backup = hdr.slice();
      drive.replaceChildren(bakHex.update(backup));
      pop(usb);
      busy = false;
      paint();
    }, { icon: '💾', t: 'backup' });
    const bDestroy = K.button('파괴', () => destroy(), { icon: '💥', kind: 'danger', t: 'destroy' });
    const bRestore = K.button('복원', async () => {
      if (busy || !dead || !backup) return;
      busy = true;
      paint();
      await ctx.fly(drive, head, { kind: 'safe', text: '📇', w: 120, h: 50, ms: 600 });
      hdr.set(backup);
      dead = false;
      gone = 0;
      revived = true;
      mend();
      pop(head);
      busy = false;
      paint();
    }, { icon: '♻️', kind: 'safe', t: 'restore' });
    bRestore.classList.add('k-safe');
    const bOpen = K.button('열기', async () => {
      if (busy) return;
      busy = true;
      paint();
      const ok = await boot();
      busy = false;
      paint();
      if (ok && lost && revived) ctx.done();
    }, { icon: '🔤', kind: 'primary', t: 'open' });
    const bRedo = K.button('', () => {                                  // no backup: nothing but a rewind brings the disk back
      if (busy) return;
      hdr.set(pristine);
      backup = null;
      dead = lost = revived = false;
      gone = 0;
      open = true;
      drive.replaceChildren(h('span', '💾'));
      mend();
      flow.lit(v.kek, v.dek);
      view.show(v.dek);
      paint();
    }, { icon: '↺', t: 'redo' });

    const mend = () => { hdrHex.update(hdr); flow.calm(); flow.set('slot', { icon: '📦', sub: hx(hdr.subarray(8)) }); };
    const paint = () => {
      bBackup.disabled = busy || dead;
      bDestroy.disabled = busy || dead;
      bRestore.disabled = busy || !dead || !backup;
      bOpen.disabled = busy;
      bRedo.style.display = dead && !backup ? '' : 'none';
      bRedo.disabled = busy;
      bRedo.classList.toggle('pulse', !busy);
      bRestore.classList.toggle('pulse', !busy && dead && !!backup);
      bOpen.classList.toggle('pulse', !busy && !dead && !open);
      usb.classList.toggle('full', !!backup);
    };
    /** the unlock, exactly as at power-on: whatever the header holds is what the KEK gets to open */
    async function boot() {
      open = false;
      view.lock();
      flow.calm();
      const kek = kdf(PWD, hdr.subarray(0, 8)), dek = unwrap(hdr.subarray(8, 40), kek), ok = C.eq(digest(dek), hdr.subarray(40));
      await flow.toSlot(kek);
      if (!ok) { flow.jam(); K.kick(head); K.kick(viewCard); return false; }
      await flow.toDisk(dek);
      await view.open(dek);
      K.burst(viewCard, { kind: 'plain', n: 20, spread: 110 });
      open = true;
      return true;
    }
    async function destroy() {
      if (busy || dead) return;
      busy = true;
      open = false;
      paint();
      K.burst(head, { kind: 'danger', n: 26, spread: 120 });           // the running system keeps its DEK in RAM: 🖥 stays readable until the next unlock
      K.kick(head);
      dead = lost = true;
      revived = false;
      for (let i = 8; i < 48; i += 4) { hdr.fill(0, i, i + 4); gone = i - 4; hdrHex.update(hdr); await ctx.sleep(28); }   // the slot is gone; the sectors are untouched
      flow.set('slot', { icon: '💥', kind: 'danger', sub: hx(hdr.subarray(8)) });
      paint();
      await ctx.sleep(900);
      await boot();                                                     // right password, right KEK — and nothing to open with it
      busy = false;
      paint();
    }

    flow.set('slot', { sub: hx(v.box) }).lit(v.kek, v.dek);
    view.show(v.dek);
    ctx.stage.append(K.col({ class: 'ch06-root center' }, flow,
      K.row({ style: { gap: '20px' } }, usb, K.card('💽', head, h('div', { class: 'ch06-data' }, data)), h('div', { class: 'arrow' }, '➜'), viewCard)));
    ctx.dock.append(bBackup, bDestroy, bRestore, bOpen, bRedo);
    paint();
  }

  Lab.chapter({
    id: 'keys', num: 6, group: 2, icon: '🔑', title: '키 계층',
    scenes: [
      { id: 'kdf', title: 'KDF', mission: '사전 공격을 늦춰라', insight: '반복은 추측을 비싸게, 소금은 표를 깬다', mount: sceneKdf },
      { id: 'wrap', title: '금고', mission: '올바른 비밀번호로 열어라', insight: '비밀번호는 DEK의 포장만 연다', mount: sceneWrap },
      { id: 'slots', title: '슬롯', mission: '복구키만으로 열어라', insight: '문은 여럿, 열쇠는 하나', mount: sceneSlots },
      { id: 'change', title: '비번 변경', mission: '변경 비용을 비교하라', insight: '비번을 바꿔도 디스크는 그대로', mount: sceneChange },
      { id: 'header', title: '헤더', mission: '헤더를 잃고 되살려라', insight: '헤더 = 디스크의 목숨', mount: sceneHeader },
    ],
  });
})();
