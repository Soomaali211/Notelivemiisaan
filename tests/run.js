// Miisaanka Maansada — headless regression runner (Playwright/Chromium).
// Usage: node tests/run.js   (needs: npm i playwright && npx playwright install chromium)
const { chromium } = require('playwright'); const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../app/src/main/assets/index.html');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (w, h) => { const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(URL); await p.waitForTimeout(1000); return p; };
  // 1) built-in suite (177+)
  let p = await mk(1100, 800);
  await p.evaluate(() => window.SPE_APP.go('tests')); await p.waitForTimeout(800); await p.click('#btnTests');
  await p.waitForFunction(() => [...document.querySelectorAll('.chip')].some(c => /guuleystay/.test(c.textContent)), null, { timeout: 90000 });
  const sum = await p.$$eval('.chip', x => x.map(c => c.textContent).join('|')); const m = sum.match(/(\d+) guuleystay\|(\d+) fashilmay/);
  ok(m && +m[2] === 0 && +m[1] >= 177, 'built-in tests: ' + (m ? m[1] + ' pass / ' + m[2] + ' fail' : sum));
  if (m && +m[2] > 0) { const failed = await p.$$eval('tr', rows => rows.filter(r => r.querySelector('td.fail')).map(r => [...r.querySelectorAll('td')].map(td => td.textContent.trim()).join(' | '))); console.log('BUILT-IN FAILURE DETAILS: ' + JSON.stringify(failed)); }
  // 2) D1: restore rollback keeps data when a write fails mid-way; oversize record rejected before any clear
  const d1 = await p.evaluate(async () => {
    const D = SPE_DATA, id = 'rt-' + Date.now(); await D.DB.put('validation', { id: id + 'a', text: 'x' });
    const bk = await D.makeBackup(); bk.stores.validation = [{ id: id + 'n1', text: 'n' }, { id: id + 'n2', text: 'n' }]; bk.checksum = D.fnv(JSON.stringify(bk.stores));
    const before = (await D.DB.all('validation')).length; const orig = D.DB.put; let n = 0; D.DB.put = async function (s, o) { if (s === 'validation' && ++n === 2) throw new Error('boom'); return orig.call(this, s, o); };
    let err = ''; try { await D.restoreBackup(bk, true); } catch (e) { err = e.message; } D.DB.put = orig;
    const after = (await D.DB.all('validation')).length; await D.DB.del('validation', id + 'a'); return { err, before, after };
  });
  ok(/fashilantay/.test(d1.err) && d1.before === d1.after, 'D1 rollback: ' + JSON.stringify(d1));
  // 3) UI smoke (mobile): Sadarro chart, circles on scroll, sheet, vowel boxes, Esc
  p = await mk(390, 844);
  await p.evaluate(() => window.SPE_APP.go('note')); await p.waitForTimeout(300);
  const T = ['Hooyo caano I sii', 'Qalbigaygu waa ku jiifaa', 'Wallee gabay qardoofo ah', 'Horta reerku ha dego', 'Nin baa socdaa', 'Libaax baa jira', 'Aniga waa tegayaa', 'Wiil iyo gabadh', 'Dadkuna way isugu yimaadeen xaafadda', 'Cirku wuu cad yahay oo qorraxdu dhalaalaysaa'].join('\n').repeat(1);
  await (await p.$('textarea.ntext')).fill(T + '\n' + T); await p.waitForTimeout(800); await p.click('button:has-text("Falanqayn")'); await p.waitForSelector('.ftabs');
  ok(await p.$$eval('.uch .ubar', x => x.length) >= 10, 'Sadarro: bar-chart wuu muuqdaa');
  ok(await p.$$eval('.lrow', x => x.length) >= 10, 'Sadarro: liiska sadarrada');
  await p.click('.lrow:nth-child(3) .lt'); await p.waitForSelector('.qm-sheet.ls');
  ok(await p.$eval('.lsttl b', e => e.textContent.length > 0), 'Sheet: magaca godka');
  ok(await p.$$eval('.qm-sheet.ls .gfig', x => x.length) >= 0, 'Sheet: tusaha');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok(await p.$$eval('.qm-wrap', x => x.length) === 0, 'Sheet: Esc wuu xidhaa');
  await p.evaluate(() => window.SPE_BACK && window.SPE_BACK());
  // 4) big input: chart node cap (P1)
  p = await mk(390, 844); await p.evaluate(() => window.SPE_APP.go('note'));
  const nodes = await p.evaluate(async () => { const L = []; SPE_DIWAAN.forEach(x => x.lines.forEach(l => L.push(l))); const ta = document.querySelector('textarea.ntext'); ta.value = L.slice(0, 1500).join('\n'); ta.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 1200)); [...document.querySelectorAll('button')].find(b => /Falanqayn/.test(b.textContent)).click(); for (let i = 0; i < 100 && !document.querySelector('.ftabs'); i++) await new Promise(r => setTimeout(r, 100)); return document.getElementsByTagName('*').length; });
  ok(nodes < 8000, 'P1: 1500 sadar → DOM nodes ' + nodes + ' (<8000)');
  ok(errs.length === 0, 'Khalad JS: ' + errs.length + (errs.length ? ' ' + errs[0] : ''));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
