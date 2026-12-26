// يستخرج الرموز المستخدمة فقط من حزمة @iconify-json/noto. الاستخدام: node tools/make-icons.js path/to/icons.json
const fs = require('fs'), path = require('path');
const www = path.join(__dirname, '../app/src/main/assets/www');
const src = JSON.parse(fs.readFileSync(process.argv[2]));
const text = ['content.js', 'app.js'].map(f => fs.readFileSync(path.join(www, f), 'utf8')).join('\n');
const used = new Set([...text.matchAll(/'([a-z0-9]+(?:-[a-z0-9]+)*)'/g)].map(m => m[1]));
const out = {};
for (const n of used) { let k = n; while (src.aliases && src.aliases[k]) k = src.aliases[k].parent; if (src.icons[k]) out[n] = src.icons[k].body; }
const w = src.width || src.height || 128;
fs.writeFileSync(path.join(www, 'icons.js'), `// Noto Emoji (Google, Apache-2.0)\nconst ICON_SIZE = ${w};\nconst ICONS = ${JSON.stringify(out, null, 0).replace(/","/g, '",\n"')};\n`);
console.log(Object.keys(out).length, 'icons', w);
