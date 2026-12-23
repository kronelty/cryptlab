// click-only walkthroughs for chapter 03 — one function per scene id; each must end with the mission done
module.exports = {
  async block(page, { T, wait }) {
    await T('lock').click();           // waits for the first text to finish pouring into the state
    await T('unlock').click();         // waits for the ciphertext to arrive
  },
  async round(page, { T, wait }) {
    await T('ark').click();            // round 0: K0 lands on the plaintext (the only operation offered at first)
    await T('state-5').click();        // probe one byte in the S-box — possible once SubBytes is the next tool
    await wait(400);
    for (const op of ['sub', 'shift', 'mix', 'ark']) await T(op).click();   // each button enables when the previous animation ends
  },
  async rounds(page, { T, wait }) {
    await T('fwd').click();
    await wait(300);
    await T('fwd').click();
    await wait(300);
    await T('play').click();           // plays through all ten rounds
  },
  async avalanche(page, { T, wait }) {
    await T('kb-90').click();          // one key bit…
    await wait(700);
    await T('pb-37').click();          // …or one plaintext bit: the difference map explodes either way
  },
  async wrongkey(page, { T, wait }) {
    for (let i = 0; i < 16; i++) {     // an honest hunt: try a bit, and put it back if the picture is still noise
      await T('kb-' + i).click();
      await wait(350);
      if (await page.evaluate(() => Lab.current().done)) return;
      await T('kb-' + i).click();
      await wait(250);
    }
  },
};
