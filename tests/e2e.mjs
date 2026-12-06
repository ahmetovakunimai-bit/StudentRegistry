// StudentRegistry — 6-апта сценарийлері (Playwright). APP_URL, ADMIN_EMAIL, ADMIN_PASSWORD env арқылы.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const base = process.env.APP_URL ?? 'http://localhost:5240';
const outDir = path.join(root, 'screenshots');
const files = path.join(root, 'tests', 'files');
fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(files, { recursive: true });

// Тест файлдары
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (~c) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function makePng(size) {
  const h = Buffer.alloc(13); h.writeUInt32BE(size, 0); h.writeUInt32BE(size, 4); h[8] = 8; h[9] = 2;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * (size * 3 + 1) + 1 + x * 3, d = Math.hypot(x - size / 2, y - size * 0.4);
    const person = d < size * 0.18 || (y > size * 0.65 && Math.abs(x - size / 2) < size * 0.3);
    raw[i] = person ? 255 : 40 + (y * 60) / size; raw[i + 1] = person ? 224 : 130 + (x * 70) / size; raw[i + 2] = person ? 189 : 110;
  }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const good = path.join(files, 'photo.png'); fs.writeFileSync(good, makePng(360));
const exe = path.join(files, 'setup.exe'); fs.writeFileSync(exe, Buffer.from('MZ\x90\x00 test', 'binary'));
const txt = path.join(files, 'notes.txt'); fs.writeFileSync(txt, 'мәтін');
const big = path.join(files, 'big.jpg'); const b = Buffer.alloc(3 * 1024 * 1024 + 512, 7); b.set([0xff, 0xd8, 0xff, 0xe1]); fs.writeFileSync(big, b);

