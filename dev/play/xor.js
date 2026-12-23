// click-only walkthroughs for chapter 02 — one function per scene id; each must end with the mission done
module.exports = {
  async gate(page, { T, wait }) {
    for (const i of [0, 2, 3, 5]) await T('k-' + i).click();   // build a key: those columns flip
    await T('again').click();                                  // the same key once more → the plaintext is back
    await wait(1400);
  },
  async hide(page, { T, wait }) {
    await T('key-zero').click();                               // zero key: nothing is hidden (the scene opens on the repeating key)
    await wait(700);
    await T('key-rep').click();                                // short repeating key: the picture still shows
    await wait(700);
    await T('key-rand').click();                               // random key: pure noise
    await wait(700);
  },
  async reuse(page, { T, wait }) {
    await T('xor').click();                                    // same keystream on both sectors → the ghost appears
    await wait(1800);
    await T('fresh').click();                                  // a keystream per sector → only noise is left
    await wait(900);
  },
  async space(page, { T, wait }) {
    await T('attack').click();                                 // the 4-bit key falls first (this unlocks the key lengths)
    await wait(2600);
    await T('bits-8').click();                                 // 8 bits: still a blink
    await wait(1100);
    await T('attack').click();
    await wait(3200);
    await T('bits-128').click();                               // 128 bits: the cracker never gets anywhere
    await wait(2600);
    await T('attack').click();
    await wait(3800);
  },
};
