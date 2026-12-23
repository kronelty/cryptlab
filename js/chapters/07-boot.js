/* 07 · 부팅·TPM — how an encrypted machine starts: the plaintext boot chain, measured boot (PCR) and the TPM vault,
   the evil-maid attack, TPM-only vs TPM+PIN vs password-only, and who does the encrypting (CPU or the drive itself). */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch07', `
    .ch07-flow .fn .fi { font-size: 32px; transform: translateY(-6px); }
    .ch07-flow .fn .fl { font-size: 13px; transform: translateY(10px); }
    .ch07-flow .fn .fs { font-size: 17px; letter-spacing: 3px; }
    .ch07-flow [data-t="n-probe"] .fi { font-size: 22px; transform: none; }
    .ch07-flow [data-t="n-k2"] .fi, .ch07-flow [data-t="n-k1"] .fi { font-size: 24px; transform: none; }
    .ch07-flow [data-t="n-k1"] .fl { font-size: 12px; transform: none; }

    /* 🖥 the screen: what the OS sees (sectors decrypted in RAM). Dark until the key is there; the 💽 next to it never changes */
    .ch07-scr { position: relative; line-height: 0; }
    .ch07-scr > span, .ch07-scr > i { position: absolute; left: -12px; top: -14px; font-size: 30px; line-height: 1; z-index: 1; font-style: normal; }
    .ch07-scr > i { left: 26px; top: -10px; font-size: 22px; opacity: 0; transition: opacity .25s; filter: drop-shadow(0 0 6px var(--key)); }
    .ch07-scr.on > i { opacity: 1; }
    .ch07-glass { display: flex; border-radius: 10px; overflow: hidden; border: 2px dashed #33415f; background: #05070c; transition: border-color .25s, box-shadow .25s; }
    .ch07-glass .px { border: 0; border-radius: 0; }
    .ch07-scr.on .ch07-glass { border: 2px solid color-mix(in srgb, var(--plain) 60%, #33415f); }
    .ch07-scr.leak .ch07-glass { border-color: var(--danger); box-shadow: 0 0 0 1px var(--danger), 0 0 24px var(--danger); }

    /* 1 · chain: boot chain on top, the screen (RAM) in the middle, the disk bar at the bottom */
    .ch07-s1 { position: relative; width: 1000px; height: 534px; }
    .ch07-s1 > .flow { position: absolute; left: 0; top: 0; }
    .ch07-s1 > .ch07-scr { position: absolute; left: 431px; top: 146px; }
    .ch07-disk { position: absolute; left: 105px; top: 364px; display: flex; align-items: stretch; height: 164px; }
    .ch07-dlabel { width: 100px; display: grid; place-items: center; font-size: 56px; }
    .ch07-bar { display: flex; border-radius: 14px; overflow: hidden; border: 2px solid #33415f; background: #05070c; }
    .ch07-bar .px { border: 0; border-radius: 0; }
    .ch07-boot { width: 226px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
      background: color-mix(in srgb, var(--c) 14%, #0c1220); border-right: 2px dashed color-mix(in srgb, var(--c) 70%, transparent); transition: background .25s; }
    .ch07-boot:hover { background: color-mix(in srgb, var(--c) 26%, #0c1220); }
    .ch07-boot > span { font-size: 46px; line-height: 1; }

    /* TPM chip: register on top, the vault (combination = expected PCR) below */
    .ch07-tpm { gap: 10px; padding: 14px 18px 16px; border-color: color-mix(in srgb, var(--meta) 55%, var(--line)); transition: opacity .3s; }
    .ch07-tpm::before, .ch07-tpm::after { content: ""; position: absolute; top: 20px; bottom: 20px; width: 7px; opacity: .5;
      background: repeating-linear-gradient(180deg, var(--meta) 0 6px, transparent 6px 15px); }
    .ch07-tpm::before { left: -8px; } .ch07-tpm::after { right: -8px; }
    .ch07-tpm.off { opacity: .14; }
    .ch07-chip { display: flex; align-items: center; gap: 8px; font-size: 24px; line-height: 1; }
    .ch07-chip b { font: 800 13px var(--font); letter-spacing: .12em; color: var(--dim); }
    .ch07-reg, .ch07-vault { display: flex; align-items: center; gap: 12px; }
    .ch07-reg { padding: 0 10px 0 2px; }
    .ch07-rl { width: 44px; text-align: center; font: 800 13px var(--mono); color: var(--dim); }
    .ch07-vault .ch07-rl { font-size: 22px; }
    .ch07-marks { display: grid; grid-template-columns: repeat(8, 34px); gap: 3px; margin-left: 58px; height: 16px; }
    .ch07-marks i { font: 800 16px/16px var(--mono); font-style: normal; text-align: center; color: var(--mute); }
    .ch07-marks i.eq { color: var(--safe); } .ch07-marks i.ne { color: var(--danger); }
    .ch07-vault { padding: 8px 8px 8px 0; border-radius: 14px; border: 2px solid #33415f; background: #0a0f1a; transition: border-color .25s, box-shadow .25s; }
    .ch07-vault.open { border-color: var(--safe); box-shadow: 0 0 20px color-mix(in srgb, var(--safe) 45%, transparent); }
    .ch07-vault.bad { border-color: var(--danger); box-shadow: 0 0 20px color-mix(in srgb, var(--danger) 40%, transparent); }
    .ch07-cham { flex: 1; align-self: stretch; min-height: 44px; margin-left: 6px; border-radius: 9px; position: relative; overflow: hidden; display: grid; place-items: center;
      font-size: 28px; line-height: 1; background: color-mix(in srgb, var(--key) 16%, #0a0f1a); border: 1px solid color-mix(in srgb, var(--key) 55%, var(--line)); }
    .ch07-vkey { filter: drop-shadow(0 0 6px var(--key)); transition: opacity .3s; } .ch07-vkey.out { opacity: .15; filter: none; }
    .ch07-door { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, #3a4a6b 0 4px, rgba(8, 12, 21, .45) 4px 13px); transition: transform .5s cubic-bezier(.3, .7, .2, 1); }
    .ch07-vault.open .ch07-door { transform: translateY(-104%); }
    .ch07-in { display: flex; align-items: center; gap: 10px; opacity: 0; width: 236px; }
    .ch07-xl .ch07-in { width: 336px; }
    .ch07-in .tag { display: none; } .ch07-xl .ch07-in .tag { display: inline-flex; font-size: 12px; }
    .ch07-in > span { font: 800 22px var(--mono); color: var(--dim); }
    .ch07-in.on { opacity: 1; }
    .ch07-in.go .hex { animation: ch07fold .4s forwards cubic-bezier(.5, 0, .8, .4); }
    @keyframes ch07fold { to { transform: translateX(-190px) scale(.3); opacity: 0; } }
    .ch07-xl .hex-l { gap: 4px; } .ch07-xl .hex-l .hx { width: 46px; height: 44px; font-size: 19px; border-radius: 8px; }
    .ch07-xl .ch07-marks { grid-template-columns: repeat(8, 46px); gap: 4px; height: 20px; } .ch07-xl .ch07-marks i { font-size: 20px; line-height: 20px; }
    .ch07-xl .ch07-cham { font-size: 36px; }

    /* 2 · measure */
    .ch07-s2 { gap: 40px; }
    .ch07-dsk { position: relative; line-height: 0; border-radius: 10px; }
    .ch07-dsk > span { position: absolute; left: -12px; top: -14px; font-size: 30px; line-height: 1; z-index: 1; }
    .ch07-stg { width: 176px; height: 132px; border-radius: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
      border: 1.5px solid color-mix(in srgb, var(--c) 50%, var(--line)); background: color-mix(in srgb, var(--c) 8%, var(--panel)); transition: all .2s; }
    .ch07-stg > span { font-size: 40px; line-height: 1; }
    .ch07-stg b { font-size: 14px; }
    .ch07-stg:hover { transform: translateY(-4px); border-color: var(--c); }
    .ch07-stg.ran { background: color-mix(in srgb, var(--c) 30%, var(--panel)); border-color: var(--c); box-shadow: 0 0 16px color-mix(in srgb, var(--c) 55%, transparent); transform: none; }

    /* 3 · evil maid */
    .ch07-s3 { position: relative; width: 1000px; height: 506px; }
    .ch07-s3 > .flow { position: absolute; left: 0; top: 0; }
    .ch07-code { position: absolute; left: 181px; top: 110px; width: 218px; height: 106px; padding: 5px; border-radius: 10px; display: block;
      border: 1.5px dashed color-mix(in srgb, var(--plain) 55%, var(--line)); background: #0a0f1a; transition: border-color .2s, box-shadow .2s; }
    .ch07-code:hover { border-color: var(--danger); }
    .ch07-code.evil { border: 1.5px solid var(--danger); box-shadow: 0 0 16px color-mix(in srgb, var(--danger) 50%, transparent); }
    .ch07-typed { position: absolute; left: 408px; top: 124px; display: flex; align-items: center; gap: 6px; font-size: 20px; line-height: 1; opacity: 0; transition: opacity .15s; }
    .ch07-typed.on { opacity: 1; }
    .ch07-s3 .ch07-tpm { position: absolute; left: 10px; top: 262px; }
    .ch07-maid { position: absolute; right: 0; top: 246px; width: 272px; align-items: center; gap: 10px; transition: box-shadow .25s; }
    .ch07-maid .card-t { font-size: 26px; line-height: 1; }
    .ch07-maid.win { box-shadow: 0 0 26px color-mix(in srgb, var(--danger) 60%, transparent); border-color: var(--danger); }
    .ch07-maid.held { box-shadow: 0 0 22px color-mix(in srgb, var(--safe) 45%, transparent); border-color: var(--safe); }
    .ch07-maid.held::after { content: "✔"; position: absolute; right: 16px; top: 8px; font: 900 32px/1 var(--font); color: var(--safe); }

    /* 4 · PIN: hardware diagram + scoreboard */
    .ch07-s4 { display: flex; align-items: center; gap: 34px; }
    .ch07-hw { position: relative; width: 660px; height: 490px; }
    .ch07-hw > .flow { position: absolute; left: 0; top: 0; }
    .ch07-hw > .ch07-dsk { position: absolute; left: 321px; top: 330px; }
    .ch07-hw > .ch07-scr { position: absolute; left: 509px; top: 329px; }
    .ch07-hw > .ch07-scr > i { display: none; }       /* here the key is drawn where it is: in the RAM box or in the thief's hand */
    .ch07-pips { position: absolute; left: 71px; top: 268px; display: flex; gap: 8px; }
    .ch07-pips i { width: 14px; height: 14px; border-radius: 50%; background: var(--line); border: 1px solid var(--meta); transition: all .15s; }
    .ch07-pips i.x { background: var(--danger); border-color: var(--danger); box-shadow: 0 0 8px var(--danger); }
    .ch07-guess { position: absolute; left: 96px; top: 462px; width: 260px; height: 24px; display: grid; place-items: center; font: 700 15px var(--mono); color: var(--danger); border-radius: 7px; }
    .ch07-guess.hit { color: #0a0e16; background: var(--danger); }
    .ch07-mx { display: grid; grid-template-columns: 58px repeat(3, 72px); gap: 9px; align-items: center; justify-items: center; }
    .ch07-mx > span { font-size: 25px; line-height: 1; transition: opacity .2s; white-space: nowrap; }
    .ch07-mx > span.rh { font-size: 21px; opacity: .4; } .ch07-mx > span.rh.cur { opacity: 1; }
    .ch07-cell { width: 72px; height: 72px; border-radius: 15px; border: 1.5px dashed var(--line); background: #0a0f1a; display: grid; place-items: center;
      font: 900 36px var(--font); color: var(--mute); transition: all .2s; }
    .ch07-cell.cur { border: 1.5px solid var(--meta); }
    .ch07-cell:hover { border-color: var(--text); }
    .ch07-cell.ok { color: var(--safe); border: 1.5px solid var(--safe); background: color-mix(in srgb, var(--safe) 15%, #0a0f1a); }
    .ch07-cell.bad { color: var(--danger); border: 1.5px solid var(--danger); background: color-mix(in srgb, var(--danger) 17%, #0a0f1a); }
    .ch07-cell.run { border: 1.5px solid var(--text); box-shadow: 0 0 16px rgba(255, 255, 255, .35); }
    .ch07-cell.pulse { --c: var(--text); border: 1.5px solid var(--text); }

    /* 5 · who encrypts: PC | cable | drive, twice */
    .ch07-s5 { position: relative; width: 1000px; height: 546px; }
    .ch07-s5 > .flow { position: absolute; left: 0; top: 0; z-index: 1; }
    .ch07-pc, .ch07-drv, .ch07-lid { position: absolute; height: 252px; border-radius: 16px; }
    .ch07-pc { left: 10px; width: 396px; border: 1px solid var(--line); background: var(--panel); }
    .ch07-drv { left: 566px; width: 424px; border: 2px solid #33415f; background: #0a0f1a; transition: border-color .25s, box-shadow .25s; }
    .ch07-drv.leak { border-color: var(--danger); box-shadow: 0 0 26px color-mix(in srgb, var(--danger) 55%, transparent); }
    .ch07-lid { left: 566px; width: 424px; z-index: 2; border: 2px solid #3b4b6e; background: linear-gradient(160deg, #202d49, #131b2d);
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; font-size: 78px; line-height: 1; transition: opacity .3s, transform .3s; }
    .ch07-lid:hover { border-color: var(--text); }
    .ch07-lid.open { opacity: 0; pointer-events: none; transform: translateY(-16px); }
    .ch07-cable { position: absolute; left: 398px; width: 176px; height: 30px; border-radius: 15px; background: #060910; border: 1px solid #33415f; }
    .ch07-plat { position: absolute; left: 783px; z-index: 1; line-height: 0; }
    .ch07-hd { position: absolute; left: 14px; top: 10px; display: flex; gap: 8px; align-items: center; font-size: 24px; line-height: 1; }
    .ch07-hd .tag { font-size: 15px; padding: 4px 12px; }
    .ch07-ghost { position: absolute; width: 120px; height: 84px; margin: -42px 0 0 -60px; border-radius: 12px; border: 1.5px dashed #33415f; }
    .ch07-lid .tag { font-size: 14px; padding: 3px 12px; }
  `);

  // ── the toy machine every scene shares ──
  const DEK1 = C.unhex('6b1d0c52a9f04e37885a13c7e2d4b960'), DEK2 = C.unhex('f1a25c0e97b3d8462d7e50c9138ab4e6');     // the disk key (XTS: two halves)
  const SED1 = C.unhex('0e4a91d37c25b8f6a3105d9e62c7f48b'), SED2 = C.unhex('d2f7083b6e91a45cc85e1b7a49f0362d');     // a key that lives inside a drive
  const PW = 'hunter2', SALT = C.unhex('5a17c3e09b2d4f68');
  const kdf = (pw) => C.pbkdf2(C.utf8(pw), SALT, 16, 32);            // 🔤 → both XTS key halves (KDF, slots, header: chapter 06)
  const FW = C.utf8('INIT CPU; INIT RAM; FIND DISK; LOAD BOOT;'), CFG = C.utf8('BOOT=DISK0; SECUREBOOT=ON; USB=OFF;');
  /** the plaintext loader as 8-byte "lines of code"; `evil` inserts the trojan's extra line */
  const loader = (ask, evil) => C.utf8(['ASK ' + ask].concat(evil ? ['SEND ' + evil] : [], ['GET KEY', 'BOOT OS']).map((l) => l.padEnd(8)).join(''));
  const ZERO = new Uint8Array(32), b8 = (a) => a.subarray(0, 8);
  const extend = (pcr, code) => C.sha256(C.concat(pcr, C.sha256(code)));     // PCR ← SHA-256(PCR ‖ SHA-256(stage)), exactly what a TPM does

  const SEC = K.geo.SECTOR;
  const sect = (a, s) => a.subarray(s * SEC, s * SEC + SEC);
  const cache = {};
  /** a sample picture as 64 disk sectors, plus its XTS ciphertext under (k1, k2) at sector numbers base… */
  function tile(name, k1 = DEK1, k2 = DEK2, base = 0) {
    const id = name + C.hex(k1.subarray(0, 4)) + base;
    if (!cache[id]) {
      const plain = K.img.toDisk(K.art(name)), cipher = new Uint8Array(plain.length);
      for (let s = 0; s < K.geo.SECTORS; s++) cipher.set(C.xts.encrypt(sect(plain, s), k1, k2, base + s), s * SEC);
      cache[id] = { plain, cipher, k1, k2, base };
    }
    return cache[id];
  }
  const unseal = (t, s, k1 = t.k1, k2 = t.k2) => C.xts.decrypt(sect(t.cipher, s), k1, k2, t.base + s);
  /** repaint a picture tile sector by sector; get(s) → the new bytes of sector s.
      `head`: a second tile that shows the same scan box but is never repainted (the platter being read) */
  async function sweep(ctx, px, cur, get, from, to, ms = 640, head) {
    const buf = cur.slice(), fresh = new Uint8Array(K.geo.SECTORS);
    const kind = (i) => (fresh[((i >> 11) << 3) | ((i & 127) >> 4)] ? to : from);
    for (let s = 0; s < K.geo.SECTORS; s++) {
      buf.set(get(s), s * SEC);
      fresh[s] = 1;
      if ((s & 3) === 3) {
        px.update(K.img.fromDisk(buf), kind);
        [px, head].forEach((p) => {
          if (!p) return;
          p.clearBoxes();
          p.box(((s - 3) & 7) * 16, (s >> 3) * 16, 64, 16, p === px ? to : 'cipher');
        });
        await ctx.sleep(ms / 16);
      }
    }
    px.clearBoxes();
    if (head) head.clearBoxes();
    px.update(K.img.fromDisk(buf), to);
  }
  const BLANK = new Uint8Array(K.geo.DISK);
  /** 🖥 a screen of n pictures: what the OS sees. el.pics, el.clear() */
  function screen(scale, n = 1) {
    const pics = Array.from({ length: n }, () => K.pixels(BLANK, { kind: 'plain', scale }));
    const el = h('div', { class: 'ch07-scr' }, h('span', '🖥'), h('i', '🔑'), h('div', { class: 'ch07-glass' }, pics));
    el.pics = pics;
    el.clear = () => {
      pics.forEach((p) => { p.clearBoxes(); p.update(BLANK, 'plain'); });
      el.classList.remove('on', 'leak');
    };
    return el;
  }
  /** decrypt on read: the sectors of the cyan tile `disk` are read as they are and their plaintext appears on the screen tile `view`.
      The platter stays ciphertext for ever — the key and the readable copy live in RAM. */
  const reveal = (ctx, view, disk, t, k1, k2, ms) => sweep(ctx, view, BLANK, (s) => unseal(t, s, k1, k2), 'plain', 'plain', ms, disk);

  /** grey out controls (buttons, toggles, segs) while an animation owns the stage */
  const hold = (on, ...els) => els.forEach((e) => (e.matches('button') ? [e] : [...e.querySelectorAll('button')]).forEach((b) => {
    b.disabled = on;
    b.style.opacity = on && !b.classList.contains('btn') ? 0.45 : '';
  }));

  /** 🧿 the TPM: a PCR register that can only be extended, and a vault whose combination is the expected PCR */
  function tpmPanel(ctx, expected, xl) {
    let pcr = ZERO, verdict = '';
    const reg = K.bytes(b8(pcr), { cols: 8, size: 'l', t: 'pcr', kinds: (i, b) => (verdict === 'ok' ? 'safe' : verdict === 'bad' && b !== expected[i] ? 'danger' : 'meta') });
    const want = K.bytes(b8(expected), { cols: 8, size: 'l', kinds: () => (verdict === 'ok' ? 'safe' : 'meta') });
    const marks = Array.from({ length: 8 }, () => h('i'));
    const slot = K.bytes(new Uint8Array(8), { cols: 8, kind: 'meta', flash: false });
    const inbox = h('div', { class: 'ch07-in' }, h('span', '‖'), slot, K.tag('SHA-256'));
    const key = h('span', { class: 'ch07-vkey' }, '🔑');
    const vault = h('div', { class: 'ch07-vault' }, h('span', { class: 'ch07-rl' }, '🔒'), want, h('div', { class: 'ch07-cham' }, key, h('div', { class: 'ch07-door' })));
    const el = h('div', { class: 'card ch07-tpm' + (xl ? ' ch07-xl' : '') },
      h('div', { class: 'ch07-chip' }, '🧿', h('b', 'TPM')),
      h('div', { class: 'ch07-reg' }, h('span', { class: 'ch07-rl' }, 'PCR'), reg, inbox),
      h('div', { class: 'ch07-marks' }, marks), vault);
    el.key = key;
    el.reset = () => {                                   // power cycle: the only way a PCR goes back to zero
      pcr = ZERO;
      verdict = '';
      reg.update(b8(pcr), { diff: null, flash: false });
      want.update(b8(expected));
      marks.forEach((m) => { m.className = ''; m.textContent = ''; });
      vault.className = 'ch07-vault';
      key.classList.remove('out');
      inbox.className = 'ch07-in';
    };
    /** measure one stage: its digest flies in and is folded into the register */
    el.fold = async (from, code, icon) => {
      slot.update(b8(C.sha256(code)));
      inbox.className = 'ch07-in on';
      await ctx.fly(from, slot, { kind: 'meta', text: icon, w: 62, h: 40, ms: 420 });
      inbox.classList.add('go');
      let k = 0;
      await ctx.tween(400, () => { if (k++ % 3 === 0) reg.update(C.rand(8), { flash: false }); });
      pcr = extend(pcr, code);
      reg.update(b8(pcr), { flash: true });
      inbox.className = 'ch07-in';
      await ctx.sleep(200);
    };
    /** unseal: the vault opens only when the register equals the value the key was sealed to */
    el.check = async () => {
      const ok = C.eq(pcr, expected);
      for (let i = 0; i < 8; i++) {
        const same = pcr[i] === expected[i];
        marks[i].className = same ? 'eq' : 'ne';
        marks[i].textContent = same ? '=' : '≠';
        await ctx.sleep(55);
      }
      verdict = ok ? 'ok' : 'bad';
      reg.update(b8(pcr), { diff: ok ? null : b8(expected), flash: false });
      want.update(b8(expected));
      vault.classList.add(ok ? 'open' : 'bad');
      if (ok) K.burst(key, { kind: 'key', n: 12 }); else K.kick(vault);
      await ctx.sleep(ok ? 480 : 260);
      return ok;
    };
    return el;
  }

  // ── 1. the chain: something readable has to run first ──
  function sceneChain(ctx) {
    const tiles = [tile('penguin', DEK1, DEK2, 1), tile('doc', DEK1, DEK2, 65), tile('text:OS', DEK1, DEK2, 129)];
    const clean = loader('PW'), locked = C.xts.encrypt(C.pad(clean, 16), DEK1, DEK2, 0).subarray(0, clean.length);
    let enc = true, busy = false, sawDead = false, sawUp = false;

    const TX = [513, 673, 833], RAM = 228, DISK = 446;                              // picture columns; centre lines of the screen and of the disk bar
    const nd = (id, x, icon, label, kind) => ({ id, x, y: 52, w: 124, h: 84, icon, label, kind });
    const an = (id, x, y) => ({ id, x, y, w: 8, h: 164, hidden: true });            // anchors: where things sit on the screen / on the disk
    const f = K.flow({
      w: 1000, h: 534,
      nodes: [nd('fw', 149, '⚡', '펌웨어', 'plain'), nd('bl', 320, '🥾', '부트로더', 'cipher'), nd('pw', 491, '🔤', '비밀번호', 'plain'),
        nd('key', 662, '🔑', 'DEK', 'key'), nd('os', 833, '🖥', 'OS', 'cipher'), an('aboot', 320, DISK), an('ram', 662, RAM),
        ...TX.map((x, i) => an('d' + i, x, DISK)), ...TX.map((x, i) => an('v' + i, x, RAM))],
      edges: [{ from: 'fw', to: 'bl' }, { from: 'bl', to: 'pw' }, { from: 'pw', to: 'key', kind: 'key' }, { from: 'key', to: 'os', kind: 'key' },
        { id: 'load', from: 'aboot', to: 'bl', kind: 'cipher' }, { id: 'open', from: 'key', to: 'ram', kind: 'key' },
        ...TX.map((x, i) => ({ id: 'rd' + i, from: 'd' + i, to: 'v' + i, kind: 'cipher' })), { id: 'run', from: 'v2', to: 'os', kind: 'plain' }],
    });
    f.classList.add('ch07-flow');
    const code = K.bytes(locked, { ascii: true, cols: 8, kind: 'cipher' });
    const bootEl = h('button', { class: 'ch07-boot k-cipher', t: 'bootreg', onclick: () => { if (!busy) tg.set(!enc); } }, h('span', '🥾'), code);
    const pics = tiles.map((t) => K.pixels(K.img.fromDisk(t.cipher), { kind: 'cipher', scale: 1.25 }));      // the platter: ciphertext, before and after
    const bar = h('div', { class: 'ch07-bar' }, bootEl, pics);
    const scr = screen(1.25, 3);
    const after = ['bl>pw', 'pw>key', 'key>os', 'open', 'rd0', 'rd1', 'rd2', 'run'];

    const idle = () => {
      f.set('fw', { hot: false }).set('bl', { kind: enc ? 'cipher' : 'plain', icon: '🥾', hot: false }).set('pw', { hot: false, off: false, sub: '' })
        .set('key', { hot: false, off: false }).set('os', { kind: 'cipher', hot: false, off: false });
      after.forEach((e) => f.setEdge(e, { off: false }));
      f.setEdge('load', { kind: enc ? 'cipher' : 'plain' });
      bootEl.className = 'ch07-boot k-' + (enc ? 'cipher' : 'plain');
      code.update(enc ? locked : clean, { kind: enc ? 'cipher' : 'plain' });
      scr.clear();
    };
    const tg = K.toggle('🔐 부트로더', true, (v) => {
      enc = v;
      tg.classList.remove('pulse');
      idle();
    }, { t: 'encboot', kind: 'cipher' });
    const power = K.button('부팅', async () => {
      if (busy) return;
      busy = true;
      hold(true, power, tg);
      tg.classList.remove('pulse');
      idle();
      f.set('fw', { hot: true });
      await ctx.sleep(280);
      await f.pulse('load', { n: 4, ms: 420, gap: 80 });           // the firmware copies the first sectors into memory…
      await f.pulse('fw>bl', { ms: 420 });                          // …and jumps into them
      if (enc) {                                                    // noise is not a program: nothing can ask for the password
        f.set('bl', { kind: 'danger', icon: '❓', hot: true });
        ['pw', 'key', 'os'].forEach((n) => f.set(n, { off: true }));
        after.forEach((e) => f.setEdge(e, { off: true }));
        K.kick(bar);
        sawDead = true;
      } else {
        f.set('bl', { hot: true });
        await f.pulse('bl>pw', { ms: 420 });
        f.set('pw', { hot: true });
        for (let i = 1; i <= PW.length; i++) { f.set('pw', { sub: '•'.repeat(i) }); await ctx.sleep(60); }
        await f.pulse('pw>key', { ms: 420 });
        f.set('key', { hot: true });
        await f.pulse('open', { ms: 420, r: 7 });                    // the key goes into RAM and stays there…
        scr.classList.add('on');
        await Promise.all(tiles.map((t, i) => [f.pulse('rd' + i, { n: 5, ms: 420, gap: 100 }), reveal(ctx, scr.pics[i], pics[i], t)]).flat());      // …sectors are read as they are, and decrypted in memory
        await Promise.all([f.pulse('run', { n: 4, ms: 420, gap: 80 }), f.pulse('key>os', { ms: 520 })]);
        f.set('os', { kind: 'plain', hot: true });
        K.burst(f.node('os'), { kind: 'plain' });
        sawUp = true;
      }
      busy = false;
      hold(false, power, tg);
      if (sawDead && sawUp) ctx.done(); else tg.classList.add('pulse');
    }, { icon: '⚡', kind: 'primary', t: 'power' });

    ctx.stage.append(h('div', { class: 'ch07-s1' }, f, scr, h('div', { class: 'ch07-disk' }, h('div', { class: 'ch07-dlabel' }, '💽'), bar)));
    ctx.dock.append(tg, power);
    idle();
  }

  // ── 2. measured boot: every stage is folded into the PCR; the vault opens only for the right fingerprint ──
  function sceneMeasure(ctx) {
    const pen = tile('penguin');
    const stages = [{ id: 'fw', icon: '⚡', label: '펌웨어', code: FW }, { id: 'cfg', icon: '🎚', label: '설정', code: CFG }, { id: 'bl', icon: '🥾', label: '부트로더', code: loader('TPM') }];
    const tpm = tpmPanel(ctx, stages.reduce((p, s) => extend(p, s.code), ZERO), true);
    const px = K.pixels(K.img.fromDisk(pen.cipher), { kind: 'cipher', scale: 1 }), scr = screen(1);     // the platter stays noise; the picture appears on the screen
    let busy = null, n = 0, open = false;                   // busy: the stage being measured right now
    const queue = [];

    async function measure(s) {
      if (busy) { if (s !== busy && !s.ran && !queue.includes(s)) queue.push(s); return; }     // a click during a fold waits its turn
      if (s.ran || open) return K.kick(s.el);              // a stage runs once per boot
      busy = s;
      hold(true, reboot);
      reboot.classList.remove('pulse');
      stages.forEach((x) => x.el.classList.remove('pulse'));
      await tpm.fold(s.strip, s.code, s.icon);              // measured first…
      s.ran = true;
      s.el.classList.add('ran');                            // …then allowed to run
      if (++n === stages.length) {
        if (await tpm.check()) {
          open = true;
          await ctx.fly(tpm.key, scr, { kind: 'key', text: '🔑', w: 58, h: 44, ms: 600 });       // the key goes to RAM — never onto the disk
          tpm.key.classList.add('out');
          scr.classList.add('on');
          await reveal(ctx, scr.pics[0], px, pen);
          K.burst(scr, { kind: 'plain' });
          ctx.done();
        } else reboot.classList.add('pulse');
      }
      busy = null;
      hold(false, reboot);
      if (queue.length) measure(queue.shift());
    }
    stages.forEach((s) => {
      s.strip = K.bytes(b8(C.sha256(s.code)), { cols: 8, size: 's', kind: 'meta' });
      s.el = h('button', { class: 'ch07-stg k-plain pulse', t: 'st-' + s.id, onclick: () => measure(s) }, h('span', s.icon), h('b', s.label), s.strip);
    });
    const reboot = K.button('재부팅', () => {
      if (busy) return;
      n = 0;
      open = false;
      stages.forEach((s) => { s.ran = false; s.el.classList.remove('ran'); s.el.classList.add('pulse'); });
      tpm.reset();
      scr.clear();
      reboot.classList.remove('pulse');
      K.kick(root, 'fadein');                               // power cycle
    }, { icon: '↺', t: 'reboot' });

    const arrow = () => h('div', { class: 'arrow' }, '➜');
    const root = K.col({ class: 'center ch07-s2' },
      K.row({ style: { gap: '12px' } }, stages[0].el, arrow(), stages[1].el, arrow(), stages[2].el, arrow(), h('div', { class: 'ch07-dsk' }, h('span', '💽'), px), arrow(), scr),
      tpm);
    ctx.stage.append(root);
    ctx.dock.append(reboot);
  }

  // ── 3. evil maid: the plaintext loader can be rewritten — only a measurement notices ──
  function sceneEvil(ctx) {
    const kp = kdf(PW), pen = tile('penguin', kp.subarray(0, 16), kp.subarray(16)), pwb = C.utf8(PW);
    let mode = 'pw', implant = false, busy = false, got = false, theft = false, caught = false;
    const code = () => loader(mode === 'pw' ? 'PW' : 'TPM', implant && (mode === 'pw' ? 'PW' : 'KEY'));
    const tpm = tpmPanel(ctx, extend(extend(ZERO, FW), loader('TPM')));

    const nd = (id, x, icon, label, kind) => ({ id, x, y: 54, w: 136, h: 92, icon, label, kind });
    const f = K.flow({
      w: 1000, h: 104,
      nodes: [nd('fw', 90, '⚡', '펌웨어', 'plain'), nd('bl', 290, '🥾', '부트로더', 'plain'), nd('auth', 490, '🔤', '비밀번호', 'plain'), nd('key', 690, '🔑', 'DEK', 'key'), nd('os', 890, '🖥', 'OS', 'cipher')],
      edges: [{ from: 'fw', to: 'bl' }, { from: 'bl', to: 'auth' }, { from: 'auth', to: 'key', kind: 'key' }, { from: 'key', to: 'os', kind: 'key' }],
    });
    f.classList.add('ch07-flow');
    const list = K.bytes(code(), { ascii: true, cols: 8, kinds: (i) => (implant && i >= 8 && i < 16 ? 'danger' : 'plain') });
    const listEl = h('button', { class: 'ch07-code', t: 'code', onclick: () => { if (!busy) evil.set(!implant); } }, list);
    const typed = K.bytes(new Uint8Array(0), { ascii: true, cols: 7, kind: 'plain', flash: false });
    const typedEl = h('div', { class: 'ch07-typed' }, h('span', '👤'), typed);
    const loot = K.bytes(new Uint8Array(pwb.length), { ascii: true, cols: 7, kind: 'danger', dim: () => !got });
    const px = K.pixels(K.img.fromDisk(pen.cipher), { kind: 'cipher', scale: 1.25 });
    const maid = K.card({ t: '🦹', kind: 'danger', class: 'ch07-maid' }, loot, px);
    f.on('bl', () => { if (!busy) evil.set(!implant); });

    const idle = () => {
      const t = mode === 'tpm';
      f.set('fw', { hot: false }).set('bl', { kind: implant ? 'danger' : 'plain', icon: implant ? '🥾🐛' : '🥾', hot: false })
        .set('auth', t ? { icon: '🧿', label: 'TPM', kind: 'meta', hot: false } : { icon: '🔤', label: '비밀번호', kind: 'plain', hot: false })
        .set('key', { hot: false, off: false }).set('os', { kind: 'cipher', hot: false, off: false })
        .setEdge('auth>key', { off: false }).setEdge('key>os', { off: false });
      list.update(code());
      listEl.classList.toggle('evil', implant);
      typed.update(new Uint8Array(0));
      typedEl.classList.remove('on');
      tpm.reset();
      tpm.classList.toggle('off', !t);
      got = false;
      loot.update(new Uint8Array(pwb.length));
      px.update(K.img.fromDisk(pen.cipher), 'cipher');
      maid.classList.remove('win', 'held');
    };
    const evil = K.toggle('🦹 변조', false, (v) => {
      implant = v;
      evil.classList.remove('pulse');
      idle();
    }, { t: 'implant', kind: 'danger' });
    const seg = K.seg([{ value: 'pw', icon: '🔤', label: '비밀번호만' }, { value: 'tpm', icon: '🧿', label: 'TPM 측정' }], mode, (v) => {
      mode = v;
      seg.classList.remove('pulse');
      idle();
    }, { t: 'mode' });
    const boot = K.button('주인 부팅', async () => {
      if (busy) return;
      busy = true;
      hold(true, boot, evil, seg);
      evil.classList.remove('pulse');
      seg.classList.remove('pulse');
      idle();
      const t = mode === 'tpm';
      let ok = true;
      f.set('fw', { hot: true });
      if (t) await tpm.fold(f.node('fw'), FW, '⚡'); else await ctx.sleep(280);
      await f.pulse('fw>bl', { ms: 420 });
      f.set('bl', { hot: true });
      if (t) await tpm.fold(listEl, code(), '🥾'); else await ctx.sleep(200);
      await f.pulse('bl>auth', { ms: 420 });
      f.set('auth', { hot: true });
      if (t) {
        ok = await tpm.check();
        if (ok) {
          await ctx.fly(tpm.key, f.node('key'), { kind: 'key', text: '🔑', w: 58, h: 44, ms: 520 });
          tpm.key.classList.add('out');
        } else {                                            // wrong fingerprint: no key, and the owner sees the refusal
          f.set('auth', { kind: 'danger', icon: '🚨' }).set('key', { off: true }).set('os', { off: true }).setEdge('auth>key', { off: true }).setEdge('key>os', { off: true });
          K.kick(maid);
          maid.classList.add('held');                       // she leaves with noise
          caught = true;
        }
      } else {
        typedEl.classList.add('on');
        for (let i = 1; i <= pwb.length; i++) { typed.update(pwb.subarray(0, i)); await ctx.sleep(70); }
        if (implant) {                                      // the trojan is the code that asked — it keeps a copy
          await ctx.fly(typed, loot, { kind: 'danger', text: '🔤', w: 62, h: 40, ms: 700 });
          got = true;
          loot.update(pwb);
          K.burst(loot, { kind: 'danger', n: 12 });
        }
        await f.pulse('auth>key', { kind: 'key', ms: 420 });
      }
      if (ok) {
        f.set('key', { hot: true });
        await f.pulse('key>os', { kind: 'key', ms: 420 });
        f.set('os', { kind: 'plain', hot: true });                 // the OS runs, decrypted in memory — the disk itself is never rewritten
      }
      if (got) {                                            // later: the stolen password opens the disk for the maid too
        const k = kdf(C.str(pwb));
        await ctx.sleep(250);
        await sweep(ctx, px, pen.cipher, (s) => unseal(pen, s, k.subarray(0, 16), k.subarray(16)), 'cipher', 'plain');
        maid.classList.add('win');
        theft = true;
      }
      busy = false;
      hold(false, boot, evil, seg);
      if (theft && caught) return ctx.done();
      evil.classList.toggle('pulse', !implant);
      seg.classList.toggle('pulse', implant);
    }, { icon: '👤', kind: 'primary', t: 'boot' });

    ctx.stage.append(h('div', { class: 'ch07-s3' }, f, listEl, typedEl, tpm, maid));
    ctx.dock.append(evil, seg, boot);
    idle();
  }

  // ── 4. TPM only / TPM + PIN / password only, against three thieves' tricks ──
  function scenePin(ctx) {
    const kp = kdf(PW), bound = tile('penguin'), soft = tile('penguin', kp.subarray(0, 16), kp.subarray(16));
    const verify = b8(C.sha256(kp));                        // what a header keeps so a password can be checked — and guessed offline
    const WORDS = ['123456', 'password', 'qwerty', '111111', 'iloveyou', 'dragon', 'monkey', 'letmein', 'abc123', 'admin', 'welcome', 'login',
      'princess', 'starwars', 'passw0rd', 'master', 'shadow', 'trustno1', 'superman', PW];
    const CFGS = [{ id: 'tpm', icon: '🧿' }, { id: 'pin', icon: '🧿🔢' }, { id: 'pw', icon: '🔤' }];
    const ATKS = [{ id: 'on', icon: '💻', label: '훔쳐 켜기' }, { id: 'bus', icon: '🔌', label: '버스 엿듣기' }, { id: 'guess', icon: '🔨', label: '오프라인 대입' }];
    const res = { tpm: {}, pin: {}, pw: {} };
    const held = () => ATKS.every((a) => res.pin[a.id] === 'ok');                   // +PIN stopped all three…
    const sawAuto = () => res.tpm.on === 'bad' || res.tpm.bus === 'bad';            // …and the learner has watched the TPM alone hand the key to the thief
    let cfg = 'tpm', busy = false, running = null;
    const disk = () => (cfg === 'pw' ? soft : bound);

    const f = K.flow({
      w: 660, h: 490,
      nodes: [
        { id: 'pin', x: 100, y: 50, w: 124, h: 80, icon: '🔢', label: 'PIN', kind: 'plain' },
        { id: 'pw', x: 350, y: 50, w: 124, h: 80, icon: '🔤', label: '비밀번호', kind: 'plain' },
        { id: 'tpm', x: 100, y: 200, w: 144, h: 100, icon: '🧿🔑', label: 'TPM' },
        { id: 'cpu', x: 350, y: 200, w: 124, h: 92, icon: '🧠', label: 'CPU' },
        { id: 'ram', x: 575, y: 200, w: 124, h: 92, icon: '', label: 'RAM' },
        { id: 'disk', x: 386, y: 395, w: 132, h: 132, hidden: true },
        { id: 'view', x: 575, y: 395, w: 134, h: 134, hidden: true },
        { id: 'probe', x: 226, y: 224, w: 54, h: 42, icon: '🔌', kind: 'danger', hidden: true },
        { id: 'thief', x: 226, y: 395, w: 100, h: 92, icon: '🦹', kind: 'danger' },
      ],
      edges: [
        { from: 'pin', to: 'tpm', kind: 'plain' }, { from: 'pw', to: 'cpu', kind: 'plain' }, { id: 'bus', from: 'tpm', to: 'cpu' }, { from: 'cpu', to: 'ram' },
        { from: 'ram', to: 'view', kind: 'key' }, { from: 'disk', to: 'view', kind: 'cipher' },
        { from: 'probe', to: 'thief', kind: 'danger', dash: true }, { from: 'thief', to: 'disk', kind: 'danger', dash: true },
      ],
    });
    f.classList.add('ch07-flow');
    const px = K.pixels(K.img.fromDisk(bound.cipher), { kind: 'cipher', scale: 1 });        // the platter: noise, whoever wins
    const tileEl = h('div', { class: 'ch07-dsk' }, h('span', '💽'), px), scr = screen(1);      // the picture can only ever appear on a screen
    const pips = [0, 1, 2].map(() => h('i'));
    const pipsEl = h('div', { class: 'ch07-pips' }, pips);
    const guess = h('div', { class: 'ch07-guess mono' });

    const cells = {};
    const mx = h('div', { class: 'ch07-mx' }, h('span'), ATKS.map((a) => h('span', a.icon)));
    CFGS.forEach((c) => {
      const rh = h('span', { class: 'rh' }, c.icon);
      mx.append(rh);
      cells[c.id] = { rh };
      ATKS.forEach((a) => mx.append((cells[c.id][a.id] = h('button', { class: 'ch07-cell', t: 'cell-' + c.id + '-' + a.id, onclick: () => fire(a.id, c.id) }))));
    });
    const paint = () => {
      CFGS.forEach((c) => {
        cells[c.id].rh.classList.toggle('cur', c.id === cfg);
        ATKS.forEach((a) => {
          const r = res[c.id][a.id], el = cells[c.id][a.id];
          el.className = 'ch07-cell' + (c.id === cfg ? ' cur' : '') + (r ? ' ' + r : '') + (running === a.id && c.id === cfg ? ' run' : '') +
            (!busy && !r && c.id === 'tpm' && a.id !== 'guess' && held() && !sawAuto() ? ' pulse' : '');      // the half of the lesson still missing
          el.textContent = r === 'ok' ? '✔' : r === 'bad' ? '✘' : '';
        });
      });
      hold(busy, seg, ...btns);
    };
    /** the machine as the thief finds it: powered off, key sealed */
    const rest = () => {
      const tp = cfg !== 'pw';
      f.set('tpm', { icon: tp ? '🧿🔑' : '🧿', kind: 'meta', hot: false, off: !tp }).set('pin', { off: cfg !== 'pin', hot: false }).set('pw', { off: cfg !== 'pw', hot: false })
        .set('cpu', { hot: false }).set('ram', { icon: '', kind: 'meta', hot: false }).set('probe', { hidden: true }).set('thief', { icon: '🦹', hot: false })
        .setEdge('bus', { off: !tp }).setEdge('pin>tpm', { off: cfg !== 'pin' }).setEdge('pw>cpu', { off: cfg !== 'pw' })
        .setEdge('probe>thief', { hidden: true }).setEdge('thief>disk', { hidden: true }).setEdge('ram>view', { off: false });
      px.update(K.img.fromDisk(disk().cipher), 'cipher');
      scr.clear();
      pips.forEach((p) => (p.className = ''));
      pipsEl.style.display = cfg === 'pin' ? '' : 'none';
      guess.textContent = '';
      guess.classList.remove('hit');
    };
    /** whoever holds the key reads the disk: the sectors are decrypted on their way to the screen — the platter is not touched */
    const unlock = (k1, k2) => {
      scr.classList.add('on');
      return Promise.all([f.pulse('disk>view', { n: 5, ms: 420, gap: 100 }), reveal(ctx, scr.pics[0], px, disk(), k1, k2, 520)]);
    };
    /** the TPM hands the key to the CPU over the bus — to anyone who powers the machine on */
    async function release(sniff) {
      f.set('tpm', { icon: '🧿', hot: true });
      const wire = f.pulse('bus', { kind: 'key', text: '🔑', ms: 900, r: 7 });
      if (sniff) {
        await ctx.sleep(420);
        await f.pulse('probe>thief', { kind: 'key', text: '🔑', ms: 600, r: 7 });
        f.set('thief', { icon: '🦹🔑', hot: true });
      }
      await wire;
      f.set('cpu', { hot: true });
      await f.pulse('cpu>ram', { kind: 'key', ms: 450, r: 7 });
      f.set('ram', { icon: '🔑', kind: 'key', hot: true });
      await f.pulse('ram>view', { kind: 'key', ms: 380 });
      await unlock(DEK1, DEK2);
    }
    const tryBy = async (edge, words) => {                  // a few guesses by hand
      for (let i = 0; i < words.length; i++) {
        await f.pulse(edge, { kind: 'danger', text: words[i], ms: 400 });
        if (cfg === 'pin') pips[i].className = 'x';
        K.kick(cfg === 'pin' ? pipsEl : scr);
        await ctx.sleep(170);
      }
    };
    const ATTACK = {
      async on() {                                          // steal the whole machine, press the power button
        if (cfg === 'tpm') { await release(false); return true; }
        f.set(cfg, { hot: true });
        if (cfg === 'pin') {
          await tryBy('pin>tpm', ['0000', '1234', '2580']);
          f.set('tpm', { icon: '🧿⛔', kind: 'safe', hot: true });      // lockout: the chip stops answering
        } else await tryBy('pw>cpu', ['1234', 'qwerty', 'admin']);
        return false;
      },
      async bus() {                                         // clip a probe onto the wire between TPM and CPU
        f.set('probe', { hidden: false }).setEdge('probe>thief', { hidden: false });
        await ctx.sleep(380);
        if (cfg === 'tpm') { await release(true); return true; }
        if (cfg === 'pin') f.set('pin', { hot: true }).set('tpm', { kind: 'safe', hot: true });
        await f.pulse('probe>thief', { kind: 'meta', text: '∅', ms: 1000 });        // nothing ever crosses the wire
        return false;
      },
      async guess() {                                       // copy the disk, guess at full speed on the thief's own machine
        await ctx.fly(tileEl, f.node('thief'), { kind: 'cipher', text: '💽', w: 60, h: 46, ms: 600 });
        if (cfg !== 'pw') {                                 // nothing guessable on the disk: the secret stayed in the chip
          const r = C.rng(41);
          for (let i = 0; i < 20; i++) { guess.textContent = C.hex(r.bytes(7)) + '…'; await ctx.sleep(55); }
          guess.textContent = K.fmt.pow2(128) + ' → ' + K.fmt.time(Math.pow(2, 128) / 1e12);
          return false;
        }
        let hit = null;
        for (const w of WORDS) {
          guess.textContent = w;
          if (C.eq(b8(C.sha256(kdf(w))), verify)) { hit = kdf(w); break; }
          await ctx.sleep(60);
        }
        guess.classList.add('hit');
        f.set('thief', { icon: '🦹🔑' }).setEdge('thief>disk', { hidden: false }).setEdge('ram>view', { off: true });      // the stolen machine never ran: this is the thief's own screen
        await f.pulse('thief>disk', { kind: 'key', text: '🔑', ms: 600, r: 7 });
        await unlock(hit.subarray(0, 16), hit.subarray(16));
        return true;
      },
    };
    async function fire(atk, to) {
      if (busy) return;
      if (to && to !== cfg) { cfg = to; seg.set(cfg, true); }
      busy = true;
      running = atk;
      rest();
      paint();
      f.set('thief', { hot: true });
      const won = await ATTACK[atk]();
      if (won) scr.classList.add('leak');
      res[cfg][atk] = won ? 'bad' : 'ok';
      busy = false;
      running = null;
      paint();
      const cell = cells[cfg][atk];
      if (won) { K.kick(cell); K.burst(cell, { kind: 'danger', n: 10 }); } else K.burst(cell, { kind: 'safe', n: 10 });
      if (held() && sawAuto()) ctx.done();
    }
    const seg = K.seg([{ value: 'tpm', icon: '🧿', label: 'TPM' }, { value: 'pin', icon: '🧿', label: '+PIN' }, { value: 'pw', icon: '🔤' }], cfg, (v) => {
      cfg = v;
      rest();
      paint();
    }, { t: 'cfg' });
    const btns = ATKS.map((a) => K.button(a.label, () => fire(a.id), { icon: a.icon, kind: 'danger', t: 'atk-' + a.id }));

    ctx.stage.append(h('div', { class: 'ch07-s4' }, h('div', { class: 'ch07-hw' }, f, tileEl, scr, pipsEl, guess), K.card(null, mx)));
    ctx.dock.append(seg, h('div', { class: 'dock-sep' }), ...btns);
    rest();
    paint();
  }

  // ── 5. who encrypts: the CPU (the drive only ever sees noise) or the drive itself (a box you have to believe) ──
  function sceneWho(ctx) {
    const sw = tile('penguin'), sed = tile('penguin', SED1, SED2);
    const R1 = 150, R2 = 412;
    let flaw = false, raw = false, busy = false, stored = 'cipher';

    const f = K.flow({
      w: 1000, h: 546,
      nodes: [
        { id: 'd1', x: 85, y: R1, w: 116, h: 92, icon: '🐧', label: '파일', kind: 'plain' }, { id: 'k1', x: 285, y: R1 - 86, w: 96, h: 60, icon: '🔑', label: 'RAM', kind: 'key' },
        { id: 'a1', x: 285, y: R1, w: 120, h: 84, icon: '🧱', label: 'AES' }, { id: 'p1', x: 880, y: R1, w: 198, h: 198, hidden: true },
        { id: 'd2', x: 85, y: R2, w: 116, h: 92, icon: '🐧', label: '파일', kind: 'plain' }, { id: 'k2', x: 660, y: R2 - 86, w: 84, h: 52, icon: '🔑', kind: 'key' },
        { id: 'a2', x: 660, y: R2, w: 120, h: 84, icon: '🧱', label: 'AES' }, { id: 'p2', x: 880, y: R2, w: 198, h: 198, hidden: true },
      ],
      edges: [
        { from: 'd1', to: 'a1', kind: 'plain' }, { from: 'k1', to: 'a1', kind: 'key' }, { from: 'a1', to: 'p1', kind: 'cipher' },
        { from: 'd2', to: 'a2', kind: 'plain' }, { from: 'k2', to: 'a2', kind: 'key' }, { from: 'a2', to: 'p2', kind: 'cipher' },
      ],
    });
    f.classList.add('ch07-flow');
    const plat1 = K.pixels(K.img.fromDisk(sw.cipher), { kind: 'cipher', scale: 1.5 }), plat2 = K.pixels(K.img.fromDisk(sed.cipher), { kind: 'cipher', scale: 1.5 });
    const top = (y) => ({ top: y - 126 + 'px' });
    const drv2 = h('div', { class: 'ch07-drv', style: top(R2) }, h('div', { class: 'ch07-hd' }, '💽'));
    const lids = [R1, R2].map((y, i) => h('button', { class: 'ch07-lid', style: top(y), t: 'lid' + (i + 1), onclick: () => rawTg.set(true) }, '💽', i ? K.tag('SED') : null));
    const pc = (y) => h('div', { class: 'ch07-pc', style: top(y) }, h('div', { class: 'ch07-hd' }, '💻', K.tag('🔒 ✓', 'safe')));        // what the owner is told — in both rows, always

    const inside = () => {
      f.set('a2', flaw ? { icon: '🐞', kind: 'danger' } : { icon: '🧱', kind: 'meta' }).set('k2', { off: flaw }).setEdge('k2>a2', { off: flaw }).setEdge('a2>p2', { kind: flaw ? 'plain' : 'cipher' });
    };
    const judge = () => {
      const found = flaw && raw && !busy && stored === 'plain';
      drv2.classList.toggle('leak', found);
      if (found) { K.burst(plat2, { kind: 'danger' }); ctx.done(); }
    };
    const row1 = async () => {                              // software: plaintext never leaves the PC
      await Promise.all([f.pulse('d1>a1', { n: 4, ms: 500, r: 6 }), f.pulse('k1>a1', { ms: 400 })]);
      await f.pulse('a1>p1', { n: 4, ms: 900, r: 6 });
      await sweep(ctx, plat1, sw.cipher, (s) => C.xts.encrypt(sect(sw.plain, s), DEK1, DEK2, s), 'cipher', 'cipher');
    };
    const row2 = async () => {                              // SED: plaintext goes down the cable; what happens next is the firmware's business
      const from = stored, cur = from === 'plain' ? sed.plain : sed.cipher;
      await f.pulse('d2>a2', { n: 4, ms: 900, r: 6 });
      if (!flaw) await f.pulse('k2>a2', { ms: 300 });
      await f.pulse('a2>p2', { n: 4, ms: 400, r: 6 });
      stored = flaw ? 'plain' : 'cipher';
      await sweep(ctx, plat2, cur, (s) => (flaw ? sect(sed.plain, s) : C.xts.encrypt(sect(sed.plain, s), SED1, SED2, s)), from, stored);
    };
    async function write(rows) {
      busy = true;
      hold(true, save, flawTg);
      drv2.classList.remove('leak');
      await Promise.all(rows.map((r) => r()));
      busy = false;
      hold(false, save, flawTg);
      judge();
    }
    const save = K.button('저장', () => { if (!busy) write([row1, row2]); }, { icon: '💾', kind: 'primary', t: 'save' });
    const flawTg = K.toggle('🐞 펌웨어 결함', false, (v) => {
      flaw = v;
      inside();
      write([row2]);                                        // the user notices nothing: same cable, same 🔒 ✓
    }, { t: 'flaw', kind: 'danger' });
    const rawTg = K.toggle('RAW 👁', false, (v) => {
      raw = v;
      lids.forEach((l) => l.classList.toggle('open', raw));
      judge();
    }, { t: 'raw', kind: 'danger' });

    ctx.stage.append(h('div', { class: 'ch07-s5' },
      pc(R1), pc(R2), h('div', { class: 'ch07-drv', style: top(R1) }, h('div', { class: 'ch07-hd' }, '💽')), drv2,
      [R1, R2].map((y) => h('div', { class: 'ch07-cable', style: { top: y - 15 + 'px' } })),
      h('div', { class: 'ch07-ghost', style: { left: '285px', top: R2 + 'px' } }), h('div', { class: 'ch07-ghost', style: { left: '660px', top: R1 + 'px', zIndex: 1 } }),
      f, h('div', { class: 'ch07-plat', style: { top: R1 - 97 + 'px' } }, plat1), h('div', { class: 'ch07-plat', style: { top: R2 - 97 + 'px' } }, plat2), lids));
    ctx.dock.append(save, flawTg, rawTg);
    inside();
  }

  Lab.chapter({
    id: 'boot', num: 7, group: 2, icon: '🚀', title: '부팅·TPM',
    scenes: [
      { id: 'chain', title: '부팅', mission: '부팅을 완주하라', insight: '여는 코드는 잠글 수 없다', mount: sceneChain },
      { id: 'measure', title: '측정', mission: '지문을 맞춰 키를 받아라', insight: 'PCR = 부팅 과정의 지문', mount: sceneMeasure },
      { id: 'evilmaid', title: '이블 메이드', mission: '변조를 TPM으로 잡아라', insight: '변조되면 지문이 달라진다', mount: sceneEvil },
      { id: 'pin', title: 'PIN', mission: '세 공격을 모두 막아라', insight: '자동 잠금 해제는 도둑에게도 자동', mount: scenePin },
      { id: 'who', title: '누가?', mission: '잠긴 척하는 드라이브 찾기', insight: '암호화하는 쪽을 믿어야 한다', mount: sceneWho },
    ],
  });
})();
