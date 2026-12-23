// click-only walkthroughs for chapter 05 — one function per scene id; each must end with the mission done
// click the middle of sector tile s in a K.pixels picture (8×8 sectors); proportional, so it works at any stage scale
const tile = async (page, loc, s) => {
  const b = await loc.boundingBox();
  await page.mouse.click(b.x + ((s % 8) + 0.5) * (b.width / 8), b.y + (Math.floor(s / 8) + 0.5) * (b.height / 8));
};

module.exports = {
  async tweak(page, { T, wait }) {
    await T('sec-next').click();         // sector 1: a new ladder on top, sector 0's underneath — every row differs
    await wait(3000);
    await tile(page, T('map'), 27);      // pick a sector on the map
    await wait(3000);
    await T('sec-prev').click();         // the fourth sector: mission done once its ladder is built
    await wait(3000);
  },
  async xex(page, { T, wait }) {
    await T('enc').click();              // P ⊕T → AES → ⊕T → C in sector 7
    await wait(2400);
    await T('sec-8').click();            // same P, sector 8: unrelated C
    await wait(500);
    await T('dec').click();              // run the sandwich backwards
    await wait(2400);
  },
  async move(page, { T, wait }) {
    await tile(page, T('cview'), 9);     // ECB: copy the coin sector onto an empty one → a fourth coin
    await tile(page, T('cview'), 20);
    await wait(1200);
    await T('mode-xts').click();
    await tile(page, T('cview'), 9);     // XTS: the same move leaves garbage
    await tile(page, T('cview'), 20);
    await wait(1200);
  },
  async access(page, { T, wait }) {
    await tile(page, T('xdisk'), 27);    // read: one tile decrypts on both disks
    await tile(page, T('cdisk'), 28);
    await wait(300);
    await T('tool-write').click();
    await tile(page, T('xdisk'), 18);    // write: one sector vs the rest of the disk
    await wait(1400);
  },
  async same(page, { T, wait }) {
    const o = await T('own').boundingBox();
    await page.mouse.click(o.x + o.width * 0.42, o.y + o.height * 0.36);   // a visible edit → one block lights
    await wait(300);
    await T('revert').click();           // original written back → the diff goes dark
    await wait(300);
    await T('secret').click();           // an invisible edit somewhere
    await wait(400);
    const hot = (await T('diff').getAttribute('data-hot')).split(',').map(Number);
    const d = await T('diff').boundingBox();
    await page.mouse.click(d.x + (d.width * hot[0]) / 128, d.y + (d.height * hot[1]) / 128);
  },
};
