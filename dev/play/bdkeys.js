// click-only walkthroughs for chapter 11 — one function per scene id; each must end with the mission done
module.exports = {
  async escrow(page, { T, wait }) {
    await T('maker').click();        // honest header: the reserved area is empty (zeros) → the maker's key unwraps junk
    await T('mode-bd').click();      // (buttons are disabled during a run — the click waits) the zeros become a wrapped DEK
    await T('maker').click();        // no password asked, the disk opens — done needs both the miss and the open
  },
  async cloud(page, { T, wait }) {
    await T('start').click();        // default setup: a copy of the recovery key flies to the cloud
    await T('req-thief').click();    // whoever gets it out of the cloud opens the disk
    await T('start').click();        // ↺ back to the setup screen
    await T('opt').click();          // find the tiny pre-ticked option and switch it off
    await T('start').click();
    await T('req-law').click();      // nothing was sent: nothing to hand over
  },
  async fake(page, { T, wait }) {
    const idle = () => page.waitForFunction(() => !document.querySelector('.ch11-lane.busy'));
    await T('who-thief').click();    // a wrong password: both locks refuse — from outside they look the same
    await wait(300); await idle();
    await T('n-gateF').click();      // skip the comparison in the fake lock: the key was behind the door all along
    await wait(300); await idle();
    await T('n-gateR').click();      // the same trick on the real lock: a wrong key decrypts into junk
  },
  async master(page, { T, wait }) {
    await T('drive-2').click();      // read the label, compute, open
    await T('all').click();          // … and the same procedure opens the rest of the shelf
  },
  async stash(page, { T, wait }) {
    for (let i = 1; i < 6; i++) {    // telemetry: readable diagnostics — and one packet that is pure noise
      await T('pkt-' + i).click();
      if (await T('pkt-' + i).evaluate((el) => el.classList.contains('hit'))) break;
    }
    await T('real').click();         // ask for the real size: two more rows of sectors
    await wait(400);
    for (let i = 3; i < 16; i++) {   // scan the hidden sectors until the noisy one turns up
      await T('hid-' + i).click();
      if (await T('hid-' + i).evaluate((el) => el.classList.contains('hit'))) break;
    }
    await T('unwrap').click();       // the maker's key turns the blob into the DEK
  },
};
