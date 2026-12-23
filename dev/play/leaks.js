// click-only walkthroughs for chapter 09 — one function per scene id; each must end with the mission done
// click image pixel (x, y) of a 128×128 K.pixels picture; proportional, so it works at any stage scale
const pix = async (page, loc, x, y) => {
  const b = await loc.boundingBox();
  await page.mouse.click(b.x + ((x + 0.5) * b.width) / 128, b.y + ((y + 0.5) * b.height) / 128);
};
// wait until a button is clickable again (an animation has finished)
const ready = (page, t) => page.waitForFunction((n) => !document.querySelector(`[data-t="${n}"]`).disabled, t);

module.exports = {
  async diff(page, { T, wait }) {
    await T('video').click();            // in plain sight: a big file…
    await T('snap').click();             // …lights 12 sectors + the index
    await ready(page, 'secret');
    for (let round = 0; round < 2; round++) {
      await T('secret').click();         // behind the curtain
      await T('snap').click();
      await ready(page, 'guess-memo');
      const n = +(await T('diff').getAttribute('data-n'));      // the attacker's only evidence: how many sectors changed
      await T(n === 1 ? 'guess-del' : n === 2 ? 'guess-memo' : 'guess-video').click();
      await ready(page, 'secret');
    }
  },
  async flip(page, { T, wait }) {
    await pix(page, T('cview'), 42, 45); // XTS: one block of garbage, badge stays OK
    await wait(600);
    await T('mode-cbc').click();
    await pix(page, T('cview'), 42, 45); // CBC: garbage + exactly one chosen pixel in the next block
    await wait(600);
  },
  async tag(page, { T, wait }) {
    await pix(page, T('cview'), 42, 45); // no tags: silent garbage
    await wait(600);
    await T('integ').click();            // format with tags
    await ready(page, 'undo').catch(() => {});
    await wait(1400);
    await pix(page, T('cview'), 42, 45); // same flip → 🚨
    await wait(600);
  },
  async ssd(page, { T, wait }) {
    await T('save').click();             // plaintext first…
    await ready(page, 'save');
    await T('enc').click();              // …encryption later: every sector is rewritten into fresh cells
    await wait(300);
    await ready(page, 'save');
    await T('chip').click();             // the old cells still hold the picture
    await wait(1800);
  },
  async escape(page, { T, wait }) {
    await wait(2500);                    // watch it leak
    for (const id of ['sync', 'backup', 'swap', 'usb', 'mail']) { await T('valve-' + id).click(); await wait(250); }
  },
};
