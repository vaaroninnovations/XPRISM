// Captures the Experiment Bench of the worksheet and organ-bath modules (45 onwards) for make.py
// to crop. Those modules have no bespoke scene recipe: the bench panel itself, with its data built,
// is the picture. Needs the site running with the demo accounts and Playwright, as in tests/README.md.
//
//   node shoot_bench.js <outdir> [45,46,...]
const { chromium } = require('playwright');
const BASE = process.env.XPRISM_BASE || 'http://127.0.0.1:8095';
const USER = process.env.XPRISM_USER || 'xprismfaculty';
const PASS = process.env.XPRISM_PASS || 'Xprism@2026';
const OUT = process.argv[2];
const ONLY = (process.argv[3] || '').split(',').filter(Boolean);
const FROM = +(process.env.XPRISM_FROM || 45);
const RUN = ['runAllInstant', 'runAll', 'runSeries', 'loadReferenceDataset'];

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { try { localStorage.setItem('xprism-cookies', 'essential'); } catch (e) { } });
  const p = await ctx.newPage(); p.on('dialog', d => d.accept());
  await p.goto(BASE + '/accounts/login/'); await p.fill('#id_username', USER); await p.fill('#id_password', PASS);
  await Promise.all([p.waitForLoadState('load'), p.click('button:has-text("Login")')]);
  if (p.url().includes('/consent/')) { await p.check('#id_accept'); await p.check('#id_age_ok'); await Promise.all([p.waitForLoadState('load'), p.click('button:has-text("Accept and continue")')]); }
  await p.goto(BASE + '/');
  if (await p.$('#ethicsModal')) { await p.check('#ethicsModal input[name=agree_ethics]'); await Promise.all([p.waitForLoadState('load'), p.click('#ethicsModal button:has-text("I agree")')]); }
  await p.goto(BASE + '/modules/');
  const slugs = await p.evaluate(() => [...new Set([...document.querySelectorAll('a.expCard')].map(a => a.getAttribute('href').split('?')[0]))]);
  let bad = 0;
  for (const s of slugs.sort()) {
    const n = s.split('/').pop().slice(0, 2);
    if (+n < FROM || (ONLY.length && !ONLY.includes(n))) continue;
    const errs = []; const h = e => errs.push(e.message); p.on('pageerror', h);
    await p.goto(BASE + s); await p.waitForTimeout(700);
    await p.addStyleTag({ content: '.pulse{animation:none!important;filter:none!important;outline:none!important}' });
    const used = await p.evaluate(names => {
      try { switchTab('experiment'); } catch (e) { }
      const f = names.find(x => typeof window[x] === 'function');
      try { if (f) window[f](); } catch (e) { return 'ERR ' + e.message; }
      try { if (typeof goCase === 'function') goCase(0); } catch (e) { }
      return f || 'none';
    }, RUN);
    await p.waitForTimeout(1600);
    await p.evaluate(() => Promise.all([...document.images].map(i => i.decode ? i.decode().catch(() => { }) : 0)));
    const el = await p.$('#viewExperiment');
    if (!el) { console.log(`FAIL ${n} no bench`); bad++; p.off('pageerror', h); continue; }
    await el.screenshot({ path: `${OUT}/${n}.png` });
    p.off('pageerror', h);
    console.log(`${errs.length ? 'warn' : 'ok  '} ${n} ${used}${errs.length ? ' | ' + errs.join(' | ').slice(0, 90) : ''}`);
    if (errs.length) bad++;
  }
  console.log(bad ? `${bad} with problems` : 'all captured');
  await b.close();
})();
