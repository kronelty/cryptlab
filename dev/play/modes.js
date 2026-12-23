// click-only walkthroughs for chapter 04 — one function per scene id; each must end with the mission done
// click a picture at image-pixel (x, y) of its 128×128 grid (works at any stage scale)
const at = (page, loc) => async (x, y) => {
  const b = await loc.boundingBox();
  await page.mouse.click(b.x + ((x + 0.5) / 128) * b.width, b.y + ((y + 0.5) / 128) * b.height);
};
module.exports = {
  async ecb(page, { T, wait }) {
    const click = at(page, T('plain'));
    await click(10, 10); await wait(900);      // sky
    await click(66, 30); await wait(900);      // black body
    await click(66, 90); await wait(900);      // white belly → three twin families, each with ONE ciphertext
  },
  async cbc(page, { T, wait }) {
    await T('p-2').click();                    // invert block 2 of the sector: blocks 2…15 of the ciphertext change
    await wait(1400);                          // let the ripple run to its end — one that is cut short (double click, ↺) does not count
  },
  async ctr(page, { T }) {
    await T('ow-heart').click();               // the user overwrites the penguin
    await T('xor').click();                    // the attacker XORs the two snapshots → ghost of both pictures
  },
  async xts(page, { T, wait }) {
    const click = at(page, T('plain'));
    await click(10, 10); await wait(900);
    await click(66, 30); await wait(900);      // twins now have different ciphertext
    await T('view-over').click();
    await T('ow-heart').click();
    await T('xor').click();                    // snapshot ⊕ snapshot = noise
  },
  async arena(page, { T }) {
    await T('test-1').click();
    await T('test-2').click();
    await T('test-3').click();
    // 🎯 row: no mode detects tampering. CBC/CTR ✗ (a chosen bit flipped) · ECB/XTS ▒ amber (a block destroyed, unnoticed) — never the green ✓
    await page.waitForFunction(() => {
      const st = (m) => document.querySelector('[data-t="st-2-' + m + '"]').classList;
      return ['ecb', 'xts'].every((m) => st(m).contains('k-plain')) && ['cbc', 'ctr'].every((m) => st(m).contains('k-danger'));
    }, null, { timeout: 15000 });
  },
};
