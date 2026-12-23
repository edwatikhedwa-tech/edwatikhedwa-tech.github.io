// Design regression guard: builds must stay dark, seven scenarios, indexable prod pages.
// Usage: npm run build && node tests/design-guard.mjs   (starts astro preview itself)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const SHOTS = process.env.SHOTS_DIR || '';
const ROOT = path.resolve('dist');
const BASELINE = path.resolve('tests/visual-baseline');
const OUTPUT = path.resolve(process.env.VISUAL_OUTPUT_DIR || 'tests/visual-output');
const MODE = process.env.VISUAL_BASELINE_MODE || 'check';
const TOLERANCE = Number(process.env.VISUAL_PIXEL_TOLERANCE || '0.002');
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error('Chrome/Edge not found');
if (!fs.existsSync(ROOT)) throw new Error(`Missing candidate dist: ${ROOT}`);
if (!['check', 'create-candidate'].includes(MODE)) throw new Error('VISUAL_BASELINE_MODE must be check or create-candidate');
if (!(TOLERANCE >= 0 && TOLERANCE <= 0.05)) throw new Error('VISUAL_PIXEL_TOLERANCE must be within 0..0.05');
const pages = [
  ['home', '/', true], ['tovarnye-znaki', '/tovarnye-znaki/', true], ['patentovanie', '/patentovanie/', true],
  ['programmy-evm', '/programmy-evm-i-reestr-po/', true], ['dogovory', '/dogovory-i-franshiza/', true],
  ['zashchita', '/zashchita-i-spory/', true], ['tseny', '/tseny-i-poshliny/', true], ['o-kompanii', '/o-kompanii/', true],
  ['kontakty', '/kontakty/', true], ['kviz', '/kviz/', false], ['privacy', '/privacy/', false],
];
const fails = [];
const fail = (message) => { fails.push(message); console.error('FAIL', message); };
const widths = [1440, 1280, 768, 390];
const serverScript = `const http=require('http'),fs=require('fs'),path=require('path');const root=process.env.VISUAL_DIST_ROOT;const server=http.createServer((req,res)=>{let u=decodeURIComponent(new URL(req.url,'http://x').pathname);if(u.toLowerCase().endsWith('.php')){res.writeHead(404);return res.end('Not Found')}let f=path.resolve(root,'.'+u);if(!f.startsWith(root+path.sep)&&f!==root){res.writeHead(403);return res.end()}try{if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||f.toLowerCase().endsWith('.php'))throw Error();let ext=path.extname(f);res.setHeader('Content-Type',ext==='.html'?'text/html; charset=utf-8':ext==='.css'?'text/css':ext==='.js'?'text/javascript':ext==='.svg'?'image/svg+xml':ext==='.png'?'image/png':ext==='.jpg'||ext==='.jpeg'?'image/jpeg':'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end('Not Found')}}).listen(0,'127.0.0.1',()=>console.log('READY '+server.address().port));`;
const server = spawn(process.execPath, ['-e', serverScript], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, VISUAL_DIST_ROOT: ROOT } });
let serverText = '';
server.stdout.on('data', (b) => { serverText += b.toString(); });
const port = await new Promise((resolve, reject) => {
  const deadline = setTimeout(() => reject(new Error('Static dist server did not start')), 10000);
  const poll = setInterval(() => { const m = serverText.match(/READY (\d+)/); if (m) { clearTimeout(deadline); clearInterval(poll); resolve(Number(m[1])); } }, 25);
  server.once('exit', (code) => reject(new Error(`Static server exited ${code}; output: ${serverText}`)));
});
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const writeBaseline = MODE === 'create-candidate';
const visualFiles = pages.flatMap(([name, route]) => widths.map((width) => ({ name, route, width, key: `${name}-${width}.png` })));
try {
  // Capture and compare all 44 full-page PNGs against the explicitly approved candidate baseline.
  const serverProbe = await fetch(BASE + '/');
  if (!serverProbe.ok) throw new Error(`Owned static server returned HTTP ${serverProbe.status}`);
  if ((await fetch(BASE + '/api/lead.php')).status !== 404) throw new Error('PHP source/API must not be served by visual guard');
  for (const item of visualFiles) {
    const ctx = await browser.newContext({ viewport: { width: item.width, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      Math.random = () => 0.3141592653589793;
      const fixed = 1765584000000; const NativeDate = Date;
      class StableDate extends NativeDate { constructor(...args) { super(...(args.length ? args : [fixed])); } static now() { return fixed; } }
      window.Date = StableDate;
    });
    await page.goto(BASE + item.route, { waitUntil: 'load' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      document.querySelectorAll('canvas').forEach((el) => { el.style.visibility = 'hidden'; });
      document.querySelectorAll('*').forEach((el) => { if (el.matches('canvas') || el.tagName === 'SCRIPT') return; el.getAnimations().forEach((a) => { try { a.finish(); } catch {} a.pause(); }); });
      const freeze = document.createElement('style'); freeze.dataset.visualFreeze = 'true';
      freeze.textContent = `*,*::before,*::after{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}`;
      document.head.append(freeze);
    });
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(100);
    if (process.env.VISUAL_TEST_INJECT === '1' && item.name === 'home' && item.width === 1440) await page.addStyleTag({ content: 'body{filter:brightness(.65)!important}' });
    fs.mkdirSync(OUTPUT, { recursive: true }); const actual = path.join(OUTPUT, item.key);
    await page.screenshot({ path: actual, fullPage: true, animations: 'disabled' }); await ctx.close();
    if (writeBaseline) { fs.mkdirSync(BASELINE, { recursive: true }); fs.copyFileSync(actual, path.join(BASELINE, item.key)); }
  }
  if (!writeBaseline) {
    const py = `import json,sys\nfrom PIL import Image,ImageChops\nfrom pathlib import Path\nbase,out,report,tol=sys.argv[1],sys.argv[2],sys.argv[3],float(sys.argv[4])\nrows=[];bad=[]\nfor f in sorted(p for p in Path(out).glob('*.png') if not p.stem.endswith('-diff')):\n b=Path(base)/f.name\n if not b.exists(): rows.append({'file':f.name,'status':'missing-baseline'});bad.append(f.name);continue\n a=Image.open(b).convert('RGBA');c=Image.open(f).convert('RGBA')\n if a.size!=c.size: rows.append({'file':f.name,'status':'size-mismatch','baseline':a.size,'actual':c.size});bad.append(f.name);continue\n d=ImageChops.difference(a,c);n=sum(1 for px in d.getdata() if max(px[:3])>8);total=a.width*a.height;ratio=n/total\n if n:d.save(Path(out)/(f.stem+'-diff.png'))\n status='pass' if ratio<=tol else 'fail';rows.append({'file':f.name,'status':status,'changed_pixels':n,'total_pixels':total,'ratio':ratio})\n if status=='fail':bad.append(f.name)\nPath(report).write_text(json.dumps({'status':'fail' if bad else 'pass','tolerance':tol,'results':rows},indent=2),encoding='utf-8')\nprint(json.dumps({'count':len(rows),'failed':bad,'report':report}));sys.exit(1 if bad else 0)\n`;
    const report = path.join(OUTPUT, 'visual-report.json');
    const comparison = spawn(process.env.PYTHON || 'python', ['-c', py, BASELINE, OUTPUT, report, String(TOLERANCE)], { stdio: 'inherit' });
    const code = await new Promise((resolve) => comparison.on('exit', resolve)); if (code !== 0) fail(`visual comparison failed; see ${report}`);
  } else {
    fs.writeFileSync(path.join(BASELINE, 'README.txt'), 'Status: candidate approved-as-candidate; NOT final approval. Created explicitly with VISUAL_BASELINE_MODE=create-candidate.\n');
    console.log(`Created ${visualFiles.length} candidate baseline screenshots in ${BASELINE}`);
  }
  for (const [name, p, indexable] of pages) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE + p, { waitUntil: 'load' });
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { l: 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2], a: m[3] ?? 1 }; };
        const eff = (el) => { for (let e = el; e; e = e.parentElement) { const v = lum(getComputedStyle(e).backgroundColor); if (v.a > 0.9) return v.l; } return 255; };
        const bodyBg = getComputedStyle(document.body).backgroundColor;
        const bodyLum = lum(bodyBg).l;
        const light = [...document.querySelectorAll('main section, main > div, main article, header, footer, body, [class*=bg-]')]
          .filter((el) => el.offsetHeight > 40 && el.offsetWidth > 200 && eff(el) > 110)
          .map((el) => (el.id || el.className || el.tagName).toString().slice(0, 60));
        return { overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, darkClass: document.documentElement.classList.contains('bebrand-dark'), bodyBg, bodyLum, light };
      });
      if (r.overflow) fail(`${name}@${w}: horizontal overflow`);
      if (!r.darkClass || r.bodyLum > 55) fail(`${name}@${w}: page is not dark (${r.bodyBg}, class=${r.darkClass})`);
      if (r.light.length) fail(`${name}@${w}: light backgrounds: ${r.light.join(' | ')}`);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}-${w}.png`), fullPage: true }); }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    const meta = await page.evaluate(() => ({
      robots: document.querySelector('meta[name=robots]')?.content,
      canonical: document.querySelector('link[rel=canonical]')?.href,
      hrefs: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')),
    }));
    const expectCanon = 'https://be-brand-spb.ru' + p;
    if (meta.canonical !== expectCanon) fail(`${name}: canonical ${meta.canonical} != ${expectCanon}`);
    if (indexable && /noindex/.test(meta.robots || '')) fail(`${name}: noindex on production page`);
    if (!indexable && !/noindex/.test(meta.robots || '')) fail(`${name}: service page must be noindex`);
    const bad = meta.hrefs.filter((h) => /\/dark\/|home-v2|_prototypes|hero-prototype|home-prototype/.test(h));
    if (bad.length) fail(`${name}: prototype links ${bad.join(', ')}`);
    for (const h of new Set(meta.hrefs.filter((h) => h.startsWith('/') && !h.startsWith('//')))) {
      const res = await fetch(BASE + h.split('#')[0]);
      if (!res.ok) fail(`${name}: broken internal link ${h} (${res.status})`);
    }
    if (name === 'home') {
      const tabs = await page.locator('[role=tab]').count();
      if (tabs !== 7) fail(`home: expected 7 scenario tabs, got ${tabs}`);
      const tab5 = page.locator('[role=tab]').nth(4);
      await tab5.click();
      await page.waitForTimeout(400);
      if ((await tab5.getAttribute('aria-selected')) !== 'true') fail('home: tab 05 not selectable');
      const brandEntry = page.locator('#lead-form-section [data-focus-brand]');
      if (!(await page.locator('#lead-form-section').count())) fail('home: shared request entry missing');
      if (await page.locator('#lead-form-section form').count()) fail('home: duplicate inline form remains');
      if (!(await brandEntry.count())) fail('home: trademark-check entry missing');
      else {
        await brandEntry.click();
        const modal = page.locator('#check-modal');
        if (!(await modal.evaluate((el) => el.hasAttribute('open')))) fail('home: shared request modal did not open');
        if (!(await modal.locator('fieldset[data-brand-fields]:not([hidden])').count())) fail('home: trademark fields not shown');
        if (!(await modal.locator('[data-task-fields][hidden]').count())) fail('home: generic task field should be hidden for trademark check');
        if (!(await modal.locator('input[name="direction"][value="Товарный знак"]').isChecked())) fail('home: trademark direction not preselected');
      }
      if (!(await page.locator('canvas, [data-side-rays], .side-rays').count())) fail('home: SideRays missing');
    }
    if (name === 'tseny') {
      const calc = page.locator('#calculator');
      if (!(await calc.count())) fail('tseny: FeeCalculator missing');
      else {
        const before = await page.locator('#out-total').innerText();
        await page.locator('#calc-classes-num').fill('2');
        await page.locator('#calc-classes-num').dispatchEvent('input');
        await page.waitForTimeout(100);
        const after = await page.locator('#out-total').innerText();
        if (before === after) fail('tseny: calculator did not update after changing class count');
      }
    }
    await ctx.close();
  }
  // Mock delivery failure: verify the UI reports failure and never reveals success.
  const formPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await formPage.route('**/api/lead.php', (route) => route.abort('failed'));
  await formPage.goto(BASE + '/dogovory-i-franshiza/', { waitUntil: 'load' });
  const leadForm = formPage.locator('form[data-lead-form]').first();
  await leadForm.locator('input[name="name"]').fill('Тест автоматической проверки');
  await leadForm.locator('input[name="contact"]').fill('test@example.invalid');
  await leadForm.locator('input[name="consent"]').check();
  await leadForm.locator('button[type="submit"]').click();
  await leadForm.locator('[data-submit-error]').waitFor({ state: 'visible', timeout: 5000 });
  if (await leadForm.locator('[data-form-success]:visible').count()) fail('form: success shown after mocked delivery failure');
  await formPage.close();

  const html = fs.readFileSync('dist/sitemap.xml', 'utf8');
  for (const [, p, indexable] of pages) if (indexable && !html.includes(`https://be-brand-spb.ru${p}</loc>`)) fail(`sitemap missing ${p}`);
  if (/dark|home-v2|prototype/.test(html)) fail('sitemap contains prototype URLs');
  if (!fs.existsSync('dist/api/lead.php')) fail('dist/api/lead.php missing');
  const robots = fs.readFileSync('dist/robots.txt', 'utf8');
  if (/Disallow:\s*\/\s*$/m.test(robots)) fail('robots.txt blocks whole site');
} finally {
  await browser.close();
  server.kill();
}
console.log(fails.length ? `DESIGN GUARD: ${fails.length} FAIL` : 'DESIGN GUARD: ALL PASS');
process.exit(fails.length ? 1 : 0);
