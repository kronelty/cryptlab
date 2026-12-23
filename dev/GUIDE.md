# CryptLab — chapter author's guide

CryptLab teaches **disk encryption** (sectors → ciphers → key hierarchy → attacks → vendor backdoors) to a
**visual learner**. The owner's brief, verbatim in spirit:

- interactive, **click-only**; no one-shot diagrams — every screen is something you operate
- **before / after** must be comparable; **data structures and data flow** must be visible
- **minimal text, maximal picture**; game-like is welcome; metaphor is fine as long as the concept is true
- chapters, learned step by step

No build step, no dependencies: `index.html` opens straight from disk (`file://`). Classic scripts, globals `C`, `K`, `Lab`.

```
index.html            loads css/core.css, js/crypto.js, js/kit.js, js/app.js, js/chapters/*.js
js/crypto.js   C      real AES-128 (+trace), ECB/CBC/CTR/XTS, SHA-256, HMAC, PBKDF2, seeded rng — all synchronous
js/kit.js      K      DOM builders, controls, data views, effects, sample art   ← read the doc comments, it is the API
js/app.js      Lab    shell: rail, routing, mission chip, progress
js/chapters/NN-*.js   one file per chapter (01-sectors.js is the reference implementation)
dev/smoke.js          Playwright smoke + play test → dev/shots/*.png
dev/play/<id>.js      click-only walkthrough per scene (proves the mission is reachable)
dev/kit-demo.html     gallery of every kit component (dev/shots/kit.png)
```

## A chapter

```js
(function () {
  'use strict';
  const { K, C, Lab } = window, h = K.h;
  K.css('ch04', `.ch04-thing { … }`);            // own styles, every class prefixed chNN-

  function sceneEcb(ctx) {                        // build the scene; ALL state lives inside this function
    ctx.stage.append(…);                          // the 1040×600 stage (flex row, centred, gap 24)
    ctx.dock.append(…);                           // controls bar under the stage
    …  ctx.done();                                // the moment the learner has SEEN the phenomenon
  }
  Lab.chapter({ id: 'modes', num: 4, group: 2, icon: '🐧', title: '모드', scenes: [
    { id: 'ecb', title: 'ECB', mission: '쌍둥이 블록 찾기', insight: '같은 입력 → 같은 출력', mount: sceneEcb },
  ]});
})();
```

`ctx`: `stage`, `dock`, `done()`, `alive`, `onCleanup(fn)`, `after(ms, fn)`, `every(ms, fn)`, `frame((dt, t) => …)`,
`sleep(ms)`, `tween(ms, fn, ease)`, `fly(fromEl, toEl, opts)`, `live(promise)`.
Use the ctx timers/awaits — they stop by themselves when the learner leaves the scene (an `await ctx.sleep()` simply never resumes).

**The stage is a fixed 1040×600 box** that the shell scales to the window, like a game canvas. Lay out in real pixels,
never overflow it, never scroll. The dock must stay a single row (≈1000 px at the smallest window): at most ~5 controls.

## Rules

1. **Own files only.** Your chapter file and `dev/play/<id>.js`. Do not edit `index.html`, `css/core.css`, `js/app.js`,
   `js/kit.js`, `js/crypto.js`, `dev/smoke.js` or other chapters. Missing something? Build it locally (prefix `chNN-`) and report it.
2. **Text budget.** Labels are nouns of 1–3 words. No sentences, no paragraphs, no instructions ("click here", "try…"),
   no captions that explain what the picture already shows, no tutorial/empty-state cards. Scene `title` ≤ 6 chars,
   `mission` ≤ 14 chars (an imperative goal), `insight` ≤ 22 chars (the one-line takeaway, shown only after the mission).
   Korean UI; technical names stay English (AES, XTS, KDF, DEK, KEK, TPM, salt). The smoke test prints `text=` per scene — keep it under ~90.
   If a concept needs a sentence to land, the visual is not done yet: add motion, colour, contrast, a comparison.
3. **Colour is meaning** — the only legend the app has (`kind` everywhere in K, classes `k-plain` …):
   `plain` amber = plaintext · `cipher` cyan = ciphertext · `key` pink = any secret key · `tweak` violet = sector#/tweak/salt/IV/nonce ·
   `safe` green = protected/ok · `danger` red = attacker, leak, backdoor · `meta` slate = structure/metadata · `free` = empty.
   Never use these colours for anything else.
