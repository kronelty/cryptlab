// click-only walkthroughs for chapter 07 — one function per scene id; each must end with the mission done
module.exports = {
  async chain(page, { T, wait }) {
    await T('power').click();        // everything encrypted: the firmware loads noise → dead end
    await T('encboot').click();      // leave the loader readable (controls are disabled during a boot — the click waits)
    await T('power').click();        // the chain runs to the OS
  },
  async measure(page, { T, wait }) {
    for (const s of ['bl', 'fw', 'cfg']) { await T('st-' + s).click(); await wait(1500); }   // wrong order → wrong fingerprint, vault stays shut
    await wait(900);
    await T('reboot').click();
    for (const s of ['fw', 'cfg', 'bl']) { await T('st-' + s).click(); await wait(1500); }   // boot order → match → key
  },
  async evilmaid(page, { T, wait }) {
    await T('code').click();         // implant the trojan line into the plaintext loader
    await T('boot').click();         // password only: the password is copied to the maid
    await T('mode-tpm').click();
    await T('boot').click();         // measured: the PCR differs, the vault stays shut
  },
  async pin(page, { T, wait }) {
    await T('atk-bus').click();      // TPM only: the key crosses the wire into the probe (the mission needs one TPM-only loss to have been seen)
    await T('cfg-pin').click();      // (controls are disabled while an attack runs — the click waits)
    for (const a of ['on', 'bus', 'guess']) await T('atk-' + a).click();
  },
  async who(page, { T, wait }) {
    await T('save').click();
    await T('raw').click();          // open both drives: noise on both platters
    await T('flaw').click();         // broken firmware: 🔒 ✓ stays, the platter turns readable
  },
};
