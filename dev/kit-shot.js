// screenshot of the kit gallery → dev/shots/kit.png
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.resolve(__dirname, 'kit-demo.html'));
  await p.locator('[data-t="save"]').click();
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(__dirname, 'shots/kit.png'), fullPage: true });
  await b.close();
  console.log(errs.length ? errs.join('\n') : 'ok');
})();
