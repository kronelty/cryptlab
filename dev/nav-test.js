// Shell flow test.   node dev/nav-test.js
// Leaves every scene in the middle of whatever its first control starts, checks for errors, leftover effect
// elements and missions completing on the wrong scene; then back/forward, bad deep links, reload, keyboard.
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const problems = [];
  let where = 'boot';
  page.on('pageerror', (e) => problems.push(`[${where}] pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`[${where}] console.error: ${m.text()}`); });
  const url = 'file://' + path.resolve(__dirname, '../index.html');
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const cur = () => page.evaluate(() => Lab.current());
  const flat = await page.evaluate(() => Lab.chapters.flatMap((c) => c.scenes.map((s) => c.id + '/' + s.id)));
  const expect = (ok, msg) => { if (!ok) problems.push(`[${where}] ${msg}`); };

  // 1. first run lands on the first scene
  where = 'first-run';
  let c = await cur();
  expect(c.chapter + '/' + c.scene === flat[0], `landed on ${c.chapter}/${c.scene}, expected ${flat[0]}`);

  // 2. poke each scene, then leave immediately (alternating keyboard-then-jump and a direct jump) for a quiet scene:
  //    anything that still moves there afterwards was left running by the scene we walked out of
  for (let i = 0; i < flat.length; i++) {
    where = flat[i];
    const quiet = flat[i] === 'sectors/delete' ? 'sectors/map' : 'sectors/delete';
    await page.evaluate((h) => { location.hash = h; }, '#/' + flat[i]);
    await page.waitForTimeout(120);
    const btns = await page.$$('#dock button:not(:disabled), #stage button:not(:disabled), #stage [data-t]');
    for (const b of btns.slice(0, 3)) { try { await b.click({ timeout: 300, force: true }); } catch (e) { /* gone */ } }
    await page.waitForTimeout(60);
    if (i % 2 === 0) await page.keyboard.press(i % 4 ? 'ArrowLeft' : 'ArrowRight');
    await page.evaluate((h) => { location.hash = h; }, '#/' + quiet);
    await page.waitForTimeout(900);
    c = await cur();
    expect(c.chapter + '/' + c.scene === quiet, `expected to be on ${quiet}, am on ${c.chapter}/${c.scene}`);
    expect(!c.done, `mission of ${quiet} was completed by leftovers of ${flat[i]}`);
    const left = await page.evaluate(() => document.querySelectorAll('body > .fx-fly, body > .fx-dot').length);
    expect(left === 0, `${left} effect elements still being spawned after leaving`);
  }

  // 3. back / forward
  where = 'history';
  await page.evaluate(() => { location.hash = '#/sectors/grid'; });
  await page.waitForTimeout(150);
  await page.locator('[data-t="lab-next"]').click({ force: true }); await page.waitForTimeout(150);
  await page.locator('[data-t="lab-ch-keys"]').click({ force: true }); await page.waitForTimeout(150);
  await page.locator('[data-t="lab-dot-2"]').click({ force: true }); await page.waitForTimeout(150);
  expect((await cur()).scene === 'slots', 'dot click did not open keys/slots');
  await page.goBack(); await page.waitForTimeout(150);
  expect((await cur()).scene === 'kdf', 'Back did not return to keys/kdf');
  await page.goBack(); await page.waitForTimeout(150);
  expect((await cur()).scene === 'map', 'Back did not return to sectors/map');
  await page.goForward(); await page.waitForTimeout(150);
  expect((await cur()).chapter === 'keys', 'Forward did not return to keys');

  // 4. bad deep links fall back to something valid
  for (const h of ['#', '#/nope', '#/keys/nope', '#/keys/', '#/keys']) {
    where = 'link ' + h;
    await page.goto(url + h);
    await page.waitForTimeout(250);
    c = await cur();
    expect(c && c.chapter && c.scene, 'no scene mounted');
    expect(!(await page.$('#stage .err')), 'error box shown');
  }

  // 5. reload keeps the place; last scene has no next
  where = 'reload';
  await page.goto(url + '#/modes/ctr'); await page.waitForTimeout(200);
  await page.goto(url); await page.waitForTimeout(300);
  c = await cur();
  expect(c.chapter === 'modes' && c.scene === 'ctr', `reopened at ${c.chapter}/${c.scene}, expected modes/ctr`);
  where = 'last';
  await page.goto(url + '#/' + flat[flat.length - 1]); await page.waitForTimeout(300);
  expect(await page.locator('[data-t="lab-next"]').isDisabled(), '› is enabled on the very last scene');
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150);
  c = await cur();
  expect(c.chapter + '/' + c.scene === flat[flat.length - 1], 'ArrowRight left the last scene');

  // 6. a focused slider owns the arrow keys
  where = 'slider';
  await page.goto(url + '#/keys/kdf'); await page.waitForTimeout(300);
  const slider = await page.$('#dock input[type=range], #stage input[type=range]');
  if (slider) {
    await slider.focus();
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150);
    expect((await cur()).scene === 'kdf', 'ArrowRight on a focused slider changed the scene');
  }

  await browser.close();
  if (problems.length) { console.log('PROBLEMS\n' + [...new Set(problems)].join('\n')); process.exit(1); }
  console.log(`clean (${flat.length} scenes left mid-action, history, deep links, reload, keyboard)`);
})().catch((e) => { console.error(e); process.exit(2); });
