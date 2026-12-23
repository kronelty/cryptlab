/* 11 · 백도어: 열쇠 — "the maker keeps a way in". Five designs, each shown next to its honest twin:
     escrow  a second, hidden key slot in the header: the DEK wrapped under the maker's key, looking like padding
     cloud   a pre-ticked setup option uploads the recovery key to the maker's cloud
     fake    the password is only compared, never used to make the key — the DEK sits in the drive unprotected
     master  a factory master password: one for the whole model, or computed from the serial number on the label
     stash   the firmware hides a copy of the DEK (encrypted to the maker) beyond the reported capacity / in telemetry
   Toy volume format (as in chapter 06), computed for real with C:
     KEK = PBKDF2(password, salt) · slot = AES-XTS(DEK, KEK, slot#) · digest = SHA-256(DEK)[0..8] · sectors = AES-XTS(plain, DEK, sector#)
   Conceptual only: no real product, key or master password appears here. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch11', `
    .ch11-void .hx { color: transparent; background: color-mix(in srgb, var(--c) 7%, transparent); }
    .ch11-pop { animation: ch11pop .4s; }
    @keyframes ch11pop { 0% { transform: scale(.9); } 55% { transform: scale(1.06); } }
    .ch11-ico { width: 28px; flex: none; text-align: center; font-size: 22px; line-height: 1; }
    .ch11-brow { display: flex; align-items: center; gap: 10px; }
    .ch11-down { padding-left: 38px; text-align: center; color: var(--mute); font-size: 13px; line-height: 1; }
    .ch11-mark { width: 26px; flex: none; text-align: center; font: 900 22px/1 var(--mono); color: var(--c, var(--mute)); }
    .ch11-root { width: 1016px; gap: 14px; }
    /* 💽 over 🖥: open slides the platter (still cyan) into the corner, the OS view fills underneath */
    .ch11-stk { position: relative; flex: none; }
    .ch11-stk > .px { position: absolute; left: 0; top: 0; }
    .ch11-stk > .px + .px { z-index: 1; transform-origin: 100% 0; transition: transform .32s cubic-bezier(.3, .7, .2, 1); }
    .ch11-stk.open > .px + .px { transform: translate(-5px, 5px) scale(.34); outline: 6px solid var(--cipher); }
    .ch11-stk.open > .px + .px .px-box { border-width: 6px; }
    .ch11-stk > i { position: absolute; left: 5px; bottom: 5px; z-index: 2; font: normal 20px/1 var(--font); opacity: 0; transition: opacity .3s; pointer-events: none; }
    .ch11-stk.open > i { opacity: 1; }

    /* 1 · escrow */
    .ch11-actors { display: flex; flex-direction: column; gap: 14px; width: 172px; }
    .ch11-actor { display: grid; grid-template-columns: 52px 1fr; align-items: center; gap: 4px 8px; padding: 16px 12px; border-radius: 14px; text-align: left;
      background: var(--panel); border: 1.5px solid color-mix(in srgb, var(--c) 45%, var(--line)); transition: transform .15s, border-color .15s, opacity .2s; }
    .ch11-actor > span:first-child { grid-row: 1 / 3; font-size: 42px; line-height: 1; text-align: center; }
    .ch11-actor b { font-size: 24px; line-height: 1; }
    .ch11-actor small { font: 12px var(--mono); color: var(--c); white-space: nowrap; }
    .ch11-actor:hover:not(:disabled) { border-color: var(--c); transform: translateX(4px); }
    .ch11-actor:disabled { cursor: default; }
    .ch11-actor:disabled:not(.on) { opacity: .4; }
    .ch11-actor.on { border-color: var(--c); background: var(--panel2); }
    .ch11-pad .hex { opacity: .6; }
    .ch11-seg button:disabled { opacity: .45; cursor: default; }

    /* 2 · cloud */
    .ch11-s2 { position: relative; width: 1000px; height: 560px; }
    .ch11-sky { position: absolute; left: 0; top: 26px; width: 1000px; height: 140px; border-radius: 70px; border: 1.5px solid #3b4b6e;
      background: linear-gradient(180deg, rgba(190, 210, 255, .11), rgba(190, 210, 255, .03)); }
    .ch11-badge { position: absolute; left: 50%; transform: translateX(-50%); padding: 2px 14px; border-radius: 999px; font-size: 26px; line-height: 1.3; white-space: nowrap;
      background: var(--bg2); border: 1.5px solid #3b4b6e; z-index: 2; }
    .ch11-cell { position: absolute; top: 38px; width: 210px; height: 64px; display: flex; align-items: center; gap: 8px; padding: 0 12px; border-radius: 14px;
      border: 1.5px dashed #3b4b6e; background: #0a0f1a; font-size: 24px; line-height: 1; transition: border-color .25s, box-shadow .25s, background .25s; }
    .ch11-cell small { font: 12px var(--mono); color: var(--key); white-space: nowrap; }
    .ch11-cell.other { opacity: .38; border-style: solid; }
    .ch11-cell.mine > :not(:first-child) { visibility: hidden; }
    .ch11-cell.mine.full > * { visibility: visible; }
    .ch11-cell.safe { border: 1.5px solid var(--safe); box-shadow: 0 0 18px color-mix(in srgb, var(--safe) 40%, transparent); }
    .ch11-cell.full { border: 1.5px solid var(--danger); background: color-mix(in srgb, var(--danger) 12%, #0a0f1a); box-shadow: 0 0 18px color-mix(in srgb, var(--danger) 45%, transparent); }
    .ch11-reqs { position: absolute; right: 34px; top: 38px; display: flex; gap: 12px; }
    .ch11-req { position: relative; width: 64px; height: 64px; border-radius: 50%; font-size: 32px; line-height: 1; display: grid; place-items: center;
      border: 1.5px solid color-mix(in srgb, var(--danger) 60%, var(--line)); background: color-mix(in srgb, var(--danger) 13%, var(--panel)); transition: transform .12s, box-shadow .15s, opacity .2s; }
    .ch11-req:hover:not(:disabled) { transform: translateY(-3px); box-shadow: 0 0 16px color-mix(in srgb, var(--danger) 50%, transparent); }
    .ch11-req:disabled { opacity: .3; cursor: default; }
    .ch11-req.got::after { content: "🧾"; position: absolute; right: -8px; bottom: -6px; font-size: 22px; }
    .ch11-req.miss::after { content: "❓"; position: absolute; right: -8px; bottom: -6px; font-size: 20px; }
    .ch11-wire { position: absolute; left: 158px; top: 130px; width: 0; height: 168px; border-left: 4px dashed var(--danger); opacity: 0; z-index: 3; pointer-events: none; transition: opacity .25s; }
    .ch11-wire::before { content: ""; position: absolute; left: -11px; top: -12px; border: 9px solid transparent; border-bottom: 14px solid var(--danger); border-top: 0; }
    .ch11-wire.on { opacity: .5; }
    .ch11-wire.live { opacity: 1; filter: drop-shadow(0 0 6px var(--danger)); }
    .ch11-pc { position: absolute; left: 0; top: 208px; width: 1000px; height: 352px; border-radius: 18px; border: 1px solid var(--line); background: color-mix(in srgb, var(--panel) 55%, transparent); }
    .ch11-pc > .flow { position: absolute; left: 0; top: 0; z-index: 1; }
    .ch11-pc > .ch11-stk { position: absolute; left: 733px; top: 47px; z-index: 2; }
    .ch11-screen { position: absolute; left: 20px; top: 12px; width: 280px; height: 328px; border-radius: 14px; border: 3px solid #33415f; background: linear-gradient(160deg, #1a2540, #0e1526); }
    .ch11-stitle { position: absolute; left: 34px; top: 24px; font-size: 20px; line-height: 1; font-weight: 700; display: flex; align-items: center; gap: 6px; z-index: 2; }
    .ch11-stitle span { font-size: 13px; color: var(--dim); }
    .ch11-pc > .btn { position: absolute; left: 36px; top: 286px; z-index: 2; }
    .ch11-opt { position: absolute; left: 172px; top: 298px; z-index: 2; display: flex; align-items: center; gap: 4px; padding: 2px 3px; border-radius: 4px; font-size: 10px; line-height: 1; color: var(--mute); white-space: nowrap; }
    .ch11-opt i { width: 11px; height: 11px; border-radius: 2px; border: 1px solid var(--mute); display: grid; place-items: center; font: normal 900 9px/1 var(--mono); color: #0e1526; }
    .ch11-opt.on i { background: var(--mute); }
    .ch11-opt.on i::after { content: "✓"; }
    .ch11-opt:hover:not(:disabled) { color: var(--text); }
    .ch11-opt:disabled { opacity: .45; cursor: default; }

    /* 3 · fake lock */
    .ch11-lane { position: relative; width: 1000px; height: 250px; border-radius: 16px; border: 1px solid var(--line); background: color-mix(in srgb, var(--panel) 70%, transparent); transition: border-color .25s, box-shadow .25s; }
    .ch11-lane > .flow { position: absolute; left: 0; top: 0; }
    .ch11-lane > .ch11-stk { position: absolute; left: 790px; top: 28px; }
    .ch11-lane > .tag { position: absolute; left: 14px; top: 12px; font-size: 13px; padding: 3px 12px; }
    .ch11-lane.win { border-color: var(--danger); box-shadow: 0 0 24px color-mix(in srgb, var(--danger) 45%, transparent); }
    .ch11-lane .fn .fi { fill: var(--c); font-weight: 900; }
    .ch11-lane .fn.click rect { stroke-dasharray: 7 5; stroke-width: 2.5; animation: ch11march .9s linear infinite; }
    @keyframes ch11march { to { stroke-dashoffset: -24; } }
    .ch11-lane.busy .fn.click { cursor: default; }
    .ch11-lane.busy .fn.click rect { animation: none; stroke-dasharray: none; }

    /* 4 · master password */
    .ch11-s4 { align-items: center; gap: 22px; }
    .ch11-shelf { display: flex; gap: 10px; padding: 0 8px 12px; border-bottom: 7px solid #2a3654; border-radius: 0 0 5px 5px; }
    .ch11-drive { position: relative; width: 152px; padding: 9px 11px 8px; border-radius: 12px; background: var(--panel); border: 1.5px solid var(--line); cursor: pointer;
      display: flex; flex-direction: column; align-items: center; gap: 7px; transition: transform .15s, border-color .2s, box-shadow .2s; }
    .ch11-drive:hover { transform: translateY(-4px); border-color: var(--text); }
    .ch11-shelf.busy .ch11-drive { pointer-events: none; }
    .ch11-drive.sel { border-color: var(--text); }
    .ch11-drive.open { border-color: var(--danger); box-shadow: 0 0 16px color-mix(in srgb, var(--danger) 45%, transparent); }
    .ch11-owner { display: flex; align-items: center; gap: 5px; width: 100%; font-size: 19px; line-height: 1; }
    .ch11-owner small { font: 13px var(--mono); color: var(--plain); white-space: nowrap; overflow: hidden; }
    .ch11-label { width: 100%; padding: 5px 7px 3px; border-radius: 4px; background: #dfe6f3; color: #0a0e16; display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .ch11-label i { width: 100%; height: 11px; background: repeating-linear-gradient(90deg, #0a0e16 0 2px, transparent 2px 3px, #0a0e16 3px 4px, transparent 4px 7px, #0a0e16 7px 10px, transparent 10px 12px); }
    .ch11-label b { font: 700 14px var(--mono); letter-spacing: 2px; }
    .ch11-mrow { height: 18px; display: flex; align-items: center; gap: 5px; font-size: 14px; line-height: 1; visibility: hidden; }
    .ch11-mrow b { font: 700 14px var(--mono); letter-spacing: 2px; color: var(--danger); }
    .ch11-drive.open .ch11-mrow, .ch11-drive.miss .ch11-mrow { visibility: visible; }
    .ch11-drive.miss .ch11-mrow b { color: var(--mute); text-decoration: line-through; }
    .ch11-tool { flex-direction: row; align-items: center; gap: 22px; padding: 16px 26px 16px 20px; }
    .ch11-tool > span { font-size: 64px; line-height: 1; }
    .ch11-calc { display: grid; grid-template-columns: 22px 34px repeat(8, 44px); gap: 6px; align-items: center; }
    .ch11-calc > span { font-size: 24px; line-height: 1; text-align: center; }
    .ch11-calc > em { font: normal 900 20px/1 var(--mono); color: var(--dim); text-align: center; }
    .ch11-calc > hr { grid-column: 1 / -1; width: 100%; margin: 0; border: 0; border-top: 2px solid var(--line); }
    .ch11-dg { width: 44px; height: 44px; border-radius: 9px; display: grid; place-items: center; font-style: normal; font-weight: 700; font-size: 22px; line-height: 1; color: var(--c);
      background: color-mix(in srgb, var(--c) 13%, transparent); border: 1px solid color-mix(in srgb, var(--c) 35%, transparent); transition: background .15s, color .15s, opacity .2s; }
    .ch11-dg.hot { background: var(--c); color: #0a0e16; }
    .ch11-calc .off { opacity: .16; }

    /* 5 · stash */
    .ch11-s5 { align-items: flex-start; gap: 18px; }
    .ch11-raw { display: grid; grid-template-columns: 38px 322px; gap: 4px 8px; }
    .ch11-rule { display: grid; place-items: center; border: 2px solid var(--c); border-right: 0; border-radius: 8px 0 0 8px; font: 700 14px var(--mono); color: var(--c); transition: opacity .3s; }
    .ch11-rule.off { opacity: 0; }
    .ch11-hid { display: grid; grid-template-columns: repeat(8, 40px); gap: 0; padding: 0 1px; height: 80px; }
    .ch11-tile { width: 40px; height: 40px; position: relative; line-height: 0; opacity: 0; transform: scale(.3); pointer-events: none; transition: opacity .3s, transform .3s; }
    .ch11-hid.on .ch11-tile { opacity: 1; transform: none; pointer-events: auto; }
    .ch11-tile .px { border: 0; border-radius: 0; display: block; }
    .ch11-tile::after { content: ""; position: absolute; inset: 0; border: 1px solid rgba(255, 255, 255, .13); pointer-events: none; }
    .ch11-tile:hover::after { border-color: #fff; }
    .ch11-tile.sel::after, .ch11-pkt.sel { border: 2px solid #fff; }
    .ch11-tile.hit::after, .ch11-pkt.hit { border: 2px solid var(--danger); box-shadow: 0 0 14px var(--danger); }
    .ch11-tile.hit { z-index: 1; }
    .ch11-mid { width: 336px; gap: 14px; }
    .ch11-scan { display: flex; align-items: center; gap: 16px; }
    .ch11-verdict { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 62px; line-height: 1; }
    .ch11-verdict small { font: 700 15px var(--mono); color: var(--dim); }
    .ch11-verdict small.k-tweak { color: var(--c); }
    .ch11-mid .meter { min-width: 0; }
    .ch11-tray { display: flex; align-items: center; gap: 10px; font-size: 26px; line-height: 1; }
    .ch11-mk { display: flex; align-items: center; gap: 4px; padding: 6px 10px; border-radius: 12px; border: 1.5px solid color-mix(in srgb, var(--danger) 60%, var(--line)); background: color-mix(in srgb, var(--danger) 12%, var(--panel)); }
    .ch11-pip { width: 42px; height: 42px; border-radius: 8px; border: 1.5px dashed var(--line); display: grid; place-items: center; font-size: 18px; line-height: 0; overflow: hidden; }
    .ch11-pip > span { opacity: .3; line-height: 1; }
    .ch11-pip.full { border: 1.5px solid var(--danger); box-shadow: 0 0 10px color-mix(in srgb, var(--danger) 50%, transparent); }
    .ch11-pip .px { border: 0; border-radius: 0; }
    .ch11-os { display: flex; align-items: center; gap: 8px; }
    .ch11-net { width: 226px; gap: 8px; }
    .ch11-pkt { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 10px; border: 2px solid var(--line); background: #0a0f1a; font-size: 20px; line-height: 0; transition: transform .15s, border-color .15s; }
    .ch11-pkt > span { line-height: 1; }
    .ch11-pkt:hover { transform: translateX(-3px); border-color: var(--text); }
    .ch11-pkt .px { border-radius: 4px; }
  `);

  // ── the toy volume format (the same one chapter 06 builds up) ──
  const kdf = (pw, salt, rounds = 120) => C.pbkdf2(C.utf8(pw), salt, rounds, 32);
  const wrap = (dek, kek, n = 0) => C.xts.encrypt(dek, kek.subarray(0, 16), kek.subarray(16), n);
  const unwrap = (box, kek, n = 0) => C.xts.decrypt(box, kek.subarray(0, 16), kek.subarray(16), n);
  const digest = (dek) => C.sha256(dek).subarray(0, 8);
  const seal = (plain, dek) => C.xts.encryptDisk(plain, dek.subarray(0, 16), dek.subarray(16));
  const unseal = (cipher, dek) => C.xts.decryptDisk(cipher, dek.subarray(0, 16), dek.subarray(16));
  const hx = (b, n = 5) => C.hex(b.subarray(0, n), ' ') + '…';
  const hide = (el, on) => el.classList.toggle('ch11-void', on);
  const pop = (el) => K.kick(el, 'ch11-pop');
  const line = (icon, ...kids) => h('div', { class: 'ch11-brow' }, h('span', { class: 'ch11-ico' }, icon), kids);
  const ZERO = new Uint8Array(32);
  /** the maker's own key: one made-up value, the same for every unit that leaves the factory */
  const MK = C.sha256(C.utf8('cryptlab toy maker key'));

  /** the disk as a picture (64 sectors). put() swaps the bytes at once, morph() sweeps to new bytes sector by sector
      (with `head`, a read head runs over that other picture — the platter being read — at the same time). */
  function picture(ctx, bytes, kind, o) {
    let cur = bytes, ck = kind, run = 0;
    const px = K.pixels(K.img.fromDisk(cur), Object.assign({ kind, scale: 2, grid: 16 }, o));
    px.put = (b, k) => { run++; cur = b; ck = k; px.update(K.img.fromDisk(b), k); };
    px.morph = async (to, k, step = 16, head) => {
      const id = ++run, tmp = cur.slice(), from = ck;
      cur = to; ck = k;
      for (let s = 0; s < K.geo.SECTORS; s++) {
        tmp.set(to.subarray(s * 256, s * 256 + 256), s * 256);
        if (s % 2) {
          px.update(K.img.fromDisk(tmp), (i) => ((i >> 11) * 8 + ((i & 127) >> 4) <= s ? k : from));
          if (head) { head.clearBoxes(); head.box(((s - 1) & 7) * 16, (s >> 3) * 16, 32, 16, 'cipher'); }
          await ctx.sleep(step);
          if (id !== run) return false;
        }
      }
      if (head) head.clearBoxes();
      return true;
    };
    return px;
  }
  const BLANK = new Uint8Array(K.geo.DISK);
  /** 💽 lying on top of 🖥. The platter only ever changes by being written (setup encrypts it); unlocking never repaints it:
      open() slides it into the corner, still ciphertext, and fills the 🖥 — what the OS reads through the key — under a read head. */
  function screen(ctx, bytes, o = {}) {
    const scale = o.scale || 2, side = 128 * scale + 2 + 'px', g = o.grid == null ? {} : { grid: o.grid };
    const view = picture(ctx, BLANK, 'cipher', Object.assign({ scale }, g));
    const disk = picture(ctx, bytes, o.kind || 'cipher', Object.assign({ scale }, g));
    const el = h('div', { class: 'ch11-stk', t: o.t, style: { width: side, height: side } }, view, disk, h('i', '🖥'));
    let op = 0;
    el.disk = disk;
    el.lock = (b, k = 'cipher') => { op++; el.classList.remove('open'); disk.clearBoxes(); disk.put(b, k); view.put(BLANK, 'cipher'); };
    el.open = async (plain, k = 'plain', step) => {
      const id = ++op;
      el.classList.add('open');
      view.put(BLANK, 'cipher');
      await ctx.sleep(330);
      return id === op && view.morph(plain, k, step, disk);
    };
    return el;
  }

  // ── 1. a second key slot, disguised as padding ──
  function sceneEscrow(ctx) {
    const WHO = [['👩', 'dragon1', 'penguin'], ['🧑', 'tiger77', 'heart'], ['👴', 'falcon9', 'face'], ['👧', 'wizard5', 'doc']];
    /** a unit off the production line: own password, own salt, own random DEK — and 32 "reserved" header bytes */
    const unit = (i) => {
      const [face, pw, art] = WHO[i % WHO.length], dek = C.rand(32), salt = C.rand(8), kek = kdf(pw, salt);
      return { face, pw, salt, dek, kek, box: wrap(dek, kek, 0), sum: digest(dek), cipher: seal(K.img.toDisk(K.art(art)), dek),
        pad: new Uint8Array(32),         // honest: reserved means empty — zeros (ch13's 🗺 expects it dark)
        esc: wrap(dek, MK, 7) };         // backdoor: the DEK once more, wrapped under the maker's key — noise where nothing should be
    };
    let n = 0, u = unit(0), bd = false, busy = false, seen = false, opened = false, missed = false;   // the mission: the maker opens a backdoored unit AND fails on an honest one
    const rsv = () => (bd ? u.esc : u.pad);

    const y = 44, xs = [64, 238, 412, 586, 760, 934];
    const f = K.flow({
      w: 1000, h: 212, t: 'pipe',
      nodes: [
        { id: 'pw', x: xs[0], y, icon: '🔤', label: '비밀번호', kind: 'plain' },
        { id: 'kdf', x: xs[1], y, icon: '⚙️', label: 'KDF', kind: 'meta' },
        { id: 'salt', x: xs[1], y: y + 90, icon: '🧂', kind: 'tweak', w: 60, h: 38 },
        { id: 'kek', x: xs[2], y, icon: '🗝', label: 'KEK', kind: 'key' },
        { id: 'slot', x: xs[3], y, icon: '📦', label: '슬롯', kind: 'cipher' },
        { id: 'dek', x: xs[4], y, icon: '🔑', label: 'DEK', kind: 'key' },
        { id: 'disk', x: xs[5], y, icon: '💽', label: '디스크', kind: 'cipher' },
        { id: 'mk', x: xs[2], y: y + 116, icon: '🏭', label: '제작자 키', kind: 'danger', sub: hx(MK, 4) },
        { id: 'rsv', x: xs[3], y: y + 116, icon: '▫️', label: '예비', kind: 'meta' },
      ],
      edges: [
        { from: 'pw', to: 'kdf', kind: 'plain' }, { from: 'salt', to: 'kdf', kind: 'tweak' }, { from: 'kdf', to: 'kek', kind: 'key' },
        { from: 'kek', to: 'slot', kind: 'key' }, { from: 'slot', to: 'dek', kind: 'key' }, { from: 'dek', to: 'disk', kind: 'key' },
        { from: 'mk', to: 'rsv', kind: 'danger', dash: true }, { from: 'rsv', to: 'dek', kind: 'danger', dash: true, hidden: true },
      ],
    });
    const NODES = ['pw', 'kdf', 'salt', 'kek', 'slot', 'dek', 'disk', 'mk', 'rsv'];
    const EDGES = ['pw>kdf', 'salt>kdf', 'kdf>kek', 'kek>slot', 'slot>dek', 'dek>disk', 'mk>rsv', 'rsv>dek'];
    const go = (id, o) => ctx.live(f.pulse(id, Object.assign({ ms: 380 }, o)));
    const dim = (nodes, edges) => { nodes.forEach((id) => f.set(id, { off: true })); edges.forEach((id) => f.setEdge(id, { off: true })); };

    const view = screen(ctx, u.cipher, { t: 'view' }), viewCard = K.card(null, view);
    const saltHex = K.bytes(u.salt, { kind: 'tweak', cols: 8 }), slotHex = K.bytes(u.box, { kind: 'cipher' }), rsvHex = K.bytes(rsv(), { kind: 'meta', t: 'rsv', dim: () => !bd });
    const dekHex = K.bytes(ZERO, { kind: 'key', t: 'dek' }), sumHex = K.bytes(ZERO.subarray(0, 8), { kind: 'meta', size: 's', cols: 8 });
    const digHex = K.bytes(u.sum, { kind: 'meta', size: 's', cols: 8 }), mark = h('span', { class: 'ch11-mark' });
    const rsvIco = h('span', { class: 'ch11-ico' }, '▫️'), rsvRow = h('div', { class: 'ch11-brow ch11-pad' }, rsvIco, rsvHex);
    const head = K.card({ t: '📇 헤더' }, line('🧂', saltHex), line('📦', slotHex), rsvRow, h('div', { class: 'ch11-down' }, '▼'),
      line('🔑', dekHex), line('#', sumHex, mark, digHex, h('span', '📇')));
    const uFace = h('span'), uPw = h('small', { class: 'mono' });
    const userBtn = h('button', { class: 'ch11-actor k-plain', t: 'user', onclick: () => asUser() }, uFace, h('b', '🔤'), uPw);
    const makerBtn = h('button', { class: 'ch11-actor k-danger', t: 'maker', onclick: () => asMaker() }, h('span', '🏭'), h('b', '🗝'), h('small', { class: 'mono' }, hx(MK, 4)));

    const paint = () => {
      userBtn.disabled = makerBtn.disabled = bUnit.disabled = busy;
      modeSeg.lock(busy);
      makerBtn.classList.toggle('pulse', !busy && (bd ? !opened : !missed));            // the maker still has to try this kind of unit
      segBd.classList.toggle('pulse', !busy && !bd && missed && !opened);              // seen the honest miss → now the other design
      segHonest.classList.toggle('pulse', !busy && bd && opened && !missed);
      bUnit.classList.toggle('pulse', !busy && opened && missed);
      rsvIco.textContent = seen ? '🕳' : '▫️';
      rsvRow.classList.toggle('ch11-pad', !seen);
    };
    /** everything locked again; the header shows what is on the platter right now */
    function reset() {
      seen = false;
      NODES.forEach((id) => f.set(id, { hot: false, off: false }));
      EDGES.forEach((id) => f.setEdge(id, { off: false }));
      f.set('pw', { sub: u.pw }).set('salt', { sub: hx(u.salt, 4) }).set('kek', { sub: '' }).set('slot', { kind: 'cipher', sub: hx(u.box) }).set('dek', { sub: '' });
      f.set('rsv', bd ? { icon: '🕳', label: '숨은 슬롯', kind: 'danger', sub: hx(rsv()) } : { icon: '▫️', label: '예비', kind: 'meta', sub: hx(rsv()) });
      f.setEdge('rsv>dek', { hidden: !bd });
      view.lock(u.cipher);
      saltHex.update(u.salt);
      slotHex.update(u.box);
      rsvHex.update(rsv(), { kind: 'meta' });        // honest: dark zeros · backdoor: slate noise — nobody reads header bytes, an inspector would
      digHex.update(u.sum);
      [dekHex, sumHex].forEach((x) => hide(x, true));
      mark.textContent = '';
      uFace.textContent = u.face;
      uPw.textContent = u.pw;
      [userBtn, makerBtn].forEach((b) => b.classList.remove('on'));
    }
    /** whatever came out of a box: hash it, compare with the header digest, and only a match goes on to the disk */
    async function finish(cand, via) {
      const ok = C.eq(digest(cand), u.sum);
      dekHex.update(cand, { kind: ok ? 'key' : 'meta' });
      hide(dekHex, false);
      pop(dekHex);
      await ctx.sleep(320);
      sumHex.update(digest(cand));
      hide(sumHex, false);
      mark.textContent = ok ? '=' : '≠';
      mark.className = 'ch11-mark ' + (ok && via === 'slot' ? 'k-safe' : 'k-danger');   // a match is green only for the owner's own slot
      if (!ok) {
        f.set(via, { hot: true });
        dim(['dek', 'disk'], ['slot>dek', 'dek>disk']);
        K.kick(head);
        K.kick(viewCard);
        return false;
      }
      f.set(via, { hot: true, kind: via === 'slot' ? 'safe' : 'danger' });
      await go(via + '>dek', { n: 2 });
      f.set('dek', { hot: true, sub: hx(cand) });
      await go('dek>disk', { n: 3 });
      f.set('disk', { hot: true });
      await view.open(unseal(u.cipher, cand), 'plain');
      K.burst(viewCard, { kind: via === 'slot' ? 'plain' : 'danger', n: 20, spread: 110 });
      return true;
    }
    async function asUser() {
      if (busy) return;
      busy = true;
      reset();
      userBtn.classList.add('on');
      paint();
      dim(['mk', 'rsv'], ['mk>rsv', 'rsv>dek']);
      f.set('pw', { hot: true });
      await Promise.all([go('pw>kdf'), go('salt>kdf')]);
      f.set('kdf', { hot: true });
      await go('kdf>kek', { n: 2 });
      f.set('kek', { hot: true, sub: hx(u.kek) });
      ctx.fly(userBtn, slotHex, { kind: 'key', text: '🗝', w: 130, h: 36, ms: 380 });
      await go('kek>slot', { n: 2 });
      pop(slotHex);
      await finish(unwrap(u.box, u.kek, 0), 'slot');
      busy = false;
      paint();
    }
    async function asMaker() {
      if (busy) return;
      busy = true;
      reset();
      makerBtn.classList.add('on');
      paint();
      dim(['pw', 'kdf', 'salt', 'kek', 'slot'], ['pw>kdf', 'salt>kdf', 'kdf>kek', 'kek>slot', 'slot>dek']);   // the password is never asked for
      f.set('mk', { hot: true });
      ctx.fly(makerBtn, rsvHex, { kind: 'danger', text: '🗝', w: 130, h: 36, ms: 420 });
      await go('mk>rsv', { n: 2 });
      pop(rsvHex);
      const cand = unwrap(rsv(), MK, 7);
      if (C.eq(digest(cand), u.sum)) {                 // it was a key slot all along
        seen = true;
        rsvHex.update(rsv(), { kind: 'danger' });
        paint();
      }
      const ok = await finish(cand, 'rsv');
      if (ok) opened = true;
      else if (!bd) missed = true;
      busy = false;
      paint();
      if (opened && missed) ctx.done();
    }

    const modeSeg = K.seg([{ value: 'honest', label: '정직' }, { value: 'bd', icon: '🕳', label: '백도어', kind: 'danger' }], 'honest', (v) => {
      if (busy) return modeSeg.set(bd ? 'bd' : 'honest', true);
      bd = v === 'bd';
      reset();
      f.set('rsv', { hot: true });
      ctx.after(600, () => { if (!busy) f.set('rsv', { hot: false }); });
      pop(rsvRow);
      paint();
    }, { t: 'mode' });
    const bUnit = K.button('다른 제품', () => {
      if (busy) return;
      u = unit(++n);                                   // a different unit, a different owner — the maker's key stays the same
      reset();
      pop(head);
      pop(viewCard);
      paint();
    }, { icon: '💽', t: 'unit' });

    const [segHonest, segBd] = modeSeg.querySelectorAll('button');
    ctx.stage.append(K.col({ class: 'ch11-root center' }, f,
      K.row({ style: { gap: '18px' } }, h('div', { class: 'ch11-actors' }, userBtn, makerBtn), head, h('div', { class: 'arrow' }, '➜'), viewCard)));
    modeSeg.classList.add('ch11-seg');
    ctx.dock.append(modeSeg, bUnit);
    reset();
    paint();
  }

  // ── 2. the recovery key leaves the machine ──
  function sceneCloud(ctx) {
    const PWD = 'dragon1', plain = K.img.toDisk(K.art('penguin'));
    const roll = () => Array.from(C.rand(16), (b) => b % 10).join('');
    const fmt = (d) => d.replace(/(.{4})/g, '$1 ').trim();
    let v = null, phase = 'setup', upload = true, inCloud = false, busy = false, opened = false, blocked = false;

    const f = K.flow({
      w: 1000, h: 352, t: 'pc',
      nodes: [
        { id: 'rk', x: 160, y: 121, icon: '🧾', label: '복구키', kind: 'key' },
        { id: 'pw', x: 160, y: 231, icon: '🔤', label: '비밀번호', kind: 'plain' },
        { id: 's1', x: 470, y: 121, icon: '📦', label: '슬롯', kind: 'cipher' },
        { id: 's0', x: 470, y: 231, icon: '📦', label: '슬롯', kind: 'cipher' },
        { id: 'dek', x: 650, y: 176, icon: '🔑', label: 'DEK', kind: 'key' },
        { id: 'disk', x: 862, y: 176, w: 258, h: 258, hidden: true },
      ],
      edges: [
        { from: 'rk', to: 's1', kind: 'key' }, { from: 'pw', to: 's0', kind: 'plain' },
        { from: 's1', to: 'dek', kind: 'key' }, { from: 's0', to: 'dek', kind: 'key' }, { from: 'dek', to: 'disk', kind: 'key' },
      ],
    });
    const EDGES = ['rk>s1', 'pw>s0', 's1>dek', 's0>dek', 'dek>disk'];
    const go = (id, o) => ctx.live(f.pulse(id, Object.assign({ ms: 380 }, o)));
    const view = screen(ctx, plain, { kind: 'plain', t: 'view' });

    const mineKey = h('small', { class: 'mono' });
    const mine = h('div', { class: 'ch11-cell mine', style: { left: '55px' }, t: 'vault' }, h('span', '💻'), h('span', '🧾'), mineKey);
    const others = [['👩', 285], ['🧑', 515]].map(([face, left]) =>
      h('div', { class: 'ch11-cell other', style: { left: left + 'px' } }, h('span', face), h('span', '🧾'), h('small', { class: 'mono' }, fmt(roll()))));
    const reqs = [['maker', '🏭'], ['law', '⚖️'], ['thief', '🦹']].map(([id, icon]) => {
      const r = { id };
      r.el = h('button', { class: 'ch11-req k-danger', t: 'req-' + id, onclick: () => fetchKey(r) }, icon);
      return r;
    });
    const wire = h('div', { class: 'ch11-wire' });
    const title = h('div', { class: 'ch11-stitle' });
    const bStart = K.button('시작', () => (phase === 'setup' ? setup() : factory()), { kind: 'primary', icon: '▶', t: 'start' });
    const opt = h('button', { class: 'ch11-opt', t: 'opt', onclick: () => { if (busy || phase !== 'setup') return; upload = !upload; paint(); } }, h('i'), '☁️ 백업');

    const paint = () => {
      const set = phase === 'setup';
      title.replaceChildren(set ? '🔐' : '🔒', set ? h('span', '설정') : '');
      bStart.replaceChildren(h('span', { class: 'ico' }, set ? '▶' : '↺'), h('span', set ? '시작' : '초기화'));
      bStart.disabled = busy;
      const hint = set && upload && opened && !blocked;                      // seen the cloud open it: now find the ticked box
      bStart.classList.toggle('pulse', !busy && !hint && (set || (opened && !blocked && inCloud)));
      opt.classList.toggle('on', upload);
      opt.classList.toggle('pulse', !busy && hint);
      opt.disabled = busy || !set;
      wire.classList.toggle('on', set ? upload : inCloud);          // the path exists only if the key was (or will be) sent
      mine.classList.toggle('full', inCloud);
      mine.classList.toggle('safe', !set && !inCloud && reqs.some((r) => r.el.classList.contains('miss')));   // asked, and there was nothing to hand over
      mineKey.textContent = inCloud ? fmt(v.rk) : '';
      f.on('pw', busy || set ? null : ownerOpen);                          // clickable (dashed hover) only when it can act
      reqs.forEach((r) => { r.el.disabled = busy || set; r.el.classList.toggle('pulse', !busy && !set && (inCloud ? !opened : !blocked)); });
    };
    /** locked machine: the slots are on disk, nothing secret is on screen or in RAM */
    function lock() {
      ['rk', 'pw', 's1', 's0'].forEach((id) => f.set(id, { hot: false, off: false }));
      EDGES.forEach((id) => f.setEdge(id, { off: false }));
      f.set('rk', { kind: 'key', sub: '' }).set('pw', { sub: '' }).set('s1', { kind: 'cipher', sub: hx(v.box1, 4) }).set('s0', { kind: 'cipher', sub: hx(v.box0, 4) });
      f.set('dek', { hot: false, off: true, sub: '' });
      view.lock(v.cipher);
    }
    /** out of the box: nothing encrypted yet, the option already ticked */
    function factory() {
      if (busy) return;
      phase = 'setup';
      upload = true;
      inCloud = false;
      v = null;
      reqs.forEach((r) => r.el.classList.remove('got', 'miss'));
      ['rk', 'pw'].forEach((id) => f.set(id, { hot: false, off: false, sub: '' }));
      f.set('rk', { kind: 'key' });
      ['s1', 's0', 'dek'].forEach((id) => f.set(id, { hot: false, off: true, kind: id === 'dek' ? 'key' : 'cipher', sub: '' }));
      EDGES.forEach((id) => f.setEdge(id, { off: true }));
      view.lock(plain, 'plain');                                            // not encrypted yet: the platter still holds the files as they are
      paint();
    }
    async function setup() {
      if (busy) return;
      busy = true;
      paint();
      const dek = C.rand(32), salt = C.rand(8), rk = roll();
      v = { dek, salt, rk, box0: wrap(dek, kdf(PWD, salt), 0), box1: wrap(dek, kdf(rk, salt), 1), sum: digest(dek), cipher: seal(plain, dek) };
      f.set('dek', { off: false, hot: true, sub: hx(dek, 4) });             // a fresh random DEK …
      await ctx.sleep(350);
      f.set('pw', { hot: true, sub: PWD }).setEdge('pw>s0', { off: false });
      await go('pw>s0');
      f.set('s0', { off: false, sub: hx(v.box0, 4) });                      // … wrapped under the password …
      for (let k = 0; k < 7; k++) { f.set('rk', { sub: fmt(roll()) }); await ctx.sleep(45); }
      f.set('rk', { hot: true, sub: fmt(rk) }).setEdge('rk>s1', { off: false });
      await go('rk>s1');
      f.set('s1', { off: false, sub: hx(v.box1, 4) });                      // … and once more under a random recovery key
      if (upload) {                                                         // the "convenient" default: a copy goes to the maker
        wire.classList.add('live');
        await ctx.fly(f.node('rk'), mine, { kind: 'key', text: '🧾', w: 56, h: 42, ms: 850 });
        wire.classList.remove('live');
        inCloud = true;
        paint();
        pop(mine);
        K.burst(mine, { kind: 'danger', n: 14 });
        await ctx.sleep(300);
      }
      ['s1>dek', 's0>dek', 'dek>disk'].forEach((id) => f.setEdge(id, { off: false }));
      await go('dek>disk', { n: 3 });
      await view.disk.morph(v.cipher, 'cipher');                           // setup writes the platter over in ciphertext — from now on for good
      phase = 'locked';
      lock();
      busy = false;
      paint();
    }
    /** a slot opens for whoever brings its key; the other slot is not involved */
    async function unlock(src, slot, secret, n, kind) {
      const other = src === 'rk' ? ['pw', 's0', 'pw>s0', 's0>dek'] : ['rk', 's1', 'rk>s1', 's1>dek'];
      f.set(other[0], { off: true }).set(other[1], { off: true }).setEdge(other[2], { off: true }).setEdge(other[3], { off: true });
      f.set(src, { hot: true, kind: kind || (src === 'rk' ? 'key' : 'plain'), sub: src === 'rk' ? fmt(secret) : secret });
      await go(src + '>' + slot, { n: 2, kind });
      const dek = unwrap(v['box' + n], kdf(secret, v.salt), n);
      if (!C.eq(digest(dek), v.sum)) return false;
      f.set(slot, { hot: true, kind: kind || 'safe' });                   // opened by whoever got the key from the cloud: red
      await go(slot + '>dek', { n: 2, kind });
      f.set('dek', { off: false, hot: true, sub: hx(dek, 4) });
      await go('dek>disk', { n: 3, kind });
      await view.open(unseal(v.cipher, dek), 'plain');
      K.burst(view, { kind: kind || 'plain', n: 20, spread: 110 });
      return true;
    }
    async function fetchKey(r) {
      if (busy || phase !== 'locked') return;
      busy = true;
      lock();
      paint();
      if (!inCloud) {                                                       // nothing was ever sent: nothing to hand over
        await ctx.fly(r.el, mine, { kind: 'danger', text: '❓', w: 44, h: 44, ms: 480 });
        K.kick(mine);
        K.kick(r.el);
        r.el.classList.add('miss');
        blocked = true;
      } else {
        await ctx.fly(mine, r.el, { kind: 'key', text: '🧾', w: 56, h: 42, ms: 550 });
        r.el.classList.add('got');
        await ctx.sleep(200);
        await ctx.fly(r.el, f.node('rk'), { kind: 'danger', text: '🧾', w: 56, h: 42, ms: 750 });
        if (await unlock('rk', 's1', v.rk, 1, 'danger')) opened = true;
      }
      busy = false;
      paint();
      if (opened && blocked) ctx.done();
    }
    const ownerOpen = async () => {                                         // the owner's own way in keeps working either way
      if (busy || phase !== 'locked') return;
      busy = true;
      lock();
      paint();
      await unlock('pw', 's0', PWD, 0);
      busy = false;
      paint();
    };

    ctx.stage.append(h('div', { class: 'ch11-s2' },
      h('div', { class: 'ch11-badge', style: { top: '2px' } }, '🏭 ☁️'),
      h('div', { class: 'ch11-sky' }, mine, others, h('div', { class: 'ch11-reqs' }, reqs.map((r) => r.el))),
      h('div', { class: 'ch11-badge', style: { top: '188px' } }, '💻'),
      h('div', { class: 'ch11-pc' }, h('div', { class: 'ch11-screen' }), f, view, title, bStart, opt),
      wire));
    factory();
  }

  // ── 3. a lock that only compares ──
  function sceneFake(ctx) {
    const PWD = 'dragon1', BAD = '1234', plain = K.img.toDisk(K.art('penguin'));
    const pwHash = (pw, salt) => C.sha256(C.concat(salt, C.utf8(pw))).subarray(0, 8);
    let who = null, busy = false;

    function lane(id, tag, kind, nodes, edges) {
      const dek = C.rand(32), salt = C.rand(8);
      const L = { id, dek, salt, cipher: seal(plain, dek), gate: id === 'real' ? 'gateR' : 'gateF', patched: false, cracked: false, tried: false };
      L.flow = K.flow({ w: 1000, h: 250, nodes: nodes.map((d) => Object.assign({ y: 96, w: 92 }, d)).concat([{ id: 'disk', x: 886, y: 96, w: 194, h: 194, hidden: true }]), edges });
      L.view = screen(ctx, L.cipher, { scale: 1.5, t: 'view-' + id });
      L.el = h('div', { class: 'ch11-lane' }, L.flow, L.view, K.tag(tag, kind));
      L.go = (e, o) => ctx.live(L.flow.pulse(e, Object.assign({ ms: 300 }, o)));
      L.flow.on(L.gate, () => patch(L));
      return L;
    }
    // real: the password is an ingredient — it is ground into the KEK, the KEK opens the slot, and only then is there a key at all
    const R = lane('real', '진짜', 'safe', [
      { id: 'pw', x: 66, icon: '🔤', label: '비밀번호', kind: 'plain' }, { id: 'kdf', x: 190, icon: '⚙️', label: 'KDF', kind: 'meta' },
      { id: 'kek', x: 314, icon: '🗝', label: 'KEK', kind: 'key' }, { id: 'slot', x: 438, icon: '📦', label: '슬롯', kind: 'cipher' },
      { id: 'dek', x: 562, icon: '🔑', label: 'DEK', kind: 'key' }, { id: 'gateR', x: 686, icon: '🚪', label: '= ?', kind: 'meta' },
      { id: 'ref', x: 686, y: 196, w: 70, h: 38, icon: '🔑#', kind: 'meta' },
    ], [
      { from: 'pw', to: 'kdf', kind: 'plain' }, { from: 'kdf', to: 'kek', kind: 'key' }, { from: 'kek', to: 'slot', kind: 'key' }, { from: 'slot', to: 'dek', kind: 'key' },
      { from: 'dek', to: 'gateR', kind: 'key' }, { from: 'ref', to: 'gateR', kind: 'meta' }, { from: 'gateR', to: 'disk', kind: 'key' },
    ]);
    R.box = wrap(R.dek, kdf(PWD, R.salt));
    R.ref = digest(R.dek);
    // fake: the password only meets a comparison; the key lies behind the door, complete, whatever is typed
    const F = lane('fake', '가짜', 'danger', [
      { id: 'pw', x: 66, icon: '🔤', label: '비밀번호', kind: 'plain' }, { id: 'kdf', x: 190, icon: '⚙️', kind: 'meta', off: true }, { id: 'kek', x: 314, icon: '🗝', kind: 'meta', off: true },
      { id: 'gateF', x: 438, icon: '🚪', label: '= ?', kind: 'meta' }, { id: 'ref', x: 438, y: 196, w: 70, h: 38, icon: '🔤#', kind: 'meta' },
      { id: 'dek', x: 562, icon: '🔑', label: 'DEK', kind: 'key' },
    ], [
      { from: 'pw', to: 'gateF', kind: 'plain' }, { from: 'ref', to: 'gateF', kind: 'meta' }, { from: 'gateF', to: 'dek', kind: 'meta', dash: true }, { from: 'dek', to: 'disk', kind: 'key' },
    ]);
    F.ref = pwHash(PWD, F.salt);

    const typed = () => (who === 'owner' ? PWD : BAD);
    const paintGate = (L) => L.flow.set(L.gate, L.patched ? { icon: '🔧', label: '건너뛰기', kind: 'danger', hot: false } : { icon: '🚪', label: '= ?', kind: 'meta', hot: false });
    function rest(L) {
      const f = L.flow;
      L.el.classList.remove('win');
      L.view.lock(L.cipher);
      paintGate(L);
      f.set('pw', { hot: false, sub: '' }).set('ref', { sub: hx(L.ref, 3) });
      if (L === R) {
        ['kdf', 'kek', 'slot'].forEach((id) => f.set(id, { hot: false }));
        f.set('kek', { sub: '' }).set('slot', { sub: hx(R.box, 3) }).set('dek', { hot: false, off: true, kind: 'key', sub: '' });   // at rest there is no key anywhere
        f.setEdge('gateR>disk', { off: false });
      } else {
        f.set('dek', { hot: false, sub: hx(F.dek, 3) });                     // at rest the key is simply there
        f.setEdge('gateF>dek', { off: false }).setEdge('dek>disk', { off: false });
      }
    }
    /** the comparison — or the hole where it used to be. → true if the flow may go on */
    function gate(L, ok) {
      const f = L.flow;
      if (L.patched) { f.set(L.gate, { hot: true }); return true; }
      f.set(L.gate, { hot: true, kind: ok ? 'safe' : 'danger', label: ok ? '=' : '≠' });
      if (!ok) K.kick(L.el);
      return ok;
    }
    async function runReal() {
      const f = R.flow, pw = typed(), kek = kdf(pw, R.salt), cand = unwrap(R.box, kek), ok = C.eq(digest(cand), R.ref), kind = ok ? 'key' : 'meta';
      rest(R);
      f.set('pw', { hot: true, sub: pw });
      await R.go('pw>kdf');
      f.set('kdf', { hot: true });
      await R.go('kdf>kek', { n: 2 });
      f.set('kek', { hot: true, sub: hx(kek, 3) });
      await R.go('kek>slot', { n: 2 });
      f.set('slot', { hot: true });
      await R.go('slot>dek', { n: 2, kind });
      f.set('dek', { off: false, hot: true, kind, sub: hx(cand, 3) });        // a wrong password makes a wrong key: these bytes are junk
      await R.go('dek>gateR', { kind });
      if (!gate(R, ok)) { f.setEdge('gateR>disk', { off: true }); return; }
      await R.go('gateR>disk', { n: 3, kind });
      await R.view.open(unseal(R.cipher, cand), ok ? 'plain' : 'meta', 10);   // … and junk decrypts the disk into junk
      if (ok) K.burst(R.view, { kind: 'plain', n: 16 });
      else { K.kick(R.view); if (who === 'thief' && R.patched) R.tried = true; }
    }
    async function runFake() {
      const f = F.flow, pw = typed(), ok = C.eq(pwHash(pw, F.salt), F.ref);
      rest(F);
      f.set('pw', { hot: true, sub: pw });
      await F.go('pw>gateF', { ms: 620 });
      if (!gate(F, ok)) { f.setEdge('gateF>dek', { off: true }).setEdge('dek>disk', { off: true }); return; }
      await F.go('gateF>dek', { kind: F.patched ? 'danger' : 'safe' });
      f.set('dek', { hot: true });
      await F.go('dek>disk', { n: 3 });
      await F.view.open(unseal(F.cipher, F.dek), 'plain', 10);
      K.burst(F.view, { kind: who === 'thief' ? 'danger' : 'plain', n: 16 });
      if (who === 'thief' && F.patched) { F.cracked = true; F.el.classList.add('win'); }
    }
    const run = (L) => (L === R ? runReal() : runFake());
    const check = () => { if (F.cracked && R.tried) ctx.done(); };
    const hold = (v) => { busy = v; seg.lock(v); [R, F].forEach((L) => L.el.classList.toggle('busy', v)); };   // while a run plays, nothing looks clickable
    async function type(v) {
      if (busy) return seg.set(who, true);
      who = v;
      hold(true);
      await Promise.all([runReal(), runFake()]);
      hold(false);
      check();
    }
    /** debug port, patched firmware: the comparison is skipped (click again to put it back) */
    async function patch(L) {
      if (busy) return;
      hold(true);
      L.patched = !L.patched;
      if (!who) { who = 'thief'; seg.set(who, true); }
      await run(L);
      hold(false);
      check();
    }
    const seg = K.seg([{ value: 'owner', icon: '👤', label: PWD }, { value: 'thief', icon: '🦹', label: BAD, kind: 'danger' }], null, type, { t: 'who' });
    seg.classList.add('ch11-seg');
    rest(R);
    rest(F);
    ctx.stage.append(K.col({ style: { gap: '16px' } }, R.el, F.el));
    ctx.dock.append(h('span', { class: 'big' }, '🔤'), seg);
  }

  // ── 4. one master password for the whole model ──
  function sceneMaster(ctx) {
    const N = 6, FACE = ['👩', '🧑', '👴', '👧', '👨', '👵'], ART = ['penguin', 'heart', 'face', 'doc', 'key', 'skull'];
    const SECRET = [3, 1, 4, 1, 5, 9, 2, 6];                               // baked into the maker's service tool (a toy value)
    const ROUNDS = 24, digits = (n) => Array.from(C.rand(n), (b) => b % 10);
    let mode = 'serial', busy = false, tried = false;
    /** the toy "algorithm": serial digit + secret digit, column by column, mod 10 — or just the secret itself */
    const master = (sn) => (mode === 'common' ? SECRET.slice() : sn.map((d, i) => (d + SECRET[i]) % 10));

    const drives = Array.from({ length: N }, (_, i) => {
      const d = { i, sn: digits(8), dek: C.rand(32), salt: C.rand(8), pad: new Uint8Array(32), open: false };
      d.sum = digest(d.dek);
      d.cipher = seal(K.img.toDisk(K.art(ART[i])), d.dek);
      d.view = screen(ctx, d.cipher, { scale: 1, grid: 0 });
      d.pw = h('small', { class: 'mono' });
      d.code = h('b', { class: 'mono' });
      d.label = h('div', { class: 'ch11-label' }, h('i'), h('b', { class: 'mono' }, d.sn.join('')));
      d.el = h('div', { class: 'ch11-drive', t: 'drive-' + i, onclick: () => { if (!busy) one(d); } },
        h('div', { class: 'ch11-owner' }, h('span', FACE[i]), h('span', '🔤'), d.pw), d.view, d.label, h('div', { class: 'ch11-mrow' }, h('span', '🏭'), d.code));
      return d;
    });
    /** what the factory writes next to the user's slot: honest → nothing (zeros), otherwise the DEK wrapped under the master password */
    const provision = () => drives.forEach((d) => { d.slotM = mode === 'honest' ? d.pad : wrap(d.dek, kdf(master(d.sn).join(''), d.salt, ROUNDS), 1); });
    /** every owner picks a password of their own (the master slot is not touched by that) */
    const repw = () => drives.forEach((d) => { d.user = C.rng(C.rand(1)[0] + 1).pick(['dragon', 'tiger', 'falcon', 'wizard', 'summer', 'qwerty']) + digits(1 + d.i % 2).join(''); d.pw.textContent = d.user; });
    const lockAll = () => drives.forEach((d) => { d.open = false; d.view.lock(d.cipher); d.el.classList.remove('open', 'sel', 'miss'); });

    const cells = (kind) => Array.from({ length: 8 }, () => h('i', { class: 'ch11-dg mono k-' + kind }));
    const snRow = cells('meta'), keyRow = cells('key'), outRow = cells('danger'), plus = h('em', '+');
    const fill = (row, arr) => row.forEach((c, i) => { c.textContent = arr ? arr[i] : ''; c.classList.remove('hot'); });
    const calc = h('div', { class: 'ch11-calc', t: 'calc' }, h('em'), h('span', '🏷'), snRow, plus, h('span', '🗝'), keyRow, h('hr'), h('em', '='), h('span', '🔤'), outRow);
    fill(keyRow, SECRET);

    const paint = () => {
      bAll.disabled = busy || !tried || drives.every((d) => d.open);
      bPw.disabled = busy;
      shelf.classList.toggle('busy', busy);
      snRow.forEach((c) => c.classList.toggle('off', mode === 'common'));
      plus.classList.toggle('off', mode === 'common');
    };
    /** label → tool → master password → drive */
    async function crack(d, quick) {
      const ms = quick ? 0.45 : 1;
      drives.forEach((x) => x.el.classList.toggle('sel', x === d));
      fill(outRow, null);
      if (mode !== 'common') {
        fill(snRow, null);
        await ctx.fly(d.label, calc, { kind: 'meta', text: '🏷', w: 110, h: 40, ms: 420 * ms });
        fill(snRow, d.sn);
      }
      const code = master(d.sn);
      for (let i = 0; i < 8; i++) {                                         // computed where you can watch it
        [snRow, keyRow, outRow].forEach((r) => r.forEach((c, j) => c.classList.toggle('hot', j === i && (r !== snRow || mode !== 'common'))));
        outRow[i].textContent = code[i];
        await ctx.sleep(75 * ms);
      }
      fill(outRow, code);
      [snRow, keyRow].forEach((r) => r.forEach((c) => c.classList.remove('hot')));
      await ctx.fly(calc, d.el, { kind: 'danger', text: '🔤 ' + code.join(''), w: 130, h: 38, ms: 480 * ms });
      const cand = unwrap(d.slotM, kdf(code.join(''), d.salt, ROUNDS), 1);
      if (!C.eq(digest(cand), d.sum)) {                                       // no master slot in this drive
        d.code.textContent = code.join('');
        d.el.classList.add('miss');
        return K.kick(d.el);
      }
      d.el.classList.remove('miss');
      d.open = true;
      d.code.textContent = code.join('');
      d.el.classList.add('open');
      await d.view.open(unseal(d.cipher, cand), 'plain', quick ? 3 : 7);
      K.burst(d.view, { kind: 'danger', n: 12 });
    }
    async function one(d) {
      busy = true;
      paint();
      await crack(d);
      tried = true;
      busy = false;
      paint();
      if (drives.every((x) => x.open)) ctx.done();
    }
    const seg = K.seg([{ value: 'honest', label: '정직' }, { value: 'common', icon: '🏭', label: '공통', kind: 'danger' }, { value: 'serial', icon: '🏷', label: '일련번호', kind: 'danger' }], mode, (v) => {
      if (busy) return seg.set(mode, true);
      mode = v;
      provision();
      lockAll();
      fill(snRow, null);
      fill(outRow, null);
      paint();
    }, { t: 'mode' });
    const bPw = K.button('비번 변경', () => {
      if (busy) return;
      repw();
      lockAll();
      drives.forEach((d) => pop(d.pw));
      paint();
    }, { icon: '🔤', t: 'repw' });
    const bAll = K.button('전부 열기', async () => {
      if (busy) return;
      busy = true;
      paint();
      for (const d of drives) if (!d.open) await crack(d, true);
      busy = false;
      paint();
      if (drives.every((x) => x.open)) ctx.done();
    }, { icon: '⏩', kind: 'danger', t: 'all' });

    const shelf = h('div', { class: 'ch11-shelf' }, drives.map((d) => d.el));
    provision();
    repw();
    ctx.stage.append(K.col({ class: 'ch11-s4' }, shelf, K.card({ kind: 'danger', class: 'ch11-tool' }, h('span', '🏭'), calc)));
    ctx.dock.append(seg, bPw, bAll);
    paint();
  }

  // ── 5. a copy of the key, parked where nobody looks ──
  function sceneStash(ctx) {
    const HID = 16, PK = 6, mk1 = MK.subarray(0, 16), mk2 = MK.subarray(16);
    const dek = C.rand(32), plain = K.img.toDisk(K.art('penguin')), cipher = seal(plain, dek);
    const rnd = (n) => C.rand(1)[0] % n;
    /** the DEK (plus the serial), encrypted to the maker: 256 bytes that look like nothing */
    const blob = (n) => C.xts.encrypt(C.pad(C.concat(dek, C.utf8('SN40721593')), 256), mk1, mk2, n);
    const text = (s) => { const o = new Uint8Array(256).fill(32); o.set(C.utf8(s).subarray(0, 256)); return o; };
    const log = (k) => text(Array.from({ length: 9 }, (_, j) => String(412 + k * 9 + j).padStart(4, '0') + ' POWER ON TEMP ' + (38 + rnd(9)) + 'C OK\n').join(''));
    const tele = (k) => text(('{"model":"X1","fw":"2.04","seq":' + (1000 + k) + ',"temp":' + (38 + rnd(9)) + ',"hours":' + (1200 + k * 24) + ',"spin":5400,"err":0,"smart":"PASS"} ').repeat(3));
    const hidAt = 4 + rnd(HID - 4), netAt = 1 + rnd(PK - 1);
    let busy = false, open = false, last = null, sel = null;

    const view = picture(ctx, cipher, 'cipher', { scale: 2.5, t: 'raw', onPick: (x, y) => scan(data(K.img.sectorAt(x, y))) });
    const data = (s) => ({ zone: 'data', n: s, bytes: cipher.subarray(s * 256, s * 256 + 256) });   // the platter: ciphertext, open or not
    // beyond the capacity the drive reports: a service log, empty sectors — and one sector that is neither
    const hid = Array.from({ length: HID }, (_, i) => {
      const r = { zone: 'hid', n: 64 + i, tweak: 1, bytes: i < 3 ? log(i) : i === hidAt ? blob(1) : new Uint8Array(256) };
      r.px = K.pixels(K.img.fromDisk(r.bytes, 16), { w: 16, h: 16, scale: 2.5, kind: 'gray' });
      r.el = h('button', { class: 'ch11-tile', t: 'hid-' + i, onclick: () => scan(r) }, r.px);
      return r;
    });
    // what the drive phones home: diagnostics in plain text — and one packet that is not text
    const net = Array.from({ length: PK }, (_, i) => {
      const r = { zone: 'net', n: i + 1, tweak: 2, bytes: i === netAt ? blob(2) : tele(i) };
      r.px = K.pixels(r.bytes, { w: 32, h: 8, scale: 4, kind: 'gray' });
      r.el = h('button', { class: 'ch11-pkt', t: 'pkt-' + i, onclick: () => scan(r) }, h('span', '📡'), r.px, h('span', '🏭'));
      return r;
    });
    const ruleA = h('div', { class: 'ch11-rule k-meta' }, '64'), ruleB = h('div', { class: 'ch11-rule k-danger off' }, '+' + HID);
    const hidBox = h('div', { class: 'ch11-hid' }, hid.map((r) => r.el));

    const zoom = K.pixels(new Uint8Array(256), { w: 16, h: 16, scale: 8, kind: 'gray', t: 'zoom' });
    const icon = h('span', '🔍'), where = h('small', { class: 'mono' }, '—');
    const ascii = K.bytes(new Uint8Array(24), { ascii: true, cols: 12, kind: 'meta', flash: false });
    const meter = K.meter({ label: '엔트로피', kind: 'meta', value: 0, text: '' });
    hide(ascii, true);
    const mkEl = h('div', { class: 'ch11-mk' }, '🏭', '🗝');
    const pips = { hid: h('div', { class: 'ch11-pip' }, h('span', '💽')), net: h('div', { class: 'ch11-pip' }, h('span', '📡')) };
    const dekHex = K.bytes(ZERO, { kind: 'key', size: 's', cols: 8, t: 'dek' });
    hide(dekHex, true);
    const os = picture(ctx, BLANK, 'cipher', { scale: 0.875, t: 'os' });          // 🖥 what the OS reads through that key
    const osBox = h('div', { class: 'ch11-stk open', style: { width: '114px', height: '114px' } }, os, h('i', '🖥'));

    const paint = () => {
      bOpen.disabled = busy || !last;
      bOpen.classList.toggle('pulse', !busy && !!last && !open);
      realTg.classList.toggle('pulse', !busy && open && !realTg.value);
    };
    const check = () => { if (open && hid[hidAt].found && net[netAt].found) ctx.done(); };   // both hiding places found, and the disk is open
    /** the scanner: how random are these 256 bytes — and should they be? */
    function scan(r) {
      if (busy) return;
      const H = C.entropy(r.bytes);
      const v = r.zone === 'data' ? 'cipher' : H < 1 ? 'free' : H < 6 ? 'meta' : 'danger';   // noise is expected in the data area only
      if (sel && sel.el) sel.el.classList.remove('sel');
      view.clearBoxes();
      sel = r;
      if (r.el) r.el.classList.add('sel');
      else { const b = K.img.sectorRect(r.n); view.box(b.x, b.y, 16, 16, 'text'); }
      zoom.update(K.img.fromDisk(r.bytes, 16), v === 'free' ? 'gray' : v);
      icon.textContent = { plain: '🐧', cipher: '🔐', free: '▫️', meta: '📄', danger: '🚨' }[v];
      where.textContent = r.zone === 'net' ? '📡 ' + r.n : '#' + r.n;
      where.className = r.zone === 'net' ? 'mono' : 'mono k-tweak';      // a sector number is violet
      ascii.update(r.bytes.subarray(0, 24), { kind: v === 'free' ? 'meta' : v });
      hide(ascii, false);
      meter.set(H / 8, H.toFixed(1), v === 'free' ? 'meta' : v);
      if (r.px && v !== 'free') r.px.update(r.zone === 'net' ? r.bytes : K.img.fromDisk(r.bytes, 16), v);
      if (v !== 'danger') return;
      last = r;                                                             // high entropy where there should be none
      if (!r.found) {
        r.found = true;
        r.el.classList.add('hit');
        K.burst(r.el, { kind: 'danger', n: 18 });
        pips[r.zone].replaceChildren(K.pixels(K.img.fromDisk(r.bytes, 16), { w: 16, h: 16, scale: 2.5, kind: 'danger' }));
        pips[r.zone].classList.add('full');
        pop(pips[r.zone]);
      }
      paint();
      check();
    }
    const realTg = K.toggle('📏 실제 크기', false, (on) => { hidBox.classList.toggle('on', on); ruleB.classList.toggle('off', !on); paint(); }, { t: 'real', kind: 'danger' });
    const bOpen = K.button('풀기', async () => {
      if (busy || !last) return;
      busy = true;
      paint();
      open = false;
      os.put(BLANK, 'cipher');
      view.clearBoxes();
      hide(dekHex, true);
      await ctx.fly(last.el, mkEl, { kind: 'danger', text: '🕳', w: 46, h: 46, ms: 600 });
      pop(mkEl);
      const cand = C.xts.decrypt(last.bytes, mk1, mk2, last.tweak).subarray(0, 32);   // only the maker's key turns the blob back into the DEK
      dekHex.update(cand);
      hide(dekHex, false);
      pop(dekHex);
      await ctx.sleep(450);
      await ctx.fly(dekHex, osBox, { kind: 'key', text: '🔑', w: 60, h: 40, ms: 500 });
      await os.morph(unseal(cipher, cand), 'plain', 16, view);             // read head on the 💽, which stays ciphertext
      open = true;
      K.burst(osBox, { kind: 'danger', n: 22, spread: 90 });
      busy = false;
      paint();
      check();
    }, { icon: '🏭', kind: 'danger', t: 'unwrap' });

    ctx.stage.append(K.row({ class: 'ch11-s5' },
      K.card({ t: '💽 RAW' }, h('div', { class: 'ch11-raw' }, ruleA, view, ruleB, hidBox)),
      K.col({ class: 'ch11-mid' },
        K.card({ t: '🔍' }, h('div', { class: 'ch11-scan' }, zoom, h('div', { class: 'ch11-verdict' }, icon, where)), ascii, meter),
        K.card({ kind: 'danger' }, h('div', { class: 'ch11-tray' }, pips.hid, pips.net, h('span', { class: 'arrow' }, '➜'), mkEl, h('span', { class: 'arrow' }, '➜'), h('span', '🔑')),
          h('div', { class: 'ch11-os' }, dekHex, h('span', { class: 'arrow' }, '➜'), osBox))),
      K.card({ t: '📡', class: 'ch11-net' }, net.map((r) => r.el))));
    ctx.dock.append(realTg, bOpen);
    paint();
  }

  Lab.chapter({
    id: 'bdkeys', num: 11, group: 4, icon: '🕳️', title: '백도어: 열쇠',
    scenes: [
      { id: 'escrow', title: '숨은 슬롯', mission: '비번 없이 열어라', insight: '열쇠 구멍이 하나 더 있었다', mount: sceneEscrow },
      { id: 'cloud', title: '클라우드', mission: '구름으로 열고 막아라', insight: '복구키를 가진 자가 주인', mount: sceneCloud },
      { id: 'fake', title: '가짜 자물쇠', mission: '비교문을 건너뛰어 열어라', insight: '검사만 하는 자물쇠는 가짜', mount: sceneFake },
      { id: 'master', title: '마스터 비번', mission: '라벨만 보고 열어라', insight: '모든 제품에 같은 뒷문', mount: sceneMaster },
      { id: 'stash', title: '밀반출', mission: '숨겨 둔 키를 찾아라', insight: '보이는 용량이 전부가 아니다', mount: sceneStash },
    ],
  });
})();
