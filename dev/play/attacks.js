// click-only walkthroughs for chapter 08 — one function per scene id; each must end with the mission done
module.exports = {
  async brute(page, { T, wait }) {
    await wait(1300);                // PIN + fast hash: the lock pops at once
    await T('rig-farm').click();     // the attacker brings a GPU farm
    await T('pw-rnd').click();       // 12 random characters: thousands of years, still short of the universe
    await wait(900);
    await T('kdf-slow').click();     // a 0.5 s KDF multiplies every guess
  },
  async dict(page, { T, wait }) {
    await T('c-0').click();          // the most popular choice: found at guess 1
    await wait(900);
    await T('c-2').click();          // looks strong, but it is a book word with three predictable decorations
    await wait(2400);
    await T('c-4').click();          // really random: the sweep covers the whole island and never meets it
    await wait(3000);
  },
  async cold(page, { T, wait }) {
    await T('cut').click();          // warm RAM: the bits are gone before the dump reaches them
    await T('dump').click();
    await wait(4200);
    await T('again').click();
    await T('cool').click();         // chilled RAM barely fades
    await T('cut').click();
    await T('dump').click();
    await wait(5600);
  },
  async state(page, { T, wait }) {
    for (const a of ['dma', 'pull']) { await T('atk-' + a).click(); await wait(1900); }    // opens on 잠금: the key is still in RAM, only the bare disk is safe
    await T('st-off').click();       // off: nothing left to take — every attack bounces
    for (const a of ['cold', 'dma', 'bypass', 'pull']) { await T('atk-' + a).click(); await wait(1500); }
  },
  async human(page, { T, wait }) {
    await T('wall').click();         // head-on: the pick bounces off the mathematics
    await wait(800);
    for (const a of ['cam', 'fake', 'eye', 'wrench', 'keylog']) { await T('spot-' + a).click(); await wait(3900); }    // five ways around it, found in the room: lamp, screen, door, the owner, the keyboard
  },
};
