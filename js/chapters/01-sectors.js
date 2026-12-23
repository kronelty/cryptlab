/* 01 · 섹터 — what a disk is: numbered sectors, the file index, deletion leftovers, and why a stolen disk is readable.
   Reference chapter: shows the conventions every chapter follows (K kit, ctx, data-t ids, ch01- css prefix). */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch01', `
    .ch01-file { display: flex; align-items: center; gap: 12px; width: 236px; padding: 12px 14px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); transition: all .15s; }
    .ch01-file:hover { border-color: var(--plain); transform: translateX(4px); }
    .ch01-file.saved { opacity: .35; pointer-events: none; }
    .ch01-ficon { font-size: 30px; line-height: 1; }
    .ch01-chunks { display: flex; flex-wrap: wrap; gap: 3px; }
    .ch01-chunk { width: 16px; height: 16px; border-radius: 4px; background: var(--c); box-shadow: 0 0 6px var(--c); transition: opacity .2s; }
    .ch01-chunk.gone { opacity: .15; box-shadow: none; }
    .ch01-index { width: 258px; }
    .ch01-rowf { display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 8px; width: 100%; padding: 8px; border-radius: 9px; border: 1px solid transparent; text-align: left; }
    .ch01-rowf > span:first-child { font-size: 24px; }
    .ch01-rowf:hover, .ch01-rowf.on { background: var(--panel2); border-color: var(--plain); }
    .ch01-rowf.back { border-color: var(--danger); }
    .ch01-rowf.gone { opacity: 0; height: 0; padding: 0; margin: -4px 0; pointer-events: none; overflow: hidden; }
    .ch01-nums { display: flex; flex-wrap: wrap; gap: 3px; }
    .ch01-nums i { font: normal 10px var(--mono); padding: 2px 4px; border-radius: 4px; color: var(--tweak); background: color-mix(in srgb, var(--tweak) 16%, transparent); }
    .ch01-nums i.on { background: var(--tweak); color: #000; }
    .ch01-laptop { display: flex; flex-direction: column; align-items: center; }
    .ch01-screen { width: 236px; height: 150px; border-radius: 12px 12px 4px 4px; border: 3px solid #33415f; background: linear-gradient(160deg, #1a2540, #0e1526);
      display: grid; place-items: center; text-align: center; font-size: 44px; line-height: 1.1; }
    .ch01-screen small { display: block; font: 16px var(--mono); letter-spacing: 5px; color: var(--dim); margin-top: 8px; }
    .ch01-base { width: 290px; height: 70px; border-radius: 4px 4px 14px 14px; background: #1a2439; border: 1px solid var(--line); display: grid; place-items: center; }
    .ch01-slot { width: 58px; height: 46px; border-radius: 8px; display: grid; place-items: center; font-size: 26px; border: 1px solid var(--c);
      background: color-mix(in srgb, var(--c) 20%, #0c1220); box-shadow: 0 0 10px var(--c); transition: all .25s; }
    .ch01-slot.empty { border-style: dashed; background: none; box-shadow: none; opacity: .45; }
    .ch01-slot.empty span { visibility: hidden; }
    .ch01-thief { min-width: 350px; align-items: center; }
    .ch01-wait { width: 256px; height: 256px; display: grid; place-items: center; font-size: 64px; opacity: .25; border: 1px dashed var(--line); border-radius: 6px; }
  `);

  // a toy disk shared by scenes 1–3: 128 sectors, the first four hold the partition table + file index
  const N = 128, COLS = 16, SYS = [0, 1, 2, 3], USED = [9, 10, 15, 22, 23, 24, 31];
  const FILES = [{ id: 'memo', icon: '📄', n: 3 }, { id: 'photo', icon: '🐧', n: 8 }, { id: 'pass', icon: '🔑', n: 2 }];

  function newDisk(o) {
    const disk = K.sectors(Object.assign({ n: N, cols: COLS, size: 38, numbers: true, t: 'disk' }, o));
    SYS.forEach((i) => disk.set(i, { kind: 'meta', text: i === 0 ? '🗂' : '' }));
    USED.forEach((i) => disk.set(i, { kind: 'meta', text: '▪' }));
    return disk;
  }
  const nextFree = (disk) => { let i = SYS.length; while (disk.get(i).kind !== 'free') i++; return i; };
  /** disk with all files already saved (first-fit → photo ends up fragmented) */
  function filledDisk(o) {
    const disk = newDisk(o);
    const files = FILES.map((f) => {
      const sectors = [];
      for (let k = 0; k < f.n; k++) { const i = nextFree(disk); disk.set(i, { kind: 'plain', text: f.icon }); sectors.push(i); }
      return Object.assign({ sectors }, f);
    });
    return { disk, files };
  }
  const diskCard = (disk) => K.card({ t: '💽 ' + N + ' × 512B' }, disk);

  // ── 1. files become chunks become sectors ──
  function sceneGrid(ctx) {
    const disk = newDisk();
    let busy = false, saved = 0;
    const cards = FILES.map((f) => {
      const chunks = Array.from({ length: f.n }, () => h('i', { class: 'ch01-chunk k-plain' }));
      const card = h('button', { class: 'ch01-file', t: 'file-' + f.id }, h('span', { class: 'ch01-ficon' }, f.icon), h('span', { class: 'ch01-chunks' }, chunks));
      card.addEventListener('click', async () => {
        if (busy || card.classList.contains('saved')) return;
        busy = true;
        for (const c of chunks) {
          const i = nextFree(disk);
          c.classList.add('gone');
          await ctx.fly(c, disk.cell(i), { kind: 'plain', text: f.icon, ms: 240 });
          disk.set(i, { kind: 'plain', text: f.icon, pop: true });
        }
        card.classList.add('saved');
        busy = false;
        if (++saved === FILES.length) ctx.done();
      });
      return card;
    });
    ctx.stage.append(K.col({ class: 'center' }, cards), diskCard(disk));
  }

  // ── 2. the index is what ties scattered sectors into a file ──
  function sceneMap(ctx) {
    let busy = false;
    const seen = new Set();
    const { disk, files } = filledDisk({ onClick: (i) => { const f = files.find((g) => g.sectors.includes(i)); if (f) trace(f); } });
    disk.set(1, { text: '📇' });
    const rows = files.map((f) => {
      f.chips = f.sectors.map((s) => h('i', String(s)));
      f.row = h('button', { class: 'ch01-rowf', t: 'row-' + f.id, onclick: () => trace(f) }, h('span', f.icon), h('span', { class: 'ch01-nums' }, f.chips));
      return f.row;
    });
    async function trace(f) {
      if (busy) return;
      busy = true;
      files.forEach((g) => {
        g.row.classList.toggle('on', g === f);
        g.chips.forEach((c) => c.classList.remove('on'));
        g.sectors.forEach((i) => disk.set(i, { hot: false, off: g !== f, text: g.icon }));
      });
      let from = disk.cell(1);                           // the index sector points at the first chunk…
      for (let k = 0; k < f.sectors.length; k++) {
        const i = f.sectors[k];
        await ctx.fly(from, disk.cell(i), { kind: 'plain', text: f.icon, ms: 230 });
        disk.set(i, { hot: true, pop: true });
        f.chips[k].classList.add('on');
        from = disk.cell(i);                             // …and each chunk leads to the next
      }
      busy = false;
      seen.add(f.id);
      if (seen.size === files.length) ctx.done();
    }
    ctx.stage.append(K.card({ t: '📇 INDEX', class: 'ch01-index' }, rows), diskCard(disk));
  }

  // ── 3. deleting only erases the index entry ──
  function sceneDelete(ctx) {
    const { disk, files } = filledDisk();
    disk.set(1, { text: '📇' });
    let raw = false, busy = false;
    const paint = () => {
      files.forEach((f) => {
        f.row.classList.toggle('gone', !!f.deleted);
        f.row.classList.toggle('back', !!f.back);
        f.sectors.forEach((i) => disk.set(i, !f.deleted ? { kind: 'plain', ghost: false, hot: !!f.back, text: f.icon }
          : raw ? { kind: 'plain', ghost: true, hot: false, text: f.icon } : { kind: 'free', ghost: false, hot: false, text: '' }));
      });
      recover.disabled = busy || !raw || !files.some((f) => f.deleted);
    };
    const rows = files.map((f) => {
      f.row = h('div', { class: 'ch01-rowf' }, h('span', f.icon), h('span', { class: 'ch01-nums' }, f.sectors.map((s) => h('i', String(s)))),
        K.button('', () => {
          if (busy) return;
          f.deleted = true;
          f.back = false;
          disk.set(1, { hot: true, pop: true });           // the only sector that was actually written
          ctx.after(600, () => disk.set(1, { hot: false }));
          paint();
        }, { icon: '🗑', sm: true, t: 'del-' + f.id }));
      return f.row;
    });
    const rawTg = K.toggle('RAW 👁', false, (v) => { raw = v; paint(); }, { t: 'raw', kind: 'danger' });
    const recover = K.button('복구', async () => {
      busy = true;
      paint();
      for (const f of files.filter((g) => g.deleted)) {
        for (const i of f.sectors) { disk.set(i, { hot: true, pop: true }); await ctx.sleep(110); }
        await ctx.fly(disk.cell(f.sectors[0]), disk.cell(1), { kind: 'plain', text: f.icon });
        f.deleted = false;
        f.back = true;
      }
      busy = false;
      paint();
      ctx.done();
    }, { icon: '🧲', kind: 'danger', t: 'recover' });
    ctx.stage.append(K.card({ t: '📇 INDEX', class: 'ch01-index' }, rows), diskCard(disk));
    ctx.dock.append(rawTg, recover);
    paint();
  }

  // ── 4. the login screen does not protect a disk that is pulled out ──
  function sceneSteal(ctx) {
    const k1 = C.unhex('00112233445566778899aabbccddeeff'), k2 = C.unhex('0f1e2d3c4b5a69788796a5b4c3d2e1f0');
    const plain = K.img.toDisk(K.art('penguin')), cipher = C.xts.encryptDisk(plain, k1, k2);
    const note = C.pad(C.utf8('ID: admin   PW: hunter2!   PIN: 0421'), 12), noteC = C.xts.encrypt(C.pad(note, 16), k1, k2, 99).subarray(0, note.length);
    let enc = false, stolen = false, busy = false, sawPlain = false;

    const screen = h('div', { class: 'ch01-screen', t: 'login', onclick: () => K.kick(screen) }, h('div', '🔒', h('small', '••••')));
    const slot = h('div', { class: 'ch01-slot k-plain', t: 'slot' }, h('span', '💽'));
    const wait = h('div', { class: 'ch01-wait' }, '💽');
    const px = K.pixels(new Uint8Array(K.geo.DISK), { scale: 2, grid: 16, t: 'dump' });
    const txt = K.bytes(new Uint8Array(note.length), { ascii: true, cols: 12, t: 'note' });
    const view = K.col({ class: 'center', style: { display: 'none' } }, px, txt);
    const thief = K.card({ t: '🦹', kind: 'danger', class: 'ch01-thief' }, wait, view);

    const paint = () => {
      slot.className = 'ch01-slot ' + (enc ? 'k-cipher' : 'k-plain') + (stolen ? ' empty' : '');
      wait.style.display = stolen ? 'none' : '';
      view.style.display = stolen ? '' : 'none';
      steal.replaceChildren(h('span', { class: 'ico' }, stolen ? '↩' : '🦹'), h('span', stolen ? '반납' : '훔치기'));
      encTg.disabled = !sawPlain;                       // first watch the plain disk being read
      encTg.classList.toggle('pulse', !enc && stolen && !busy);
    };
    const encTg = K.toggle('🔐 암호화', false, (v) => { if (busy) return encTg.set(enc, true); enc = v; stolen = false; paint(); }, { t: 'enc', kind: 'cipher' });
    const steal = K.button('훔치기', async () => {
      if (busy) return;
      if (stolen) { stolen = false; return paint(); }
      busy = true;
      await ctx.fly(slot, thief, { kind: enc ? 'cipher' : 'plain', text: '💽', w: 58, h: 46, ms: 600 });
      stolen = true;
      paint();
      // dump the raw sectors one by one, exactly as they sit on the platter
      const src = enc ? cipher : plain, got = new Uint8Array(K.geo.DISK), kind = enc ? 'cipher' : 'plain';
      txt.update(new Uint8Array(note.length), { kind });
      for (let s = 0; s < K.geo.SECTORS; s++) {
        got.set(src.subarray(s * 256, s * 256 + 256), s * 256);
        if (s % 2) { px.update(K.img.fromDisk(got), kind); await ctx.sleep(18); }
      }
      txt.update(enc ? noteC : note);
      busy = false;
      if (!enc) sawPlain = true;
      paint();
      if (enc) ctx.done(); else K.kick(thief, 'pulse');
    }, { icon: '🦹', kind: 'danger', t: 'steal' });

    ctx.stage.append(K.card({ t: '💻' }, h('div', { class: 'ch01-laptop' }, screen, h('div', { class: 'ch01-base' }, slot))), h('div', { class: 'arrow' }, '➜'), thief);
    ctx.dock.append(encTg, steal);
    paint();
  }

  Lab.chapter({
    id: 'sectors', num: 1, group: 1, icon: '💽', title: '섹터',
    scenes: [
      { id: 'grid', title: '칸', mission: '파일 3개 저장', insight: '파일 = 섹터 조각', mount: sceneGrid },
      { id: 'map', title: '색인', mission: '파일 3개 추적', insight: '색인이 조각을 잇는다', mount: sceneMap },
      { id: 'delete', title: '삭제', mission: '지운 파일 되살리기', insight: '삭제 = 색인만 지움', mount: sceneDelete },
      { id: 'steal', title: '도둑', mission: '도둑에게 노이즈만 주기', insight: '로그인 잠금 ≠ 디스크 잠금', mount: sceneSteal },
    ],
  });
})();
