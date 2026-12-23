/* 08 · 공격 — real attacks go around AES: guess the password, read the key out of RAM, catch the machine awake, attack the human. */
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;

  K.css('ch08', `
    .ch08-col { display: flex; flex-direction: column; align-items: center; gap: 34px; }
    .ch08-num { font-family: var(--font); font-variant-numeric: tabular-nums; }

    /* 1 · brute */
    .ch08-atk { width: 440px; gap: 16px; padding: 18px 14px; }
    .ch08-seen { position: absolute; right: -18px; top: -20px; width: 56px; height: 56px; border-radius: 13px; display: grid; place-items: center; font-size: 32px; line-height: 1;
      background: color-mix(in srgb, var(--plain) 26%, #0c1220); border: 2px solid var(--plain); box-shadow: 0 0 18px var(--plain); opacity: 0; transform: scale(.4); transition: opacity .25s, transform .25s; pointer-events: none; }
    .ch08-seen.in { opacity: 1; transform: none; }
    .ch08-dare { animation: ch08dare 1s ease-in-out infinite; }
    @keyframes ch08dare { 50% { color: var(--danger); box-shadow: 0 0 14px var(--danger); } }
    .ch08-reel { display: flex; gap: 4px; height: 56px; align-items: center; justify-content: center; }
    .ch08-reel b { min-width: 29px; height: 52px; padding: 0 4px; display: grid; place-items: center; border-radius: 7px; font: 700 21px var(--mono); color: var(--plain);
      background: color-mix(in srgb, var(--plain) 12%, #0c1220); border: 1px solid color-mix(in srgb, var(--plain) 45%, transparent); }
    .ch08-reel.w b { font-size: 15px; min-width: 88px; }
    .ch08-reel.hit b { background: var(--danger); border-color: var(--danger); color: #12060a; box-shadow: 0 0 14px var(--danger); }
    .ch08-rig { display: flex; align-items: center; gap: 12px; justify-content: center; }
    .ch08-gpus { display: grid; grid-template-columns: repeat(20, 13px); gap: 3px; }
    .ch08-gpus i { width: 13px; height: 13px; border-radius: 3px; background: var(--line); transition: background .3s; }
    .ch08-gpus i.on { background: var(--danger); box-shadow: 0 0 6px var(--danger); animation: ch08blink .46s steps(2, jump-none) infinite; animation-delay: var(--d); }
    @keyframes ch08blink { to { opacity: .35; } }
    .ch08-rigx { font-weight: 800; font-size: 17px; color: var(--danger); min-width: 62px; }
    .ch08-eq { display: flex; align-items: center; gap: 10px; }
    .ch08-chip { min-width: 148px; height: 88px; padding: 0 14px; border-radius: 13px; display: flex; align-items: center; justify-content: center; gap: 9px; white-space: nowrap;
      font-size: 25px; font-weight: 800; color: var(--c); background: color-mix(in srgb, var(--c) 12%, var(--panel)); border: 1.5px solid color-mix(in srgb, var(--c) 55%, var(--line)); transition: all .3s; }
    .ch08-chip span:first-child { font-size: 24px; }
    .ch08-op { font-size: 26px; font-weight: 800; color: var(--mute); }
    .ch08-pipe .fn.k-meta .fi { transform-box: fill-box; transform-origin: center; animation: ch08spin .5s linear infinite; }
    .ch08-pipe.heavy .fn.k-meta .fi { animation-duration: 3.2s; }
    .ch08-pipe.heavy .fn.k-meta rect { stroke: var(--safe); stroke-width: 5; }
    .ch08-pipe.idle .fn.k-meta .fi { animation-play-state: paused; }
    @keyframes ch08spin { to { transform: rotate(360deg); } }
    .ch08-tl { position: relative; width: 960px; height: 104px; }
    .ch08-tl-bar { position: absolute; left: 0; right: 0; top: 52px; height: 12px; border-radius: 6px; }
    .ch08-tick { position: absolute; top: 46px; width: 2px; height: 24px; margin-left: -1px; background: var(--dim); border-radius: 1px; }
    .ch08-tick span { position: absolute; top: 28px; left: 50%; transform: translateX(-50%); font-size: 13px; font-style: normal; font-weight: 700; color: var(--dim); white-space: nowrap; }
    .ch08-mark { position: absolute; top: 4px; transform: translateX(-50%); transition: left .7s cubic-bezier(.3, .7, .2, 1); display: flex; flex-direction: column; align-items: center; z-index: 2; }
    .ch08-mark b { padding: 4px 11px; border-radius: 999px; background: var(--c); color: #06080d; font-weight: 800; font-size: 15px; white-space: nowrap; box-shadow: 0 0 14px var(--c); transition: background .3s; }
    .ch08-mark::after { content: ""; width: 3px; height: 30px; background: var(--c); border-radius: 0 0 2px 2px; }
    .ch08-mark.ghost { opacity: .28; transition: none; z-index: 1; }
    .ch08-mark.ghost b { box-shadow: none; }
    .ch08-mark.sub b { background: none; color: var(--c); border: 1.5px solid var(--c); box-shadow: none; font-size: 13px; }

    /* 2 · dict */
    .ch08-cands { display: flex; flex-direction: column; gap: 12px; width: 272px; }
    .ch08-cand { display: flex; align-items: center; gap: 8px; height: 64px; padding: 0 14px; border-radius: 12px; background: var(--panel); border: 1.5px solid var(--line); text-align: left; transition: all .15s; }
    .ch08-cand:hover { border-color: var(--plain); transform: translateX(4px); }
    .ch08-cand.on { border-color: var(--plain); background: var(--panel2); }
    .ch08-cand .ch08-cs { flex: 1; font-size: 14px; font-weight: 700; color: var(--plain); white-space: nowrap; }
    .ch08-cand.hit { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 10%, var(--panel)); }
    .ch08-cand.hit .ch08-cs { color: var(--danger); text-decoration: line-through; }
    .ch08-cand.ok { border-color: var(--safe); background: color-mix(in srgb, var(--safe) 10%, var(--panel)); box-shadow: 0 0 16px color-mix(in srgb, var(--safe) 35%, transparent); }
    .ch08-cand.ok .ch08-cs { color: var(--safe); }
    .ch08-res { font-weight: 800; font-size: 14px; color: var(--c); white-space: nowrap; }
    .ch08-dline { display: flex; align-items: center; gap: 10px; height: 36px; width: 660px; }
    .ch08-dico { font-size: 22px; width: 28px; text-align: center; }
    .ch08-drow { display: flex; gap: 2px; flex: 1; }
    .ch08-drow b { width: 20px; height: 30px; display: grid; place-items: center; border-radius: 5px; font: 700 15px var(--mono); color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); }
    .ch08-drow b.new { animation: ch08new .45s; }
    .ch08-drow.same b { background: var(--danger); color: #12060a; }
    .ch08-dline .hex { flex: none; }
    .ch08-dline.same .hx { background: var(--danger); color: #12060a; font-weight: 800; animation: ch08new .45s; }
    .ch08-cand.ask { animation: ch08cask 1.1s ease-in-out infinite; }
    @keyframes ch08cask { 50% { border-color: var(--plain); box-shadow: 0 0 16px color-mix(in srgb, var(--plain) 55%, transparent); } }
    @keyframes ch08new { 0% { background: #fff; color: #000; transform: scale(1.3); } }
    .ch08-map { position: relative; width: 660px; height: 363px; border-radius: 10px; overflow: hidden; border: 1px solid var(--line); background: #060a12; }
    .ch08-map canvas { width: 660px; height: 363px; display: block; }
    .ch08-cnt { position: absolute; left: 12px; top: 9px; font-weight: 800; font-size: 19px; color: var(--danger); }

    /* 3 · cold */
    .ch08-ind { display: flex; align-items: center; gap: 22px; height: 34px; font-weight: 800; font-size: 17px; }
    .ch08-ind span { display: inline-flex; align-items: center; gap: 6px; }
    .ch08-ind .ic { font-size: 22px; transition: all .3s; }
    .ch08-ind .ic.off { opacity: .22; filter: grayscale(1); }
    .ch08-ramwrap { position: relative; line-height: 0; border-radius: 6px; transition: box-shadow .4s; }
    .ch08-ramwrap.cold { box-shadow: 0 0 0 3px #e3f2ff, 0 0 30px 4px #cfe8ff; }
    .ch08-ramwrap.cold::after { content: "❄️"; position: absolute; right: 8px; top: 8px; font-size: 30px; line-height: 1; }
    .ch08-scan { position: absolute; top: 0; bottom: 0; width: 4px; margin-left: -2px; background: var(--danger); box-shadow: 0 0 16px 4px var(--danger); display: none; z-index: 2; }
    .ch08-capt { position: absolute; left: 0; top: 0; bottom: 0; width: 0; background: color-mix(in srgb, var(--danger) 13%, transparent); pointer-events: none; }
    .ch08-thr { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #fff; }
    .ch08-loot { width: 284px; align-items: center; gap: 12px; }
    .ch08-got { height: 94px; display: grid; place-items: center; }
    .ch08-got .hex { visibility: hidden; }
    .ch08-got.has .hex { visibility: visible; }
    .ch08-got.bad .hx.k-meta { text-decoration: line-through; opacity: .7; }

    /* 4 · state */
    .ch08-dev { width: 440px; align-items: center; gap: 18px; padding: 20px 16px; }
    .ch08-scr { width: 310px; height: 176px; border-radius: 12px 12px 4px 4px; border: 3px solid #33415f; background: #05070c; display: grid; place-items: center; text-align: center; font-size: 58px; line-height: 1.1; transition: all .3s; }
    .ch08-scr small { display: block; font: 16px var(--mono); letter-spacing: 5px; color: var(--dim); margin-top: 6px; }
    .ch08-scr.sleep { font-size: 34px; }
    .ch08-scr.lock { background: linear-gradient(160deg, #1a2540, #0e1526); }
    .ch08-scr.use { background: color-mix(in srgb, var(--plain) 24%, #0c1220); border-color: var(--plain); }
    .ch08-scr.broken { border-color: var(--danger); box-shadow: 0 0 22px var(--danger); }
    .ch08-board { display: flex; align-items: stretch; gap: 12px; }
    .ch08-part { height: 104px; border-radius: 11px; border: 1.5px solid color-mix(in srgb, var(--c) 55%, var(--line)); background: color-mix(in srgb, var(--c) 10%, var(--panel));
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; transition: all .3s; }
    .ch08-part .nm { font-size: 11px; font-weight: 800; letter-spacing: .1em; color: var(--c); }
    .ch08-part.port { width: 60px; font-size: 28px; }
    .ch08-part.ramc { width: 172px; }
    .ch08-part.dsk { width: 150px; }
    .ch08-part.dead { opacity: .5; }
    .ch08-part.frost { box-shadow: 0 0 0 3px #e3f2ff, 0 0 24px #cfe8ff; }
    .ch08-part.live { border-color: var(--danger); box-shadow: 0 0 18px var(--danger); }
    .ch08-kslot { width: 62px; height: 46px; border-radius: 9px; display: grid; place-items: center; font-size: 27px; border: 1.5px dashed var(--line); transition: all .3s; }
    .ch08-kslot span { opacity: 0; transition: opacity .3s; }
    .ch08-kslot.has { border: 1.5px solid var(--key); background: color-mix(in srgb, var(--key) 22%, #0c1220); box-shadow: 0 0 16px var(--key); }
    .ch08-kslot.has span { opacity: 1; }
    .ch08-items { display: flex; gap: 8px; font-size: 27px; height: 46px; align-items: center; }
    .ch08-items .off { display: none; }
    .ch08-mx { display: grid; grid-template-columns: 112px repeat(4, 94px); gap: 9px; align-items: center; }
    .ch08-mx .btn { height: 70px; flex-direction: column; gap: 3px; padding: 0; justify-content: center; font-size: 13px; }
    .ch08-mx .btn .ico { font-size: 24px; }
    .ch08-mxr { height: 54px; padding: 0 10px; border-radius: 10px; display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 13px; color: var(--dim); white-space: nowrap; transition: all .2s;
      border: 1px solid var(--line); background: var(--panel); }
    .ch08-mxr:hover { color: var(--text); border-color: var(--dim); }
    .ch08-mxr.on { color: var(--text); background: var(--panel2); border-color: var(--text); box-shadow: inset 3px 0 0 var(--text); }
    .ch08-mxr.all { color: var(--safe); border-color: var(--safe); box-shadow: inset 3px 0 0 var(--safe), 0 0 16px color-mix(in srgb, var(--safe) 45%, transparent); }
    .ch08-cell { height: 54px; border-radius: 10px; border: 1px solid var(--line); background: #0d1320; display: grid; place-items: center; font-size: 25px; font-weight: 900; transition: all .25s; }
    .ch08-cell.on { border-color: var(--dim); }
    .ch08-cell.ok { color: var(--safe); border-color: color-mix(in srgb, var(--safe) 60%, transparent); background: color-mix(in srgb, var(--safe) 18%, #0c1220); }
    .ch08-cell svg { filter: drop-shadow(0 0 5px var(--safe)); }
    .ch08-cell.bad { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 42%, #0c1220); text-shadow: 0 0 10px var(--key), 0 0 3px var(--key); }
    .ch08-mxr.ask { animation: ch08ask 1.1s ease-in-out infinite; }
    @keyframes ch08ask { 50% { color: var(--text); border-color: var(--text); background: var(--panel2); box-shadow: 0 0 18px var(--text); } }

    /* 5 · human */
    .ch08-world { position: relative; width: 1040px; height: 600px; flex: none; }
    .ch08-world > * { position: absolute; }
    .ch08-ov { left: 0; top: 0; pointer-events: none; }
    .ch08-route { fill: none; stroke: var(--danger); stroke-width: 3; stroke-linecap: round; filter: drop-shadow(0 0 4px var(--danger)); }
    .ch08-cone { fill: color-mix(in srgb, var(--danger) 17%, transparent); stroke: var(--danger); stroke-width: 1.5; stroke-dasharray: 5 5; }
    .ch08-link { fill: none; stroke: var(--line); stroke-width: 4; stroke-linecap: round; transition: all .3s; }
    .ch08-link.hot { stroke: var(--danger); filter: drop-shadow(0 0 5px var(--danger)); }
    .ch08-wall { left: 478px; top: 68px; width: 104px; height: 456px; padding: 0; border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; gap: 3px;
      border: 2px solid var(--safe); background: #07100d; box-shadow: 0 0 34px color-mix(in srgb, var(--safe) 55%, transparent); animation: ch08glow 2.4s ease-in-out infinite; }
    .ch08-wall:hover { filter: brightness(1.25); }
    .ch08-wall.hit { animation: ch08hit .42s, ch08glow 2.4s ease-in-out infinite; }
    @keyframes ch08glow { 50% { box-shadow: 0 0 56px color-mix(in srgb, var(--safe) 80%, transparent); } }
    @keyframes ch08hit { 25% { filter: brightness(2.2); transform: translateX(5px); } 60% { transform: translateX(-2px); } }
    .ch08-bricks { display: flex; gap: 3px; flex: none; }
    .ch08-bricks:nth-child(odd) { margin-left: -27px; }
    .ch08-bricks i { flex: none; width: 51px; height: 21px; border-radius: 3px; background: color-mix(in srgb, var(--safe) 32%, #0c1220); }
    .ch08-wplate { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 94px; padding: 12px 0; border-radius: 10px; display: flex; flex-direction: column; align-items: center; gap: 5px;
      background: rgba(5, 12, 9, .88); color: var(--safe); font-size: 15px; font-weight: 700; }
    .ch08-wplate b { font-size: 31px; font-weight: 900; letter-spacing: .04em; text-shadow: 0 0 14px var(--safe); }
    .ch08-wt { color: var(--text); font-size: 13px; }
    .ch08-wt:empty { display: none; }
    .ch08-pick { left: 434px; top: 278px; font-size: 34px; line-height: 1; pointer-events: none; transform-origin: 30% 80%; }
    .ch08-owner { left: 70px; top: 232px; font-size: 64px; line-height: 1; }
    .ch08-find { transition: filter .2s, opacity .2s; }
    .ch08-find:hover { filter: brightness(1.35); }
    .ch08-find.hint { animation: ch08hint 1.3s ease-in-out infinite; }
    @keyframes ch08hint { 50% { filter: brightness(1.5) drop-shadow(0 0 10px var(--danger)); opacity: 1; } }
    .ch08-spot { width: 64px; height: 64px; display: grid; place-items: center; font-size: 40px; line-height: 1; opacity: .8; filter: grayscale(.75) brightness(1.5); }
    .ch08-spot:hover { opacity: 1; filter: none; }
    .ch08-spot.found { display: none; }
    .ch08-tok:not(.in) { display: none; }
    .ch08-tok.in { animation: ch08pop .4s; }
    @keyframes ch08pop { 0% { transform: scale(.2); opacity: 0; } 65% { transform: scale(1.2); } }
    .ch08-lap { left: 170px; top: 172px; width: 240px; height: 126px; border-radius: 12px 12px 4px 4px; border: 3px solid #33415f; background: linear-gradient(160deg, #1a2540, #0e1526);
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; font-size: 34px; line-height: 1; transition: background .3s, border-color .3s; }
    .ch08-lap.use { background: color-mix(in srgb, var(--plain) 24%, #0c1220); border-color: var(--plain); font-size: 58px; }
    .ch08-lap.use .ch08-field { display: none; }
    .ch08-field { width: 176px; height: 26px; border-radius: 13px; border: 1px solid var(--line); background: #05070c; display: grid; place-items: center; font-size: 19px; letter-spacing: 3px; color: var(--plain); }
    .ch08-fake { border-color: var(--danger); box-shadow: 0 0 24px var(--danger); opacity: 0; transform: translateY(-110px); transition: transform .35s, opacity .35s; pointer-events: none; }
    .ch08-fake.in { opacity: 1; transform: none; }
    .ch08-fake em { position: absolute; right: 7px; top: 5px; font-size: 20px; font-style: normal; }
    .ch08-kb { left: 170px; top: 310px; width: 240px; height: 64px; padding: 7px; border-radius: 4px 4px 12px 12px; background: #1a2439; border: 1px solid var(--line);
      display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px; }
    .ch08-kb i { border-radius: 3px; background: #2b3856; display: grid; place-items: center; font: 800 11px var(--mono); color: #06080d; }
    .ch08-kb i.on { background: var(--plain); box-shadow: 0 0 10px var(--plain); transform: scale(1.4); z-index: 1; }
    .ch08-dongle { left: 302px; top: 371px; width: 22px; height: 18px; border-radius: 4px; background: var(--danger); box-shadow: 0 0 12px var(--danger); transform: scale(0); transition: transform .25s; }
    .ch08-dongle.in { transform: scale(1); }
    .ch08-tok { width: 64px; display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; font-weight: 800; color: var(--dim); white-space: nowrap; }
    .ch08-tok b { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; font-size: 30px; border: 2px solid color-mix(in srgb, var(--danger) 60%, var(--line));
      background: color-mix(in srgb, var(--danger) 12%, var(--panel)); transition: all .2s; animation: ch08beck 1.8s ease-in-out infinite; }
    @keyframes ch08beck { 50% { box-shadow: 0 0 14px color-mix(in srgb, var(--danger) 70%, transparent); } }
    .ch08-tok:hover b { transform: scale(1.1); }
    .ch08-tok.act b { animation: none; border-color: var(--danger); box-shadow: 0 0 24px var(--danger); }
    .ch08-tok.won { color: var(--danger); }
    .ch08-tok.won b { animation: none; border-color: var(--danger); background: color-mix(in srgb, var(--danger) 48%, var(--panel)); }
    .ch08-gate { left: 612px; top: 258px; width: 84px; height: 84px; border-radius: 16px; border: 2px solid var(--safe); background: color-mix(in srgb, var(--safe) 14%, var(--panel));
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; font-size: 34px; line-height: 1; transition: all .3s; }
    .ch08-gate.open { border-color: var(--danger); background: color-mix(in srgb, var(--danger) 22%, var(--panel)); box-shadow: 0 0 24px var(--danger); }
    .ch08-pips { display: flex; gap: 4px; }
    .ch08-pips i { width: 8px; height: 8px; border-radius: 50%; background: var(--line); transition: all .3s; }
    .ch08-pips i.on { background: var(--danger); box-shadow: 0 0 6px var(--danger); }
    .ch08-hdisk { left: 726px; top: 222px; }
    .ch08-hplat { left: 790px; top: 22px; }
    .ch08-pill { transform: translate(-50%, -50%); height: 26px; padding: 0 10px; border-radius: 13px; display: flex; align-items: center; white-space: nowrap; z-index: 5; pointer-events: none;
      font-size: 13px; font-weight: 700; color: #12060a; background: var(--danger); box-shadow: 0 0 14px var(--danger); }
    .ch08-pill:empty { display: none; }
    .ch08-pill::before { content: "🔤"; margin-right: 6px; }
    .ch08-pill.full { animation: ch08full .45s; }
    .ch08-hdisk .card-t { height: 20px; }
    .ch08-loot2 { position: static; transform: none; margin-left: auto; height: 20px; font-size: 12px; letter-spacing: 0; text-transform: none; }
    .ch08-dongle::before { content: ""; position: absolute; left: 6px; top: -6px; width: 10px; height: 7px; border-radius: 2px 2px 0 0; background: #aab6cf; }
    @keyframes ch08full { 45% { transform: translate(-50%, -50%) scale(1.3); } }
  `);

  // ───────────────────────── 1. brute force: space ÷ speed ─────────────────────────
  const LOW = 'abcdefghijklmnopqrstuvwxyz', DIG = '0123456789';
  const PRINT = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).join('');
  const WORDS = ['maple', 'orbit', 'crisp', 'tuba', 'lemon', 'river', 'cloud', 'piano', 'tiger', 'spoon', 'amber', 'delta', 'koala', 'mango', 'noble', 'quilt', 'raven', 'solar', 'ultra', 'zebra', 'frost', 'ember', 'pixel', 'waltz'];
  const PW = [
    { id: 'pin', label: 'PIN 4', cs: DIG, len: 4, secret: '7294' },
    { id: 'low', label: 'abc 6', cs: LOW, len: 6, secret: 'vkqmzt' },
    { id: 'aln', label: 'aB3 8', cs: LOW + LOW.toUpperCase() + DIG, len: 8, secret: 'T4nq8Lw2' },
    { id: 'words', label: '단어 4', icon: '🎲', n: 7776, len: 4, secret: ['maple', 'orbit', 'crisp', 'tuba'], frac: 0.62 },   // diceware: 7776 words
    { id: 'rnd', label: '문자 12', icon: '🎲', cs: PRINT, len: 12, secret: 'v9$Kq#2mZ!xR' },
  ];
  PW.forEach((p) => {
    if (p.cs) {
      p.n = p.cs.length;
      p.secret = p.secret.split('');
      p.frac = p.secret.reduce((a, ch) => a * p.n + p.cs.indexOf(ch), 0) / Math.pow(p.n, p.len);   // where exhaustive search meets it
    }
    p.space = Math.pow(p.n, p.len);
    p.join = (sym) => sym.join(p.cs ? '' : '-');
  });
  // guesses per second: fast hash vs a memory-hard KDF (Argon2-like: a GPU gains nothing) tuned to 0.5 s on the owner's machine.
  // The KEK bytes on screen in the slow setting are a PBKDF2 stand-in — C has no Argon2; the rate is the claim.
  const SPEED = { fast: { pc: 1e9, farm: 1e12 }, slow: { pc: 2, farm: 2000 } };
  const YEAR = 31557600, AES_KEYS = Math.pow(2, 128);
  const TL = { lo: -3, hi: 30, w: 960 };
  const tlX = (sec) => ((Math.min(TL.hi, Math.max(TL.lo, Math.log10(sec))) - TL.lo) / (TL.hi - TL.lo)) * TL.w;

  function sceneBrute(ctx) {
    const SALT = C.unhex('640697905be1c2a7');
    let p = PW[0], kdf = 'fast', rig = 'pc', gen = 0, run = null;
    const derive = (s) => (kdf === 'fast' ? C.sha256(C.concat(SALT, C.utf8(s))) : C.pbkdf2(C.utf8(s), SALT, 24, 32));
    const tagOf = (kek) => C.sha256(kek).subarray(0, 8);            // what the slot can verify a KEK against
    const symbolsAt = (idx) => {
      const out = [];
      for (let k = p.len - 1; k >= 0; k--) {
        const d = Math.floor(idx / Math.pow(p.n, k)) % p.n;
        out.push(p.cs ? p.cs[d] : WORDS[d % WORDS.length]);
      }
      return out;
    };

    const flow = K.flow({
      w: 980, h: 112, t: 'pipe',
      nodes: [
        { id: 'pw', x: 60, y: 44, icon: '🔤', label: '비밀번호', kind: 'plain' },
        { id: 'kdf', x: 232, y: 44, icon: '⚙️', label: 'KDF', kind: 'meta' },
        { id: 'kek', x: 404, y: 44, icon: '🗝', label: 'KEK', kind: 'key' },
        { id: 'slot', x: 576, y: 44, icon: '📦', label: '슬롯', kind: 'safe' },
        { id: 'dek', x: 748, y: 44, icon: '🔑', label: 'DEK', kind: 'key' },
        { id: 'disk', x: 920, y: 44, icon: '💽', label: '디스크', kind: 'cipher' },
      ],
      edges: [{ from: 'pw', to: 'kdf', kind: 'plain' }, { from: 'kdf', to: 'kek', kind: 'key' }, { from: 'kek', to: 'slot', kind: 'key' },
        { from: 'slot', to: 'dek', kind: 'key' }, { from: 'dek', to: 'disk', kind: 'key' }],
    });
    flow.classList.add('ch08-pipe');
    const beaming = {};
    const beam = (id, o) => {                       // never overlap two pulses on one edge
      if (beaming[id]) return Promise.resolve();
      beaming[id] = true;
      return flow.pulse(id, o).then(() => { beaming[id] = false; });
    };

    const reel = h('div', { class: 'ch08-reel mono', t: 'reel' });
    const gpus = h('div', { class: 'ch08-gpus' }, Array.from({ length: 40 }, (_, i) => h('i', { style: { '--d': -((i * 37) % 23) / 50 + 's' } })));
    const rigX = h('span', { class: 'ch08-rigx mono ch08-num' });
    const meter = K.meter({ kind: 'danger', t: 'tried' });
    const seen = h('div', { class: 'ch08-seen', t: 'seen' }, '🐧');      // what the thief reads once the slot gives up the DEK
    const atk = K.card({ kind: 'danger', class: 'ch08-atk' }, reel, h('div', { class: 'ch08-rig' }, gpus, rigX), meter, seen);

    const vSpace = h('span', { class: 'mono ch08-num' }), vSpeed = h('span', { class: 'mono ch08-num' }), vTime = h('span', { class: 'mono ch08-num' });
    const cTime = h('div', { class: 'ch08-chip k-danger', t: 'time' }, h('span', '⏱'), vTime);
    const eq = h('div', { class: 'ch08-eq' },
      h('div', { class: 'ch08-chip k-plain' }, h('span', '🔤'), vSpace), h('span', { class: 'ch08-op' }, '÷'),
      h('div', { class: 'ch08-chip k-danger' }, h('span', '🦹'), vSpeed), h('span', { class: 'ch08-op' }, '='), cTime);

    // log-scale time line: 1 ms … 10³⁰ s
    const xY = tlX(YEAR), xU = tlX(K.UNIVERSE_SEC);
    const bar = h('div', { class: 'ch08-tl-bar', style: { background: `linear-gradient(to right, color-mix(in srgb, var(--danger) 70%, #0c1220) 0, color-mix(in srgb, var(--danger) 28%, #0c1220) ${xY}px, var(--line) ${xY}px, var(--line) ${xU}px, color-mix(in srgb, var(--safe) 45%, #0c1220) ${xU}px, color-mix(in srgb, var(--safe) 70%, #0c1220) 100%)` } });
    const tick = (sec, text) => h('i', { class: 'ch08-tick', style: { left: tlX(sec) + 'px' } }, h('span', text));
    const mTxt = h('b', { class: 'mono ch08-num' }), mark = h('div', { class: 'ch08-mark k-danger', t: 'mark' }, mTxt);
    const gTxt = h('b', { class: 'mono ch08-num' }), ghost = h('div', { class: 'ch08-mark ghost k-meta', style: { display: 'none' } }, gTxt);
    const kMark = h('div', { class: 'ch08-mark sub k-key' }, h('b', { class: 'mono ch08-num' }, '🔑 2¹²⁸'));
    const tl = h('div', { class: 'ch08-tl' }, bar, tick(1, '1초'), tick(86400, '1일'), tick(YEAR, '1년'), tick(K.UNIVERSE_SEC, '우주'), kMark, ghost, mark);

    const level = (sec) => (sec > K.UNIVERSE_SEC ? 'safe' : sec > YEAR ? 'meta' : 'danger');
    const clampX = (x) => Math.min(TL.w - 24, Math.max(24, x));
    let lastTime = null;

    function showGuess(sym, hit) {
      const bs = reel.children;
      for (let i = 0; i < sym.length; i++) bs[i].textContent = sym[i];
      reel.classList.toggle('hit', !!hit);
      const s = p.join(sym), kek = derive(s);
      flow.set('pw', { sub: s.length > 15 ? s.slice(0, 14) + '…' : s });
      flow.set('kek', { sub: C.hex(kek.subarray(0, 4), ' ') + '…' });
      return kek;
    }

    function restart() {
      const g = ++gen, speed = SPEED[kdf][rig], time = p.space / speed;
      run = { t: 0, speed, crackAt: p.frac * p.space, last: -1, state: 'run', tag: tagOf(derive(p.join(p.secret))) };
      reel.className = 'ch08-reel mono' + (p.cs ? '' : ' w');
      reel.replaceChildren(...p.secret.map(() => h('b', '·')));
      gpus.childNodes.forEach((n, i) => n.classList.toggle('on', rig === 'farm' || i === 0));
      rigX.textContent = rig === 'farm' ? '×1000' : '×1';
      flow.classList.toggle('heavy', kdf === 'slow');
      flow.classList.remove('idle');
      flow.set('kdf', { sub: kdf === 'slow' ? 'Argon2 0.5s' : '' });
      seen.classList.remove('in');
      flow.set('slot', { kind: 'safe', hot: false }).set('dek', { hot: false }).set('disk', { kind: 'cipher', icon: '💽', hot: false });
      vSpace.textContent = K.fmt.num(p.space);
      vSpeed.textContent = K.fmt.num(speed) + '/s';
      vTime.textContent = K.fmt.time(time);
      const lv = level(time);
      cTime.className = 'ch08-chip k-' + lv;
      if (lastTime != null && lastTime !== time) {                     // leave a ghost where the marker was
        ghost.style.display = '';
        ghost.style.left = clampX(tlX(lastTime)) + 'px';
        gTxt.textContent = K.fmt.time(lastTime);
      }
      lastTime = time;
      mark.className = 'ch08-mark k-' + lv;
      mark.style.left = clampX(tlX(time)) + 'px';
      mTxt.textContent = '🔤 ' + K.fmt.time(time);
      kMark.style.left = clampX(tlX(AES_KEYS / SPEED.fast[rig])) + 'px';   // guessing the key itself skips the KDF — and is still hopeless
      meter.set(0, '0 / ' + K.fmt.num(p.space));
      farmBtn.classList.toggle('ch08-dare', rig === 'pc' && time > K.UNIVERSE_SEC);   // past the universe against one PC — the thief has more to throw at it
      if (rig === 'farm' && time > K.UNIVERSE_SEC) {
        ctx.after(800, () => {
          if (g !== gen) return;
          flow.set('slot', { hot: true });
          K.burst(mark, { kind: 'safe', n: 20 });
          ctx.done();
        });
      }
    }

    async function crack(g) {
      run.state = 'cracked';
      const kek = showGuess(p.secret, true);
      meter.set(p.frac, K.fmt.num(run.crackAt) + ' / ' + K.fmt.num(p.space));
      if (!C.eq(tagOf(kek), run.tag)) return;                           // the slot really opens for this KEK
      flow.classList.add('idle');
      flow.set('slot', { kind: 'danger', hot: true });
      K.burst(reel, { kind: 'danger', n: 22 });
      K.kick(atk, 'pop');
      await flow.pulse('slot>dek', { kind: 'danger', ms: 380 });
      if (g !== gen) return;
      flow.set('dek', { hot: true });
      await flow.pulse('dek>disk', { kind: 'danger', ms: 380 });
      if (g !== gen) return;
      flow.set('disk', { hot: true });                                  // the 💽 itself stays ciphertext; the thief now reads through the key
      await ctx.fly(flow.node('disk'), seen, { kind: 'plain', text: '🐧', w: 52, h: 52, ms: 520 });
      if (g !== gen) return;
      seen.classList.add('in');
    }

    ctx.frame((dt) => {
      if (!run || run.state !== 'run') return;
      run.t += Math.min(dt, 0.1);
      const eta = run.crackAt / run.speed;
      const tried = eta < 0.8 ? run.crackAt * Math.min(1, run.t / 0.8) : Math.min(run.crackAt, run.speed * run.t);   // "instant" still gets a visible 0.8 s
      if (tried >= run.crackAt) { crack(gen); return; }
      const idx = Math.floor(tried);
      if (idx === run.last) return;
      run.last = idx;
      showGuess(symbolsAt(idx));
      meter.set(tried / p.space, K.fmt.num(idx) + ' / ' + K.fmt.num(p.space));
      if (run.speed < 20) {                                             // slow enough to watch every single guess grind through the KDF
        ctx.fly(reel, flow.node('pw'), { kind: 'plain', w: 46, h: 20, ms: 180 });
        beam('pw>kdf', { ms: 160 }).then(() => beam('kdf>kek', { ms: 160 })).then(() => beam('kek>slot', { ms: 120 }));
      }
    });
    ctx.every(330, () => {                                              // a stream too fast to follow: just the beam
      if (!run || run.state !== 'run' || run.speed < 20) return;
      ctx.fly(reel, flow.node('pw'), { kind: 'plain', w: 46, h: 20, ms: 200 });
      ['pw>kdf', 'kdf>kek', 'kek>slot'].forEach((id) => beam(id, { n: 2, ms: 190, gap: 90 }));
    });

    const pwSeg = K.seg(PW.map((q) => ({ value: q.id, label: q.label, icon: q.icon })), p.id, (v) => { p = PW.find((q) => q.id === v); restart(); }, { t: 'pw' });
    const kdfSeg = K.seg([{ value: 'fast', icon: '⚡', label: '해시' }, { value: 'slow', icon: '⚙️', label: '0.5초' }], kdf, (v) => { kdf = v; restart(); }, { t: 'kdf' });
    const rigSeg = K.seg([{ value: 'pc', icon: '🖥', kind: 'danger' }, { value: 'farm', icon: '🖥', label: '×1000', kind: 'danger' }], rig, (v) => { rig = v; restart(); }, { t: 'rig' });

    const farmBtn = rigSeg.querySelector('[data-t="rig-farm"]');

    ctx.stage.append(h('div', { class: 'ch08-col' }, flow, K.row({ style: { gap: '26px' } }, atk, eq), tl));
    ctx.dock.append(pwSeg, h('i', { class: 'dock-sep' }), kdfSeg, h('i', { class: 'dock-sep' }), rigSeg);
    restart();
  }

  // ───────────────────────── 2. dictionary: people pick from a small island ─────────────────────────
  // A concept map, not a word list: the bright island is "what people choose" (📖 core + a ring of predictable decorations);
  // the dark field around it is every other string. `steps` = how a book word is dressed up into the candidate.
  const MAP = { w: 600, h: 330, cx: 185, cy: 172, core: 52, R: 128, T: 2.3 };
  const CANDS = [
    { s: '123456', steps: ['123456'], r: 0, a: 0, ly: 17 },
    { s: 'dragon', steps: ['dragon'], r: 34, a: 178, ly: -11 },
    { s: 'P@ssw0rd!', steps: ['password', 'Password', 'P@ssw0rd', 'P@ssw0rd!'], r: 108, a: 140, ly: 17 },
    { s: 'Summer2024', steps: ['summer', 'Summer', 'Summer2024'], r: 86, a: 28, ly: 17 },
    { s: PW[4].secret.join(''), rnd: true, x: 470, y: 150, ly: 17 },         // scene 1's 12 random characters — the ✓ holds under brute force too
  ];
  CANDS.forEach((c) => {
    if (c.rnd) return;
    c.x = MAP.cx + c.r * Math.cos((c.a * Math.PI) / 180);
    c.y = MAP.cy + c.r * Math.sin((c.a * Math.PI) / 180);
  });
  // what the attacker's tool tries, in order: the book, then the same words in each predictable costume
  const cap = (w) => w[0].toUpperCase() + w.slice(1), leet = (w) => w.replace(/a/g, '@').replace(/o/g, '0').replace(/i/g, '1').replace(/e/g, '3');
  const GUESSES = ['123456'].concat([(w) => w, cap, (w) => leet(cap(w)), (w) => cap(w) + '2024', (w) => leet(cap(w)) + '!']
    .flatMap((rule) => ['password', 'qwerty', 'dragon', 'iloveyou', 'summer', 'monkey'].map(rule)));
  const sweepCount = (r) => (r <= 0 ? 1 : Math.pow(10, (9 * r) / MAP.R));     // ring radius ↔ guesses so far (log scale, the island ≈ 10⁹)

  function sceneDict(ctx) {
    const rgba = (kind, a) => `rgba(${K.RGB[kind].join(',')},${a})`;
    const res = CANDS.map(() => null);
    let anim = null, sel = -1, sweep = 0;
    const passed = () => res.some((r) => r && !r.hit);
    const fooled = () => res.some((r, i) => r && r.hit && CANDS[i].steps.length > 1);   // a book word in a predictable costume was found

    // static background: the dark field of all strings and the bright island of human choices
    const ZZ = 2.2;                                    // canvas pixels per map unit (the map is shown at 1.1×, retina-sharp)
    const bg = h('canvas', { width: MAP.w * ZZ, height: MAP.h * ZZ }), bgc = bg.getContext('2d'), rnd = C.rng(808);
    bgc.scale(ZZ, ZZ);
    bgc.fillStyle = rgba('meta', 0.32);
    for (let i = 0; i < 900; i++) bgc.fillRect(rnd.float() * MAP.w, rnd.float() * MAP.h, 1.5, 1.5);
    const glow = bgc.createRadialGradient(MAP.cx, MAP.cy, 0, MAP.cx, MAP.cy, MAP.R);
    glow.addColorStop(0, rgba('plain', 0.3)); glow.addColorStop(0.42, rgba('plain', 0.14)); glow.addColorStop(1, rgba('plain', 0.04));
    bgc.fillStyle = glow;
    bgc.beginPath(); bgc.arc(MAP.cx, MAP.cy, MAP.R, 0, 6.2832); bgc.fill();
    bgc.fillStyle = rgba('plain', 0.75);
    for (let i = 0; i < 420; i++) {
      const r = MAP.R * Math.pow(rnd.float(), 0.75), a = rnd.float() * 6.2832;
      bgc.fillRect(MAP.cx + r * Math.cos(a), MAP.cy + r * Math.sin(a), 2, 2);
    }
    bgc.setLineDash([4, 5]); bgc.lineWidth = 1.2; bgc.strokeStyle = rgba('plain', 0.55);
    [MAP.core, MAP.R].forEach((r) => { bgc.beginPath(); bgc.arc(MAP.cx, MAP.cy, r, 0, 6.2832); bgc.stroke(); });
    bgc.textAlign = 'center'; bgc.textBaseline = 'middle';
    bgc.font = '22px sans-serif'; bgc.fillText('📖', MAP.cx + 24, MAP.cy - 24);
    bgc.font = '800 14px ui-rounded, sans-serif'; bgc.fillStyle = rgba('plain', 0.95);
    [['Aa', 268], ['@', 322], ['!', 82], ['2024', 212]].forEach(([txt, deg]) => {
      const a = (deg * Math.PI) / 180, r = (MAP.core + MAP.R) / 2;
      bgc.fillText(txt, MAP.cx + r * Math.cos(a), MAP.cy + r * Math.sin(a));
    });

    const cv = h('canvas', { width: MAP.w * ZZ, height: MAP.h * ZZ }), g = cv.getContext('2d');
    const cnt = h('div', { class: 'ch08-cnt mono ch08-num' });
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.drawImage(bg, 0, 0);
      g.scale(ZZ, ZZ);
      if (sweep > 0) {
        g.beginPath(); g.arc(MAP.cx, MAP.cy, sweep, 0, 6.2832);
        g.fillStyle = rgba('danger', 0.2); g.fill();
        g.lineWidth = 2.5; g.strokeStyle = rgba('danger', 0.95); g.stroke();
      }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 11px ui-monospace, Menlo, monospace';
      CANDS.forEach((c, i) => {
        if (!res[i] && i !== sel) return;
        const kind = !res[i] ? 'gray' : res[i].hit ? 'danger' : 'safe';
        g.beginPath(); g.arc(c.x, c.y, i === sel ? 7 : 5, 0, 6.2832);
        g.fillStyle = rgba(kind, 1); g.shadowColor = rgba(kind, 1); g.shadowBlur = 12; g.fill(); g.shadowBlur = 0;
        const tw = g.measureText(c.s).width + 8;
        g.fillStyle = 'rgba(6,10,18,.82)'; g.fillRect(c.x - tw / 2, c.y + c.ly - 7, tw, 14);
        g.fillStyle = rgba(kind, 1); g.fillText(c.s, c.x, c.y + c.ly);
      });
    }

    // two rows to compare: what is locked away, and what the attacker has just built — each with its real SHA-256
    const mkRow = (icon, kind) => {
      const cells = h('div', { class: 'ch08-drow mono k-' + kind }), dig = K.bytes(new Uint8Array(4), { kind: 'meta', size: 'l', cols: 4, flash: false });
      const el = h('div', { class: 'ch08-dline' }, h('span', { class: 'ch08-dico' }, icon), cells, dig);
      let cur = '';
      el.set = (s, same, quiet) => {
        const prev = cur;
        cur = s;
        cells.replaceChildren(...s.split('').map((ch, i) => h('b', { class: !quiet && prev && prev[i] !== ch ? 'new' : '' }, ch)));
        cells.classList.toggle('same', !!same);
        el.classList.toggle('same', !!same);
        dig.style.visibility = s ? '' : 'hidden';
        el.hash = s ? C.sha256(C.utf8(s)).subarray(0, 4) : null;
        if (s) dig.update(el.hash, { kind: same ? 'danger' : 'meta' });
      };
      el.set('');                                       // nothing picked yet: no hash on show (two rows of 00 would read as "equal")
      return el;
    };
    const target = mkRow('🔒', 'plain'), built = mkRow('🦹', 'danger');

    const chips = CANDS.map((c, i) => {
      const badge = h('span', { class: 'ch08-res mono ch08-num' });
      const el = h('button', { class: 'ch08-cand', t: 'c-' + i, onclick: () => start(i) }, c.rnd ? h('span', '🎲') : null, h('span', { class: 'mono ch08-cs' }, c.s), badge);
      el.badge = badge;
      return el;
    });
    function paint() {
      const ask = passed() && !fooled();                // the survivor is found — a dressed-up word has not been seen falling yet
      chips.forEach((el, i) => {
        const r = res[i];
        el.className = 'ch08-cand' + (i === sel ? ' on' : '') + (r ? (r.hit ? ' hit' : ' ok') : '') + (ask && !anim && CANDS[i].steps && CANDS[i].steps.length > 1 ? ' ask' : '');
        el.badge.className = 'ch08-res mono ch08-num k-' + (r && r.hit ? 'danger' : 'safe');
        el.badge.textContent = !r ? '' : r.hit ? '✗ ' + K.fmt.num(r.n) : '✓';
      });
      draw();
    }
    function start(i) {
      sel = i;
      res[i] = null;
      sweep = 0;
      anim = { c: CANDS[i], i, t: 0, step: 0 };
      target.set(CANDS[i].s);
      built.set('');
      cnt.textContent = '';
      paint();
    }
    function finish(hit) {
      const { c, i } = anim;
      anim = null;
      res[i] = hit ? { hit: true, n: sweepCount(c.r) } : { hit: false };
      if (hit) target.set(c.s, true);
      paint();
      K.burst(chips[i], { kind: hit ? 'danger' : 'safe', n: 18 });
      if (hit) K.kick(chips[i]);
      if (passed() && fooled()) ctx.done();
    }
    ctx.frame((dt) => {
      if (!anim) return;
      const c = anim.c;
      anim.t += Math.min(dt, 0.05);
      const tHit = c.rnd ? Infinity : Math.max(0.45, (MAP.T * c.r) / MAP.R);
      sweep = Math.min(MAP.R, c.rnd ? MAP.R : c.r + 5, (MAP.R * anim.t) / MAP.T);
      cnt.textContent = '🦹 ' + K.fmt.num(sweepCount(Math.min(sweep, c.rnd ? MAP.R : c.r)));
      if (!c.rnd) {                                   // the book word is dressed up, one predictable decoration at a time
        const k = Math.min(c.steps.length, Math.floor((c.steps.length * anim.t) / tHit));
        if (k > anim.step) {
          anim.step = k;
          const s = c.steps[k - 1];
          built.set(s, k === c.steps.length && C.eq(C.sha256(C.utf8(s)).subarray(0, 4), target.hash));   // same string ⇒ same hash: found
        }
        if (anim.t >= tHit) return finish(true);
      } else {                                        // not in the book: wave after wave of human-style guesses goes by, none fits
        const k = Math.min(GUESSES.length, 1 + Math.floor((GUESSES.length * anim.t) / MAP.T));
        if (k > anim.step) {
          anim.step = k;
          built.set(GUESSES[k - 1], false, true);
        }
        if (anim.t >= MAP.T + 0.35) return finish(false);
      }
      draw();
    });

    ctx.stage.append(h('div', { class: 'ch08-cands' }, chips),
      K.card(null, target, built, h('div', { class: 'ch08-map', t: 'map' }, cv, cnt)));
    paint();
  }

  // ───────────────────────── 3. cold boot: RAM forgets slowly ─────────────────────────
  // A toy model of memory remanence: after power-off every charged cell falls back to its ground state, quickly when warm, slowly when cold.
  function sceneCold(ctx) {
    const RW = 64, RH = 32, S = 8, KX = 43, KY = 8, PX = 4, TAU_WARM = 2.6, TAU_COLD = 260, SCAN_MS = 2600, MAX_ERR = 38;   // ≤15 % damaged bits can still be repaired
    const rnd = C.rng(4242), key = rnd.bytes(32), k1 = key.subarray(0, 16), k2 = key.subarray(16);
    const cipher = C.xts.encryptDisk(K.img.toDisk(K.art('penguin')), k1, k2), art = K.art('penguin');
    const N = RW * RH, truth = new Uint8Array(N), ground = new Uint8Array(N), kinds = new Array(N), buf = new Uint8Array(N);
    const keyIdx = (b) => (KY + (b >> 4)) * RW + KX + (b & 15);
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      const i = y * RW + x;
      ground[i] = (y >> 2) & 1;                                           // cells discharge to 0 or to 1 depending on how they are wired
      if (x >= PX && x < PX + 32) { truth[i] = art[(y * 4 + 2) * 128 + (x - PX) * 4 + 2] > 120 ? 1 : 0; kinds[i] = 'plain'; }   // an open file, decrypted, in RAM
      else { truth[i] = rnd.int(2); kinds[i] = 'meta'; }
    }
    for (let b = 0; b < 256; b++) { truth[keyIdx(b)] = C.getBit(key, b); kinds[keyIdx(b)] = 'key'; }                         // the DEK: 256 bits
    const cur = truth.slice(), dead = new Uint8Array(N);                  // dead = discharged: whatever it reads now is no longer the key / the file
    let power = true, cold = false, clean = false, phase = 'idle', elapsed = 0, scanX = 0, gen = 0;

    const px = K.pixels(buf, { w: RW, h: RH, scale: S, kind: (i) => (dead[i] ? 'meta' : kinds[i]), t: 'ram' });
    const scan = h('i', { class: 'ch08-scan' }), capt = h('i', { class: 'ch08-capt' });
    px.append(capt, scan);
    const wrap = h('div', { class: 'ch08-ramwrap' }, px);
    const icPow = h('span', { class: 'ic' }, '⚡'), icTemp = h('span', { class: 'ic' }, '🌡'), vTemp = h('span', { class: 'mono ch08-num' }), vClock = h('span', { class: 'mono ch08-num' });
    const meter = K.meter({ label: '🔑', kind: 'key', t: 'intact' });
    const mb = meter.querySelector('.meter-b');
    mb.style.position = 'relative';
    mb.append(h('b', { class: 'ch08-thr', style: { left: (1 - (2 * MAX_ERR) / 256) * 100 + '%' } }));
    meter.querySelector('.meter-v').style.display = 'none';
    const ram = K.card({ t: '💻 RAM' }, h('div', { class: 'ch08-ind' }, icPow, h('span', icTemp, vTemp), h('span', h('span', { class: 'ic' }, '⏱'), vClock)), wrap, meter);

    const got = K.bytes(new Uint8Array(32), { cols: 8, kind: 'key', t: 'got' }), gotBox = h('div', { class: 'ch08-got' }, got);
    let upto = -1;
    const disk = K.pixels(K.img.fromDisk(cipher), { scale: 2, kind: (i) => (K.img.sectorAt(i & 127, i >> 7) <= upto ? 'plain' : 'cipher'), t: 'disk' });
    const loot = K.card({ t: '🦹', kind: 'danger', class: 'ch08-loot' }, gotBox, disk);

    const readKey = () => { const o = new Uint8Array(32); for (let b = 0; b < 256; b++) if (cur[keyIdx(b)]) o[b >> 3] |= 0x80 >> (b & 7); return o; };
    function render() {
      for (let i = 0; i < N; i++) buf[i] = cur[i] ? 255 : 26;
      px.update(buf);
      const intact = 1 - C.bitDiff(readKey(), key) / 256;
      meter.set((intact - 0.5) * 2, '', intact >= 1 - MAX_ERR / 256 ? 'key' : 'meta');   // half the bits right = nothing left
      vClock.textContent = elapsed.toFixed(1) + 's';
    }
    function paint() {
      icPow.classList.toggle('off', !power);
      icTemp.textContent = cold ? '❄️' : '🌡';
      vTemp.textContent = cold ? '−50°' : '20°';
      wrap.classList.toggle('cold', cold);
      cut.disabled = !power;
      cool.disabled = cold || phase !== 'idle';
      dumpB.disabled = power || phase !== 'idle';
      cut.lastChild.textContent = clean ? '종료' : '전원 차단';
      render();
    }
    function reset() {
      gen++;
      cur.set(truth);
      dead.fill(0);
      power = true; cold = false; phase = 'idle'; elapsed = 0; scanX = 0; upto = -1;
      scan.style.display = 'none';
      capt.style.width = '0';
      px.clearBoxes();
      gotBox.classList.remove('has', 'bad');
      disk.update(K.img.fromDisk(cipher));
      again.classList.remove('pulse');
      paint();
    }
    ctx.frame((dt) => {
      if (power || phase === 'done' || phase === 'search') return;
      dt = Math.min(dt, 0.1);
      elapsed += dt;
      const pf = 1 - Math.exp(-dt / (cold ? TAU_COLD : TAU_WARM)), x0 = phase === 'scan' ? Math.floor(scanX) : 0;   // what the dumper has read is safe on its own disk
      for (let y = 0; y < RH; y++) for (let x = x0; x < RW; x++) {
        const i = y * RW + x;
        if (!dead[i] && Math.random() < pf) { dead[i] = 1; cur[i] = ground[i]; }
      }
      render();
    });

    async function dump() {
      if (power || phase !== 'idle') return;
      const g = gen;
      phase = 'scan';
      paint();
      scan.style.display = 'block';
      await ctx.tween(SCAN_MS, (u) => {
        if (g !== gen) return;
        scanX = u * RW;
        scan.style.left = capt.style.width = scanX * S + 'px';
      }, K.ease.linear);
      if (g !== gen) return;
      phase = 'search';
      scan.style.display = 'none';
      render();
      let box = null;                                                     // look through the image for something shaped like a key
      for (const [x, y] of [[8, 6], [24, 14], [46, 14], [14, 2], [KX, KY]]) {
        if (box) box.remove();
        box = px.box(x, y, 16, 16, 'danger');
        await ctx.sleep(200);
        if (g !== gen) return;
      }
      const read = readKey(), err = C.bitDiff(read, key);
      phase = 'done';
      if (err > MAX_ERR) {                                                // too damaged (or wiped): the dump is carried off anyway — and opens nothing
        box.className = 'px-box k-meta';
        got.update(read, { diff: null, kinds: (i, b) => (b === key[i] ? 'key' : 'meta') });
        gotBox.classList.add('has', 'bad');
        await ctx.fly(box, gotBox, { kind: 'meta', w: 60, h: 40, ms: 550 });
        if (g !== gen) return;
        disk.update(K.img.fromDisk(C.xts.decryptDisk(cipher, read.subarray(0, 16), read.subarray(16))));   // really tried with the broken key: still noise
        K.kick(loot);
        if (read.every((b) => b === 0)) K.burst(wrap, { kind: 'safe', n: 20 });
        again.classList.add('pulse');
        return;
      }
      box.className = 'px-box k-key';
      got.update(read, { diff: key, kinds: null });
      gotBox.classList.add('has');
      await ctx.fly(box, gotBox, { kind: 'key', text: '🔑', w: 60, h: 40, ms: 550 });
      await ctx.sleep(500);
      if (g !== gen) return;
      got.update(key, { diff: key });                                     // the few flipped bits are repaired
      const out = cipher.slice();
      for (let s = 0; s < K.geo.SECTORS; s++) {
        out.set(C.xts.decrypt(cipher.subarray(s * 256, s * 256 + 256), k1, k2, s), s * 256);
        upto = s;
        if (s % 2) { disk.update(K.img.fromDisk(out)); await ctx.sleep(20); if (g !== gen) return; }
      }
      K.burst(disk, { kind: 'danger', n: 22 });
      ctx.done();
    }

    const cut = K.button('전원 차단', () => {
      if (!power) return;
      if (clean) for (let b = 0; b < 256; b++) { cur[keyIdx(b)] = 0; dead[keyIdx(b)] = 1; }   // a real shutdown erases the key first
      power = false;
      elapsed = 0;
      if (clean) K.kick(wrap, 'fadein');
      paint();
    }, { icon: '⏻', kind: 'danger', t: 'cut' });
    const cool = K.button('냉각', () => { if (cold || phase !== 'idle') return; cold = true; paint(); }, { icon: '❄️', t: 'cool' });
    const dumpB = K.button('덤프', dump, { icon: '📥', kind: 'danger', t: 'dump' });
    const again = K.button('', reset, { icon: '↺', t: 'again' });
    const cleanTg = K.toggle('완전 종료', false, (v) => { clean = v; reset(); }, { t: 'clean', kind: 'safe' });

    ctx.stage.append(ram, h('div', { class: 'arrow' }, '➜'), loot);
    ctx.dock.append(cut, cool, dumpB, again, h('i', { class: 'dock-sep' }), cleanTg);
    paint();
  }

  // ───────────────────────── 4. device state: where is the key right now? ─────────────────────────
  const STATES = [
    { id: 'off', icon: '⏻', label: '꺼짐', ram: false, scr: 'off' },
    { id: 'hib', icon: '💾', label: '최대 절전', ram: false, scr: 'off', image: true },   // RAM written to the encrypted disk, then power off
    { id: 'sleep', icon: '💤', label: '절전', ram: true, scr: 'sleep' },
    { id: 'lock', icon: '🔒', label: '잠금', ram: true, scr: 'lock' },
    { id: 'use', icon: '🐧', label: '사용 중', ram: true, scr: 'use' },
  ];
  // three ways to the key in RAM, one way to the bare disk
  const ATTACKS = [
    { id: 'cold', icon: '❄️', label: '콜드 부트', via: 'ram', wins: (s) => s.ram },
    { id: 'dma', icon: '🔌', label: 'DMA', via: 'port', wins: (s) => s.ram },
    { id: 'bypass', icon: '🖥', label: '화면 우회', via: 'scr', wins: (s) => s.ram },
    { id: 'pull', icon: '💽', label: '디스크', via: 'dsk', wins: () => false },
  ];

  function sceneState(ctx) {
    let cur = STATES[3], busy = false, gen = 0;          // opens on 잠금: the state people trust
    const result = {};                                   // 'state/attack' → 'ok' (blocked) | 'bad' (key taken)
    const sealed = () => STATES.some((s) => ATTACKS.every((a) => result[s.id + '/' + a.id] === 'ok'));
    const leaked = () => ['sleep', 'lock'].some((s) => ATTACKS.some((a) => result[s + '/' + a.id] === 'bad'));   // seen: asleep / locked still gives the key away

    const scr = h('div', { class: 'ch08-scr', t: 'screen' });
    const kslot = h('div', { class: 'ch08-kslot' }, h('span', '🔑'));
    const port = h('div', { class: 'ch08-part port k-meta' }, '🔌');
    const ramc = h('div', { class: 'ch08-part ramc k-meta' }, h('span', { class: 'nm' }, 'RAM'), kslot);
    const img = h('span', '💾');
    const dsk = h('div', { class: 'ch08-part dsk k-cipher' }, h('span', { class: 'nm' }, '💽'), h('div', { class: 'ch08-items' }, h('span', '📦'), img));
    const dev = K.card({ t: '💻', class: 'ch08-dev' }, scr, h('div', { class: 'ch08-board' }, port, ramc, dsk));
    const part = { ram: ramc, port, scr, dsk };

    const cells = {}, rows = {}, btns = {};
    const mx = h('div', { class: 'ch08-mx' }, h('span'),
      ATTACKS.map((a) => (btns[a.id] = K.button(a.label, () => attack(a), { icon: a.icon, kind: 'danger', t: 'atk-' + a.id }))),
      STATES.map((s) => [
        (rows[s.id] = h('button', { class: 'ch08-mxr', t: 'st-' + s.id, onclick: () => setState(s.id) }, h('span', s.icon), h('span', s.label))),
        ATTACKS.map((a) => (cells[s.id + '/' + a.id] = h('div', { class: 'ch08-cell', t: 'cell-' + s.id + '-' + a.id }))),
      ]));

    const shield = () => K.s('svg', { viewBox: '0 0 24 24', width: 30, height: 30 }, K.s('path', { d: 'M12 2 4 5v6c0 5.2 3.4 9.4 8 11 4.6-1.6 8-5.8 8-11V5z', fill: 'currentColor' }));
    function showScreen(mode, broken) {
      scr.className = 'ch08-scr ' + mode + (broken ? ' broken' : '');
      scr.replaceChildren(...(mode === 'use' ? ['🐧'] : mode === 'lock' ? [h('div', '🔒', h('small', '••••'))] : mode === 'sleep' ? ['💤'] : []));
    }
    function paint() {
      showScreen(cur.scr);
      kslot.classList.toggle('has', cur.ram);
      ramc.classList.toggle('dead', !cur.ram);
      port.classList.toggle('dead', !cur.ram);
      [ramc, port].forEach((el) => el.classList.remove('frost', 'live'));
      img.className = cur.image ? '' : 'off';
      const ask = sealed() && !leaked();                 // the safe state is found — the other half is still unseen
      STATES.forEach((s) => {
        const all = ATTACKS.every((a) => result[s.id + '/' + a.id] === 'ok');
        rows[s.id].className = 'ch08-mxr' + (s === cur ? ' on' : '') + (all ? ' all' : '') + (ask && s !== cur && (s.id === 'sleep' || s.id === 'lock') ? ' ask' : '');
        ATTACKS.forEach((a) => {
          const r = result[s.id + '/' + a.id], c = cells[s.id + '/' + a.id];
          c.className = 'ch08-cell' + (s === cur ? ' on' : '') + (r ? ' ' + r : '');
          c.replaceChildren(...(r === 'ok' ? [shield()] : r === 'bad' ? ['🔑'] : []));   // from the owner's side: green shield = held, key on red = stolen
        });
      });
    }
    function setBusy(v) {                                // one attack at a time: the other heads cannot act meanwhile
      busy = v;
      ATTACKS.forEach((a) => { btns[a.id].disabled = v; });
    }
    function setState(id) {
      const was = cur;
      if (id === was.id) return;
      cur = STATES.find((s) => s.id === id);
      gen++;
      setBusy(false);
      paint();
      if (cur.image && was.ram) ctx.fly(ramc, dsk, { kind: 'cipher', text: '💾', w: 54, h: 40, ms: 500 });   // hibernate: memory goes to the encrypted disk
      else if (cur.ram && !was.ram) K.kick(kslot, 'fadein');
    }
    async function attack(a) {
      if (busy) return;
      setBusy(true);
      const g = gen, s = cur, id = s.id + '/' + a.id, cell = cells[id], tgt = part[a.via], win = a.wins(s);
      await ctx.fly(btns[a.id], tgt, { kind: 'danger', text: a.icon, w: 46, h: 38, ms: 420 });
      if (g !== gen) return;
      if (a.id === 'cold') ramc.classList.add('frost');
      if (a.id === 'dma') { port.classList.add('live'); if (s.ram) await ctx.fly(port, ramc, { kind: 'danger', w: 22, h: 12, ms: 300 }); }
      if (a.id === 'bypass' && s.ram) showScreen('use', true);
      if (a.id === 'pull') await ctx.fly(dsk, cell, { kind: 'cipher', text: '💽', w: 50, h: 40, ms: 560 });   // only ciphertext leaves
      else await ctx.sleep(380);
      if (g !== gen) return;
      if (win) {
        await ctx.fly(kslot, cell, { kind: 'key', text: '🔑', w: 50, h: 40, ms: 520 });
        if (g !== gen) return;
        K.burst(cell, { kind: 'danger', n: 14 });
        K.kick(dev);
      } else K.kick(tgt);
      result[id] = win ? 'bad' : 'ok';
      setBusy(false);
      paint();
      if (ATTACKS.every((b) => result[s.id + '/' + b.id] === 'ok')) K.burst(rows[s.id], { kind: 'safe', n: 22 });
      if (sealed() && leaked()) ctx.done();              // both sides of "꺼야 잠긴다": one state blocks everything, a locked/sleeping one does not
    }

    ctx.stage.append(dev, K.card({ t: '🦹', kind: 'danger' }, mx));
    paint();
  }

  // ───────────────────────── 5. the human: nobody breaks the wall, they walk around it ─────────────────────────
  const OWNER_PW = PW[PW.length - 1].secret.join('');     // the 12 random characters that outlast the universe in scene 1
  // x,y = where the attacker stands; lane = the height at which the stolen password passes the wall; ex = where it drops onto the lock
  const THIEVES = [
    { id: 'cam', icon: '📹', label: '카메라', x: 40, y: 72, lane: 20, ex: 668, cone: [[410, 310], [170, 374]] },
    { id: 'fake', icon: '🎣', label: '가짜 화면', x: 258, y: 72, lane: 44, ex: 640 },
    { id: 'eye', icon: '👀', label: '어깨너머', x: 40, y: 404, lane: 572, ex: 676, cone: [[170, 310], [410, 374]] },
    { id: 'wrench', icon: '🔧', label: '렌치', x: 160, y: 404, lane: 556, ex: 654 },
    { id: 'keylog', icon: '⌨️', label: '키로거', x: 292, y: 404, lane: 540, ex: 632 },
  ];

  function sceneHuman(ctx) {
    // a real little disk: 🔤 → KDF → KEK → 📦 slot → 🔑 DEK → AES-XTS
    const rnd = C.rng(8085), dek = rnd.bytes(32), salt = rnd.bytes(8);
    const cipher = C.xts.encryptDisk(K.img.toDisk(K.art('penguin')), dek.subarray(0, 16), dek.subarray(16));
    const kekOf = (pw) => C.pbkdf2(C.utf8(pw), salt, 24, 16);
    const slot = C.ecb.encrypt(dek, kekOf(OWNER_PW)), tag = C.sha256(dek).subarray(0, 8);
    const unwrap = (pw) => { const d = C.ecb.decrypt(slot, kekOf(pw)); return C.eq(C.sha256(d).subarray(0, 8), tag) ? d : null; };
    let gen = 0, caught = '', hitBusy = false;

    // the wall (the mathematics) — hit it as often as you like
    const wallT = h('span', { class: 'mono ch08-num ch08-wt' });
    const wall = h('button', { class: 'ch08-wall', t: 'wall', onclick: hit },
      Array.from({ length: 19 }, () => h('div', { class: 'ch08-bricks' }, h('i'), h('i'), h('i'))),
      h('div', { class: 'ch08-wplate' }, h('b', 'AES'), h('span', { class: 'mono' }, '2¹²⁸'), wallT));
    const pick = h('div', { class: 'ch08-pick' }, '⛏️');
    async function hit() {
      if (hitBusy) return;
      hitBusy = true;
      pick.animate([{ transform: 'none' }, { transform: 'translateX(-20px) rotate(-55deg)', offset: 0.35 }, { transform: 'translateX(14px) rotate(30deg)', offset: 0.55 },
        { transform: 'translateX(-12px) rotate(-12deg)', offset: 0.75 }, { transform: 'none' }], { duration: 560 });
      await ctx.sleep(300);
      K.kick(wall, 'hit');
      const r = wall.getBoundingClientRect();
      K.burst({ left: r.left, top: r.top + r.height * 0.5, width: 0, height: 0 }, { kind: 'safe', n: 12, spread: 46 });
      wallT.textContent = '⏱ ' + K.fmt.time(AES_KEYS / SPEED.fast.farm);     // every key, at a GPU farm's pace
      await ctx.sleep(300);
      hitBusy = false;
    }

    // the owner at the laptop
    const by = (id) => thieves.find((a) => a.id === id);
    const owner = h('button', { class: 'ch08-owner ch08-find', t: 'spot-wrench', onclick: () => run(by('wrench')) }, '🧑');
    const scrIco = h('span', '🔒'), field = h('span', { class: 'ch08-field mono' });
    const lap = h('button', { class: 'ch08-lap ch08-find', t: 'spot-fake', onclick: () => run(by('fake')) }, scrIco, field);
    const fField = h('span', { class: 'ch08-field mono' });
    const fake = h('div', { class: 'ch08-lap ch08-fake' }, h('span', '🔒'), fField, h('em', '🎣'));
    const keys = Array.from({ length: 30 }, () => h('i'));
    const kb = h('button', { class: 'ch08-kb ch08-find mono', t: 'spot-keylog', onclick: () => run(by('keylog')) }, keys);
    // two hiding places in the room: a lamp over the desk, a door behind the chair
    const lamp = h('button', { class: 'ch08-spot ch08-find', t: 'spot-cam', style: { left: '40px', top: '72px' }, onclick: () => run(by('cam')) }, '💡');
    const door = h('button', { class: 'ch08-spot ch08-find', t: 'spot-eye', style: { left: '40px', top: '404px' }, onclick: () => run(by('eye')) }, '🚪');
    const finds = { cam: lamp, fake: lap, eye: door, wrench: owner, keylog: kb };
    let idle = 0;
    const dongle = h('div', { class: 'ch08-dongle' });

    // behind the wall: the lock that takes the password, and the disk
    const gIco = h('span', '🔒'), pips = THIEVES.map(() => h('i'));
    const gate = h('div', { class: 'ch08-gate', t: 'gate' }, gIco, h('div', { class: 'ch08-pips' }, pips));
    const BLANK = new Uint8Array(128 * 128);
    const plat = K.pixels(K.img.fromDisk(cipher), { scale: 1, kind: 'cipher', t: 'hdisk' });      // the platter: ciphertext before, during and after
    const view = K.pixels(BLANK, { scale: 2, kind: 'plain', t: 'hview' });                        // what the thief reads through the key
    const loot = h('span', { class: 'ch08-pill ch08-loot2 mono' });
    const card = K.card({ t: ['🦹', loot], class: 'ch08-hdisk' }, view);
    const platCard = K.card({ t: '💽', kind: 'cipher', class: 'ch08-hplat' }, plat);

    const cone = K.s('polygon', { class: 'ch08-cone', style: { display: 'none' } }), gPath = K.s('g');
    const link = K.s('path', { class: 'ch08-link', d: 'M699,300 L723,300 M866,204 L866,219' });   // lock → view, platter → view
    const ov = K.s('svg', { class: 'ch08-ov', viewBox: '0 0 1040 600', width: 1040, height: 600 }, cone, gPath, link);
    const pill = h('div', { class: 'ch08-pill mono' });
    const place = (x, y) => { pill.style.left = x + 'px'; pill.style.top = y + 'px'; };

    const thieves = THIEVES.map((d) => {
      const a = Object.assign({ won: false, found: false }, d), R = 22, over = a.lane < 300, ey = over ? 258 : 342;
      a.sx = a.x + 32;
      a.sy = over ? 44 : 516;
      a.path = K.s('path', { class: 'ch08-route', style: { display: 'none' },
        d: `M${a.sx},${a.sy}` + (a.sy === a.lane ? '' : ` Q${a.sx},${a.lane} ${a.sx + R},${a.lane}`) +
          ` L${a.ex - R},${a.lane} Q${a.ex},${a.lane} ${a.ex},${a.lane + (over ? R : -R)} L${a.ex},${ey}` });
      gPath.appendChild(a.path);
      a.dot = h('b', a.icon);
      a.tok = h('button', { class: 'ch08-tok', t: 'thief-' + a.id, style: { left: a.x + 'px', top: a.y + 'px' }, onclick: () => run(a) }, a.dot, h('span', a.label));
      return a;
    });

    function clear() {
      gen++;
      caught = '';
      pill.textContent = '';
      pill.classList.remove('full');
      cone.style.display = 'none';
      fake.classList.remove('in');
      dongle.classList.remove('in');
      owner.textContent = '🧑';
      field.textContent = fField.textContent = '';
      lap.classList.remove('use');
      scrIco.textContent = '🔒';
      gate.classList.remove('open');
      gIco.textContent = '🔒';
      link.classList.remove('hot');
      loot.textContent = '';
      card.classList.remove('k-danger');
      view.update(BLANK);
      thieves.forEach((a) => {
        a.tok.classList.remove('act');
        a.path.style.display = a.won ? '' : 'none';
        a.path.style.strokeDashoffset = 0;
      });
    }

    async function run(a) {
      clear();
      const g = gen;
      idle = 0;
      thieves.forEach((b) => finds[b.id].classList.remove('hint'));
      if (!a.found) {                                                      // found a way in: the attacker shows up
        a.found = true;
        a.tok.classList.add('in');
        if (finds[a.id].classList.contains('ch08-spot')) finds[a.id].classList.add('found');
      }
      a.tok.classList.add('act');
      place(a.sx, a.sy);
      if (a.id === 'wrench') {                                             // no typing at all: the owner is made to say it
        await ctx.fly(a.dot, owner, { kind: 'danger', text: '🔧', w: 46, h: 46, ms: 420 });
        if (g !== gen) return;
        owner.textContent = '😨';
        K.kick(owner);
        await ctx.sleep(520);
        if (g !== gen) return;
        await ctx.fly(owner, a.dot, { kind: 'danger', text: '🔤', w: 46, h: 38, ms: 480 });
        if (g !== gen) return;
        caught = OWNER_PW;
        pill.textContent = caught;
      } else {
        if (a.cone) {
          cone.setAttribute('points', [[a.x + 32, a.y + 32], ...a.cone].join(' '));
          cone.style.display = '';
        }
        if (a.id === 'fake') fake.classList.add('in');
        if (a.id === 'keylog') dongle.classList.add('in');
        await ctx.sleep(420);
        if (g !== gen) return;
        const tap = a.id === 'fake' ? fake : a.id === 'keylog' ? dongle : null, into = a.id === 'fake' ? fField : field;
        for (let i = 0; i < OWNER_PW.length; i++) {                        // the owner types; every keystroke also lands with the attacker
          const ch = OWNER_PW[i], key = keys[(ch.charCodeAt(0) * 7 + i * 11) % keys.length];
          key.textContent = ch;
          key.classList.add('on');
          ctx.after(150, () => { key.classList.remove('on'); key.textContent = ''; });
          into.textContent += '•';
          ctx.fly(tap || key, a.dot, { kind: 'danger', text: ch, w: 22, h: 22, ms: 260 });
          caught += ch;
          pill.textContent = caught;
          await ctx.sleep(80);
          if (g !== gen) return;
        }
        cone.style.display = 'none';
        if (a.id === 'fake') {                                             // the real machine never saw the password
          K.kick(fake);
          await ctx.sleep(360);
          if (g !== gen) return;
          fake.classList.remove('in');
        } else {
          lap.classList.add('use');
          scrIco.textContent = '🐧';
        }
      }
      K.kick(pill, 'full');
      await ctx.sleep(320);
      if (g !== gen) return;
      a.path.style.display = '';
      const len = a.path.getTotalLength();
      a.path.style.strokeDasharray = len;
      await ctx.tween(950, (u) => {                                        // around the wall, not through it
        if (g !== gen) return;
        a.path.style.strokeDashoffset = len * (1 - u);
        const pt = a.path.getPointAtLength(u * len);
        place(pt.x, pt.y);
      });
      if (g !== gen) return;
      const got = unwrap(caught);                                          // the stolen password runs the real KDF and opens the real slot
      pill.textContent = '';
      if (!got) return;
      loot.textContent = caught;
      gate.classList.add('open');
      gIco.textContent = '🔓';
      link.classList.add('hot');
      K.burst(gate, { kind: 'danger', n: 14 });
      const out = new Uint8Array(cipher.length), g1 = got.subarray(0, 16), g2 = got.subarray(16);
      for (let s = 0; s < K.geo.SECTORS; s++) {                            // sector by sector, read through the key — the 💽 above is not touched
        out.set(C.xts.decrypt(cipher.subarray(s * 256, s * 256 + 256), g1, g2, s), s * 256);
        if (s % 2) { view.update(K.img.fromDisk(out)); await ctx.sleep(14); if (g !== gen) return; }
      }
      card.classList.add('k-danger');
      K.kick(card);
      K.burst(view, { kind: 'danger', n: 20 });
      a.tok.classList.remove('act');
      a.won = true;
      a.tok.classList.add('won');
      const n = thieves.filter((b) => b.won).length;
      pips.forEach((p, i) => p.classList.toggle('on', i < n));
      if (n === thieves.length) ctx.done();
    }

    ctx.every(1000, () => { if (++idle === 10) thieves.forEach((a) => finds[a.id].classList.toggle('hint', !a.found)); });   // stuck? the places not yet tried start to glow

    ctx.stage.append(h('div', { class: 'ch08-world' }, wall, pick, lamp, door, owner, lap, kb, dongle, fake, ov, thieves.map((a) => a.tok), gate, platCard, card, pill));
  }

  Lab.chapter({
    id: 'attacks', num: 8, group: 3, icon: '⚔️', title: '공격',
    scenes: [
      { id: 'brute', title: '무차별', mission: '우주보다 오래 버텨라', insight: '약점은 AES가 아니라 비밀번호', mount: sceneBrute },
      { id: 'dict', title: '사전', mission: '사전을 통과하라', insight: '사람이 고른 건 사전에 있다', mount: sceneDict },
      { id: 'cold', title: '콜드 부트', mission: 'RAM에서 키를 건져라', insight: '켜진 기기 = 키가 RAM에', mount: sceneCold },
      { id: 'state', title: '상태', mission: '다 막히는 상태를 찾아라', insight: '꺼야 잠긴다', mount: sceneState },
      { id: 'human', title: '사람', mission: '우회로 다섯 개를 찾아라', insight: '수학 대신 사람을 공격한다', mount: sceneHuman },
    ],
  });
})();
