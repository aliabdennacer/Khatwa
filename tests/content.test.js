// يتحقق من سلامة المحتوى: نص السور، الرموز، البطاقات. التشغيل: node tests/content.test.js
const fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert');
const www = path.join(__dirname, '../app/src/main/assets/www');
const C = require(path.join(www, 'content.js'));
const quranSrc = fs.readFileSync(path.join(www, 'quran.js'), 'utf8');
const QURAN = new Function(quranSrc + ';return QURAN')();
const ICONS = new Function(fs.readFileSync(path.join(www, 'icons.js'), 'utf8') + ';return ICONS')();

// أي تغيير في نص القرآن، ولو حركة واحدة، يوقف البناء
const hash = crypto.createHash('sha256').update(JSON.stringify(QURAN)).digest('hex');
assert.strictEqual(hash, fs.readFileSync(path.join(__dirname, 'quran.sha256'), 'utf8').trim(), 'Quran text changed');
assert.deepStrictEqual(QURAN.map(s => [s.id, s.v.length]), [[1, 7], [112, 4], [113, 5], [114, 6], [108, 3], [103, 3], [110, 3], [106, 4], [105, 5]]);

const need = [];
for (const c of [...C.MIND_CARDS, ...C.FAITH_CARDS, ...C.DUAS, ...C.STORIES, ...C.MISSIONS, ...C.WUDU, ...C.PILLARS, ...C.GAMES]) need.push(c.i);
for (const w of [...C.WORDS, ...C.COUNTABLE, ...C.FEELINGS]) need.push(w[0]);
for (const b of [...Object.values(C.BANDS), ...Object.values(C.SKILLS)]) need.push(b.icon);
const app = fs.readFileSync(path.join(www, 'app.js'), 'utf8');
for (const m of app.matchAll(/ic\('([a-z0-9-]+)'/g)) need.push(m[1]);
for (const n of ['footprints', 'seedling', 'sparkles', 'cloud', 'balloon', 'glowing-star', 'crescent-moon']) need.push(n);
assert.deepStrictEqual([...new Set(need)].filter(n => !ICONS[n]), [], 'missing icons');

for (const s of Object.keys(C.SKILLS)) assert.strictEqual(C.MIND_CARDS.filter(c => c.s === s).length, 5, s);
for (const b of [0, 1, 2]) for (const s of Object.keys(C.SKILLS)) assert(C.MIND_CARDS.some(c => c.s === s && c.a.includes(b)), `${s} ${b}`);
for (const l of [C.MIND_CARDS, C.FAITH_CARDS, C.DUAS, C.STORIES, C.MISSIONS, C.GAMES]) assert.strictEqual(new Set(l.map(x => x.id)).size, l.length);
assert(!/INTERNET/.test(fs.readFileSync(path.join(__dirname, '../app/src/main/AndroidManifest.xml'), 'utf8').replace(/<!--[\s\S]*?-->/g, '')), 'app must stay offline');
console.log('content ok');
