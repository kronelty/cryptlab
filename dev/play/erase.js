// click-only walkthroughs for chapter 10 — one function per scene id; each must end with the mission done
module.exports = {
  async wipe(page, { T, wait }) {
    await T('wipe').click();               // ×1: one pixel goes dark every ⅔ s — 1 TB would take three hours
    await wait(1500);
    await T('speed-1800').click();         // fast-forward: three hours in six seconds
    await wait(6400);
    await T('scope').click();              // the chip under the microscope: the spare cells never had a sector number
    for (const i of [2, 7, 1, 4]) { await T('spare-' + i).click(); await wait(300); }
    await wait(600);
  },
  async crypto(page, { T, wait }) {
    await T('destroy').click();            // 32 bytes overwritten → every sector is noise at once
    await wait(1200);
    await T('open').click();               // the right password walks the pipeline and finds an empty slot
    await wait(2600);
  },
  async hidden(page, { T, wait }) {
    await T('pw-0').click();               // 📦1 opens: the decoy, and free space
    await wait(2200);
    await T('pw-1').click();               // 📦1 ✗, 📦2 opens: the secret inside that "free space"
    await wait(2600);
    await T('hidden').click();             // a container without a hidden volume: same noise, same meter
    await wait(700);
    await T('pw-1').click();               // …and now the second password opens nothing
    await wait(1800);
    await T('hidden').click();
    await wait(400);
    await T('pw-1').click();
    await wait(2600);
  },
  async clobber(page, { T, wait }) {
    await T('save').click();               // outer password only: the decoy file bites holes into the hidden picture
    await wait(2400);
    await T('guard').click();              // both passwords: the hidden region is fenced off
    await T('save').click();               // writes bounce off the fence
    await wait(3000);
  },
  async layers(page, { T, wait }) {
    await T('st-use').click();
    await wait(300);
    await T('st-lock').click();            // FDE: the screen is locked, every file is still open
    await wait(300);
    await T('mode-fbe').click();           // a key per class
    await wait(300);
    await T('file-mail').click();          // move the mail into the "locked whenever the screen is locked" class
    await T('file-bank').click();
    await wait(500);
  },
};
