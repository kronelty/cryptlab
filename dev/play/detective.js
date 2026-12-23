// click-only walkthroughs for chapter 13 — one function per scene id; each must end with the mission done
const TOOLS = ['map', 'rng', 'time', 'diff', 'twin', 'size', 'net'];
const TOOL_FOR = { escrow: 'map', rng: 'rng', kdf: 'time', fake: 'diff', ecb: 'twin', stash: 'size', cloud: 'net' };   // which instrument exposes which backdoor

// run instruments, look at the evidence, then name the culprits (or ✅)
async function solve(T, wait, tools, culprits) {
  for (const t of tools) await T('tool-' + t).click();
  await wait(1500);
  for (const c of culprits) await T('sus-' + c).click();
  await T('accuse').click();
}

module.exports = {
  async tools(page, { T, wait }) {
    for (const t of TOOLS) { await T('tool-' + t).click(); await wait(1500); }   // each instrument runs on both drives at once
  },
  async case1(page, { T, wait }) {
    await solve(T, wait, TOOLS, ['fake']);        // only 🔁 looks wrong: the slot did not change with the password
  },
  async case2(page, { T, wait }) {
    await solve(T, wait, TOOLS, ['clean']);       // seven normal results: no evidence, no culprit (✅ unlocks only once every suspect was tested)
  },
  async case3(page, { T, wait }) {
    await solve(T, wait, TOOLS, ['rng']);         // 🎲 piles up → right, the red path appears, but the case stays open
    await wait(1200);
    await T('sus-cloud').click();                 // 📡 showed a blob leaving too
    await T('accuse').click();
  },
  async endless(page, { T, wait }) {
    for (let n = 0; n < 3; n++) {
      // cases are random: the hidden test hook says what was planted; the walkthrough still runs the four fitting instruments first (this spends the budget, which also unlocks ✅)
      const bd = (await T('case').getAttribute('data-bd')).split(' ').filter(Boolean);
      const lineup = (await T('case').getAttribute('data-lineup')).split(' ');
      await solve(T, wait, lineup.map((s) => TOOL_FOR[s]), bd.length ? bd : ['clean']);
      await wait(600 + bd.length * 900);
      if (n < 2) await T('next').click();
    }
  },
};
