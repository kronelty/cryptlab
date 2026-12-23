/* 10 · 삭제·숨김 — getting rid of data, and hiding that it exists.
   1 wipe     overwriting 1 TB takes hours, and an SSD keeps stale copies in spare cells no sector number reaches
   2 crypto   crypto-erase: the 🧿 chip holding the 32-byte wrapped DEK erases it and every sector is noise for good — the right password included
   3 hidden   a hidden volume sits in the free space of an outer one; free space is noise either way, so nobody can show it is there
   4 clobber  mounted with the outer password only, the system writes straight through the hidden volume; both passwords fence it off
   5 layers   one disk key (FDE) versus per-file keys by protection class (FBE), over the four device states
   Toy formats, computed for real with C:
     KEK = PBKDF2-HMAC-SHA256(password, salt) · slot = AES-XTS(DEK, KEK) · sectors = AES-XTS(plain, DEK, sector#) */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch10', `
    .ch10-pop { animation: ch10pop .4s; }
    @keyframes ch10pop { 0% { transform: scale(.82); } 55% { transform: scale(1.1); } }
    .ch10-flash { animation: ch10flash .55s; }
    @keyframes ch10flash { 0% { filter: brightness(3.4) saturate(0); } }
    .ch10-root { width: 1012px; gap: 18px; }
    .ch10-mark { width: 20px; flex: none; text-align: center; font: 900 18px/1 var(--mono); color: var(--c, var(--mute)); }

    /* 1 · wipe */
    .ch10-timer { width: 226px; align-items: center; gap: 10px; padding: 16px 12px; }
    .ch10-ring { position: relative; width: 190px; height: 190px; }
    .ch10-ring svg { display: block; transform: rotate(-90deg); }
    .ch10-ring circle { fill: none; stroke-width: 12; }
    .ch10-ring .bg { stroke: var(--line); }
    .ch10-ring .fg { stroke: var(--text); stroke-linecap: round; filter: drop-shadow(0 0 6px rgba(228, 236, 249, .55)); }
    .ch10-clock { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
    .ch10-clock span:first-child { font-size: 22px; line-height: 1; }
    .ch10-clock b { font: 700 30px var(--mono); }
    .ch10-clock span:last-child { font: 13px var(--mono); color: var(--dim); }
    .ch10-of { font: 700 15px var(--mono); color: var(--dim); }
    .ch10-ssd { transition: border-color .25s, box-shadow .25s; }
    .ch10-ssd.scope { border-color: var(--danger); box-shadow: 0 0 22px color-mix(in srgb, var(--danger) 30%, transparent); }
    .ch10-head { position: absolute; left: 0; top: 0; width: 3px; height: 3px; z-index: 2; pointer-events: none; background: #fff; box-shadow: 0 0 9px 4px #fff; }
    .ch10-sparehd { display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; color: var(--mute); transition: color .25s; }
    .ch10-sparehd::before, .ch10-sparehd::after { content: ""; flex: 1; border-top: 1px dashed var(--line); }
    .ch10-spare { display: flex; width: 386px; border-radius: 6px; border: 1px dashed var(--line); transition: border-color .25s; }
    .ch10-cell { width: 48px; height: 48px; flex: none; position: relative; cursor: default; transition: transform .12s;
      background: repeating-linear-gradient(45deg, #131c2e 0 5px, #0b111d 5px 10px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06); }
    .ch10-cell .px { border: 0; border-radius: 0; visibility: hidden; }
    .ch10-ssd.scope .ch10-sparehd { color: var(--danger); }
    .ch10-ssd.scope .ch10-spare { border-color: var(--danger); }
    .ch10-ssd.scope .ch10-cell .px { visibility: visible; }
    .ch10-cell.hot { cursor: pointer; z-index: 1; outline: 2px solid var(--plain); animation: ch10hot 1s ease-in-out infinite; }
    .ch10-cell.hot:hover { transform: scale(1.14); }
    @keyframes ch10hot { 50% { box-shadow: 0 0 20px 3px var(--plain); } }
    .ch10-cell.gone .px { opacity: .12; }
    .ch10-ev { align-items: center; width: 226px; }
    .ch10-ev b { font: 700 20px var(--mono); color: var(--danger); }

    /* 2 · crypto */
    .ch10-chip rect { fill: color-mix(in srgb, var(--meta) 7%, transparent); stroke: var(--meta); stroke-width: 2; }
    .ch10-chip line { stroke: var(--meta); stroke-width: 3; }
    .ch10-chip text { font-size: 24px; text-anchor: middle; dominant-baseline: central; }
    .ch10-se { font-size: 30px; line-height: 1; }
    .ch10-vtag { position: absolute; left: 18px; bottom: 19px; font-size: 22px; line-height: 1; }
    .ch10-keycard { width: 320px; align-items: center; gap: 12px; cursor: pointer; transition: border-color .2s, box-shadow .2s; }
    .ch10-keycard:hover { border-color: var(--danger); box-shadow: 0 0 20px color-mix(in srgb, var(--danger) 40%, transparent); }
    .ch10-keycard.dead { cursor: default; border-color: var(--line); box-shadow: none; }
    .ch10-khead { display: flex; align-items: center; gap: 12px; font-size: 20px; font-weight: 800; color: var(--key); }
    .ch10-khead .mono { font-size: 14px; color: var(--dim); }
    .ch10-bigkey { font-size: 58px; line-height: 1; filter: drop-shadow(0 0 12px var(--key)); }
    .ch10-keycard.dead .ch10-khead { color: var(--mute); }
    .ch10-keycard.dead .ch10-bigkey { filter: none; }
    .ch10-race { width: 286px; gap: 18px; padding: 16px; }
    .ch10-watch { font: 700 30px var(--mono); text-align: center; color: var(--dim); }
    .ch10-lane { display: grid; grid-template-columns: 46px 1fr 74px; align-items: center; gap: 6px 8px; }
    .ch10-lane > span:first-child { font-size: 34px; line-height: 1; grid-row: 1 / span 2; }
    .ch10-lane b { grid-column: 2 / 4; font: 800 28px var(--font); line-height: 1; min-height: 28px; color: var(--dim); }
    .ch10-lane .mono { font-size: 12px; color: var(--dim); text-align: right; }
    .ch10-track { height: 14px; border-radius: 7px; background: var(--line); overflow: hidden; }
    .ch10-track i { display: block; height: 100%; width: 0; border-radius: 7px; background: var(--dim); }
    .ch10-lane.run .ch10-track i { min-width: 3px; background: var(--text); }
    .ch10-lane.won b { color: var(--safe); }
    .ch10-lane.won .ch10-track i { background: var(--safe); box-shadow: 0 0 10px var(--safe); }
    .ch10-lane.won .mono { color: var(--safe); }

    /* 3 · hidden */
    .ch10-hleft { width: 286px; gap: 14px; }
    .ch10-pw { display: grid; grid-template-columns: 30px 1fr 22px; align-items: center; gap: 6px; width: 100%; padding: 13px 12px; border-radius: 12px; text-align: left;
      background: var(--panel); border: 1px solid var(--line); transition: all .15s; }
    .ch10-pw:hover { border-color: var(--plain); transform: translateX(4px); }
    .ch10-pw.on { border-color: var(--plain); background: var(--panel2); }
    .ch10-pw > span:first-child { font-size: 22px; line-height: 1; }
    .ch10-pw b { font: 700 17px var(--mono); color: var(--plain); }
    .ch10-busy .ch10-pw { pointer-events: none; }
    .ch10-busy .ch10-pw:not(.on) { opacity: .4; }
    .ch10-slot { display: flex; align-items: center; gap: 6px; padding: 6px 4px; border-radius: 10px; border: 1px solid transparent; transition: border-color .2s, box-shadow .2s; }
    .ch10-slot.ok { border-color: var(--safe); box-shadow: 0 0 14px color-mix(in srgb, var(--safe) 45%, transparent); }
    .ch10-slot.no { border-color: color-mix(in srgb, var(--danger) 60%, transparent); }
    .ch10-sico { width: 34px; flex: none; font-size: 22px; line-height: 1; text-align: center; white-space: nowrap; }
    .ch10-sico sub { font: 700 11px var(--mono); color: var(--dim); }
    .ch10-box { display: flex; align-items: stretch; gap: 5px; }
    .ch10-br { width: 15px; position: relative; border: 3px solid var(--line); border-right: 0; border-radius: 9px 0 0 9px; color: var(--mute); transition: all .25s; }
    .ch10-br.r { border-right: 3px solid var(--line); border-left: 0; border-radius: 0 9px 9px 0; }
    .ch10-br::after { content: attr(data-l); position: absolute; top: 50%; left: -11px; width: 19px; height: 19px; margin-top: -10px; border-radius: 50%; display: grid; place-items: center;
      font: 800 11px/1 var(--mono); background: var(--panel); border: 2px solid currentColor; }
    .ch10-br.r::after { left: auto; right: -11px; }
    .ch10-br.on { border-color: var(--plain); color: var(--plain); filter: drop-shadow(0 0 6px var(--plain)); }
    .ch10-brcol { display: flex; flex-direction: column; }
    .ch10-brcol > * { flex: 1; }
    .ch10-brcol.none { visibility: hidden; }
    .ch10-pxwrap { position: relative; line-height: 0; }
    .ch10-freetag { position: absolute; left: 50%; top: 75%; transform: translate(-50%, -50%); line-height: 1.35; font-size: 13px; padding: 4px 12px; background: rgba(9, 13, 21, .82); }
    .ch10-q { display: grid; place-items: center; font: 900 54px/1 var(--mono); color: var(--danger); text-shadow: 0 0 12px #000, 0 0 4px #000; border-style: dashed; }
    .ch10-pair { display: flex; align-items: center; gap: 8px; }
    .ch10-pair .meter { min-width: 0; flex: 1; }
    .ch10-pair .meter > span:first-child { color: var(--mute); }
    .ch10-pair .meter.cur > span:first-child { color: var(--text); }
    .ch10-eq { width: 30px; height: 30px; flex: none; border-radius: 50%; display: grid; place-items: center; font: 900 20px/1 var(--mono); color: #0a0e16; background: var(--safe); box-shadow: 0 0 12px var(--safe); }
    .ch10-eq:empty { visibility: hidden; }

    /* 4 · clobber */
    .ch10-cleft { width: 180px; gap: 14px; }
    .ch10-file { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; padding: 16px 12px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); transition: all .15s; }
    .ch10-file:hover { border-color: var(--plain); transform: translateX(4px); }
    .ch10-file > span:first-child { font-size: 46px; line-height: 1; }
    .ch10-chunks { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; width: 100px; }
    .ch10-chunk { width: 20px; height: 20px; border-radius: 5px; background: var(--plain); box-shadow: 0 0 6px var(--plain); transition: opacity .2s; }
    .ch10-chunk.gone { opacity: .15; box-shadow: none; }
    .ch10-gridwrap { position: relative; }
    .ch10-fence { position: absolute; left: -6px; right: -6px; bottom: -6px; top: 158px; border-radius: 10px; pointer-events: none; z-index: 3; transition: border-color .25s, box-shadow .25s, background .25s;
      border: 2px dashed color-mix(in srgb, var(--meta) 30%, transparent); }
    .ch10-fence::after { content: "🛡"; position: absolute; left: 50%; top: -19px; margin-left: -15px; font-size: 28px; line-height: 1; opacity: 0; transition: opacity .25s; }
    .ch10-fence.on { border: 2px solid var(--safe); background: color-mix(in srgb, var(--safe) 7%, transparent); box-shadow: 0 0 18px color-mix(in srgb, var(--safe) 60%, transparent), inset 0 0 14px color-mix(in srgb, var(--safe) 30%, transparent); }
    .ch10-fence.on::after { opacity: 1; }
    .ch10-tcol { justify-content: space-between; }
    .ch10-mount { gap: 14px; padding: 14px; }
    .ch10-keys { display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 22px; }
    .ch10-kchip { display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px; font-size: 18px; line-height: 1; transition: all .25s;
      border: 1px solid var(--plain); background: color-mix(in srgb, var(--plain) 16%, var(--panel)); }
    .ch10-kchip b { font: 700 14px var(--mono); color: var(--plain); }
    .ch10-kchip.off { border: 1px dashed var(--line); background: none; opacity: .4; filter: grayscale(1); }
    .ch10-plus { color: var(--mute); font-weight: 800; }
    .ch10-pwt { text-transform: none; color: var(--plain); }
    .ch10-truth { transition: border-color .25s; }
    .ch10-truth.safe { border-color: var(--safe); }

    /* 5 · layers */
    .ch10-dev { flex-direction: row; align-items: center; gap: 20px; padding: 18px; }
    .ch10-phone { width: 116px; height: 216px; flex: none; position: relative; border-radius: 24px; border: 3px solid #33415f; display: grid; place-items: center; font-size: 50px; line-height: 1;
      background: linear-gradient(160deg, #1a2540, #0e1526); transition: background .3s, box-shadow .3s; }
    .ch10-phone::before { content: ""; position: absolute; top: 9px; left: 50%; width: 36px; height: 6px; margin-left: -18px; border-radius: 3px; background: #33415f; }
    .ch10-phone[data-s="off"] { background: #04060a; }
    .ch10-phone[data-s="use"] { background: linear-gradient(160deg, #33497c, #1a294a); box-shadow: 0 0 22px rgba(130, 160, 230, .35); }
    .ch10-shelf { display: grid; grid-template-columns: 70px 92px 384px; gap: 10px; }
    .ch10-ckey { grid-column: 1; display: grid; place-items: center; font-size: 30px; line-height: 1; border-radius: 14px; opacity: .3; filter: grayscale(1); transition: all .25s;
      border: 2px dashed color-mix(in srgb, var(--key) 45%, var(--line)); }
    .ch10-ckey.on { opacity: 1; filter: none; border-style: solid; border-color: var(--key); background: color-mix(in srgb, var(--key) 18%, var(--panel)); box-shadow: 0 0 16px color-mix(in srgb, var(--key) 55%, transparent); }
    .ch10-ckey.big { grid-row: 1 / span 3; font-size: 46px; }
    .ch10-shelf.fde .ch10-ckey:not(.big), .ch10-shelf.fbe .ch10-ckey.big { display: none; }
    .ch10-cls { grid-column: 2; display: flex; align-items: center; font-size: 13px; font-weight: 700; color: var(--dim); }
    .ch10-shelf.fde .ch10-cls { visibility: hidden; }
    .ch10-frow { grid-column: 3; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 10px; padding: 11px; min-height: 88px; border-radius: 14px; border: 1px solid var(--line); background: var(--bg2); }
    .ch10-f { width: 64px; height: 64px; flex: none; position: relative; border-radius: 14px; display: grid; place-items: center; font-size: 32px; line-height: 1; transition: background .25s, border-color .25s, transform .12s;
      background: color-mix(in srgb, var(--c) 16%, #0c1220); border: 1px solid color-mix(in srgb, var(--c) 70%, transparent); }
    .ch10-f.open { box-shadow: 0 0 12px color-mix(in srgb, var(--plain) 35%, transparent); }
    .ch10-f:hover { transform: translateY(-3px); }
    .ch10-f::before { content: attr(data-i); transition: filter .25s, opacity .25s; }
    .ch10-f:not(.open)::before { filter: grayscale(1) blur(3px); opacity: .4; }
    .ch10-f::after { content: "🔒"; position: absolute; right: -6px; bottom: -6px; font-size: 18px; }
    .ch10-f.open::after { content: "🔓"; }
    .ch10-fk { position: absolute; left: -5px; top: -5px; width: 15px; height: 15px; border-radius: 50%; display: none; background: var(--key); border: 2px solid var(--bg2); box-shadow: 0 0 7px var(--key); }
    .ch10-shelf.fbe .ch10-fk { display: block; }
    .ch10-thief { align-items: center; gap: 12px; padding: 16px; }
    .ch10-thief > span { font-size: 44px; line-height: 1; }
    .ch10-thief > b { font: 700 22px var(--mono); color: var(--danger); }
    .ch10-loots { position: relative; display: grid; grid-template-columns: repeat(3, 64px); gap: 8px; }
    .ch10-loot { width: 64px; height: 64px; border-radius: 14px; display: grid; place-items: center; font-size: 32px; line-height: 1;
      background: color-mix(in srgb, var(--c) 16%, #0c1220); border: 1px solid color-mix(in srgb, var(--c) 70%, transparent); }
    .ch10-loot.open::before { content: attr(data-i); }
    .ch10-loot small { display: none; font: 700 12px var(--mono); color: var(--meta); }
    .ch10-loot.meta { border-style: dashed; }
    .ch10-loot.meta small { display: block; }
    .ch10-veil { position: absolute; inset: -1px; line-height: 0; }
    .ch10-veil .px { border-radius: 14px; }
  `);

  // ── the toy volume format ──
  const k1 = (k) => k.subarray(0, 16), k2 = (k) => k.subarray(16, 32);
  const kdf = (pw, salt) => C.pbkdf2(C.utf8(pw), salt, 120, 32);
  const wrap = (dek, kek) => C.xts.encrypt(dek, k1(kek), k2(kek), 0);
  const unwrap = (box, kek) => C.xts.decrypt(box, k1(kek), k2(kek), 0);
  const digest = (dek) => C.sha256(dek).subarray(0, 8);
  const seal = (plain, key) => C.xts.encryptDisk(plain, k1(key), k2(key));
  const unseal = (cipher, key) => C.xts.decryptDisk(cipher, k1(key), k2(key));
  const hx = (b, n = 5) => C.hex(b.subarray(0, n), ' ') + '…';
  const hms = (s) => { s = Math.floor(s); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const pop = (el) => K.kick(el, 'ch10-pop');
  const ZERO = new Uint8Array(32), SEC = K.geo.SECTOR;
  const WIPE_SEC = 10800;                                               // overwriting 1 TB at ≈ 93 MB/s: three hours
  /** sector (8×8 tiles) that pixel i of a 128-wide raster belongs to */
  const sectorOf = (i) => ((i >> 11) << 3) + ((i & 127) >> 4);
  /** raster position of disk byte d */
  const xyOf = (d) => { const r = K.img.blockRect(d >> 4), k = d & 15; return [r.x + (k & 3), r.y + (k >> 2)]; };
  /** the 16×16 tile of sector s, cut out of a 128-wide raster */
  const tileOf = (raster, s) => {
    const r = K.img.sectorRect(s), o = new Uint8Array(256);
    for (let y = 0; y < 16; y++) o.set(raster.subarray((r.y + y) * 128 + r.x, (r.y + y) * 128 + r.x + 16), y * 16);
    return o;
  };
  /** write sectors of `src` into `shown` a couple per frame and repaint — the picture opens (or rots) sector by sector */
  async function sweep(ctx, px, shown, kinds, sectors, src, kind) {
    for (let n = 0; n < sectors.length; n++) {
      const s = sectors[n];
      shown.set(src.subarray(s * SEC, s * SEC + SEC), s * SEC);
      kinds[s] = kind(s);
      if (n % 2 || n === sectors.length - 1) { px.update(K.img.fromDisk(shown), (i) => kinds[sectorOf(i)]); await ctx.sleep(16); }
    }
  }

  // two 128×64 pictures for the hidden-volume container: the decoy (two snapshots) and the secret
  let halves = null;
  function halfArt() {
    if (halves) return halves;
    const decoy = new Uint8Array(128 * 64);
    ['penguin', 'face'].forEach((name, j) => {
      const src = K.art(name);
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) decoy[y * 128 + j * 64 + x] = src[y * 2 * 128 + x * 2];
    });
    const cv = h('canvas', { width: 128, height: 64 }), g = cv.getContext('2d', { willReadFrequently: true });
    g.fillStyle = 'rgb(18,18,18)';
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = 'rgb(250,250,250)';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    [['TOP', 17], ['SECRET', 47]].forEach(([s, y]) => {
      g.font = '900 28px Arial Black, Arial, sans-serif';
      g.font = `900 ${Math.floor(28 * Math.min(1, 118 / g.measureText(s).width))}px Arial Black, Arial, sans-serif`;
      g.fillText(s, 64, y);
    });
    const d = g.getImageData(0, 0, 128, 64).data, secret = new Uint8Array(128 * 64);
    for (let i = 0; i < secret.length; i++) secret[i] = K.quant(d[i * 4]);
    return (halves = { decoy, secret });
  }

  /** the canonical pipeline 🔤 → ⚙️(+🧂) → 🗝 → 📦 → 🔑 → 💽 with helpers that walk a key along it */
  function pipeline(ctx) {
    const y = 44, xs = [64, 238, 412, 586, 760, 934];
    const f = K.flow({
      w: 1000, h: 170, t: 'pipe',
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
    // 📦 and 🔑 live in a 🧿 chip (secure element / drive controller), not on the flash: its erase leaves no stale copy behind
    const pins = [];
    for (let x = 546; x <= 806; x += 26) pins.push(K.s('line', { x1: x, y1: -3, x2: x, y2: 3 }), K.s('line', { x1: x, y1: 106, x2: x, y2: 112 }));
    f.insertBefore(K.s('g', { class: 'ch10-chip' }, pins, K.s('rect', { x: 524, y: 3, width: 298, height: 103, rx: 12 }), K.s('text', { x: 673, y: 128 }, '🧿')), f.firstChild);
    const go = (id, o) => ctx.live(f.pulse(id, Object.assign({ ms: 400 }, o)));
    f.calm = () => {
      ['pw', 'kdf', 'kek', 'dek', 'disk'].forEach((id) => f.set(id, { hot: false, off: false }));
      f.set('slot', { hot: false, kind: 'cipher', icon: '📦' }).set('kek', { sub: '' }).set('dek', { sub: '' });
      f.setEdge('slot>dek', { off: false }).setEdge('dek>disk', { off: false });
    };
    f.toSlot = async (kek) => {
      f.set('pw', { hot: true });
      await Promise.all([go('pw>kdf'), go('salt>kdf')]);
      f.set('kdf', { hot: true });
      await go('kdf>kek', { n: 2 });
      f.set('kek', { hot: true, sub: hx(kek) });
      await go('kek>slot', { n: 2 });
    };
    f.toDisk = async (dek) => {
      f.set('slot', { hot: true, kind: 'safe' });
      await go('slot>dek', { n: 2 });
      f.set('dek', { hot: true, sub: hx(dek) });
      await go('dek>disk', { n: 3 });
      f.set('disk', { hot: true });
    };
    /** the slot holds nothing that the KEK could open: the chain ends there */
    f.jam = (icon) => {
      f.set('slot', { hot: true, kind: 'danger', icon: icon || '📦' }).set('dek', { off: true, sub: '' }).set('disk', { off: true });
      f.setEdge('slot>dek', { off: true }).setEdge('dek>disk', { off: true });
    };
    f.lit = (kek, dek) => {
      ['pw', 'kdf', 'kek', 'dek', 'disk'].forEach((id) => f.set(id, { hot: true }));
      f.set('slot', { hot: true, kind: 'safe' }).set('kek', { sub: hx(kek) }).set('dek', { sub: hx(dek) });
    };
    return f;
  }

  // ── 1. overwriting: three hours for 1 TB, and the spare cells never get a turn ──
  function sceneWipe(ctx) {
    const DISK = K.geo.DISK, S = 3, art = K.art('penguin'), plain = K.img.toDisk(art);
    // the flash chip has more cells than the OS has sector numbers; these spare cells still hold stale copies of four sectors (the face)
    const SPARE = [-1, 27, 19, -1, 28, -1, -1, 20], LEFT = SPARE.filter((s) => s >= 0).length;
    let disk = plain.slice(), pos = 0, t = 0, running = false, speed = 1, scope = false, gen = 0, placed = 0;
    const found = new Set(), got = new Uint8Array(DISK);

    const px = K.pixels(art, { scale: S, grid: 16, t: 'disk' });
    const box = px.box(0, 0, 16, 16, 'text'), head = h('i', { class: 'ch10-head' });
    px.appendChild(head);
    const cells = SPARE.map((s, i) => h('button', { class: 'ch10-cell', t: 'spare-' + i, onclick: () => pick(i) },
      K.pixels(s < 0 ? new Uint8Array(256) : tileOf(art, s), { w: 16, h: 16, scale: S })));
    const ssd = K.card({ t: '💽 SSD · 1TB', class: 'ch10-ssd' }, px, h('div', { class: 'ch10-sparehd' }, '예비'), h('div', { class: 'ch10-spare' }, cells));

    const R = 80, LEN = 2 * Math.PI * R;
    const arc = K.s('circle', { class: 'fg', cx: 95, cy: 95, r: R, 'stroke-dasharray': LEN, 'stroke-dashoffset': LEN });
    const time = h('b'), pct = h('span');
    const ring = h('div', { class: 'ch10-ring' }, K.s('svg', { width: 190, height: 190 }, K.s('circle', { class: 'bg', cx: 95, cy: 95, r: R }), arc),
      h('div', { class: 'ch10-clock mono' }, h('span', '⏱'), time, pct));
    const timer = K.card({ class: 'ch10-timer' }, ring, h('div', { class: 'ch10-of' }, '/ ' + hms(WIPE_SEC)));

    const ev = K.pixels(got, { scale: 1.5, grid: 16, t: 'found' }), count = h('b');
    const evCard = K.card({ t: '🦹', kind: 'danger', class: 'ch10-ev' }, ev, count);

    const draw = () => {
      const d = Math.min(DISK - 1, pos), [x, y] = xyOf(d), r = K.img.sectorRect(d >> 8);
      px.update(K.img.fromDisk(disk));
      head.style.transform = `translate(${x * S}px,${y * S}px)`;
      box.style.left = r.x * S + 'px';
      box.style.top = r.y * S + 'px';
      arc.setAttribute('stroke-dashoffset', LEN * (1 - t / WIPE_SEC));
      time.textContent = hms(t);
      pct.textContent = ((100 * pos) / DISK).toFixed(pos < DISK ? 2 : 0) + '%';
    };
    const paint = () => {
      const wiped = pos >= DISK;
      bWipe.disabled = running || wiped;
      ssd.classList.toggle('scope', scope);
      cells.forEach((c, i) => {
        c.classList.toggle('hot', scope && wiped && SPARE[i] >= 0 && !found.has(i));
        c.classList.toggle('gone', found.has(i));
      });
      scopeTg.classList.toggle('pulse', wiped && !scope);
      head.style.display = box.style.display = running ? '' : 'none';
      count.textContent = found.size + '/' + LEFT;
    };
    ctx.frame((dt) => {
      if (!running) return;
      t = Math.min(WIPE_SEC, t + Math.max(0, Math.min(dt, 0.1)) * speed);
      const to = Math.floor((t / WIPE_SEC) * DISK);                     // zeros go down in sector order, byte after byte
      if (to > pos) { disk.fill(0, pos, to); pos = to; }
      draw();
      if (pos >= DISK) { running = false; paint(); pop(ring); }
    });
    async function pick(i) {
      const s = SPARE[i];
      if (!scope) { K.kick(scopeTg); return; }                         // the OS cannot address these cells: only the 🔬 shows them
      if (s < 0 || found.has(i)) return;
      if (pos < DISK) { K.kick(timer); return; }                        // nothing is "left over" before the wipe has finished
      found.add(i);
      paint();
      const id = gen, r = K.img.sectorRect(s), cr = ev.canvas.getBoundingClientRect(), u = cr.width / 128;
      await ctx.fly(cells[i], { left: cr.left + r.x * u, top: cr.top + r.y * u, width: 16 * u, height: 16 * u }, { kind: 'plain', ms: 520 });
      if (id !== gen) return;
      for (let y = 0; y < 16; y++) got.set(art.subarray((r.y + y) * 128 + r.x, (r.y + y) * 128 + r.x + 16), (r.y + y) * 128 + r.x);
      ev.update(got);
      pop(evCard);
      if (++placed === LEFT) { K.burst(evCard, { kind: 'danger', n: 20, spread: 100 }); ctx.done(); }
    }
    const bWipe = K.button('덮어쓰기', () => { if (running || pos >= DISK) return; running = true; paint(); }, { icon: '🧽', kind: 'primary', t: 'wipe' });
    const speedSeg = K.seg([1, 60, 1800].map((v) => ({ value: v, label: '×' + v })), speed, (v) => { speed = v; }, { t: 'speed' });
    const scopeTg = K.toggle('🔬', false, (v) => { scope = v; paint(); }, { t: 'scope', kind: 'danger' });
    const bReset = K.button('', () => {
      gen++;
      disk = plain.slice();
      pos = t = placed = 0;
      running = scope = false;
      found.clear();
      got.fill(0);
      ev.update(got);
      scopeTg.set(false, true);
      draw();
      paint();
    }, { icon: '↺', t: 'reset' });

    ctx.stage.append(timer, ssd, evCard);
    const ff = h('span', { class: 'big', t: 'ff', style: { cursor: 'pointer' }, onclick: () => speedSeg.set(speed === 1 ? 60 : speed === 60 ? 1800 : 1) }, '⏩');
    ctx.dock.append(bWipe, ff, speedSeg, scopeTg, bReset);
    draw();
    paint();
  }

  // ── 2. crypto-erase: 32 bytes instead of a trillion ──
  function sceneCrypto(ctx) {
    const PWD = 'dragon1', S = 2.5, art = K.art('penguin'), plain = K.img.toDisk(art), ALL = Array.from({ length: 64 }, (_, i) => i);
    let v, dead = false, busy = false, t0 = 0;
    const fresh = () => {
      const dek = C.rand(32), salt = C.rand(8), kek = kdf(PWD, salt);
      v = { dek, salt, kek, box: wrap(dek, kek), sum: digest(dek), cipher: seal(plain, dek) };
    };
    fresh();
    const shown = plain.slice(), kinds = new Array(64).fill('plain');

    const flow = pipeline(ctx);
    const keyHex = K.bytes(v.dek, { kind: 'key', size: 'l', cols: 8, t: 'dek' }), keyIco = h('span', { class: 'ch10-bigkey' }, '🔑');
    const keyCard = K.card({ kind: 'key', class: 'ch10-keycard', test: 'key' }, h('div', { class: 'ch10-khead' }, h('span', { class: 'ch10-se' }, '🧿'), keyIco, h('span', 'DEK'), h('span', { class: 'mono' }, '32B')), keyHex);
    keyCard.addEventListener('click', () => destroy());
    const now = K.pixels(art, { scale: S, grid: 16, t: 'view' });
    const cmp = K.compare(K.pixels(art, { scale: S, grid: 16 }), now, { at: 0 }), viewCard = K.card(null, cmp, h('span', { class: 'ch10-vtag' }, '🖥'));
    const lane = (icon) => {
      const l = { bar: h('i'), time: h('b'), pct: h('span', { class: 'mono' }) };
      l.el = h('div', { class: 'ch10-lane' }, h('span', icon), l.time, h('div', { class: 'ch10-track' }, l.bar), l.pct);
      return l;
    };
    const lKey = lane('💥'), lWipe = lane('🧽'), watch = h('div', { class: 'ch10-watch' });
    const race = K.card({ t: '⏱ 1TB', class: 'ch10-race' }, watch, lKey.el, lWipe.el);

    const draw = () => now.update(K.img.fromDisk(shown), (i) => kinds[sectorOf(i)]);
    const lock = () => { shown.set(v.cipher); kinds.fill('cipher'); draw(); cmp.set(0); };
    const paint = () => {
      bDestroy.disabled = busy || dead;
      bOpen.disabled = bReset.disabled = busy;
      bOpen.classList.toggle('pulse', dead && !busy);
      keyCard.classList.toggle('dead', dead);
      keyIco.textContent = dead ? '💥' : '🔑';
      lKey.el.className = 'ch10-lane' + (dead ? ' won' : '');
      lKey.time.textContent = dead ? '0.01초' : '';
      lKey.bar.style.width = dead ? '100%' : '0';
      lKey.pct.textContent = dead ? '100%' : '0%';
      lWipe.el.className = 'ch10-lane' + (dead ? ' run' : '');
      lWipe.time.textContent = K.fmt.time(WIPE_SEC);
      if (!dead) { lWipe.bar.style.width = '0'; lWipe.pct.textContent = '0%'; watch.textContent = hms(0); }
    };
    // from the moment the key is gone, an overwrite started at the same instant keeps crawling in real time
    ctx.frame(() => {
      if (!dead) return;
      const e = (performance.now() - t0) / 1000, p = Math.min(1, e / WIPE_SEC) * 100;
      watch.textContent = hms(e);
      lWipe.bar.style.width = p + '%';
      lWipe.pct.textContent = p.toFixed(3) + '%';
    });

    function destroy() {
      if (busy || dead) return;
      dead = true;
      t0 = performance.now();
      v.box.fill(0);                                                    // the whole job: the 🧿 chip erases the 32-byte slot it holds (no spare copies there)
      keyHex.update(ZERO, { kind: 'free' });
      K.kick(keyCard);
      K.burst(keyHex, { kind: 'key', n: 46, spread: 200 });
      lock();                                                           // no DEK → all 64 sectors are noise in the same instant
      K.kick(viewCard, 'ch10-flash');
      flow.calm();
      flow.jam('💥');
      flow.set('slot', { sub: hx(v.box) });
      paint();
      pop(lKey.el);
    }
    async function boot() {
      if (busy) return;
      busy = true;
      paint();
      lock();
      flow.calm();
      if (dead) flow.set('slot', { icon: '💥' });
      const kek = kdf(PWD, v.salt), cand = unwrap(v.box, kek), ok = C.eq(digest(cand), v.sum);
      await flow.toSlot(kek);
      if (ok) {
        await flow.toDisk(cand);
        await sweep(ctx, now, shown, kinds, ALL, unseal(v.cipher, cand), () => 'plain');
      } else {                                                          // right password, right KEK — and an empty box
        flow.jam('💥');
        keyHex.update(cand, { kind: 'meta' });                          // what "unwrapping" 32 zero bytes gives: garbage, not the DEK
        shown.set(unseal(v.cipher, cand));                              // and what that garbage makes of the disk: other noise
        draw();
        K.kick(viewCard);
        K.kick(keyCard);
      }
      busy = false;
      paint();
      if (!ok) ctx.done();
    }
    const bDestroy = K.button('키 파기', () => destroy(), { icon: '💥', kind: 'danger', t: 'destroy' });
    const bOpen = K.button('열기', () => boot(), { icon: '🔤', kind: 'primary', t: 'open' });
    const bReset = K.button('', () => {
      if (busy) return;
      fresh();
      dead = false;
      keyHex.update(v.dek, { kind: 'key' });
      shown.set(plain);
      kinds.fill('plain');
      draw();
      flow.calm();
      flow.set('salt', { sub: hx(v.salt, 4) }).set('slot', { sub: hx(v.box) }).lit(v.kek, v.dek);
      paint();
    }, { icon: '↺', t: 'reset' });

    flow.set('pw', { sub: PWD }).set('salt', { sub: hx(v.salt, 4) }).set('slot', { sub: hx(v.box) }).lit(v.kek, v.dek);
    ctx.stage.append(K.col({ class: 'ch10-root center' }, flow, K.row({ style: { gap: '20px' } }, keyCard, viewCard, race)));
    ctx.dock.append(bDestroy, bOpen, bReset);
    paint();
  }

  // ── 3. a hidden volume: the second password opens what looks like free space ──
  function sceneHidden(ctx) {
    // toy container: 📦1 opens the outer volume (sectors 0–63), 📦2 the hidden one (sectors 32–63). A slot = salt(16) | XTS_KEK(DEK | SHA-256(DEK)[0..16])
    const PW = ['apple', 'zebra9'], HALF = 8192, S = 2.5, { decoy, secret } = halfArt();
    const makeSlot = (pw, dek) => { const salt = C.rand(16), kek = kdf(pw, salt); return C.concat(salt, C.xts.encrypt(C.concat(dek, C.sha256(dek).subarray(0, 16)), k1(kek), k2(kek), 0)); };
    const openSlot = (slot, pw) => {
      const kek = kdf(pw, slot.subarray(0, 16)), p = C.xts.decrypt(slot.subarray(16), k1(kek), k2(kek), 0), dek = p.slice(0, 32);
      return C.eq(p.subarray(32), C.sha256(dek).subarray(0, 16)) ? dek : null;
    };
    const dekA = C.rand(32), dekB = C.rand(32), outerC = seal(K.img.toDisk(decoy), dekA), slotA = makeSlot(PW[0], dekA);
    const WITH = { slots: [slotA, makeSlot(PW[1], dekB)], bytes: C.concat(outerC, seal(K.img.toDisk(secret), dekB)) };
    const WITHOUT = { slots: [slotA, C.rand(64)], bytes: C.concat(outerC, C.rand(HALF)) };           // free space and the unused slot: random fill
    const ent = (b) => C.entropy(b);
    let hidden = true, busy = false, miss = false;                   // miss: the hidden volume was never opened and zebra9 just hit a container without one
    const vol = () => (hidden ? WITH : WITHOUT), did = [false, false], seen = { true: true, false: false };
    const shown = WITH.bytes.slice(), kinds = new Array(64).fill('cipher');

    const pws = PW.map((p, i) => {
      const r = { mark: h('i', { class: 'ch10-mark' }) };
      r.el = h('button', { class: 'ch10-pw', t: 'pw-' + i, onclick: () => open(i) }, h('span', '🔤'), h('b', p), r.mark);
      return r;
    });
    const pwList = K.col({ style: { gap: '10px' } }, pws.map((r) => r.el));
    const peek = (s) => C.concat(s.subarray(0, 8), s.subarray(16, 24));
    const slots = [0, 1].map((i) => {
      const r = { hex: K.bytes(peek(WITH.slots[i]), { kinds: (j) => (j < 8 ? 'tweak' : 'cipher'), cols: 8 }), mark: h('i', { class: 'ch10-mark' }) };
      r.el = h('div', { class: 'ch10-slot' }, h('span', { class: 'ch10-sico' }, '📦', h('sub', String(i + 1))), r.hex, r.mark);
      return r;
    });
    const px = K.pixels(K.img.fromDisk(shown), { kind: 'cipher', scale: S, grid: 16, t: 'view' });
    const brA = h('div', { class: 'ch10-br', data: { l: '1' } }), brB = h('div', { class: 'ch10-br r', data: { l: '2' } }), brCol = h('div', { class: 'ch10-brcol' }, h('i'), brB);
    const freeTag = K.tag('빈 공간', 'meta');
    freeTag.classList.add('ch10-freetag');
    const mView = K.meter({ label: '엔트로피', kind: 'cipher' });
    const boxCard = K.card({ t: '🖥' }, h('div', { class: 'ch10-box' }, brA, h('div', { class: 'ch10-pxwrap' }, px, freeTag), brCol), mView);
    const raw = K.pixels(K.img.fromDisk(WITH.bytes), { kind: 'cipher', scale: 2, grid: 16, t: 'raw' });
    raw.box(0, 64, 128, 64, 'danger').classList.add('ch10-q');
    raw.querySelector('.ch10-q').textContent = '?';
    const mOn = K.meter({ label: '있음', kind: 'cipher' }), mOff = K.meter({ label: '없음', kind: 'cipher' }), eq = h('b', { class: 'ch10-eq' });
    const rawCard = K.card({ t: '🦹 💽 RAW', kind: 'danger' }, raw, h('div', { class: 'ch10-pair' }, K.col({ class: 'grow', style: { gap: '8px' } }, mOn, mOff), eq));

    const paint = () => {
      const e = ent(shown), open = kinds.some((k) => k !== 'cipher');
      mView.set(e / 8, e.toFixed(2), open ? 'plain' : 'cipher');
      brA.classList.toggle('on', kinds[0] === 'plain');
      brB.classList.toggle('on', kinds[63] === 'plain');
      brCol.classList.toggle('none', !hidden);
      freeTag.style.display = kinds[63] === 'free' ? '' : 'none';
      [[mOn, WITH, true], [mOff, WITHOUT, false]].forEach(([m, c, on]) => {
        const x = ent(c.bytes);
        m.set(seen[on] ? x / 8 : 0, seen[on] ? x.toFixed(2) : '');
        m.classList.toggle('cur', hidden === on);
      });
      eq.textContent = seen.true && seen.false ? (ent(WITH.bytes).toFixed(2) === ent(WITHOUT.bytes).toFixed(2) ? '=' : '≈') : '';
      pwList.classList.toggle('ch10-busy', busy);
      tg.classList.toggle('pulse', !busy && (miss || (did[0] && did[1] && !seen.false)));
      bLock.disabled = busy || !open;
    };
    const lock = () => {
      shown.set(vol().bytes);
      kinds.fill('cipher');
      px.update(K.img.fromDisk(shown), 'cipher');
      pws.forEach((r) => { r.el.classList.remove('on'); r.mark.textContent = ''; });
      slots.forEach((r) => { r.el.className = 'ch10-slot'; r.mark.textContent = ''; });
      paint();
    };
    const check = () => { if (did[0] && did[1] && seen.true && seen.false) ctx.done(); };
    async function open(i) {
      if (busy) return;
      busy = true;
      lock();
      pws[i].el.classList.add('on');
      const c = vol();
      let hit = -1, dek = null;
      for (let s = 0; s < 2 && hit < 0; s++) {                          // the same password is tried on each header in turn
        await ctx.fly(pws[i].el, slots[s].el, { kind: 'key', text: '🗝', w: 56, h: 36, ms: 420 });
        dek = openSlot(c.slots[s], PW[i]);
        slots[s].el.classList.add(dek ? 'ok' : 'no');
        slots[s].mark.textContent = dek ? '✓' : '✗';
        slots[s].mark.className = 'ch10-mark ' + (dek ? 'k-safe' : 'k-danger');
        if (dek) hit = s; else { K.kick(slots[s].el); await ctx.sleep(280); }
      }
      pws[i].mark.textContent = hit < 0 ? '✗' : '✓';
      pws[i].mark.className = 'ch10-mark ' + (hit < 0 ? 'k-danger' : 'k-safe');
      if (hit === 0) {                                                  // outer volume: the decoy, and "free space" that decrypts to garbage
        await sweep(ctx, px, shown, kinds, kinds.map((_, s) => s), unseal(c.bytes, dek), (s) => (s < 32 ? 'plain' : 'free'));
      } else if (hit === 1) {                                           // hidden volume: only its own half — it knows nothing of the outer one
        await sweep(ctx, px, shown, kinds, kinds.map((_, s) => s).slice(32), C.concat(c.bytes.subarray(0, HALF), unseal(c.bytes.subarray(HALF), dek)), () => 'plain');
      } else { K.kick(boxCard); miss = !hidden && !did[1]; }
      if (hit >= 0) { did[hit] = true; K.burst(hit ? brB : brA, { kind: 'plain', n: 14 }); }
      busy = false;
      paint();
      check();
    }
    const tg = K.toggle('숨김 볼륨', true, (on) => {
      if (busy) { tg.set(hidden, true); return; }
      hidden = on;
      seen[on] = true;
      miss = false;
      slots[1].hex.update(peek(vol().slots[1]));
      raw.update(K.img.fromDisk(vol().bytes));
      K.kick(raw, 'ch10-flash');
      lock();
      if (seen.true && seen.false) pop(eq);
      check();
    }, { t: 'hidden', kind: 'meta' });
    const bLock = K.button('잠금', () => { if (!busy) lock(); }, { icon: '🔒', t: 'lock' });

    ctx.stage.append(K.col({ class: 'ch10-hleft' }, pwList, K.card({ t: '📇 헤더' }, slots.map((r) => r.el))), boxCard, rawCard);
    ctx.dock.append(tg, bLock);
    paint();
  }

  // ── 4. the outer volume does not know: its writes land in the hidden one ──
  function sceneClobber(ctx) {
    // container: 96 sectors (8 × 12). The outer volume believes all of it is its own; the hidden volume is sectors 32–95 = the 8 × 8 picture on the right
    const N = 96, H0 = 32, PW = ['apple', 'zebra9'];
    const NEW = [{ icon: '📷', n: 6 }, { icon: '🎬', n: 8 }, { icon: '📝', n: 5 }, { icon: '🎧', n: 7 }], OLD = [['🐧', 1, 9], ['📄', 10, 3], ['🎵', 14, 5]];
    const secret = K.img.toDisk(K.art('text:TOP\nSECRET')), dekA = C.rand(32), dekB = C.rand(32), rnd = C.rng(41);
    let box, hid, protect = false, busy = false, turn = 0, hurt = false, chunks = [];
    const bad = new Set();

    const grid = K.sectors({ n: N, cols: 8, size: 38, gap: 3, t: 'grid' });
    const fence = h('div', { class: 'ch10-fence' });
    const chipB = h('span', { class: 'ch10-kchip off' }, '🔤', h('b', PW[1]));
    const meter = K.meter({ label: '💔', kind: 'danger' });
    const mount = K.card({ class: 'ch10-mount' }, h('div', { class: 'ch10-keys' }, h('span', { class: 'ch10-kchip' }, '🔤', h('b', PW[0])), h('span', { class: 'ch10-plus' }, '+'), chipB), meter);
    const truth = K.pixels(K.art('text:TOP\nSECRET'), { scale: 2.5, grid: 16, t: 'truth' });
    const truthCard = K.card({ t: ['🔤 ', h('span', { class: 'mono ch10-pwt' }, PW[1])], class: 'ch10-truth' }, truth);
    const fileIco = h('span'), fileChunks = h('span', { class: 'ch10-chunks' });
    const file = h('button', { class: 'ch10-file', t: 'file', onclick: () => save() }, fileIco, fileChunks);

    const next = () => {
      const f = NEW[turn % NEW.length];
      chunks = Array.from({ length: f.n }, () => h('i', { class: 'ch10-chunk' }));
      fileIco.textContent = f.icon;
      fileChunks.replaceChildren(...chunks);
    };
    const drawTruth = () => truth.update(K.img.fromDisk(hid), (i) => (bad.has(sectorOf(i)) ? 'cipher' : 'plain'));
    const paint = () => {
      bSave.disabled = bReset.disabled = busy;
      fence.classList.toggle('on', protect);
      chipB.classList.toggle('off', !protect);
      truthCard.classList.toggle('safe', protect);
      meter.set(bad.size / 64, bad.size + '/64');
    };
    const init = () => {
      box = C.concat(C.rand(H0 * SEC), seal(secret, dekB));
      hid = secret.slice();
      bad.clear();
      grid.fill((i) => (i ? { kind: 'free', text: '' } : { kind: 'meta', text: '📇' }));
      OLD.forEach(([icon, at, n]) => { for (let k = 0; k < n; k++) grid.set(at + k, { kind: 'plain', text: icon }); });
      drawTruth();
      paint();
    };
    async function save() {
      if (busy) return;
      const free = [];
      for (let i = 0; i < N; i++) if (grid.get(i).kind === 'free') free.push(i);     // what the outer filesystem believes is unused
      if (!free.length) { K.kick(file); return; }
      busy = true;
      paint();
      const f = NEW[turn % NEW.length], picks = rnd.shuffle(free).slice(0, f.n);
      let blocked = 0;
      for (let k = 0; k < picks.length; k++) {
        const s = picks[k], j = s - H0;
        chunks[k].classList.add('gone');
        await ctx.fly(chunks[k], grid.cell(s), { kind: 'plain', text: f.icon, ms: 250 });
        if (protect && j >= 0) {                                        // both passwords given: the driver knows the region and refuses the write
          blocked++;
          grid.set(s, { kind: 'safe', text: '🛡', pop: true });
          K.kick(fence);
          ctx.after(420, () => { if (grid.get(s).kind === 'safe') grid.set(s, { kind: 'free', text: '' }); });
          continue;
        }
        grid.set(s, { kind: 'plain', text: f.icon, pop: true });
        box.set(C.xts.encrypt(rnd.bytes(SEC), k1(dekA), k2(dekA), s), s * SEC);     // the outer volume's ciphertext goes into the sector
        if (j < 0) continue;
        hid.set(C.xts.decrypt(box.subarray(s * SEC, s * SEC + SEC), k1(dekB), k2(dekB), j), j * SEC);   // …which the hidden key now decrypts to garbage
        bad.add(j);
        hurt = true;
        drawTruth();
        const r = K.img.sectorRect(j), mark = truth.box(r.x, r.y, 16, 16, 'danger');
        ctx.after(650, () => mark.remove());
        K.kick(truthCard);
        paint();
      }
      turn++;
      next();
      busy = false;
      paint();
      if (protect && blocked) {
        K.burst(truthCard, { kind: 'safe', n: 22, spread: 120 });
        if (hurt) ctx.done();
      }
    }
    const bSave = K.button('미끼 저장', () => save(), { icon: '💾', kind: 'primary', t: 'save' });
    const guard = K.toggle('🛡 보호', false, (v) => {
      if (busy) { guard.set(protect, true); return; }
      protect = v;
      paint();
      if (v) { pop(chipB); K.burst(fence, { kind: 'safe', n: 18, spread: 150 }); }
    }, { t: 'guard', kind: 'safe' });
    const bReset = K.button('', () => { if (!busy) init(); }, { icon: '↺', t: 'reset' });

    ctx.stage.append(K.col({ class: 'ch10-cleft' }, file),
      K.row({ class: 'stretch', style: { gap: '20px' } },
        K.card({ t: ['🖥 ', h('span', { class: 'mono ch10-pwt' }, PW[0])] }, h('div', { class: 'ch10-gridwrap' }, grid, fence)),
        K.col({ class: 'ch10-tcol' }, mount, truthCard)));
    ctx.dock.append(bSave, guard, bReset);
    next();
    init();
  }

  // ── 5. one key for the disk, or a key per file ──
  function sceneLayers(ctx) {
    const CLS = ['항상', '첫 해제 후', '잠금 시 보호'], SCREEN = { off: '', bfu: '🔐', lock: '🔒', use: '👆' };
    const files = [['alarm', '⏰', 0, '4KB'], ['call', '📞', 0, '9KB'], ['photo', '📷', 1, '3MB'], ['chat', '💬', 1, '80KB'], ['music', '🎵', 1, '7MB'],
      ['map', '🗺️', 1, '1MB'], ['mail', '✉️', 1, '32KB'], ['bank', '🏦', 1, '6KB'], ['card', '💳', 1, '2KB']].map(([id, icon, cls, size]) => ({ id, icon, cls, size }));
    let mode = 'fde', state = 'lock', first = true;
    // is key k in RAM?  FDE: the one disk key, from the first unlock until power-off.  FBE: class 0 from boot, class 1 from the first unlock, class 2 only while unlocked
    const keyIn = (k) => (mode === 'fde' ? state === 'lock' || state === 'use' : state === 'use' || (state === 'lock' && k < 2) || (state === 'bfu' && k === 0));

    const phone = h('div', { class: 'ch10-phone' });
    const bigKey = h('div', { class: 'ch10-ckey big' }, '🔑');
    const keys = CLS.map((_, k) => h('div', { class: 'ch10-ckey', style: { gridRow: k + 1 } }, '🔑'));
    const rows = CLS.map((_, k) => h('div', { class: 'ch10-frow', style: { gridRow: k + 1 } }));
    const shelf = h('div', { class: 'ch10-shelf' }, bigKey, keys, CLS.map((name, k) => h('div', { class: 'ch10-cls', style: { gridRow: k + 1 } }, name)), rows);
    files.forEach((f) => {
      f.el = h('button', { class: 'ch10-f', t: 'file-' + f.id, data: { i: f.icon }, onclick: () => move(f) }, h('i', { class: 'ch10-fk' }));
      f.loot = h('div', { class: 'ch10-loot', data: { i: f.icon } }, h('small', f.size));
      rows[f.cls].appendChild(f.el);
    });
    const veil = h('div', { class: 'ch10-veil' }, K.pixels(C.rng(9).bytes(52 * 52), { w: 52, h: 52, scale: 4, kind: 'cipher' }));
    const count = h('b');
    const thief = K.card({ kind: 'danger', class: 'ch10-thief' }, h('span', '🦹'), h('div', { class: 'ch10-loots' }, files.map((f) => f.loot), veil), count);

    function paint() {
      let n = 0;
      shelf.className = 'ch10-shelf ' + mode;
      phone.dataset.s = state;
      phone.textContent = SCREEN[state];
      keys.forEach((el, k) => el.classList.toggle('on', keyIn(k)));
      bigKey.classList.toggle('on', keyIn(0));
      files.forEach((f) => {
        const open = keyIn(f.cls), changed = !first && open !== f.open;
        f.open = open;
        if (open) n++;
        f.el.className = 'ch10-f ' + (open ? 'k-plain open' : 'k-cipher');
        // what the thief gets: the content if the key is in RAM; with per-file encryption the file's outline (size, dates) even if not; with a locked disk nothing at all
        f.loot.className = 'ch10-loot ' + (open ? 'k-plain open' : mode === 'fbe' ? 'k-meta meta' : 'k-cipher');
        if (changed) { pop(f.el); pop(f.loot); }
      });
      veil.style.display = mode === 'fde' && !n ? '' : 'none';
      rows[2].classList.toggle('pulse', mode === 'fbe' && !files.some((f) => f.cls === 2));   // the strictest class is still empty
      count.textContent = n + '/' + files.length;
      count.style.color = n ? '' : 'var(--safe)';                        // he reads nothing: the owner is defended
      first = false;
      if (mode === 'fbe' && state === 'lock' && files.some((f) => f.cls === 2)) ctx.done();
    }
    function move(f) {
      if (mode === 'fde') { K.kick(bigKey); return; }                   // one key for everything: no file can be singled out
      f.cls = (f.cls + 1) % CLS.length;
      rows[f.cls].appendChild(f.el);
      paint();
      pop(f.el);
    }
    const modeSeg = K.seg([{ value: 'fde', label: 'FDE', icon: '💽' }, { value: 'fbe', label: 'FBE', icon: '📄' }], mode, (v) => { mode = v; paint(); }, { t: 'mode' });
    const stateSeg = K.seg([{ value: 'off', label: '꺼짐', icon: '⏻' }, { value: 'bfu', label: '첫 해제 전', icon: '🔐' }, { value: 'lock', label: '잠금 화면', icon: '🔒' }, { value: 'use', label: '사용 중', icon: '👆' }],
      state, (v) => { state = v; paint(); }, { t: 'st' });

    ctx.stage.append(K.card({ class: 'ch10-dev' }, phone, shelf), thief);
    ctx.dock.append(modeSeg, h('div', { class: 'dock-sep' }), stateSeg);
    paint();
  }

  Lab.chapter({
    id: 'erase', num: 10, group: 3, icon: '🧨', title: '삭제·숨김',
    scenes: [
      { id: 'wipe', title: '덮어쓰기', mission: '남은 조각을 찾아라', insight: '덮어쓰기: 느리고 빈틈 있다', mount: sceneWipe },
      { id: 'crypto', title: '암호 삭제', mission: '1초 안에 전부 파기하라', insight: '키를 지우면 전부 지워진다', mount: sceneCrypto },
      { id: 'hidden', title: '숨김 볼륨', mission: '두 비밀번호로 각각 열어라', insight: '빈 공간과 구별되지 않는다', mount: sceneHidden },
      { id: 'clobber', title: '덮임', mission: '숨긴 것을 지키며 저장하라', insight: '모르는 척하면 덮어쓴다', mount: sceneClobber },
      { id: 'layers', title: '디스크 vs 파일', mission: '잠금 화면에서 잠가라', insight: '파일마다 키 = 더 촘촘한 잠금', mount: sceneLayers },
    ],
  });
})();
