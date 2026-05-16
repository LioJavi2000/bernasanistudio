import puppeteer from 'puppeteer';
import fs        from 'fs';
import path      from 'path';
import { fileURLToPath } from 'url';

const __dirname      = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.join(__dirname, 'temporary screenshots');
if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir, { recursive: true });

const url = process.argv[2] || 'http://localhost:3000';

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto(url, { waitUntil: 'networkidle0', timeout: 20000 });

// Force all data-animate elements visible immediately (bypass scroll animations for QA)
await page.evaluate(() => {
  document.querySelectorAll('[data-animate]').forEach(el => {
    el.style.opacity   = '1';
    el.style.transform = 'none';
    el.style.transition = 'none';
  });
  // Also trigger hero animations immediately
  ['hero-label','hero-line1','hero-line2','hero-line3','hero-copy','hero-cta','hero-logo'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.style.opacity = '1'; el.style.transform = 'none'; el.style.transition = 'none'; }
  });
});

await page.evaluate(() => new Promise(r => setTimeout(r, 500)));

const sections = [
  { id: '#hero',     label: 'hero'     },
  { id: '#services', label: 'services' },
  { id: '#about',    label: 'about'    },
  { id: '#contact',  label: 'contact'  },
];

// Find next unused base index
const existing = fs.readdirSync(screenshotsDir)
  .map(f => { const m = f.match(/^screenshot-(\d+)/); return m ? parseInt(m[1]) : 0; })
  .filter(Boolean);
let n = existing.length ? Math.max(...existing) + 1 : 1;

// Full page shot
await page.screenshot({ path: path.join(screenshotsDir, `screenshot-${n}-full.png`), fullPage: true });
console.log(`Full page → screenshot-${n}-full.png`); n++;

// Section shots
for (const section of sections) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, section.id);
  await page.evaluate(() => new Promise(r => setTimeout(r, 300)));
  await page.screenshot({ path: path.join(screenshotsDir, `screenshot-${n}-${section.label}.png`) });
  console.log(`${section.label} → screenshot-${n}-${section.label}.png`); n++;
}

await browser.close();
console.log('Done.');
