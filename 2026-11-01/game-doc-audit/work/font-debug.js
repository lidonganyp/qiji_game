const { chromium } = require('playwright');

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('console', m => console.log('CONSOLE', m.type(), m.text()));
  await p.goto('http://localhost:8080/');
  const r = await p.evaluate(async () => {
    try {
      await document.fonts.load('32px "Xuantie Placeholder"', 'PLACEHOLDER');
      return { ok: true, check: document.fonts.check('32px "Xuantie Placeholder"') };
    } catch (e) {
      return { ok: false, err: e.message };
    }
  });
  console.log(r);
  await b.close();
})();