const res = [];
const rec = (n, name, exp, act, ok) => { res.push({ n, name, exp, act: String(act), ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${name}: ${act}`); };

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
const snap = (name) => page.screenshot({ path: path.join(outDir, name), fullPage: true });
const go = (u) => page.goto(base + u, { waitUntil: 'networkidle' });
const clickNav = (sel) => Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.click(sel)]);
const rows = () => page.locator('.sr-list .list-group-item').count();
const photoErr = async () => (await page.locator('#photoError').innerText().catch(() => '')).trim();
async function newStudent(last, file) {
  await go('/Students/Create');
  await page.fill('#FirstName', 'Тест'); await page.fill('#LastName', last); await page.fill('#Specialty', 'Деректер ғылымы');
  if (file) await page.setInputFiles('#Photo', file);
  await clickNav('#saveBtn');
}
const exists = async (last) => { await go('/Students?searchString=' + encodeURIComponent(last)); return rows(); };

try {
  await go('/Account/Login');
  await page.fill('#Email', process.env.ADMIN_EMAIL); await page.fill('#Password', process.env.ADMIN_PASSWORD);
  await clickNav('form button[type=submit] >> nth=-1');
  if (!page.url().includes('/Students')) throw new Error('кіру сәтсіз: ' + page.url());

  await go('/Students?searchString=' + encodeURIComponent('деректер'));
  let n = await rows(); const total1 = await page.locator('#totalCount').innerText();
  await snap('t1-search.png');
  rec(1, 'Мамандық бойынша іздеу («деректер», кіші әріппен)', '«Деректер ғылымы» студенттері, 5 жазба/бет', `табылды ${total1}, бетте ${n}`, +total1 === 5 && n === 5);

  await go('/Students?searchString=' + encodeURIComponent('сапарова'));
  n = await rows();
  rec(2, 'Тегі бойынша іздеу («сапарова»)', 'Сапарова Айгерім', `${n} жазба`, n === 1);

  await go('/Students?searchString=' + encodeURIComponent('qwerty123'));
  const empty = await page.locator('#emptyMessage').isVisible().catch(() => false);
  await snap('t2-empty.png');
  rec(3, 'Табылмайтын сөз («qwerty123»)', '«ешкім табылмады» хабары', `хабар көрінді: ${empty}`, empty);

  await go('/Students');
  const all = await page.locator('#totalCount').innerText();
  rec(4, 'Бос іздеу жолы', 'барлық 14 студент, 3 бет', `табылды ${all}, ${await page.locator('.sr-pager .page-item').count() - 2} бет`, all === '14');

  await go('/Students?searchString=' + encodeURIComponent('ов'));
  const p1 = await rows();
  await snap('t3-page1.png');
  await clickNav('#nextPage');
  const u = decodeURIComponent(page.url()); const kept = await page.inputValue('input[name=searchString]');
  await snap('t4-page2.png');
  rec(5, '«ов» бойынша іздеп, келесі бетке өту', 'searchString сақталады, pageNumber=2', `${u.replace(base, '')}; 1-бетте ${p1}, 2-бетте ${await rows()}`, p1 === 5 && u.includes('searchString=ов') && u.includes('pageNumber=2') && kept === 'ов');

  await go('/Students?pageNumber=-5');
  const first = (await page.locator('.sr-pager .active').innerText()).trim();
  rec(6, 'pageNumber=-5', '1-бет', `${first}-бет`, first === '1');

  await go('/Students?searchString=' + encodeURIComponent('нұрланов'));
  await clickNav('.sr-list a:has-text("Өзгерту")');
  const editUrl = page.url();
  await page.setInputFiles('#Photo', good);
  await clickNav('#saveBtn');
  const src = await page.locator('img.sr-photo').getAttribute('src').catch(() => null);
  await snap('t5-photo-ok.png');
  rec(7, 'PNG фото жүктеу (360×360)', 'профильде фото, атауы Guid', src ?? 'фото жоқ', !!src && /^\/uploads\/photos\/[0-9a-f-]{36}\.png$/.test(src));

  await newStudent('Экзеев', exe);
  const e1 = await photoErr(); await snap('t6-bad-extension.png');
  await newStudent('Текстов', txt);
  const e2 = await photoErr();
  const s8 = (await exists('экзеев')) + (await exists('текстов'));
  rec(8, '.exe және .txt файлдары', 'қате кеңейтім хабары, жазба сақталмайды', `exe: «${e1}»; txt: «${e2}»; сақталған: ${s8}`, e1.includes('кеңейтім') && e2.includes('кеңейтім') && s8 === 0);

  await newStudent('Үлкенбаев', big);
  const e3 = await photoErr(); await snap('t7-too-big.png');
  const s9 = await exists('үлкенбаев');
  rec(9, '3 МБ JPG', '2 МБ шегі туралы хабар, жазба сақталмайды', `«${e3}»; сақталған: ${s9}`, e3.includes('2 МБ') && s9 === 0);

  await page.goto(editUrl, { waitUntil: 'networkidle' });
  await page.fill('#GroupName', 'БИ-23А');
  await clickNav('#saveBtn');
  const src2 = await page.locator('img.sr-photo').getAttribute('src').catch(() => null);
  rec(10, 'Фото таңдамай Edit сақтау', 'бұрынғы фото сақталады', src2 ?? 'фото жоқ', src2 === src);

  const planted = path.join(root, 'wwwroot', 'uploads', 'photos', 'evil.html');
  fs.writeFileSync(planted, '<script>alert(1)</script>');
  const r = await page.request.get(base + '/uploads/photos/evil.html');
  fs.rmSync(planted);
  rec(11, '/uploads/photos/evil.html ашу', '404', `HTTP ${r.status()}`, r.status() === 404);
} catch (e) {
  console.error(e); rec(0, 'Қате', '-', e.message.split('\n')[0], false);
} finally { await browser.close(); }

fs.writeFileSync(path.join(root, 'tests', 'results.md'), ['# Тест нәтижелері', '', '| № | Сценарий | Күтілетін | Нақты | Нәтиже |', '|---|---|---|---|---|',
  ...res.map(r => `| ${r.n} | ${r.name} | ${r.exp} | ${r.act.replace(/\|/g, '/')} | ${r.ok ? '✅' : '❌'} |`), ''].join('\n'));
console.log(`Өтті ${res.filter(r => r.ok).length}/${res.length}`);
