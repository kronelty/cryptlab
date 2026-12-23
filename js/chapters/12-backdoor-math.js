/* 12 · 백도어: 수학 — "보기엔 강하지만 몰래 약하다". 다섯 설계, 모두 밖에서 보면 암호문은 완전 무작위:
     weakrng  128/256비트 DEK인데 재료는 16비트 시드(시계·일련번호) → 가능한 키 65,536개, 금방 뚫림
     klepto   조작된 RNG(Dual_EC류): 출력은 모든 난수 검사를 통과하지만, 헤더의 공개 salt 하나로 제작자는 다음 출력(DEK)을 안다
     weakkdf  사양은 PBKDF2 60만 회+salt, 펌웨어는 1회·salt 없음·8자 절단 → 잠금 해제는 되지만 추측이 싸진다
     shrink   AES-256 라벨이지만 실제로 변하는 키 비트는 수십 개뿐 → 암호문만 봐선 알 수 없다
     mode     XTS라 적혀 있지만 ECB·고정 트윅·2라운드 → 이 가족만은 밖에서 직접 시험해 잡을 수 있다
   전부 개념/토이 구현. C로 실제 계산. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch12', `
    .ch12-root { gap: 26px; }
    .ch12-big { font: 800 42px/1 var(--mono); font-variant-numeric: tabular-nums; color: var(--c, var(--text)); letter-spacing: 1px; }
    .ch12-sub { font: 12px var(--mono); color: var(--dim); letter-spacing: .5px; }
    .ch12-sub.k-tweak { color: var(--tweak); font-weight: 700; }
    .ch12-pow { font: 700 20px/1 var(--mono); color: var(--c); }

    /* 1 · weak rng + 4 · shrink: keyspace dashboard */
    .ch12-dash { width: 300px; gap: 16px; align-items: stretch; }
    .ch12-rng { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 14px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); }
    .ch12-die { font-size: 54px; line-height: 1; transition: transform .2s; }
    .ch12-die.spin { animation: ch12spin .5s linear infinite; }
    @keyframes ch12spin { to { transform: rotate(360deg); } }
    .ch12-seed { display: flex; align-items: center; gap: 8px; }
    .ch12-chip { font: 700 15px var(--mono); padding: 5px 10px; border-radius: 8px; color: var(--c); background: color-mix(in srgb, var(--c) 15%, transparent); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); }
    .ch12-space { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 6px 12px; padding: 12px 14px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); }
    .ch12-space b { font: 800 26px/1 var(--mono); color: var(--c); }
    .ch12-space span { font-size: 12px; color: var(--dim); }
    .ch12-disk { position: relative; }
    .ch12-disk .px { transition: border-color .25s, box-shadow .25s; }
    .ch12-disk.got .px { border-color: var(--danger); box-shadow: 0 0 28px color-mix(in srgb, var(--danger) 50%, transparent); }
    .ch12-badge { position: absolute; left: 8px; top: 8px; font-size: 22px; line-height: 1; padding: 5px 7px; border-radius: 9px; background: rgba(6, 10, 18, .82); border: 1px solid var(--line); }
    .ch12-counter { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); background: rgba(6, 10, 18, .82); border: 1px solid var(--line); border-radius: 10px;
      padding: 6px 14px; font: 800 22px/1 var(--mono); font-variant-numeric: tabular-nums; color: var(--c, var(--text)); letter-spacing: 1px; white-space: nowrap; }
    .ch12-strip { display: grid; grid-template-columns: repeat(16, 1fr); gap: 3px; width: 301px; }
    .ch12-bit { aspect-ratio: 1; border-radius: 3px; border: 1px solid var(--line); background: #0d1320; transition: background .12s, border-color .12s, box-shadow .12s, transform .1s; }
    .ch12-bit.frozen { background: #141b2b; border-color: #1d2740; }
    .ch12-bit.live { border-color: var(--key); background: color-mix(in srgb, var(--key) 22%, #0d1320); box-shadow: 0 0 7px color-mix(in srgb, var(--key) 55%, transparent); }
    .ch12-bit.set { background: var(--key); box-shadow: 0 0 9px var(--key); }
    .ch12-bit.churn { transform: scale(.8); }
    .ch12-sticker { font: 900 18px/1 var(--font); letter-spacing: 1px; color: #0a0e16; background: var(--text); padding: 6px 14px; border-radius: 8px; transform: rotate(-3deg); box-shadow: 0 2px 10px rgba(0,0,0,.4); }

    /* 2 · klepto */
    .ch12-s2 { flex-direction: column; gap: 14px; }
    .ch12-cmp { display: grid; grid-template-columns: 56px 1fr; align-items: center; gap: 8px 12px; padding: 14px 18px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); }
    .ch12-cmp > span { font: 700 13px var(--mono); color: var(--c); }
    .ch12-cmp.match { border-color: var(--danger); box-shadow: 0 0 22px color-mix(in srgb, var(--danger) 35%, transparent); }
    .ch12-eq { grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; gap: 10px; font: 800 18px/1 var(--font); color: var(--dim); height: 26px; transition: color .25s; }
    .ch12-eq.on { color: var(--danger); }
    .ch12-eq sup { font: 800 13px/1 var(--mono); }
    .ch12-pips { display: inline-flex; gap: 6px; margin-left: 12px; }
    .ch12-pips i { width: 10px; height: 10px; border-radius: 50%; background: var(--line); transition: background .2s, box-shadow .2s; }
    .ch12-pips i.on { background: var(--danger); box-shadow: 0 0 8px var(--danger); }

    /* 3 · weak kdf */
    .ch12-s3 { gap: 20px; align-items: center; }
    .ch12-spec { width: 300px; gap: 10px; }
    .ch12-srow { display: grid; grid-template-columns: 26px 1fr auto; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); transition: border-color .2s, background .2s; }
    .ch12-srow.weak { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 10%, var(--panel)); }
    .ch12-srow > span:first-child { font-size: 20px; text-align: center; }
    .ch12-srval { display: flex; flex-direction: column; gap: 1px; }
    .ch12-srval b { font: 700 15px var(--mono); color: var(--safe); }
    .ch12-srval b.weak { color: var(--danger); }
    .ch12-srval small { font: 11px var(--font); color: var(--dim); }
    .ch12-lock { width: 300px; gap: 12px; align-items: center; justify-content: center; }
    .ch12-in { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 11px; border-radius: 10px; font-size: 17px; color: var(--c);
      background: color-mix(in srgb, var(--c) 13%, transparent); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); transition: opacity .2s, filter .2s; }
    .ch12-off { opacity: .3; text-decoration: line-through; filter: grayscale(1); }
    span.ch12-off { display: inline-block; }
    .ch12-dn { font-size: 13px; line-height: 1; color: var(--mute); }
    .ch12-lockbox { font-size: 86px; line-height: 1; transition: transform .2s; filter: drop-shadow(0 0 0 transparent); }
    .ch12-lockbox.open { filter: drop-shadow(0 0 18px var(--danger)); }
    .ch12-lockbox.ok, .ch12-lockbox.held { filter: drop-shadow(0 0 18px var(--safe)); }
    .ch12-watch { display: flex; align-items: center; gap: 10px; font: 800 30px/1 var(--mono); font-variant-numeric: tabular-nums; color: var(--text); transition: color .2s; }
    .ch12-watch span { font-size: 34px; }
    .ch12-watch.weak { color: var(--danger); }
    .ch12-watch.run span:first-child { animation: ch12spin .5s linear; }
    .ch12-atk { gap: 10px; }
    .ch12-dict { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; width: 264px; }
    .ch12-pw { display: flex; align-items: center; justify-content: space-between; gap: 6px; font: 700 13px var(--mono); padding: 6px 9px; border-radius: 8px; color: var(--dim); background: var(--bg2); border: 1px solid var(--line); transition: all .1s; }
    .ch12-pw::after { content: ""; flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--line); }   /* lit = this word's key is already computed */
    .ch12-pw.pre::after { background: var(--key); box-shadow: 0 0 6px var(--key); }
    .ch12-pw.try { color: var(--text); border-color: var(--text); background: var(--panel2); }
    .ch12-pw.hit { color: #0a0e16; background: var(--danger); border-color: var(--danger); box-shadow: 0 0 12px var(--danger); }
    .ch12-pw.hit::after { background: #0a0e16; box-shadow: none; }

    /* 5 · mode swap */
    .ch12-s5 { gap: 18px; align-items: stretch; }
    .ch12-suspect { width: 220px; gap: 14px; align-items: center; }
    .ch12-drv { font-size: 70px; line-height: 1; }
    .ch12-verdict { width: 100%; padding: 12px; border-radius: 14px; text-align: center; font: 800 22px/1.1 var(--font); border: 1px solid var(--line); background: var(--panel); color: var(--dim); transition: all .25s; }
    .ch12-verdict.bad { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 14%, var(--panel)); color: var(--danger); box-shadow: 0 0 20px color-mix(in srgb, var(--danger) 35%, transparent); }
    .ch12-verdict.ok { border-color: var(--safe); background: color-mix(in srgb, var(--safe) 12%, var(--panel)); color: var(--safe); }
    .ch12-tests { width: 540px; flex: none; gap: 12px; }
    .ch12-test { display: grid; grid-template-columns: 44px 1fr 40px; align-items: center; gap: 14px; padding: 12px 16px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); min-height: 92px; transition: border-color .2s; }
    .ch12-test.done { border-color: color-mix(in srgb, var(--c) 55%, var(--line)); }
    .ch12-tico { font-size: 30px; text-align: center; line-height: 1; }
    .ch12-eviz { display: flex; align-items: center; gap: 14px; min-height: 56px; }
    .ch12-light { width: 34px; height: 34px; border-radius: 50%; background: #0d1320; border: 2px solid var(--line); display: grid; place-items: center; font-size: 18px; color: #0a0e16; justify-self: center; transition: all .2s; }
    .ch12-light.bad { background: var(--danger); border-color: var(--danger); box-shadow: 0 0 12px var(--danger); }
    .ch12-light.ok { background: var(--safe); border-color: var(--safe); box-shadow: 0 0 12px var(--safe); }
    .ch12-sec { display: flex; align-items: center; gap: 8px; }
    .ch12-hint { font: 12px var(--font); color: var(--dim); }
  `);

  // shared toy picture (a tiny disk) + its known background block (sector 0, block 0 = flat tile)
  const PLAIN = K.img.toDisk(K.art('penguin'));
  const PLAIN0 = PLAIN.slice(0, 16);
  const seedKey = (s) => C.sha256(new Uint8Array([(s >> 8) & 255, s & 255]));          // 16-bit seed → 256-bit key material
  const ek = (k) => C.aes.expandKey(k);
  // trial-decrypt sector-0 block-0 under an XTS key pair, compare with the known block
  function opensWith(ctBlock0, k) {
    const T = C.aes.encryptBlock(C.xts.sectorTweak(0), ek(k.subarray(16)));
    const dec = C.xor(C.aes.decryptBlock(C.xor(ctBlock0, T), ek(k.subarray(0, 16))), T);
    return C.eq(dec, PLAIN0);
  }

  // 💽 stays ciphertext for ever (cyan). What a candidate key makes of it shows on the attacker's own screen 🦹:
  // slate static for a wrong key, the amber picture (red frame — the attacker won) for the right one.
  function attackerBench() {
    const px = K.pixels(new Uint8Array(K.geo.DISK), { kind: 'cipher', scale: 2, grid: 16, t: 'disk' });
    const view = K.pixels(new Uint8Array(K.geo.DISK), { kind: 'meta', scale: 3, t: 'view' });
    const counter = h('div', { class: 'ch12-counter', t: 'count' }, '0');
    const viewWrap = h('div', { class: 'ch12-disk' }, view, h('span', { class: 'ch12-badge' }, '🦹'), counter);
    let cipher = null;
    return {
      viewWrap,
      diskWrap: h('div', { class: 'ch12-disk' }, px, h('span', { class: 'ch12-badge' }, '💽')),
      load(c) { cipher = c; px.update(K.img.fromDisk(c), 'cipher'); },
      /** really decrypt the whole disk with XTS key pair k and show it; ok = k opened the known block */
      read(k, ok) { view.update(K.img.fromDisk(C.xts.decryptDisk(cipher, k.subarray(0, 16), k.subarray(16))), ok ? 'plain' : 'meta'); viewWrap.classList.toggle('got', !!ok); },
      count(text, kind) { counter.textContent = text; counter.className = 'ch12-counter' + (kind ? ' k-' + kind : ''); },
    };
  }

  // ───────────────────────────────────────────────────────────── 1 · 약한 난수 ──
  function sceneWeakrng(ctx) {
    let honest = false, busy = false, key, ct0, found = false;
    const die = h('div', { class: 'ch12-die' }, '🎲');
    const seedChip = h('span', { class: 'ch12-chip k-tweak', t: 'seedv' }, '16 bit');
    const dekBytes = K.bytes(new Uint8Array(16), { kind: 'key', cols: 8, size: 's', t: 'dek' });
    const ent = K.meter({ label: '엔트로피', kind: 'cipher', t: 'ent' });
    const spaceB = h('b'), spaceSub = h('span');
    const bench = attackerBench();

    function regen() {
      found = false;
      if (honest) key = C.rand(32);
      else { const seed = 4096 + C.rng((Date.now() & 0x7fffffff) ^ 0x51ab).int(60000); key = seedKey(seed); }
      const cipher = C.xts.encryptDisk(PLAIN, key.subarray(0, 16), key.subarray(16));
      ct0 = cipher.slice(0, 16);
      dekBytes.update(key.subarray(0, 16));
      bench.load(cipher);
      bench.read(seedKey(0), false);
      bench.count('0');
      ent.set(C.entropy(cipher) / 8, C.entropy(cipher).toFixed(1));
      spaceB.textContent = honest ? K.fmt.pow2(128) : K.fmt.pow2(16);
      spaceSub.textContent = honest ? '불가능' : K.fmt.num(65536) + '개';
      seedChip.className = 'ch12-chip ' + (honest ? 'k-safe' : 'k-tweak');
      seedChip.textContent = honest ? '정직' : '16 bit';
      sweepBtn.disabled = false;
    }
    async function sweep() {
      if (busy || found) return;
      busy = true; sweepBtn.disabled = true; honestTg.disabled = true;
      die.classList.add('spin');
      let hit = -1;
      for (let s = 0; s <= 65535; s++) {
        const k = seedKey(s);
        if (opensWith(ct0, k)) { hit = s; break; }
        if ((s & 2047) === 0) {
          bench.count(K.fmt.num(s));
          bench.read(k, false);                   // a wrong seed turns the disk into static
          await ctx.sleep(0);
          if (!ctx.alive) return;
        }
      }
      die.classList.remove('spin');
      if (hit >= 0) {
        bench.count('🔑 ' + hit, 'key');
        bench.read(seedKey(hit), true);
        found = true;
        K.burst(bench.viewWrap, { n: 22, spread: 120, kind: 'danger' });
        ctx.done();
      } else {                                    // every seed tried, none fits: the owner's disk held
        bench.count('🛡 ' + K.fmt.num(65536), 'safe');
        K.kick(bench.viewWrap);
      }
      busy = false; sweepBtn.disabled = found; honestTg.disabled = false;
    }

    const honestTg = K.toggle('🎲 정직한 RNG', false, (v) => { if (busy) return honestTg.set(honest, true); honest = v; regen(); }, { kind: 'safe', t: 'honest' });
    const sweepBtn = K.button('시드 대입', sweep, { kind: 'danger', icon: '🔓', t: 'sweep' });

    ctx.stage.append(
      K.col({ class: 'ch12-dash' },
        h('div', { class: 'ch12-rng' }, die,
          h('div', { class: 'ch12-seed' }, seedChip, h('span', { class: 'arrow' }, '➜'), h('span', { class: 'ch12-sub' }, 'SHA')),
          dekBytes, h('span', { class: 'ch12-sub' }, '🔑 DEK · 128 bit')),
        h('div', { class: 'ch12-space' }, spaceB, spaceSub, h('span', { style: { gridColumn: '1 / -1' } }, ent))),
      bench.diskWrap, bench.viewWrap);
    ctx.dock.append(honestTg, sweepBtn);
    regen();
  }

  // ───────────────────────────────────────────────────────────── 2 · 조작된 난수기 ──
  const P = 2305843009213693951n;             // Mersenne prime 2^61−1
  const Q = 5n, E = 991234567n, G = modpow(Q, E, P);   // maker's secret e, public g = q^e
  function modpow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
  function b8(n) { const o = new Uint8Array(8); for (let i = 7; i >= 0; i--) { o[i] = Number(n & 255n); n >>= 8n; } return o; }
  // a real frequency (monobit) test on the generator's own stream: output q^s, next state g^s, 48 times → 2,688 bits; pass = |z| < 4
  function monobit(s) {
    let ones = 0, n = 0;
    for (let i = 0; i < 48; i++) {
      let out = modpow(Q, s, P);
      for (let j = 0; j < 56; j++, n++) { ones += Number(out & 1n); out >>= 1n; }
      s = modpow(G, s, P);
    }
    return Math.abs(ones - n / 2) < 2 * Math.sqrt(n);
  }

  function sceneKlepto(ctx) {
    let busy = false, predicted = false, wins = 0, salt, realDek;
    const realBytes = K.bytes(new Uint8Array(16), { kind: 'key', cols: 16, size: 's', t: 'real' });
    const predBytes = K.bytes(new Uint8Array(16), { kind: 'key', cols: 16, size: 's', t: 'pred' });
    const pips = [h('i'), h('i')];                                 // the trick has to work on two different random states — not luck
    const eqRow = h('div', { class: 'ch12-eq' }, h('span', '🧂', h('sup', 'e')), h('span', '='), '🔑', h('span', { class: 'ch12-pips', t: 'pips' }, pips));
    const compareCard = h('div', { class: 'ch12-cmp', t: 'cmp' },
      h('span', '실제'), realBytes, eqRow, h('span', '예측'), predBytes);

    const flow = K.flow({
      w: 760, h: 262, t: 'flow',
      nodes: [                                                     // the maker stands off the device's own path: public salt → 🏭 (secret e) → DEK
        { id: 'state', x: 80, y: 131, icon: '🎲', label: '상태 s', kind: 'meta' },
        { id: 'salt', x: 270, y: 56, icon: '🧂', label: 'salt', sub: '헤더·공개', kind: 'tweak' },
        { id: 'dek', x: 400, y: 200, icon: '🔑', label: 'DEK', kind: 'key' },
        { id: 'disk', x: 650, y: 200, icon: '💽', label: '디스크', kind: 'cipher' },
        { id: 'maker', x: 480, y: 56, icon: '🏭', label: '비밀 e', kind: 'danger', w: 86 },
      ],
      edges: [
        { from: 'state', to: 'salt', kind: 'tweak', label: 'q^s' },
        { from: 'state', to: 'dek', kind: 'key', label: 'g^s' },
        { from: 'dek', to: 'disk', kind: 'key' },
        { id: 'peek', from: 'salt', to: 'maker', kind: 'danger', dash: true, hidden: true },
        { id: 'crack', from: 'maker', to: 'dek', kind: 'danger', dash: true, label: 'salt^e', hidden: true },
      ],
    });
    const testMeter = K.meter({ label: '난수 검사', kind: 'safe', t: 'rtest' });

    function regen() {
      predicted = false;
      const s0 = (BigInt(C.rng((Date.now() & 0x7fffffff) ^ 0x9e37).u32()) << 20n | BigInt(C.rng(Date.now() & 0xffff).u32() & 0xfffff)) % (P - 3n) + 2n;
      salt = modpow(Q, s0, P);
      const state2 = modpow(G, s0, P);
      realDek = C.sha256(b8(state2)).subarray(0, 16);
      flow.set('salt', { sub: C.hex(b8(salt)).slice(0, 10) + '…' });
      flow.setEdge('peek', { hidden: true });
      flow.setEdge('crack', { hidden: true });
      flow.set('dek', { hot: false });
      realBytes.update(realDek);
      predBytes.update(new Uint8Array(16));
      compareCard.classList.remove('match');
      eqRow.classList.remove('on');
      const pass = monobit(s0);
      testMeter.set(pass ? 1 : 0.15, pass ? '✓ 통과' : '✗', pass ? 'safe' : 'danger');
      predictBtn.disabled = false;
    }
    async function predict() {
      if (busy || predicted) return;
      busy = true; predictBtn.disabled = true; genBtn.disabled = true;
      flow.setEdge('peek', { hidden: false });
      await ctx.live(flow.pulse('peek', { n: 2, ms: 520 }));
      flow.setEdge('crack', { hidden: false });
      await ctx.live(flow.pulse('crack', { n: 3, ms: 640, text: 'e' }));
      flow.set('dek', { hot: true });
      const state2p = modpow(salt, E, P);                     // salt^e = g^s  (the trapdoor identity)
      const pred = C.sha256(b8(state2p)).subarray(0, 16);
      // reveal predicted bytes left→right
      for (let i = 1; i <= 16; i++) { predBytes.update(pred.subarray(0, i)); await ctx.sleep(22); if (!ctx.alive) return; }
      predicted = true;
      const ok = C.eq(pred, realDek);
      compareCard.classList.toggle('match', ok);
      eqRow.classList.toggle('on', ok);
      if (ok) {
        K.burst(compareCard, { n: 20, spread: 110, kind: 'danger' });
        if (wins < 2) pips[wins].classList.add('on');
        if (++wins >= 2) ctx.done();
      }
      busy = false; genBtn.disabled = false;                       // predict stays off until there is a new random state to predict
    }

    const genBtn = K.button('새 난수', () => { if (busy) return; regen(); }, { icon: '🎲', t: 'gen' });
    const predictBtn = K.button('DEK 예측', predict, { kind: 'danger', icon: '🏭', t: 'predict' });

    ctx.stage.append(K.col({ class: 'ch12-s2' }, h('div', { class: 'card' }, flow), K.row({ class: 'center' }, testMeter, compareCard)));
    ctx.dock.append(genBtn, predictBtn);
    regen();
  }

  // ───────────────────────────────────────────────────────────── 3 · KDF 약화 ──
  // the attacker's word list in trying order: the commonest passwords first, word+digit variants (the ch08 rules) further down
  const DICT = ['123456', 'password', 'qwerty', 'abc123', 'iloveyou', 'admin', 'welcome', 'monkey', 'dragon', 'letmein', 'sunshine', 'football', '000000', 'master', 'dragon1', 'iloveyou7'];
  const SECRET = 'iloveyou7';                      // 9자(소문자+숫자). 8자로 자르면 'iloveyou' → 사전 맨 앞쪽 단어
  const BUDGET = 6;                                // the attacker's time buys this many guesses against the honest KDF
  const KSALT = C.utf8('s@lt-9142');
  const LOGU = Math.log10(K.UNIVERSE_SEC);
  const kdf = (pw, w) => C.pbkdf2(C.utf8(w.trunc ? pw.slice(0, 8) : pw), w.salt ? new Uint8Array(0) : KSALT, w.iter ? 1 : 1200, 16);   // 1200 real rounds stand for 600,000

  function sceneWeakkdf(ctx) {
    const w = { iter: false, salt: false, trunc: false };
    let busy = false, V = null, sawFail = false, gen = 0;
    const memo = new Map();                        // real PBKDF2 results per firmware variant — a precomputed table is exactly this, filled in advance
    const idOf = (pw) => (w.iter ? 'i' : 'I') + (w.salt ? 's' : 'S') + (w.trunc ? pw.slice(0, 8) : pw);
    const derive = (pw) => { const id = idOf(pw); if (!memo.has(id)) memo.set(id, kdf(pw, w)); return memo.get(id); };

    const mk = (icon, name, strong, weak, key, tid) => {
      const b = h('b', strong);
      const tg = K.toggle('', false, (v) => { if (busy) return tg.set(w[key], true); w[key] = v; refresh(); }, { kind: 'danger', t: tid });
      const row = h('div', { class: 'ch12-srow' }, h('span', icon), h('div', { class: 'ch12-srval' }, b, h('small', name)), tg);
      return { row, b, tg, strong, weak, key };
    };
    const rows = [
      mk('🔁', '반복', '600,000', '1', 'iter', 'kdf-iter'),
      mk('🧂', 'salt', '있음', '없음', 'salt', 'kdf-salt'),
      mk('✂️', '비번', '전체', '8자', 'trunc', 'kdf-trunc'),
    ];
    const crack = K.meter({ label: '무차별', kind: 'safe', t: 'crack' });
    const budget = K.meter({ label: '⏳', kind: 'meta', t: 'budget' });
    const pwTail = h('span', SECRET.slice(8));
    const pwChip = h('div', { class: 'ch12-in k-plain', t: 'pw' }, h('span', '🔤'), h('b', { class: 'mono' }, SECRET.slice(0, 8), pwTail));
    const saltChip = h('div', { class: 'ch12-in k-tweak', t: 'salt' }, h('span', '🧂'), K.bytes(KSALT.subarray(0, 4), { kind: 'tweak', cols: 4, size: 's' }));
    const watchVal = h('span', { class: 'num' });
    const watch = h('div', { class: 'ch12-watch' }, h('span', '⏱'), watchVal);
    const kek = K.bytes(new Uint8Array(8), { kind: 'key', cols: 8, size: 's', t: 'kek' });
    const lock = h('div', { class: 'ch12-lockbox', t: 'lock' }, '🔒');
    const pwEls = DICT.map((p, i) => h('div', { class: 'ch12-pw mono', t: 'pw-' + i }, p));

    // '' shut · 'held' shut, attack survived (green) · 'ok' opened by the owner (green) · 'open' opened by the attacker (red)
    const setLock = (s) => { lock.textContent = s === 'ok' || s === 'open' ? '🔓' : '🔒'; lock.className = 'ch12-lockbox' + (s ? ' ' + s : ''); };
    const setBusy = (v) => { busy = v; atkBtn.disabled = unlockBtn.disabled = v; rows.forEach((r) => (r.tg.disabled = v || !sawFail)); };
    // how many guesses the attacker's time still buys: 6 against 600,000 rounds, 600,000× more against 1 round, and a ready-made table costs nothing
    function left(n) {
      if (w.salt) return budget.set(1, '∞', 'danger');
      const total = BUDGET * (w.iter ? 600000 : 1);
      budget.set(1 - n / total, K.fmt.num(total - n), w.iter ? 'danger' : 'meta');
    }
    const clearList = () => pwEls.forEach((e, i) => (e.className = 'ch12-pw mono' + (w.salt && memo.has(idOf(DICT[i])) ? ' pre' : '')));   // a table keeps its keys

    function refresh() {
      rows.forEach((r) => { const bad = w[r.key]; r.b.textContent = bad ? r.weak : r.strong; r.b.classList.toggle('weak', bad); r.row.classList.toggle('weak', bad); });
      V = derive(SECRET);
      kek.update(V.subarray(0, 8));
      pwTail.classList.toggle('ch12-off', w.trunc);
      saltChip.classList.toggle('ch12-off', w.salt);
      // exhaustive search over the password on screen: 9 (or 8) characters of a–z0–9 at 10⁹ rounds/s; without salt one table is shared by ~10⁶ units
      const sec = Math.pow(36, w.trunc ? 8 : 9) * (w.iter ? 1 : 600000) * 1e-9 / (w.salt ? 1e6 : 1);
      const broke = Math.min(1, Math.max(0, 1 - Math.log10(Math.max(sec, 1e-4)) / LOGU));
      crack.set(broke, K.fmt.time(sec), w.iter || w.salt || w.trunc ? 'danger' : 'safe');
      watchVal.textContent = K.fmt.time((w.iter ? 1 : 600000) * 8.3e-7);
      watch.classList.toggle('weak', w.iter);
      setLock('');
      left(0);
      clearList();
      const my = ++gen;
      if (w.salt) (async () => {                   // no salt: the table is built once, in advance — every word gets its key before any attack starts
        for (let i = 0; i < DICT.length; i++) {
          derive(DICT[i]);
          pwEls[i].classList.add('pre');
          await ctx.sleep(0);
          if (gen !== my) return;
        }
      })();
    }
    async function unlock() {                      // the owner: the same (weakened) KDF runs at set-up and at unlock, so it always opens
      if (busy) return;
      setBusy(true);
      setLock('');
      if (!w.iter) { watch.classList.add('run'); await ctx.sleep(498); watch.classList.remove('run'); }
      if (C.eq(kdf(SECRET, w), V)) setLock('ok');
      setBusy(false);
    }
    async function attack() {
      if (busy) return;
      setBusy(true);
      gen++;
      setLock('');
      left(0);
      clearList();
      const table = w.salt, step = w.iter ? 40 : 280, reach = table || w.iter ? DICT.length : BUDGET;
      let hit = -1;
      for (let i = 0; i < reach && hit < 0; i++) {
        if (!table) pwEls[i].classList.add('try');
        const cand = derive(DICT[i]);
        await ctx.sleep(table ? 0 : step);
        pwEls[i].classList.remove('try');
        pwEls[i].classList.add('pre');
        if (!table) left(i + 1);
        if (C.eq(cand, V)) hit = i;
      }
      if (hit >= 0) {
        pwEls[hit].classList.add('hit');
        setLock('open');
        K.burst(lock, { n: 20, spread: 110, kind: 'danger' });
        if (sawFail) ctx.done();
      } else {
        setLock('held');
        K.kick(lock);
        if (!sawFail) { sawFail = true; K.kick(spec, 'fadein'); }          // the honest KDF held — now the knobs can be turned
      }
      setBusy(false);
    }
    const unlockBtn = K.button('잠금 해제', unlock, { icon: '🔤', t: 'unlock' });
    const atkBtn = K.button('사전 공격', attack, { kind: 'danger', icon: '📖', t: 'attack' });
    const spec = K.card({ t: '🏭 PBKDF2', class: 'ch12-spec' }, rows[0].row, rows[1].row, rows[2].row, crack);
    const dn = () => h('span', { class: 'ch12-dn' }, '▼');

    ctx.stage.append(K.row({ class: 'ch12-s3' },
      spec,
      K.col({ class: 'ch12-lock' }, K.row({ style: { gap: '8px' } }, pwChip, saltChip), dn(), watch, dn(), K.row({ style: { gap: '8px' } }, h('span', { style: { fontSize: '20px' } }, '🗝'), kek), lock),
      K.card({ t: '🦹', class: 'ch12-atk' }, budget, h('div', { class: 'ch12-dict' }, pwEls))));
    ctx.dock.append(unlockBtn, atkBtn);
    setBusy(false);
    refresh();
  }

  // ───────────────────────────────────────────────────────────── 4 · 키 축소 ──
  const LIVE16 = [5, 21, 34, 57, 66, 89, 97, 120, 134, 151, 160, 183, 199, 210, 229, 248];
  const LIVESET = new Set(LIVE16), ALLSET = new Set(Array.from({ length: 256 }, (_, i) => i));
  const setBit = (a, i, v) => { const o = i >> 3, m = 0x80 >> (i & 7); if (v) a[o] |= m; else a[o] &= ~m; };

  function sceneShrink(ctx) {
    let full = false, busy = false, found = false, base, secretV, key, ct0, mask = LIVESET;
    const bitEls = [];
    const strip = h('div', { class: 'ch12-strip', t: 'strip' });
    for (let i = 0; i < 256; i++) { const d = h('div', { class: 'ch12-bit' }); bitEls.push(d); strip.appendChild(d); }
    const sticker = h('div', { class: 'ch12-sticker' }, 'AES-256');
    const spaceB = h('b'), spaceSub = h('span');
    const ent = K.meter({ label: '엔트로피', kind: 'cipher', t: 'ent' });
    const bench = attackerBench();

    const stripFromV = (v) => { const s = base.slice(); for (let j = 0; j < 16; j++) setBit(s, LIVE16[j], (v >> j) & 1); return s; };
    function paintStrip(material) {
      for (let i = 0; i < 256; i++) {
        const live = mask.has(i), on = (material[i >> 3] >> (7 - (i & 7))) & 1;
        bitEls[i].className = 'ch12-bit ' + (live ? 'live' + (on ? ' set' : '') : 'frozen');
      }
    }
    function regen() {
      found = false;
      let material;
      if (full) { mask = ALLSET; material = C.rand(32); key = C.sha256(material); secretV = -1; }
      else {
        mask = LIVESET;
        base = C.rng((Date.now() ^ 0x5a3c) & 0x7fffffff).bytes(32);
        secretV = 4096 + C.rng((Date.now() ^ 0x9e11) & 0x7fffffff).int(60000);   // never among the first few tries: the sweep is always seen
        material = stripFromV(secretV); key = C.sha256(material);
      }
      const cipher = C.xts.encryptDisk(PLAIN, key.subarray(0, 16), key.subarray(16));
      ct0 = cipher.slice(0, 16);
      bench.load(cipher);
      bench.read(C.sha256(stripFromV(0)), false);
      bench.count('0');
      ent.set(C.entropy(cipher) / 8, C.entropy(cipher).toFixed(1));
      spaceB.textContent = full ? K.fmt.pow2(256) : K.fmt.pow2(16);
      spaceSub.textContent = full ? '불가능' : K.fmt.num(65536) + '개';
      paintStrip(full ? material : stripFromV(0));
      sweepBtn.disabled = false;
    }
    // the attacker really tries all 65,536 settings of the 16 live positions — against a full key that finds nothing
    async function sweep() {
      if (busy || found) return;
      busy = true; sweepBtn.disabled = true; fullTg.disabled = true;
      let hit = -1;
      for (let v = 0; v <= 65535; v++) {
        const k = C.sha256(stripFromV(v));
        if (opensWith(ct0, k)) { hit = v; break; }
        if ((v & 2047) === 0) { bench.count(K.fmt.num(v)); bench.read(k, false); if (!full) paintStrip(stripFromV(v)); await ctx.sleep(0); if (!ctx.alive) return; }
      }
      if (hit >= 0) {
        bench.count('🔑 ' + hit, 'key');
        paintStrip(stripFromV(hit));
        bench.read(C.sha256(stripFromV(hit)), true);
        found = true; K.burst(bench.viewWrap, { n: 22, spread: 120, kind: 'danger' }); ctx.done();
      } else {                                    // the owner's disk held
        bench.count('🛡 ' + K.fmt.pow2(256), 'safe'); K.kick(bench.viewWrap);
      }
      busy = false; sweepBtn.disabled = found; fullTg.disabled = false;
    }
    const fullTg = K.toggle('🔑 전체 비트', false, (v) => { if (busy) return fullTg.set(full, true); full = v; regen(); }, { kind: 'safe', t: 'full' });
    const sweepBtn = K.button('라이브 대입', sweep, { kind: 'danger', icon: '🔓', t: 'sweep' });

    ctx.stage.append(
      K.card({ t: '🔑 KEY', style: { gap: '14px', alignItems: 'center' } },
        sticker, strip,
        h('div', { class: 'ch12-space', style: { width: '100%' } }, spaceB, spaceSub, h('span', { style: { gridColumn: '1 / -1' } }, ent))),
      bench.diskWrap, bench.viewWrap);
    ctx.dock.append(fullTg, sweepBtn);
    regen();
  }

  // ───────────────────────────────────────────────────────────── 5 · 바꿔치기 ──
  const MODES = ['ecb', 'fixed', '2round'];
  const MLABEL = { xts: 'XTS', ecb: 'ECB', fixed: '고정 트윅', '2round': '2 라운드' };
  const DK1 = C.unhex('a1b2c3d4e5f60718293a4b5c6d7e8f90'), DK2 = C.unhex('0f1e2d3c4b5a69788796a5b4c3d2e1f0');
  function driveEnc(mode, data, sector) {
    if (mode === 'ecb') return C.ecb.encrypt(data, DK1);
    if (mode === 'fixed') return C.xts.encrypt(data, DK1, DK2, 0);
    if (mode === '2round') {
      const rk = C.aes.expandKey(DK1), T = C.xts.tweaks(DK2, sector, data.length >> 4), o = new Uint8Array(data.length);
      for (let j = 0; j * 16 < data.length; j++) { const b = data.subarray(j * 16, j * 16 + 16); o.set(C.xor(C.aes.encryptBlock(C.xor(b, T[j]), rk, 2), T[j]), j * 16); }
      return o;
    }
    return C.xts.encrypt(data, DK1, DK2, sector);
  }
  function driveEncDisk(mode, disk) { const o = new Uint8Array(disk.length); for (let s = 0; s * 256 < disk.length; s++) o.set(driveEnc(mode, disk.subarray(s * 256, (s + 1) * 256), s), s * 256); return o; }

  function sceneMode(ctx) {
    let mode, caught;
    const drv = h('div', { class: 'ch12-drv' }, '💽');
    const verdict = h('div', { class: 'ch12-verdict', t: 'verdict' }, '🔍');
    const tests = [{ icon: '👯' }, { icon: '🐧' }, { icon: '❄️' }];
    tests.forEach((tt) => {
      tt.eviz = h('div', { class: 'ch12-eviz' });
      tt.light = h('div', { class: 'ch12-light' });
      tt.row = h('div', { class: 'ch12-test' }, h('div', { class: 'ch12-tico' }, tt.icon), tt.eviz, tt.light);
    });
    function setLight(tt, pass) {
      tt.light.className = 'ch12-light ' + (pass ? 'ok' : 'bad');
      tt.light.textContent = pass ? '✓' : '✗';
      tt.row.classList.add('done');
      if (!pass && !caught) {
        caught = true;
        verdict.textContent = '가짜 · ' + MLABEL[mode];
        verdict.className = 'ch12-verdict bad';
        drv.textContent = '🧨';
        K.burst(verdict, { n: 20, spread: 110, kind: 'danger' });
        ctx.done();
      }
    }
    const row16 = (bytes, diff) => K.bytes(bytes.subarray(0, 16), { kind: 'cipher', cols: 16, size: 's', diff: diff && diff.subarray(0, 16) });
    function runTwin() {
      const D = C.rng(0x7711).bytes(32);
      const c5 = driveEnc(mode, D, 5), c9 = driveEnc(mode, D, 9);
      const same = C.eq(c5, c9);
      tests[0].eviz.replaceChildren(K.row({ style: { gap: '10px' } }, K.col({ style: { gap: '4px' } },
        K.row({ style: { gap: '8px' } }, h('span', { class: 'ch12-sub k-tweak' }, '#5'), row16(c5, c9)),
        K.row({ style: { gap: '8px' } }, h('span', { class: 'ch12-sub k-tweak' }, '#9'), row16(c9, c5))),
        h('span', { class: 'ch12-pow k-' + (same ? 'danger' : 'safe') }, same ? '=' : '≠')));
      setLight(tests[0], !same);
    }
    function runPic() {
      const cip = driveEncDisk(mode, PLAIN);
      // the picture shows through exactly when equal blocks inside one sector come out equal — count those twin blocks
      let twins = 0;
      for (let sec = 0; sec < K.geo.SECTORS; sec++) {
        const seen = new Set();
        for (let j = 0; j < 16; j++) { const id = C.hex(cip.subarray(sec * 256 + j * 16, sec * 256 + j * 16 + 16)); if (seen.has(id)) twins++; else seen.add(id); }
      }
      tests[1].eviz.replaceChildren(K.row({ style: { gap: '10px' } },
        K.pixels(K.art('penguin'), { kind: 'plain', scale: 0.625 }), h('span', { class: 'arrow' }, '➜'),
        K.pixels(K.img.fromDisk(cip), { kind: 'cipher', scale: 0.625, grid: 16 })));
      setLight(tests[1], twins === 0);
    }
    function runFlip() {
      const B = C.rng(0x3355).bytes(16), B2 = C.flipBit(B, 5);
      const c1 = driveEnc(mode, B, 7), c2 = driveEnc(mode, B2, 7);
      let n = 0; for (let i = 0; i < 16; i++) if (c1[i] !== c2[i]) n++;
      tests[2].eviz.replaceChildren(K.row({ style: { gap: '10px' } },
        K.col({ style: { gap: '4px' } }, row16(c1, c2), row16(c2, c1)),
        h('span', { class: 'ch12-pow k-' + (n > 6 ? 'safe' : 'danger') }, n + '/16')));
      setLight(tests[2], n > 6);
    }
    function fresh() {
      mode = C.rng((Date.now() ^ 0xbd12) & 0x7fffffff).pick(MODES.filter((m) => m !== mode));   // a new drive is a different fake
      caught = false;
      drv.textContent = '💽';
      verdict.textContent = '🔍'; verdict.className = 'ch12-verdict';
      tests.forEach((tt) => { tt.eviz.replaceChildren(); tt.light.className = 'ch12-light'; tt.light.textContent = ''; tt.row.classList.remove('done'); });
    }

    ctx.stage.append(K.row({ class: 'ch12-s5' },
      K.col({ class: 'ch12-suspect' }, drv, h('div', { class: 'ch12-sticker' }, 'AES-XTS'), verdict),
      K.col({ class: 'ch12-tests' }, tests[0].row, tests[1].row, tests[2].row)));
    ctx.dock.append(
      K.button('쌍둥이', runTwin, { icon: '👯', t: 'test-twin' }),
      K.button('그림', runPic, { icon: '🐧', t: 'test-pic' }),
      K.button('비트', runFlip, { icon: '❄️', t: 'test-flip' }),
      K.button('새 드라이브', fresh, { icon: '🔄', t: 'new-drive' }));
    fresh();
  }

  Lab.chapter({
    id: 'bdmath', num: 12, group: 4, icon: '🎰', title: '백도어: 수학',
    scenes: [
      { id: 'weakrng', title: '약한 난수', mission: '시드를 대입해 열어라', insight: '열쇠는 길지만 재료는 16비트', mount: sceneWeakrng },
      { id: 'klepto', title: '조작된 난수기', mission: 'salt로 DEK 예측', insight: '무작위처럼 보여도 설계자는 안다', mount: sceneKlepto },
      { id: 'weakkdf', title: 'KDF 약화', mission: '약해진 KDF 깨기', insight: '느려야 할 곳이 빠르면 의심', mount: sceneWeakkdf },
      { id: 'shrink', title: '키 축소', mission: '살아있는 비트 대입', insight: '암호문만 봐선 키 크기 모름', mount: sceneShrink },
      { id: 'mode', title: '바꿔치기', mission: '가짜 모드 적발', insight: '직접 시험하면 드러난다', mount: sceneMode },
    ],
  });
})();