4. **Every scene is an experiment.** One click must visibly change something. The learner must be able to compare
   **before/after** (K.compare wipe, a toggle, or side-by-side panels with diff highlight). The mission is completed by
   *doing the key experiment and reaching the telling result* — not by pressing "next", not on mount.
5. **Show the real thing.** Compute with `C` (real AES/XTS/SHA…) and show real bytes; draw data structures (headers, slots,
   sector maps, RAM) as objects; show flow with `K.flow` pulses and `K.fly`. For pictures-as-data use the shared geometry:
   `K.art(name)` → `K.img.toDisk` → encrypt → `K.img.fromDisk` → `K.pixels` (128×128 px = 64 sectors × 16 blocks × 16 bytes).
6. **Click-only.** Buttons, toggles, segmented pickers, sliders, and clickable visuals. No typing. Passwords etc. are picked from chips.
7. **Robust.** Any click order, double clicks, clicks during an animation, leaving mid-animation, re-entering the scene:
   nothing may throw or get stuck. Use a `busy` flag, disable buttons that cannot act, keep no state outside `mount`
   (module-level constants are fine). Mounting must be fast (< 150 ms).
8. **True.** Simplify and use metaphor freely, but never teach something false; when simplifying, keep the direction of the truth.
9. **Testable.** Give every clickable a `t:` id (`data-t`). `dev/play/<id>.js` exports `{ sceneId: async (page, {T, wait}) => … }`
   that finishes each mission by clicks alone (`T('name')` is a Playwright locator). The shell's own ids all start with `lab-`.
10. **Game feel.** Missions are small challenges (find it, break it, defend it; play the thief, the vendor, the detective).
    Reward with `K.burst`, punish with `K.kick(el)` (shake). No score text walls.

## Shared vocabulary (use the same icons and words in every chapter)

| thing | icon | word |
|---|---|---|
| password | 🔤 | 비밀번호 |
| salt | 🧂 | salt |
| key-derivation function | ⚙️ | KDF |
| key-encryption key (from the password) | 🗝 | KEK |
| disk key (random, encrypts the sectors) | 🔑 | DEK |
| key slot (a wrapped copy of the DEK in the header) | 📦 | 슬롯 |
| header (metadata at the start of the disk) | 📇 | 헤더 |
| disk / sector | 💽 | 디스크 / 섹터 |
| recovery key | 🧾 | 복구키 |
| TPM chip | 🧿 | TPM |
| random-number generator | 🎲 | RNG |
| attacker / thief | 🦹 | — |
| vendor / maker | 🏭 | 제작자 |
| the sample picture (stands for "your files") | 🐧 | — |

The canonical pipeline, drawn left→right whenever it appears:
`🔤 비밀번호 → ⚙️ KDF(+🧂) → 🗝 KEK → 📦 슬롯 → 🔑 DEK → AES-XTS(+섹터#) → 💽`

## Chapters (so you know what the others cover)

01 섹터 · 02 XOR·키 · 03 AES 블록 · 04 모드(ECB/CBC/CTR/XTS) · 05 XTS 트윅 · 06 키 계층(KDF, 슬롯, 헤더) · 07 부팅·TPM ·
08 공격(무차별, 사전, 콜드부트, 상태) · 09 누수·변조(스냅샷, 비트 뒤집기, 무결성, SSD) · 10 삭제·숨김(crypto-erase, 숨김 볼륨, FDE vs FBE) ·
11 백도어: 열쇠(에스크로, 가짜 자물쇠, 마스터 비번, 밀반출) · 12 백도어: 수학(약한 RNG, 조작된 RNG, 약한 KDF, 키 축소, 모드 바꿔치기) ·
13 탐정(백도어 찾기 게임) · 14 보스전(설계 + 공성)

## Verify (repeat until clean AND good-looking)

```
node dev/smoke.js <id>                 # errors, overflow, dock wrap, play scripts → dev/shots/NN-<id>-<n>-<scene>-a.png (fresh) / -b.png (after play)
node dev/smoke.js <id> --fuzz          # 60 random clicks per scene (…-f.png)
node dev/smoke.js <id> --size 1680x1000 --no-shots
```

Then **look at the screenshots** (Read the PNGs). Ask of each scene: would someone who reads nothing still get it?
Is the important thing the biggest, brightest thing? Is anything cramped, clipped, overlapping, tiny, or just a wall of hex?
