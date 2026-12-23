// click-only walkthroughs for chapter 12 — one function per scene id; each must end with the mission done
module.exports = {
  async weakrng(page, { T, wait }) {
    await T('sweep').click();        // weak 16-bit seed: the sweep really tries seeds until the picture opens
    await wait(3000);
  },
  async klepto(page, { T, wait }) {
    await T('predict').click();      // maker's secret e turns the public salt into the exact DEK
    await wait(2600);
    await T('gen').click();          // fresh random state → new public salt + new DEK (the randomness test still passes)
    await T('predict').click();      // …and it works again: not luck (2 of 2 → mission)
    await wait(2600);
  },
  async weakkdf(page, { T, wait }) {
    await T('attack').click();       // honest KDF first: the guess budget runs out after 6 words, the lock holds — this unlocks the knobs
    await wait(2400);
    await T('kdf-iter').click();     // 600,000 → 1 iteration: every guess is nearly free
    await T('attack').click();       // the same attacker now runs the whole list, down to the real password
    await wait(1500);
  },
  async shrink(page, { T, wait }) {
    await T('sweep').click();        // only 16 key bits are live → brute-forcing them really opens the picture
    await wait(3500);
  },
  async mode(page, { T, wait }) {
    await T('test-twin').click();    // run every black-box test — a fake fails at least one and is exposed
    await wait(400);
    await T('test-pic').click();
    await wait(400);
    await T('test-flip').click();
    await wait(600);
  },
};
