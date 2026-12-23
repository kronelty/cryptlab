// click-only walkthroughs for chapter 06 — one function per scene id; each must end with the mission done
module.exports = {
  async kdf(page, { T, wait }) {
    await wait(1200);                // no salt, 1 round: the table hits both keys at once
    await T('salt').click();         // salt on: the table is useless, but 1 round is still fast
    await wait(1500);
    const box = await T('rounds').boundingBox();
    await T('rounds').click({ position: { x: box.width - 2, y: box.height / 2 } });   // slider to the far right: ~1 s per guess
  },
  async wrap(page, { T, wait }) {
    await T('pw-0').click();         // wrong password: wrong KEK, the slot yields garbage
    await wait(2600);
    await T('pw-2').click();         // the right one
  },
  async slots(page, { T, wait }) {
    await T('slot-0').click();       // open with the password (a new slot needs the DEK)
    await wait(2800);
    await T('add-rec').click();      // wrap the same DEK under the recovery key
    await wait(2200);
    await T('del-0').click();        // throw the password slot away
    await T('slot-1').click();       // the recovery key alone still opens the disk
  },
  async change(page, { T }) {
    await T('change').click();       // both disks change password at the same moment
  },
  async header(page, { T, wait }) {
    await T('backup').click();
    await wait(900);
    await T('destroy').click();      // slot wiped → boot fails at 📦
    await wait(3200);
    await T('restore').click();
    await wait(900);
    await T('open').click();
  },
};
