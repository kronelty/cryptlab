// click-only walkthroughs for chapter 01 — one function per scene id; each must end with the mission done
module.exports = {
  async grid(page, { T, wait }) {
    for (const f of ['memo', 'photo', 'pass']) { await T('file-' + f).click(); await wait(f === 'photo' ? 2600 : 1200); }
  },
  async map(page, { T, wait }) {
    for (const f of ['memo', 'photo', 'pass']) { await T('row-' + f).click(); await wait(f === 'photo' ? 2600 : 1200); }
  },
  async delete(page, { T }) {
    await T('del-photo').click();
    await T('raw').click();
    await T('recover').click();
  },
  async steal(page, { T, wait }) {
    await T('steal').click();      // plaintext disk: the thief reads everything
    await wait(1800);
    await T('enc').click();        // turn encryption on (disk goes back)
    await T('steal').click();      // now the dump is noise
  },
};
