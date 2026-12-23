// Smoke + play test.   node dev/smoke.js [chapterId ...] [--size 1280x800] [--fuzz] [--no-shots]
// For every scene: loads it, reports console/page errors and stage overflow, saves a screenshot (…-a.png),
// then runs dev/play/<chapterId>.js[sceneId](page, {T, wait}) — a click-only walkthrough that must finish the mission (…-b.png).
// --fuzz additionally re-mounts each scene and clicks 60 random controls to shake out click-order bugs (…-f.png).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const args = process.argv.slice(2);
  const only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--size');
  const size = (args.includes('--size') ? args[args.indexOf('--size') + 1] : '1280x800').split('x').map(Number);
  const shots = !args.includes('--no-shots'), fuzz = args.includes('--fuzz');
  const shotDir = path.join(__dirname, 'shots');
  fs.mkdirSync(shotDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: size[0] || 1280, height: size[1] || 800 } });
  const problems = [], foreign = [];
  let where = 'boot';
  page.on('pageerror', (e) => (where === 'boot' ? foreign : problems).push(`[${where}] pageerror: ${e.message}  ${String(e.stack || '').split('\n').find((l) => l.includes('/js/')) || ''}`));
  page.on('console', (m) => { if (m.type() === 'error') (where === 'boot' ? foreign : problems).push(`[${where}] console.error: ${m.text()}`); });

  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.evaluate(() => localStorage.clear());
  const chapters = await page.evaluate(() => Lab.chapters.map((c) => ({ id: c.id, num: c.num, scenes: c.scenes.map((s) => ({ id: s.id, mission: s.mission || '', insight: s.insight || '', title: s.title || '' })) })));
  const helpers = { T: (n) => page.locator(`[data-t="${n}"]`), wait: (ms) => page.waitForTimeout(ms) };
  // load-time errors: when testing only some chapters, errors in *other* chapter files (someone else's work in progress) are just notes
  for (const f of foreign) {
    const mine = !only.length || only.some((id) => { const c = chapters.find((x) => x.id === id); return !c || f.includes(`/chapters/${String(c.num).padStart(2, '0')}-`); });
    if (mine) problems.push(f); else console.log('note (other chapter): ' + f);
  }
  for (const id of only) if (!chapters.find((c) => c.id === id)) problems.push(`chapter '${id}' is not registered (script error, or wrong id)`);

  const inspect = () => page.evaluate(() => {
    const st = document.getElementById('stage'), sr = st.getBoundingClientRect();
    let over = null;
    for (const n of st.querySelectorAll('*')) {
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.left < sr.left - 2 || r.top < sr.top - 2 || r.right > sr.right + 2 || r.bottom > sr.bottom + 2) { over = (n.getAttribute('class') || n.tagName) + ` ${Math.round(r.width)}×${Math.round(r.height)}`; break; }
    }
    // visible characters, ignoring raw data cells — a rough "how much reading" number
    const skip = '.hex, .sgrid, .fs, .mono, .sl-v, .meter-v';
    let text = 0;
    for (const root of [st, document.getElementById('dock')]) {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const p = w.currentNode.parentElement;
        // count letters, not icons: emoji carry no reading load
        if (p && !p.closest(skip) && p.getClientRects().length) text += [...w.currentNode.textContent.replace(/\s+/g, '')].filter((ch) => !/\p{Extended_Pictographic}|\uFE0F|\u200D/u.test(ch)).length;
      }
    }
    return { over, text, empty: !st.children.length, dockH: Math.round(document.getElementById('dock').getBoundingClientRect().height), err: !!st.querySelector('.err') };
  });
  const open = async (hash) => {
    await page.evaluate((h) => { if (location.hash === h) { location.hash = '#/'; } location.hash = h; }, hash);
    await page.waitForTimeout(600);
  };

  for (const ch of chapters) {
    if (only.length && !only.includes(ch.id)) continue;
    let play = {};
    try { play = require('./play/' + ch.id + '.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
    if (!ch.scenes.length) console.log(`${String(ch.num).padStart(2, '0')} ${ch.id}: (no scenes)`);
    for (let si = 0; si < ch.scenes.length; si++) {
      const sc = ch.scenes[si];
      where = ch.id + '/' + sc.id;
      const shot = (tag) => shots && page.screenshot({ path: path.join(shotDir, `${String(ch.num).padStart(2, '0')}-${ch.id}-${si + 1}-${sc.id}-${tag}.png`) });
      await open('#/' + where);
      const info = await inspect();
      const notes = [];
      if (info.empty) problems.push(`[${where}] stage is empty`);
      if (info.err) problems.push(`[${where}] mount() threw`);
      if (info.over) problems.push(`[${where}] overflows the 1040×600 stage: ${info.over}`);
      if (info.dockH > 80) problems.push(`[${where}] dock wraps to ${info.dockH}px — fewer/shorter controls`);
      if (!sc.mission) problems.push(`[${where}] no mission`);
      if ([...sc.mission].length > 16) notes.push('mission too long');
      if ([...sc.insight].length > 24) notes.push('insight too long');
      await shot('a');
      let res = 'no play script';
      if (play[sc.id]) {
        try {
          await play[sc.id](page, helpers);
          await page.waitForFunction(() => Lab.current().done, null, { timeout: 15000 });
          res = 'mission ✓';
        } catch (e) {
          res = 'PLAY FAILED';
          problems.push(`[${where}] play failed: ${String(e.message).split('\n')[0]}`);
        }
        await page.waitForTimeout(500);
        const after = await inspect();
        if (after.over) problems.push(`[${where}] overflows after play: ${after.over}`);
        if (after.dockH > 80) problems.push(`[${where}] dock wraps after play (${after.dockH}px)`);
        info.text = Math.max(info.text, after.text);
        await shot('b');
      } else problems.push(`[${where}] no play script (dev/play/${ch.id}.js → '${sc.id}')`);
      if (fuzz) {
        await open('#/' + where);
        let seed = 12345 + si * 977 + ch.num * 31;
        const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
        for (let k = 0; k < 60; k++) {
          const els = await page.$$('#stage button:not(:disabled), #stage .click, #stage [data-t], #dock button:not(:disabled), #dock input');
          if (!els.length) break;
          const el = els[Math.floor(rnd() * els.length)];
          try {
            const box = await el.boundingBox();
            if (box) await page.mouse.click(box.x + box.width * (0.2 + rnd() * 0.6), box.y + box.height * (0.2 + rnd() * 0.6));
          } catch (e) { /* element went away */ }
          await page.waitForTimeout(40 + rnd() * 120);
          if ((await page.evaluate(() => Lab.current().scene)) !== sc.id) await open('#/' + where);   // a link took us elsewhere
        }
        await page.waitForTimeout(800);
        const after = await inspect();
        if (after.err) problems.push(`[${where}] fuzz: scene crashed`);
        if (after.over) problems.push(`[${where}] fuzz: overflow ${after.over}`);
        await shot('f');
        res += ' · fuzzed';
      }
      console.log(`${String(ch.num).padStart(2, '0')} ${where.padEnd(22)} text=${String(info.text).padEnd(4)} ${res}${notes.length ? '  · ' + notes.join(', ') : ''}  [${sc.title}] “${sc.mission}” → “${sc.insight}”`);
    }
  }
  await browser.close();
  if (problems.length) { console.log('\nPROBLEMS\n' + problems.join('\n')); process.exit(1); }
  console.log('\nclean');
})().catch((e) => { console.error(e); process.exit(2); });
