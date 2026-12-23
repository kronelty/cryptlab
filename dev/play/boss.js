// click-only walkthroughs for chapter 14 — one function per scene id; each must end with the mission done
module.exports = {
  async tour(page, { T, wait }) {
    await T('go').click();           // a real unlock: 🔤 → ⚙️ → 🗝 → 📦 → 🔑 → XTS → 💽
    await wait(4200);
    for (const id of ['pw', 'kdf', 'tpm', 'dek', 'ram', 'xts', 'disk', 'slot']) {   // visit every part: attackers fly in, defences answer
      await T('n-' + id).click();
      await wait(id === 'slot' ? 1800 : 350);
    }
  },
  async siege(page, { T, wait }) {
    await T('siege').click();        // the weakest design: all nine walk straight in
    await wait(3600);
    for (const o of ['mode-xts', 'pw-rand', 'kdf-slow', 'unlock-pin', 'habit-off', 'tag-on', 'impl-open', 'rng-ok', 'backup-enc']) {
      await T(o).click();            // strengthen one component: its attacker tries the new wall right away
      await wait(260);
    }
    await wait(1600);
  },
  async match(page, { T, wait }) {
    await T('a-ecb').click();        // a wrong shield first: both tiles shake
    await T('d-cold').click();
    await wait(700);
    for (const id of ['ecb', 'dict', 'maid', 'cold', 'flip', 'trash']) {
      await T('a-' + id).click();
      await T('d-' + id).click();
      await wait(650);
    }
  },
  async budget(page, { T, wait }) {
    const pick = async (...opts) => { for (const o of opts) { await T(o).click(); await wait(120); } };
    await T('siege').click();                                         // 🚕 with nothing bought: all four get in
    await wait(1900);
    await pick('mode-xts', 'pw-rand', 'kdf-slow', 'habit-off');       // 5 of 5: free XTS, a random password behind a slow salted KDF, full shutdown
    await wait(1900);
    await T('sc-border').click();                                     // 🛂 the maid needs the TPM — TPM+PIN, a cheap PIN is enough here, a vetted RNG
    await pick('unlock-pin', 'pw-pin', 'rng-ok');
    await T('siege').click();
    await wait(2100);
    await T('sc-repair').click();                                     // 🔧 again a different set: TPM alone, tag, open software, encrypted backup
    await pick('unlock-tpm', 'habit-sleep', 'rng-unk', 'tag-on', 'impl-open', 'backup-enc');
    await T('siege').click();
    await wait(2100);
  },
};
