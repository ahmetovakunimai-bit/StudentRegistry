// 7-апта: функционалдық тест жоспары (Playwright).
// MODE=dev   — Development (T01–T08, T11–T16)
// MODE=prod  — Release + Production, уақытша /Home/ThrowTest, бос дерекқор (T09)
// MODE=prodlog — prod қосымшасы тоқтаған соң журналды тексеру (T09 журнал бөлігі, T17)
// MODE=smoke — таза Release жинағы, Production (T10 және S-*)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MODE = process.env.MODE ?? 'dev';
const base = process.env.APP_URL ?? 'http://localhost:5240';
const shots = path.join(root, 'screenshots');
const out = path.join(root, 'tests', 'out');
const files = path.join(root, 'tests', 'files');
for (const d of [shots, out, files]) fs.mkdirSync(d, { recursive: true });
const ADMIN = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
const stamp = Date.now();
const resultFile = path.join(out, `results-${MODE === 'prodlog' ? 'prod' : MODE}.json`);
const results = MODE === 'prodlog' && fs.existsSync(resultFile) ? JSON.parse(fs.readFileSync(resultFile, 'utf8')) : [];
const rec = (r) => { results.push(r); console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.id} ${r.name} — ${r.actual}`); };

// ---------- PRODLOG: браузерсіз ----------
if (MODE === 'prodlog') {
  const log = fs.readFileSync(process.env.APP_LOG, 'utf8');
  const t09 = results.find(r => r.id === 'T09');
  if (t09) {
    const logged = log.includes('InvalidOperationException') && log.includes('ThrowTest');
    t09.actual += `; журналда exception: ${logged ? 'бар' : 'жоқ'}`;
    t09.ok = t09.ok && logged;
  }
  const tables = (process.env.DB_TABLES ?? '').trim();
  const autoMigrated = tables.includes('Students');
  rec({ id: 'T17', name: 'Production-да миграция автоматты орындалмайды', pre: 'Release, Production, бос дерекқор файлы',
    steps: 'Қосымшаны миграциясыз іске қосу → дерекқор кестелерін және журналды тексеру',
    expected: 'Кестелер құрылмайды, журналда миграция туралы ескерту',
    actual: autoMigrated ? `Қосымша іске қосылғанда миграцияны өзі қолданды (кестелер: ${tables.split(/\s+/).length})` : `Кестелер құрылмады; журналда ескерту: ${log.includes('database update') ? 'бар' : 'жоқ'}`,
    ok: !autoMigrated && log.includes('database update') });
  fs.writeFileSync(resultFile, JSON.stringify(results, null, 2));
  process.exit(0);
}

// ---------- тест файлдары ----------
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (~c) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function makePng(size) {
  const h = Buffer.alloc(13); h.writeUInt32BE(size, 0); h.writeUInt32BE(size, 4); h[8] = 8; h[9] = 2;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * (size * 3 + 1) + 1 + x * 3, d = Math.hypot(x - size / 2, y - size * 0.4);
    const p = d < size * 0.18 || (y > size * 0.65 && Math.abs(x - size / 2) < size * 0.3);
    raw[i] = p ? 250 : 60; raw[i + 1] = p ? 230 : 120 + (x * 80) / size; raw[i + 2] = p ? 200 : 150 + (y * 60) / size;
  }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const F = { png: path.join(files, 'w7-photo.png'), exe: path.join(files, 'tool.exe'), big: path.join(files, 'w7-big.jpg') };
fs.writeFileSync(F.png, makePng(320));
fs.writeFileSync(F.exe, Buffer.from('MZ\x90\x00 test', 'binary'));
const big = Buffer.alloc(3 * 1024 * 1024 + 100, 5); big.set([0xff, 0xd8, 0xff, 0xe0]); fs.writeFileSync(F.big, big);

const browser = await chromium.launch();
const prefix = MODE === 'smoke' ? 'w7-publish' : 'w7';
async function newPage() {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  p.snap = (n) => p.screenshot({ path: path.join(shots, `${prefix}-${n}.png`), fullPage: true });
  p.go = (u) => p.goto(base + u, { waitUntil: 'networkidle' });
  p.submit = (sel = 'form button[type=submit] >> nth=-1') => Promise.all([p.waitForNavigation({ waitUntil: 'networkidle' }), p.click(sel)]).then(r => r[0]);
  return p;
}
async function login(p, email, password) {
  await p.go('/Account/Login');
  await p.fill('#Email', email); await p.fill('#Password', password);
  return p.submit();
}
async function register(p, email, password = 'Test1234') {
  await p.go('/Account/Register');
  await p.fill('#DisplayName', 'Тест Қолданушы'); await p.fill('#Email', email);
  await p.fill('#Password', password); await p.fill('#ConfirmPassword', password);
  return p.submit();
}
const rows = (p) => p.locator('.sr-list .list-group-item').count();
async function search(p, q) { await p.go('/Students?searchString=' + encodeURIComponent(q)); return rows(p); }
async function run(id, name, fn) {
  try { await fn(); } catch (e) { rec({ id, name, pre: '-', steps: '-', expected: '-', actual: 'Скрипт қатесі: ' + String(e.message).split('\n')[0], ok: false }); }
}

if (MODE === 'dev') {
  const studentEmail = `student${stamp}@test.kz`;
  const admin = await newPage();
  await login(admin, ADMIN.email, ADMIN.password);

  await run('T01', 'Тіркелу', async () => {
    const p = await newPage();
    await register(p, studentEmail);
    const ok = p.url().includes('/Students') && (await p.content()).includes(studentEmail);
    await p.snap('T01-register');
    rec({ id: 'T01', name: 'Дұрыс деректермен тіркелу', pre: 'Жүйеге кірмеген', steps: 'Register: аты-жөні, email, Test1234 ×2 → Тіркелу', expected: 'Пайдаланушы құрылады, Student ретінде кіреді', actual: ok ? `Тіркелді, ${new URL(p.url()).pathname} бетіне өтті` : p.url(), ok });

    const href = await p.locator('.sr-list a.fw-semibold').first().getAttribute('href');
    const id = href.split('/').pop();
    const resp = await p.goto(`${base}/Students/Delete/${id}`, { waitUntil: 'networkidle' });
    const denied = p.url().includes('/Account/AccessDenied');
    await p.snap('T03-student-denied');
    rec({ id: 'T03', name: 'Student арқылы Admin әрекетін ашу', pre: 'T01 пайдаланушысы (Student)', steps: `/Students/Delete/${id} адресін қолмен ашу`, expected: 'Қолжетімділік берілмейді (AccessDenied, 403)', actual: `${new URL(p.url()).pathname}, HTTP ${resp.status()}`, ok: denied && resp.status() === 403 });
    await p.go('/Students');
    const btns = await p.locator('a:has-text("Жою")').count();
    rec({ id: 'T03б', name: 'Student тізімде Өзгерту/Жою батырмаларын көрмейді', pre: 'Student', steps: '/Students ашу', expected: 'Батырмалар жоқ', actual: `«Жою» батырмасы: ${btns}`, ok: btns === 0 });
  });

  await run('T02', 'Қате құпиясөз', async () => {
    const p = await newPage();
    await login(p, studentEmail, 'Wrong1234');
    const ok = p.url().includes('/Account/Login') && (await p.content()).includes('Email немесе құпиясөз қате');
    await p.snap('T02-wrong-password');
    rec({ id: 'T02', name: 'Қате құпиясөзбен кіру', pre: 'T01 пайдаланушысы', steps: 'Дұрыс email + қате құпиясөз', expected: 'Кіруге тыйым салынады', actual: ok ? '«Email немесе құпиясөз қате», Login бетінде қалды' : p.url(), ok });
  });

  await run('T11', 'Бос форма', async () => {
    const p = await newPage();
    await p.go('/Account/Register');
    await p.click('form button[type=submit] >> nth=-1');
    await p.waitForTimeout(600);
    const errs = await p.locator('.field-validation-error').count();
    await p.snap('T11-empty-register');
    rec({ id: 'T11', name: 'Бос формамен тіркелу', pre: 'Жүйеге кірмеген', steps: 'Register формасын бос жіберу', expected: 'Валидация хабарлары, пайдаланушы құрылмайды', actual: `${errs} өрісте хабар, бет: ${new URL(p.url()).pathname}`, ok: errs >= 3 && p.url().includes('/Account/Register') });
  });

  await run('T16', 'Қайталанған email', async () => {
    const p = await newPage();
    await register(p, studentEmail);
    const summary = (await p.locator('.validation-summary-errors').innerText().catch(() => '')).trim();
    const kazakh = /[әіңғүұқөһ]/i.test(summary) || /тіркелген|бос емес/i.test(summary);
    await p.snap('T16-duplicate-email');
    rec({ id: 'T16', name: 'Бұрын тіркелген email-мен тіркелу', pre: 'T01 email-і бар', steps: 'Сол email-мен қайта тіркелу', expected: 'Тіркелмейді, қазақша түсінікті хабар', actual: `хабар: «${summary.replace(/\s+/g, ' ')}»`, ok: !!summary && kazakh && p.url().includes('/Account/Register') });
  });

  await run('T12', 'Lockout', async () => {
    const email = `lock${stamp}@test.kz`;
    await register(await newPage(), email);
    const p = await newPage();
    let at = 0;
    for (let i = 1; i <= 6 && !at; i++) { await login(p, email, `Bad${i}xyz9`); if ((await p.content()).includes('құлыпталды')) at = i; }
    await p.snap('T12-lockout');
    await login(p, email, 'Test1234');
    const still = (await p.content()).includes('құлыпталды');
    rec({ id: 'T12', name: 'Lockout: 5 рет қате құпиясөз', pre: 'Жаңа пайдаланушы', steps: 'Қатарынан қате құпиясөз → содан соң дұрыс құпиясөз', expected: '5-әрекетте құлыпталады, дұрыс құпиясөз де өтпейді', actual: at ? `${at}-әрекетте құлыпталды; дұрыс құпиясөзбен: ${still ? 'әлі құлыпта' : 'кірді'}` : 'құлыпталмады', ok: at === 5 && still });
  });

  let createdId, photoSrc;
  await run('T04', 'Қосу/өзгерту', async () => {
    const last = `Сынақов${String(stamp).slice(-4)}`;
    await admin.go('/Students/Create');
    await admin.fill('#FirstName', 'Тестжан'); await admin.fill('#LastName', last);
    await admin.fill('#Specialty', 'Деректер ғылымы'); await admin.fill('#GroupName', 'ДҒ-25');
    await admin.submit('#saveBtn');
    createdId = admin.url().split('/').pop();
    await admin.go(`/Students/Edit/${createdId}`);
    await admin.fill('#Specialty', 'Компьютерлік желілер');
    await admin.submit('#saveBtn');
    const text = await admin.locator('.sr-panel').first().innerText();
    await admin.snap('T04-create-edit');
    rec({ id: 'T04', name: 'Студент қосу және өзгерту', pre: 'Admin', steps: 'Create → сақтау → Edit: мамандықты «Компьютерлік желілер» деп өзгерту', expected: 'Өзгеріс дерекқорда сақталады', actual: `Id=${createdId}; Details: ${text.includes(last) && text.includes('Компьютерлік желілер') ? 'жаңа мамандық көрінеді' : text.slice(0, 60)}`, ok: text.includes(last) && text.includes('Компьютерлік желілер') });
  });

  await run('T05', 'Іздеу', async () => {
    const a = await search(admin, 'айгерім'); const b = await search(admin, 'желілер');
    await admin.snap('T05-search');
    rec({ id: 'T05', name: 'Аты және мамандығы бойынша іздеу', pre: 'Admin, 14+ студент', steps: '«айгерім», содан кейін «желілер» (кіші әріппен)', expected: 'Сәйкес жазбалар', actual: `аты: ${a}, мамандығы: ${b} (бетте)`, ok: a >= 1 && b >= 1 });
  });

  await run('T06', 'Пагинация', async () => {
    await search(admin, 'ов');
    await admin.submit('#nextPage');
    const u = decodeURIComponent(admin.url());
    const kept = u.includes('searchString=ов') && u.includes('pageNumber=2') && (await admin.inputValue('input[name=searchString]')) === 'ов';
    await admin.snap('T06-paging');
    rec({ id: 'T06', name: 'Іздеу шартымен бет ауыстыру', pre: '«ов» бойынша 5-тен көп нәтиже', steps: '«ов» → «Келесі»', expected: 'Сүзгі сақталады', actual: u.replace(base, ''), ok: kept });
  });

  await run('T15', 'Бос нәтиже', async () => {
    const n = await search(admin, 'жжжжж');
    const msg = await admin.locator('#emptyMessage').isVisible().catch(() => false);
    await admin.snap('T15-empty-search');
    rec({ id: 'T15', name: 'Бос іздеу нәтижесі', pre: 'Admin', steps: '«жжжжж» деп іздеу', expected: '«ешкім табылмады» хабары', actual: `${n} жол, хабар: ${msg}`, ok: n === 0 && msg });
  });

  await run('T07', 'PNG', async () => {
    await admin.go(`/Students/Edit/${createdId}`);
    await admin.setInputFiles('#Photo', F.png);
    await admin.submit('#saveBtn');
    photoSrc = await admin.locator('img.sr-photo').getAttribute('src').catch(() => null);
    await admin.snap('T07-upload-png');
    rec({ id: 'T07', name: 'PNG фото жүктеу', pre: 'T04 студенті', steps: 'Edit → 320×320 PNG → Сақтау', expected: 'Фото профильде көрінеді', actual: photoSrc ?? 'фото жоқ', ok: !!photoSrc && /^\/uploads\/photos\/[0-9a-f-]{36}\.png$/.test(photoSrc) });
  });

  async function badFile(id, name, file, expectText, shot, steps) {
    await run(id, name, async () => {
      const last = `Қате${id}${String(stamp).slice(-3)}`;
      await admin.go('/Students/Create');
      await admin.fill('#FirstName', 'Тест'); await admin.fill('#LastName', last); await admin.fill('#Specialty', 'Математика');
      await admin.setInputFiles('#Photo', file);
      await admin.submit('#saveBtn');
      const err = (await admin.locator('#photoError').innerText().catch(() => '')).trim();
      await admin.snap(shot);
      const saved = await search(admin, last);
      rec({ id, name, pre: 'Admin', steps, expected: `«${expectText}…» хабары, студент сақталмайды`, actual: `«${err || '—'}»; сақталды: ${saved}`, ok: err.includes(expectText) && saved === 0 });
    });
  }
  await badFile('T08', 'Рұқсат етілмеген файл (.exe)', F.exe, 'Қате кеңейтім', 'T08-bad-file', 'Create + tool.exe');
  await badFile('T13', '2 МБ-тан үлкен файл (3 МБ)', F.big, '2 МБ', 'T13-too-large', 'Create + 3 МБ JPG');

  await run('T14', 'Жою', async () => {
    await admin.go(`/Students/Delete/${createdId}`);
    await admin.snap('T14-delete');
    await admin.submit('form button.btn-danger');
    const d = await admin.goto(`${base}/Students/Details/${createdId}`);
    const img = photoSrc ? (await admin.request.get(base + photoSrc)).status() : 404;
    rec({ id: 'T14', name: 'Студентті жою (Admin)', pre: 'T04/T07 студенті, фотосы бар', steps: 'Delete → Жою', expected: 'Жазба мен фото файлы жойылады', actual: `Details: HTTP ${d.status()}; фото: HTTP ${img}`, ok: d.status() === 404 && img === 404 });
  });
}

if (MODE === 'prod') {
  await run('T09', 'Production қате', async () => {
    const p = await newPage();
    const r = await p.goto(base + '/Home/ThrowTest', { waitUntil: 'networkidle' });
    const html = await p.content();
    const leaks = ['InvalidOperationException', 'StackTrace', 'at StudentRegistry', '.cs:line', 'ThrowTestController'].filter(x => html.includes(x));
    const hasId = /RequestId|Сұраныс коды|[0-9a-f]{2}-[0-9a-f]{32}-[0-9a-f]{16}-[0-9a-f]{2}|0HN/i.test(await p.locator('body').innerText());
    await p.snap('T09-production-error');
    rec({ id: 'T09', name: 'Production режимінде қате туғызу', pre: 'Release, ASPNETCORE_ENVIRONMENT=Production, уақытша /Home/ThrowTest', steps: '/Home/ThrowTest ашу; бетті және журналды тексеру', expected: 'Stack Trace жоқ, қысқа хабар + RequestId, толық қате журналда', actual: `HTTP ${r.status()}; бетте техникалық мәлімет: ${leaks.join(', ') || 'жоқ'}; RequestId: ${hasId ? 'бар' : 'жоқ'}`, ok: r.status() === 500 && leaks.length === 0 && hasId });
  });
}

if (MODE === 'smoke') {
  await run('T10', 'Release', async () => {
    const p = await newPage();
    const home = await p.go('/');
    await p.snap('home');
    const throwTest = (await p.goto(base + '/Home/ThrowTest')).status();
    await login(p, ADMIN.email, ADMIN.password);
    await p.go('/Students');
    const total = await p.locator('#totalCount').innerText().catch(() => '?');
    await p.snap('students');
    rec({ id: 'T10', name: 'Release жинағын таза ортада іске қосу', pre: 'dotnet publish -c Release, бөлек бума, жаңа дерекқор (миграция қолмен), Production, құпиялар env арқылы', steps: 'Басты бет → Admin кіру → /Students', expected: 'Негізгі бет пен дерекқор ашылады', actual: `басты бет HTTP ${home.status()}; студенттер: ${total}; /Home/ThrowTest: HTTP ${throwTest}`, ok: home.status() === 200 && total === '14' && throwTest === 404 });
  });
  await run('S-T01', 'Smoke тіркелу', async () => {
    const p = await newPage();
    await register(p, `smoke${stamp}@test.kz`);
    rec({ id: 'S-T01', name: 'Smoke: тіркелу (Release)', pre: 'Таза Release', steps: 'Жаңа пайдаланушы', expected: 'Тіркеледі', actual: new URL(p.url()).pathname, ok: p.url().includes('/Students') });
    const href = await p.locator('.sr-list a.fw-semibold').first().getAttribute('href');
    const r = await p.goto(`${base}/Students/Delete/${href.split('/').pop()}`, { waitUntil: 'networkidle' });
    await p.snap('student-denied');
    rec({ id: 'S-T03', name: 'Smoke: Student → Delete (Release)', pre: 'Таза Release, Student', steps: '/Students/Delete/{id}', expected: 'AccessDenied, 403', actual: `${new URL(p.url()).pathname}, HTTP ${r.status()}`, ok: p.url().includes('AccessDenied') && r.status() === 403 });
  });
  await run('S-T05', 'Smoke іздеу/фото', async () => {
    const p = await newPage();
    await login(p, ADMIN.email, ADMIN.password);
    const n = await search(p, 'деректер');
    await p.snap('search');
    rec({ id: 'S-T05', name: 'Smoke: іздеу (Release)', pre: 'Таза Release, Admin', steps: '«деректер»', expected: 'Нәтиже бар', actual: `${n} жол`, ok: n > 0 });
    await search(p, 'сапарова');
    await p.submit('.sr-list a:has-text("Өзгерту")');
    await p.setInputFiles('#Photo', F.png);
    await p.submit('#saveBtn');
    const src = await p.locator('img.sr-photo').getAttribute('src').catch(() => null);
    const st = src ? (await p.request.get(base + src)).status() : 0;
    await p.snap('upload');
    rec({ id: 'S-T07', name: 'Smoke: PNG жүктеу (Release)', pre: 'Таза Release, Admin', steps: 'Сапароваға фото жүктеу', expected: 'Фото сақталып, ашылады', actual: `${src ?? 'жоқ'} (HTTP ${st})`, ok: !!src && st === 200 });
  });
}

await browser.close();
fs.writeFileSync(resultFile, JSON.stringify(results, null, 2));
console.log(`[${MODE}] ${results.filter(r => r.ok).length}/${results.length} өтті`);
