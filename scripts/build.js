// Builds dist/: one standalone SVG per illustration (tight viewBox), 4x PNGs,
// a contact sheet, and the self-contained library page (dist/index.html).
// Usage: node scripts/build.js [--sheet-only]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
delete require.cache[require.resolve(path.join(ROOT, 'src/iso.js'))];
const { ILL } = require(path.join(ROOT, 'src/iso.js'));
const sheetOnly = process.argv.includes('--sheet-only');

(async () => {
  fs.mkdirSync(path.join(DIST, 'svg'), { recursive: true });
  fs.mkdirSync(path.join(DIST, 'png'), { recursive: true });
  const bodies = ILL.map((i) => ({ id: i.id, name: i.name, cat: i.cat, tags: i.tags, body: i.draw() }));

  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.setContent('<svg id="m" xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>');
  const boxes = await page.evaluate((bs) => {
    const m = document.getElementById('m');
    return bs.map((b) => { m.innerHTML = `<g>${b.body}</g>`; const r = m.firstChild.getBBox(); return [r.x, r.y, r.width, r.height]; });
  }, bodies);

  const items = bodies.map((b, i) => {
    const [x, y, w, h] = boxes[i];
    const pad = 6, vb = [x - pad, y - pad, w + pad * 2, h + pad * 2].map((n) => Math.round(n * 10) / 10);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${Math.round(vb[2] * 2)}" height="${Math.round(vb[3] * 2)}">${b.body}</svg>`;
    return { id: b.id, name: b.name, cat: b.cat, tags: b.tags, vb, svg };
  });

  // contact sheet for visual QA
  const cells = items.map((it, i) => `<div class="c"><div class="a">${it.svg.replace(/width="\d+" height="\d+"/, '')}</div><span>${i + 1}. ${it.name}</span></div>`).join('');
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.setContent(`<style>body{margin:0;background:#F3F1EC;font:12px Arial}.g{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;padding:8px}.c{background:#fff;padding:6px}.a{height:190px;display:flex;align-items:center;justify-content:center}.a svg{max-width:100%;max-height:100%}</style><div class="g">${cells}</div>`);
  await page.screenshot({ path: process.env.SHEET || path.join(DIST, 'contact-sheet.png'), fullPage: true });

  if (!sheetOnly) {
    for (const it of items) {
      fs.writeFileSync(path.join(DIST, 'svg', it.id + '.svg'), it.svg);
      const k = 2048 / Math.max(it.vb[2], it.vb[3]), W = Math.round(it.vb[2] * k), H = Math.round(it.vb[3] * k);
      await page.setViewportSize({ width: W, height: H });
      await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${it.svg.replace(/width="\d+" height="\d+"/, `width="${W}" height="${H}"`)}`);
      await page.screenshot({ path: path.join(DIST, 'png', it.id + '-2048px.png'), omitBackground: true });
    }
    const tpl = fs.readFileSync(path.join(ROOT, 'src/library.html'), 'utf8');
    const data = JSON.stringify(items.map(({ id, name, cat, tags, vb, svg }) => ({ id, name, cat, tags, vb, svg }))).replace(/</g, '\\u003c');
    fs.writeFileSync(path.join(DIST, 'index.html'), tpl.replace('/*__DATA__*/[]', data));
  }
  await browser.close();
  console.log('built', items.length, 'illustrations');
})();
