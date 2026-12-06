// tests/out/results-*.json → docs/Test-josparы.md
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const load = (m) => { const f = path.join(root, 'tests', 'out', `results-${m}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []; };
const ord = (id) => (id.startsWith('S-') ? 100 : 0) + (parseInt(id.replace(/\D/g, '')) || 99) + (id.endsWith('б') ? 0.5 : 0);
const all = [...load('dev'), ...load('prod'), ...load('smoke')].sort((a, b) => ord(a.id) - ord(b.id));
const e = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\n/g, ' ');
const ok = all.filter(r => r.ok).length;
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs', 'Test-josparы.md'), [
  '# 7-апта: тест жоспары және нәтижелері', '',
  `Іске қосылған уақыты: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC (GitHub Actions, ubuntu-latest)  `,
  `Барлығы: **${all.length}**, өтті: **${ok}**, өтпеді: **${all.length - ok}**`, '',
  'T01–T08, T11–T16 — Development; T09, T17 — Release + Production (уақытша /Home/ThrowTest, бос дерекқор); T10, S-* — таза Release, Production.', '',
  '| ID | Сценарий | Бастапқы шарт | Қадамдар | Күтілетін | Нақты | Мәртебе |', '|---|---|---|---|---|---|---|',
  ...all.map(r => `| ${r.id} | ${e(r.name)} | ${e(r.pre)} | ${e(r.steps)} | ${e(r.expected)} | ${e(r.actual)} | ${r.ok ? 'Өтті' : 'Өтпеді'} |`), ''].join('\n'));
console.log(`Test-josparы.md: ${ok}/${all.length}`);
