'use strict';
// ---------- أدوات ----------
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const pick = (a, n) => shuffle(a).slice(0, n);
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const uri = {};
function ic(name, cls = '') {
  uri[name] ||= 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ICON_SIZE} ${ICON_SIZE}">${ICONS[name] || ''}</svg>`);
  return `<img class="ic ${cls}" src="${uri[name]}" alt="">`;
}
const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  back: line('<path d="M9 5l7 7-7 7"/>'), close: line('<path d="M6 6l12 12M18 6L6 18"/>'),
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>`,
  parent: line('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6.5 6.5-6.5s6.5 2.5 6.5 6.5"/><circle cx="18" cy="11.5" r="2.3"/><path d="M18 16.5c2.2 0 3.7 1.5 3.7 3.5"/>'),
  sprout: `<svg viewBox="0 0 48 48"><path d="M24 44V24" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M24 25C24 13 15 7 4 8c1 11 9 17 20 17z" fill="#FFC24B"/><path d="M24 29c0-10 8-15 19-14-1 9-9 14-19 14z" fill="#A9E07A"/></svg>`,
};

// ---------- الهاتف (مع بديل للمتصفح) ----------
const N = window.Native || {
  load: () => { try { return localStorage.getItem('khatwa') || ''; } catch { return ''; } },
  save: s => { try { localStorage.setItem('khatwa', s); } catch { } },
  hasVoice: () => false, speak() { }, openVoiceSettings() { }, hasRecording: () => false, deleteRecording() { },
  record() { onNative('recordError'); }, stopRecording() { }, play() { }, stop() { },
};

// ---------- الحالة ----------
const FRESH = { name: '', band: null, drops: { faith: 0, mind: 0 }, day: '', steps: [], doneSteps: [], used: 0, extra: 0, limit: null, levels: {}, log: [], sound: true, loop: false };
let S = JSON.parse(JSON.stringify(FRESH));
try { const raw = N.load(); if (raw) S = Object.assign(JSON.parse(JSON.stringify(FRESH)), JSON.parse(raw)); } catch { }
const save = () => N.save(JSON.stringify(S));
const B = () => BANDS[S.band];
const limit = () => S.limit ?? B().limit;

function newDay() {
  if (S.day === dayKey()) return;
  S.day = dayKey(); S.doneSteps = []; S.used = 0; S.extra = 0; S.steps = makeSteps(); save();
}
// خطوات اليوم: واحدة للإيمان واثنتان لمهارتين مختلفتين
function makeSteps() {
  const b = S.band, recent = S.log.slice(-12).map(l => l.id);
  const fresh = a => { const f = a.filter(x => !recent.includes(x.id)); return pick(f.length ? f : a, 1)[0]; };
  const steps = [];
  if (b < 2) steps.push({ k: 'faithcard', id: fresh(FAITH_CARDS).id });
  else if (b === 2) steps.push(Math.random() < .5 ? { k: 'faithcard', id: fresh(FAITH_CARDS).id } : { k: 'surah', id: String(fresh(surahs().map(s => ({ id: s.id }))).id) });
  else { const p = [['surah', String(pick(surahs(), 1)[0].id)], ['story', fresh(STORIES).id], ['mission', fresh(MISSIONS).id]]; const [k, id] = pick(p, 1)[0]; steps.push({ k, id }); }
  const cards = MIND_CARDS.filter(c => c.a.includes(b)), games = GAMES.filter(g => g.a <= b);
  const first = b < 3 ? { k: 'card', o: fresh(cards) } : { k: 'game', o: fresh(games) };
  const pool = (b < 2 ? cards : games).filter(x => x.s !== first.o.s);
  const second = { k: b < 2 ? 'card' : 'game', o: fresh(pool) };
  for (const x of [first, second]) steps.push({ k: x.k, id: x.o.id });
  return steps;
}
const surahs = () => QURAN.slice(0, S.band < 3 ? 4 : S.band < 5 ? 7 : 9);
const surahIcon = 'open-book';
function stepInfo(st) {
  const f = { faithcard: FAITH_CARDS, card: MIND_CARDS, game: GAMES, story: STORIES, mission: MISSIONS }[st.k];
  if (st.k === 'surah') { const q = QURAN.find(s => String(s.id) === st.id); return { t: 'سورة ' + q.name, i: surahIcon }; }
  const o = f.find(x => x.id === st.id); return { t: st.k === 'mission' ? 'مُهِمَّتِي' : o.t, i: o.i, dark: o.dark };
}
function openStep(st) {
  ({ faithcard: () => cardScreen(FAITH_CARDS.find(c => c.id === st.id), 'faith'), card: () => cardScreen(MIND_CARDS.find(c => c.id === st.id), 'mind'),
    game: () => startGame(st.id), story: () => storyScreen(st.id), mission: () => missionScreen(st.id), surah: () => surahScreen(+st.id) })[st.k]();
}

// ---------- صوت ----------
let AC;
function tone(notes) {
  if (!S.sound) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume();
    notes.forEach(([f, t, d = .18]) => {
      const o = AC.createOscillator(), g = AC.createGain(), at = AC.currentTime + t;
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(AC.destination);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.16, at + .02); g.gain.exponentialRampToValueAtTime(.001, at + d);
      o.start(at); o.stop(at + d);
    });
  } catch { }
}
const good = () => tone([[523, 0], [784, .11, .3]]), soft = () => tone([[294, 0, .2]]), fanfare = () => tone([[523, 0], [659, .12], [784, .24], [1047, .36, .5]]);
const say = t => { if (S.sound) N.speak(t); };
const spk = t => `<button class="round" data-act="say" data-x="${esc(t)}" aria-label="استمع">${ic('speaker-high-volume')}</button>`;

// ---------- التنقل ----------
let timers = [], goBack = null, acts = {}, tab = 'home', voiceUi = null, inParent = false;
const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
function show(html, { back = null, on = {}, parent = false } = {}) {
  timers.forEach(clearTimeout); timers = []; N.stop(); closeSheet(); voiceUi = on.voiceUi || null;
  app.innerHTML = html; goBack = back; acts = on; inParent = parent;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, x = b.dataset.x;
  if (a === 'say') return N.speak(x);
  if (a === 'back') return goBack && goBack();
  if (a === 'tab') return go(x);
  (sheetActs[a] || acts[a] || (() => { }))(x, b);
});
let sheetActs = {};
function sheet(html, on = {}) { sheetActs = on; $('#sheet').innerHTML = `<div class="sh" role="dialog" aria-modal="true">${html}</div>`; }
function closeSheet() { $('#sheet').innerHTML = ''; sheetActs = {}; }
window.onNativeBack = () => {
  if ($('#sheet').innerHTML) { if (!resting) closeSheet(); return true; }
  if (goBack) { goBack(); return true; } return false;
};
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2600); }
const bar = (t, extra = '') => `<header class="bar"><button class="round" data-act="back" aria-label="رجوع">${I.back}</button><h1>${t}</h1>${extra}</header>`;
const nav = () => `<nav class="nav">${[['home', 'footprints', 'الطَّرِيق'], ['faith', 'crescent-moon', 'إِيمَانِي'], ['mind', 'puzzle-piece', 'عَقْلِي'], ['garden', 'seedling', 'بُسْتَانِي']].map(([id, i, t]) => `<button data-act="tab" data-x="${id}" ${id === tab ? 'aria-current="page"' : ''}>${ic(i)}${t}</button>`).join('')}</nav>`;
function go(t) {
  newDay(); tab = t;
  if (overLimit()) return rest();
  ({ home, faith, mind, garden })[t]();
}

// ---------- الوقت أمام الشاشة ----------
let resting = false;
const overLimit = () => S.band >= 2 && limit() > 0 && S.used >= (limit() + S.extra) * 60;
setInterval(() => { if (S.band >= 2 && !inParent && !document.hidden && !resting && !$('#sheet').innerHTML) { S.used += 5; if (S.used % 30 === 0) save(); } }, 5000);
function rest() {
  resting = true; save();
  show(`<section class="screen done"><div class="stage"><div class="hero">${ic('soccer-ball')}</div><div><h1>حَانَ وَقْتُ اللَّعِبِ بَعِيدًا عَنِ الشَّاشَةِ</h1><p class="muted">بُسْتَانُكَ يَنْتَظِرُكَ غَدًا</p></div>
  <button class="btn plain" data-act="more">${ic('locked')} للوالدين: ١٠ دقائق أخرى</button></div></section>`, { on: { more: () => gate(() => { S.extra += 10; resting = false; save(); go('home'); }) } });
  say('حَانَ وَقْتُ اللَّعِبِ بَعِيدًا عَنِ الشَّاشَةِ');
}

// ---------- بوابة الوالدين ----------
function gate(ok) {
  const a = 6 + (Math.random() * 4 | 0), b = 3 + (Math.random() * 7 | 0); let v = '';
  const draw = () => { $('.ans').textContent = ar(v) || '؟'; };
  sheet(`<h2>للوالدين</h2><p style="font-size:26px;font-weight:800">${ar(a)} × ${ar(b)} =</p><div class="ans">؟</div>
   <div class="pad3">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="d" data-x="${n}">${ar(n)}</button>`).join('')}<button data-act="del" aria-label="مسح">⌫</button><button data-act="d" data-x="0">${ar(0)}</button><button data-act="ok" aria-label="تأكيد" style="background:var(--leaf);display:grid;place-items:center"><span style="width:28px">${I.check}</span></button></div>
   <button class="btn plain" data-act="x">إلغاء</button>`, {
    d: x => { if (v.length < 3) v += x; draw(); }, del: () => { v = v.slice(0, -1); draw(); }, x: closeSheet,
    ok: () => { if (+v === a * b) { closeSheet(); ok(); } else { closeSheet(); toast('الإجابة غير صحيحة'); } },
  });
}

// ---------- الأشجار ----------
// المرحلة ٠ بذرة ← ٤ شجرة مثمرة. نخلة للإيمان، وشجرة زهر للعقل.
function tree(w, st, x, y, k = 1) {
  const g = s => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="2" rx="${18 + st * 6}" ry="${5 + st}" fill="#143B33" opacity=".14"/>${s}</g>`;
  const leaf = w === 'faith' ? '#2E9C6A' : '#5DB04F', bloom = w === 'faith' ? '#C7762B' : '#F2785C';
  if (st === 0) return g(`<path d="M-20 2Q0-16 20 2z" fill="#A9743F"/><ellipse cx="0" cy="-7" rx="5" ry="7" fill="${bloom}"/>`);
  if (st === 1) return g(`<path d="M-18 2Q0-12 18 2z" fill="#A9743F"/><path d="M0-6V-28" stroke="${leaf}" stroke-width="5" stroke-linecap="round"/><path d="M0-26C0-40-11-46-24-44-22-32-13-26 0-26z" fill="${leaf}"/><path d="M0-22C0-34 10-40 22-38 21-28 12-22 0-22z" fill="#A9E07A"/>`);
  if (w === 'faith') {
    const h = [0, 0, 44, 86, 98][st], r = [0, 0, 26, 44, 52][st]; let f = '';
    for (const a of [-168, -140, -112, -68, -40, -12]) { const c = a * Math.PI / 180, ex = Math.cos(c) * r * 1.15, ey = -h + Math.sin(c) * r * .75 + r * .55, mx = Math.cos(c) * r * .7, my = -h + Math.sin(c) * r * 1.05; f += `<path d="M0 ${-h}Q${mx} ${my} ${ex} ${ey}Q${mx * .75} ${my + r * .42} 0 ${-h + 5}z" fill="${Math.abs(a) > 90 ? leaf : '#3FB57E'}"/>`; }
    let s = `<path d="M-7 2Q-3 ${-h / 2} -4 ${-h}H4Q5 ${-h / 2} 9 2z" fill="#A9743F"/>`; for (let i = 14; i < h - 6; i += 14) s += `<path d="M-6 ${-i}q6 5 12 0" stroke="#86592C" stroke-width="2.5" fill="none"/>`;
    if (st === 4) for (const [dx, dy] of [[-15, 12], [-9, 20], [-17, 22], [13, 12], [8, 20], [16, 22]]) f += `<ellipse cx="${dx}" cy="${-h + dy}" rx="5" ry="7" fill="${bloom}"/>`;
    return g(s + f);
  }
  const h = [0, 0, 30, 46, 52][st], r = [0, 0, 22, 36, 44][st];
  let s = `<path d="M-6 2Q-3 ${-h / 2} -4 ${-h}H4Q4 ${-h / 2} 7 2z" fill="#8F5F34"/><circle cx="${-r * .55}" cy="${-h - r * .4}" r="${r * .72}" fill="${leaf}"/><circle cx="${r * .55}" cy="${-h - r * .4}" r="${r * .72}" fill="${leaf}"/><circle cx="0" cy="${-h - r}" r="${r * .85}" fill="#77C466"/>`;
  if (st === 4) for (const [dx, dy] of [[-28, -14], [-8, -30], [16, -48], [30, -16], [6, -8], [-18, -52]]) s += `<circle cx="${dx}" cy="${-h + dy}" r="7" fill="${bloom}"/><circle cx="${dx}" cy="${-h + dy}" r="2.6" fill="#FFE19A"/>`;
  return g(s);
}
const DROPS = 4; // خطوات لكل شجرة
const treeSvg = (w, st) => `<svg class="tree" viewBox="-110 -190 220 230" aria-hidden="true"><g class="grow">${tree(w, st, 0, 20, [2.6, 2.6, 1.8, 1.25, 1.2][st])}</g></svg>`;

// ---------- إتمام نشاط ----------
function complete(w, k, id, skill, again) {
  S.drops[w]++; S.log.push({ d: dayKey(), w, id, s: skill || null }); S.log = S.log.slice(-600);
  const i = S.steps.findIndex((s, n) => s.k === k && s.id === String(id) && !S.doneSteps.includes(n)); if (i >= 0) S.doneSteps.push(i);
  save(); fanfare();
  const d = S.drops[w], st = d % DROPS || DROPS, full = st === DROPS, led = B().parentLed;
  const msg = led ? (full ? 'اكتملت الشجرة!' : 'نما البستان خطوة') : (full ? 'اكْتَمَلَتْ شَجَرَتُكَ!' : 'أَحْسَنْتَ! نَمَتْ شَجَرَتُكَ');
  const next = S.steps.findIndex((_, n) => !S.doneSteps.includes(n)), here = tab;
  const over = overLimit();
  show(`<section class="screen done"><div class="stage">${treeSvg(w, st)}<h1>${msg}</h1><div style="width:100%;max-width:400px">
   ${next >= 0 && !over ? `<button class="btn sun" data-act="next">${ic('footprints')} ${led ? 'الخطوة التالية' : 'الخُطْوَةُ التَّالِيَةُ'}</button>` : ''}
   ${again && !over ? `<button class="btn" data-act="again">${led ? 'مرة أخرى' : 'مَرَّةً أُخْرَى'}</button>` : ''}
   <button class="btn plain" data-act="ret">${led ? 'رجوع' : 'رُجُوع'}</button></div></div></section>`,
    { back: () => go(here), on: { next: () => { tab = 'home'; openStep(S.steps[next]); }, again, ret: () => go(here) } });
  say(msg);
}

// ---------- البداية ----------
function ageButtons(sel) {
  return `<div class="ages">${Object.entries(BANDS).map(([k, b]) => `<button class="age" data-act="age" data-x="${k}" aria-pressed="${String(sel) === k}">${ic(b.icon)}${b.label}</button>`).join('')}
  <div class="age soon">${ic('locked')}٧ سنوات فأكثر<br><span class="muted">قريبًا</span></div></div>`;
}
function welcome() {
  let sel = null, name = '';
  show(`<section class="screen"><div class="scroll" style="padding-top:26px"><h1>أهلًا بكم في خُطوة</h1><p>كم عمر طفلكم؟ نختار له ما يناسبه.</p>${ageButtons(null)}
   <label class="l" for="nm">اسم الطفل (اختياري)</label><input class="field" id="nm" maxlength="20" autocomplete="off"></div>
   <div class="foot"><button class="btn" data-act="start" disabled>هيا نبدأ</button></div></section>`, {
    parent: true, on: {
      age: (x, b) => { sel = +x; document.querySelectorAll('.age').forEach(e => e.setAttribute('aria-pressed', e === b)); $('[data-act=start]').disabled = false; },
      start: () => { name = $('#nm').value.trim(); S.name = name; S.band = sel; S.day = ''; save(); go('home'); },
    },
  });
}

// ---------- الطريق ----------
function home() {
  const pos = [[72, 80], [30, 53], [66, 28]], led = B().parentLed; // [يمين٪، أعلى٪]
  const next = S.steps.findIndex((_, i) => !S.doneSteps.includes(i));
  const f = S.drops.faith, m = S.drops.mind, sf = f % DROPS, sm = m % DROPS;
  const title = next < 0 ? (led ? 'أتممتم خطوات اليوم' : 'أَتْمَمْتَ خُطُوَاتِ اليَوْمِ!') : (led ? 'خطوات اليوم معًا' : 'هَيَّا نَمْشِي!');
  show(`<section class="screen"><div class="hello"><div><h1>${S.name ? `${led ? 'أهلًا' : 'أَهْلًا'} ${esc(S.name)}` : (led ? 'أهلًا' : 'أَهْلًا')}</h1><p class="muted" style="color:var(--ink)">${title}</p></div>
   <button class="round" data-act="parent" aria-label="ركن الوالدين">${I.parent}</button></div>
   <div class="path"><svg viewBox="0 0 390 520" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 150Q90 70 200 118T390 92V520H0z" fill="#A9DB98"/><path d="M0 235Q130 160 250 214T390 190V520H0z" fill="#8CCB7A"/><path d="M0 385Q150 322 390 372V520H0z" fill="#7CC06B"/>
    <path d="M96 520C60 440 130 408 210 360S360 270 280 226 90 190 150 128" fill="none" stroke="#F3DFAE" stroke-width="50" stroke-linecap="round"/></svg>
    <svg viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="120" cy="56" r="28" fill="#FFD776"/>${tree('faith', sf || (f ? 4 : 0), 318, 176, .8)}${tree('mind', sm || (m ? 4 : 0), 92, 398, .8)}</svg>
    ${S.steps.map((s, i) => { const o = stepInfo(s), d = S.doneSteps.includes(i); return `<button class="stone ${d ? 'done' : i === next ? 'next' : ''}" style="right:${100 - pos[i][0]}%;top:${pos[i][1]}%" data-act="step" data-x="${i}"><span class="pad">${ic(o.i, o.dark ? 'dark' : '')}</span>${d ? `<span class="chk">${I.check}</span>` : ''}<span class="tag">${o.t}</span></button>`; }).join('')}
   </div>${nav()}</section>`, { on: { step: i => openStep(S.steps[i]), parent: () => gate(parentArea) } });
}

// ---------- إيماني ----------
const row = (act, x, i, t, sub = '') => `<button class="row" data-act="${act}" data-x="${x}"><span class="pic">${ic(i)}</span><span class="g"><b>${t}</b>${sub ? `<span class="muted">${sub}</span>` : ''}</span></button>`;
function faith() {
  const b = S.band, led = b < 2;
  const sec = (t, h) => `<h2>${t}</h2>${h}`;
  show(`<section class="screen world"><header class="bar"><h1>${led ? 'بستان الإيمان' : 'بُسْتَانُ الإِيمَانِ'}</h1></header><div class="scroll">
   ${b <= 2 ? sec('نجرّبها معًا', FAITH_CARDS.map(c => row('card', c.id, c.i, c.t, `${c.m}`)).join('')) : ''}
   ${sec(led ? 'نستمع إلى القرآن' : 'أَسْتَمِعُ إِلَى القُرْآنِ', surahs().map(s => row('surah', s.id, surahIcon, 'سورة ' + s.name, N.hasRecording('q' + s.id) ? 'بصوت العائلة' : 'لم تُسجَّل بعد')).join(''))}
   ${sec(led ? 'أذكار اليوم' : 'أَذْكَارُ يَوْمِي', `<div class="tiles">${DUAS.filter(d => d.a <= b).map(d => `<button class="tile" data-act="dua" data-x="${d.id}">${ic(d.i)}${d.t}</button>`).join('')}</div>`)}
   ${b >= 3 ? sec('حَيَوَانَاتٌ مِنَ القُرْآنِ', `<div class="tiles">${STORIES.map(s => `<button class="tile" data-act="story" data-x="${s.id}">${ic(s.i)}${s.t}</button>`).join('')}</div>`) + sec('مُهِمَّاتِي الجَمِيلَةُ', MISSIONS.map(m => row('mission', m.id, m.i, m.t)).join('')) : ''}
   ${b >= 5 ? sec('أَتَعَلَّمُ', `<div class="tiles"><button class="tile" data-act="wudu">${ic('droplet')}الوُضُوءُ</button><button class="tile" data-act="pillars">${ic('kaaba')}أَرْكَانُ الإِسْلَامِ</button></div>`) : ''}
   </div>${nav()}</section>`, { on: { card: x => cardScreen(FAITH_CARDS.find(c => c.id === x), 'faith'), surah: x => surahScreen(+x), dua: duaScreen, story: storyScreen, mission: missionScreen, wudu: wuduLearn, pillars: pillarsScreen } });
}
const toTab = () => go(tab);

// تسجيل العائلة: لا يُقرأ القرآن أبدًا بصوت آلي
function voiceBox(id, label, listenLabel) {
  const has = N.hasRecording(id);
  return `<div class="voice" id="vb" data-id="${id}">${voiceInner(id, label, listenLabel, has, '')}</div>`;
}
function voiceInner(id, label, listen, has, mode) {
  if (mode === 'rec') return `<button class="btn rec" data-act="recstop"><span class="dot"></span> أنهِ التسجيل</button>`;
  if (!has) return `<p style="margin-bottom:14px">${label}</p><button class="btn rec" data-act="rec">${ic('studio-microphone')} سجّل الآن</button>`;
  return `${mode === 'play' ? `<button class="btn plain" data-act="vstop">إيقاف</button>` : `<button class="btn faith" data-act="vplay">${ic('speaker-high-volume')} ${listen}</button>`}
   <button class="switch" role="switch" aria-checked="${S.loop}" data-act="loop" style="margin-top:12px"><span>كرّر التلاوة</span><i></i></button>
   <button class="muted" style="min-height:48px;text-decoration:underline" data-act="redo">تسجيل من جديد</button>`;
}
function bindVoice(id, label, listen) {
  const draw = mode => { const v = $('#vb'); if (v) v.innerHTML = voiceInner(id, label, listen, N.hasRecording(id), mode); };
  const onVoice = (ev, data) => {
    if (ev === 'recording') draw('rec');
    else if (ev === 'recorded') { draw(''); toast('حُفظ التسجيل على هذا الهاتف'); }
    else if (ev === 'recordError') { draw(''); toast('لم يُحفظ التسجيل. حاول مرة أخرى'); }
    else if (ev === 'micPermission') { if (data === '1') N.record(id); else toast('اسمح للتطبيق باستخدام الميكروفون من إعدادات الهاتف'); }
    else if (ev === 'playing') draw('play');
    else if (ev === 'played') draw('');
  };
  return { voiceUi: onVoice, rec: () => N.record(id), recstop: () => N.stopRecording(), vplay: () => N.play(id, S.loop), vstop: () => { N.stop(); draw(''); },
    loop: (_, b) => { S.loop = !S.loop; save(); b.setAttribute('aria-checked', S.loop); }, redo: () => gate(() => N.record(id)) };
}
function surahScreen(n) {
  const s = QURAN.find(q => q.id === n), led = S.band < 3, id = 'q' + n;
  const label = 'سجّل هذه السورة بصوتك أو بصوت الجدة، ليسمعها طفلك كل يوم.';
  show(`<section class="screen world">${bar('سورة ' + s.name)}<div class="scroll"><div class="mushaf">${n === 1 ? '' : `<span class="bsm">${QURAN[0].v[0]}</span>`}${s.v.map((v, i) => `${v}<span class="num">${ar(i + 1)}</span>`).join(' ')}</div>
   ${voiceBox(id, label, led ? 'استمع' : 'أَسْتَمِعُ')}</div><div class="foot"><button class="btn sun" data-act="ok">${led ? 'استمعنا إليها' : 'اسْتَمَعْتُ إِلَيْهَا'}</button></div></section>`,
    { back: toTab, on: { ...bindVoice(id, label, led ? 'استمع' : 'أَسْتَمِعُ'), ok: () => complete('faith', 'surah', n) } });
}
function duaScreen(x) {
  const d = DUAS.find(q => q.id === x), id = 'd_' + x, label = 'سجّل الذكر بصوتك ليسمعه طفلك منك.';
  show(`<section class="screen world">${bar(d.t, spk(d.x))}<div class="scroll"><div class="card" style="text-align:center"><div class="hero">${ic(d.i)}</div><p style="font-size:30px;line-height:1.8;font-weight:800">${d.x}</p><p class="muted">${d.src}</p></div>
   ${voiceBox(id, label, 'صوت العائلة')}</div><div class="foot"><button class="btn sun" data-act="ok">${S.band < 2 ? 'قلناه معًا' : 'قُلْتُهُ'}</button></div></section>`, { back: toTab, on: { ...bindVoice(id, label, 'صوت العائلة'), ok: () => complete('faith', 'dua', x) } });
  if (!N.hasRecording(id)) say(d.x); else N.play(id, false);
}
function pages(title, list, done, w = '') { // صفحات: {i, x, h}
  let n = 0;
  const draw = () => {
    const p = list[n];
    show(`<section class="screen world ${w}">${bar(title, spk(p.x))}<div class="stage"><div class="hero">${ic(p.i)}</div><div class="card" style="width:100%">${p.h ? `<h2 style="margin:0 0 8px">${p.h}</h2>` : ''}<p style="font-size:25px;line-height:1.75;font-weight:700">${p.x}</p>${p.s ? `<p class="muted">${p.s}</p>` : ''}</div></div>
     <div class="foot"><button class="btn ${n === list.length - 1 ? 'sun' : 'faith'}" data-act="n">${n === list.length - 1 ? 'تَعَلَّمْتُهَا' : 'التَّالِي'}</button></div></section>`,
      { back: () => { if (n) { n--; draw(); } else toTab(); }, on: { n: () => { if (n === list.length - 1) done(); else { n++; draw(); } } } });
    say((p.h ? p.h + '. ' : '') + p.x);
  }; draw();
}
function storyScreen(x) {
  const s = STORIES.find(q => q.id === x);
  pages(s.t, [...s.p.map(p => ({ i: s.i, x: p, s: 'من معنى ' + s.sura })), { i: 'red-heart', h: 'أَتَعَلَّمُ', x: s.l }], () => complete('faith', 'story', x));
}
const pillarsScreen = () => pages('أَرْكَانُ الإِسْلَامِ', PILLARS.map((p, i) => ({ i: p.i, h: `${ar(i + 1)}. ${p.t}`, x: p.x })), () => orderGame('أُرَتِّبُ أَرْكَانَ الإِسْلَامِ', PILLARS, 'pillars'));
const wuduLearn = () => pages('الوُضُوءُ', WUDU.map((p, i) => ({ i: p.i, h: `الخُطْوَةُ ${ar(i + 1)}`, x: p.t })), () => orderGame('أُرَتِّبُ خُطُوَاتِ الوُضُوءِ', WUDU, 'wudu'));
function missionScreen(x) {
  const m = MISSIONS.find(q => q.id === x);
  show(`<section class="screen world">${bar('مُهِمَّتِي', spk(m.t))}<div class="stage"><div class="hero">${ic(m.i)}</div><h1>${m.t}</h1><p>أَفْعَلُهَا، ثُمَّ أُخْبِرُ أُمِّي أَوْ أَبِي.</p></div>
   <div class="foot"><button class="btn sun" data-act="ok">${ic('locked')} فَعَلْتُهَا! (يؤكد أحد الوالدين)</button></div></section>`, { back: toTab, on: { ok: () => gate(() => complete('faith', 'mission', x)) } });
  say(m.t);
}

// ---------- عقلي ----------
let filt = 'all';
function mind() {
  const b = S.band, cards = MIND_CARDS.filter(c => c.a.includes(b) && (filt === 'all' || c.s === filt));
  const games = GAMES.filter(g => g.a <= b);
  show(`<section class="screen world mind"><header class="bar"><h1>${b < 2 ? 'بستان العقل' : 'بُسْتَانُ العَقْلِ'}</h1></header>
   ${b < 2 ? `<div class="chips">${[['all', 'الكل', 'sparkles'], ...Object.entries(SKILLS).map(([k, s]) => [k, s.name, s.icon])].map(([k, t, i]) => `<button class="chip" data-act="f" data-x="${k}" aria-pressed="${k === filt}">${ic(i)}${t}</button>`).join('')}</div>` : ''}
   <div class="scroll">${games.length ? `<div class="tiles">${games.map(g => `<button class="tile" data-act="game" data-x="${g.id}">${ic(g.i, g.dark ? 'dark' : '')}${g.t}</button>`).join('')}</div>` : ''}
   ${b === 2 ? '<h2>نلعبها معًا بعيدًا عن الشاشة</h2>' : ''}${b < 3 ? cards.map(c => row('card', c.id, c.i, c.t, `${SKILLS[c.s].name} · ${ar(c.d)} ${c.d < 11 && c.d > 2 ? 'دقائق' : 'دقيقة'}`)).join('') : ''}</div>${nav()}</section>`,
    { on: { f: x => { filt = x; mind(); }, card: x => cardScreen(MIND_CARDS.find(c => c.id === x), 'mind'), game: startGame } });
}
const mins = d => d === 1 ? 'دقيقة واحدة' : d === 2 ? 'دقيقتان' : `${ar(d)} دقائق`;
function cardScreen(c, w) {
  show(`<section class="screen world ${w}">${bar(c.t)}<div class="scroll"><div class="card"><div class="hero">${ic(c.i)}</div>
   <div class="meta">${c.s ? `<span>${SKILLS[c.s].name}</span>` : ''}<span>${mins(c.d)}</span><span>${c.m}</span></div>
   <ol class="how">${c.how.map((h, i) => `<li data-n="${ar(i + 1)}">${h}</li>`).join('')}</ol>${c.safe ? `<p class="safe">للسلامة: ${c.safe}</p>` : ''}</div></div>
   <div class="foot"><button class="btn sun" data-act="ok">جرّبناها</button></div></section>`, { back: toTab, on: { ok: () => complete(w, w === 'faith' ? 'faithcard' : 'card', c.id, c.s) } });
}

// ---------- محرك الألعاب ----------
const word = n => WORDS.find(w => w[0] === n);
const lvl = id => S.levels[id] || (S.levels[id] = { l: 1, up: 0, down: 0 });
// أصعب بعد ٣ نجاحات، وأسهل بعد خطأين
function score(id, clean) {
  const L = lvl(id);
  if (clean) { L.down = 0; if (++L.up >= 3) { L.up = 0; L.l = Math.min(5, L.l + 1); } } else { L.up = 0; if (++L.down >= 2) { L.down = 0; L.l = Math.max(1, L.l - 1); } }
  save();
}
const pool = () => S.band < 3 ? WORDS.filter(w => EASY.includes(w[0])) : WORDS;
const nOpts = l => S.band < 3 ? (l < 3 ? 2 : 3) : Math.min(4, 2 + (l > 1) + (l > 3));
const GEN = {
  words(l) { const o = pick(pool(), nOpts(l)), t = o[0]; const q = `أَيْنَ ${t[2]}؟`; return { q, o: shuffle(o).map(w => ({ h: ic(w[0]), ok: w === t })), p: t[1] }; },
  shadow(l) { const same = l > 2 && S.band > 2 ? pool().filter(w => w[3] === 'animal') : pool(); const o = pick(same, nOpts(l)), t = o[0]; return { q: 'لِمَنْ هَذَا الظِّلُّ؟', st: ic(t[0], 'dark'), o: shuffle(o).map(w => ({ h: ic(w[0]), ok: w === t })), p: t[1] }; },
  odd(l) { const g = pick(Object.keys(GROUPS), 2), n = l < 3 ? 3 : 3; const t = pick(WORDS.filter(w => w[3] === g[1]), 1)[0];
    const same = l === 1 ? Array(n).fill(pick(WORDS.filter(w => w[3] === g[0]), 1)[0]) : pick(WORDS.filter(w => w[3] === g[0]), n);
    return { q: 'مَنِ المُخْتَلِفُ؟', o: shuffle([...same.map(w => ({ h: ic(w[0]), ok: false })), { h: ic(t[0]), ok: true }]), p: t[1] }; },
  missing(l) { const n = Math.min(5, 2 + Math.ceil(l / 2)), all = pick(WORDS, n + 1), items = all.slice(0, n), t = pick(items, 1)[0];
    const wrong = [all[n], ...items.filter(w => w !== t)]; const o = l < 3 ? [t, ...wrong.slice(0, 1)] : [t, ...wrong.slice(0, 2)];
    return { intro: { q: 'اُنْظُرْ جَيِّدًا', st: items.map(w => ic(w[0])).join(''), ms: 1800 + n * 700 }, q: 'مَاذَا اخْتَفَى؟', st: items.map(w => w === t ? '<span class="slot">؟</span>' : ic(w[0])).join(''), cls: 'mid', o: shuffle(o).map(w => ({ h: ic(w[0]), ok: w === t })), p: t[1] }; },
  feelings(l) { const o = pick(FEELINGS, nOpts(l)), t = o[0]; const sit = l > 2;
    return { q: sit ? 'كَيْفَ يَشْعُرُ سَامِي؟' : `أَيْنَ ${t[2]}؟`, st: sit ? `<p>${t[3]}</p>` : '', say: sit ? t[3] + ' كَيْفَ يَشْعُرُ؟' : null, o: shuffle(o).map(f => ({ h: `<span>${ic(f[0])}<small>${sit ? f[1] : ''}</small></span>`, ok: f === t })), p: t[4], long: 1 }; },
  count(l) { const mx = S.band < 5 ? [3, 4, 5, 6, 7][l - 1] : [5, 6, 8, 9, 10][l - 1], n = 1 + (Math.random() * mx | 0), c = pick(COUNTABLE, 1)[0];
    const near = shuffle([n - 2, n - 1, n + 1, n + 2].filter(x => x > 0 && x <= 10)).slice(0, 2);
    return { q: `كَمْ ${c[1]}؟`, st: ic(c[0]).repeat(n), cls: n > 1 ? 'many' : '', o: shuffle([n, ...near]).map(x => ({ h: ar(x), ok: x === n })), p: NUMBERS[n] }; },
  pattern(l) { const [a, b, c] = pick(WORDS, 3), P = [[a, b], [a, a, b], [a, b, b], [a, b, c], [a, a, b, b]][l - 1]; const len = P.length === 2 ? 4 : P.length === 3 ? 5 : 6; const at = i => P[i % P.length], t = at(len);
    return { q: 'مَا التَّالِي؟', st: Array.from({ length: len }, (_, i) => ic(at(i)[0])).join('') + '<span class="slot">؟</span>', cls: len > 5 ? 'tiny' : 'mid', o: shuffle(l === 4 ? [a, b, c] : [a, b]).map(w => ({ h: ic(w[0]), ok: w === t })), p: t[1] }; },
};
const ROUNDS = 5;
const playBar = n => `<header class="bar"><button class="round" data-act="back" aria-label="خروج">${I.close}</button><div class="prog" aria-label="${ar(n)} من ${ar(ROUNDS)}">${Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></header>`;
function startGame(id) {
  if (id === 'memory') return memoryGame(); if (id === 'sort') return sortGame(); if (id === 'go') return goGame();
  const g = GAMES.find(x => x.id === id); let n = 0;
  const finish = () => complete('mind', 'game', id, g.s, () => startGame(id));
  const round = () => {
    const r = GEN[id](lvl(id).l); let clean = true, locked = false;
    const ask = () => {
      show(`<section class="screen play">${playBar(n)}<div class="stage"><div class="ask">${spk(r.say || r.q)}<span>${r.q}</span></div>${r.st ? `<div class="stim ${r.cls || ''}">${r.st}</div>` : ''}
       <div class="opts ${r.o.length === 3 ? 'three' : ''}">${r.o.map((o, i) => `<button class="opt" data-act="o" data-x="${i}" data-ok="${o.ok ? 1 : 0}">${o.h}</button>`).join('')}</div></div></section>`,
        { back: toTab, on: { o: (i, b) => {
          if (locked) return;
          if (!r.o[i].ok) { clean = false; b.classList.add('no'); b.disabled = true; soft(); return; }
          locked = true; b.classList.add('yes'); good(); later(() => say(r.p), 250); if (r.long) toast(r.p);
          score(id, clean); n++; later(() => n >= ROUNDS ? finish() : round(), r.long ? 2900 : 1500);
        } } });
      say(r.say || r.q);
    };
    if (!r.intro) return ask();
    show(`<section class="screen play">${playBar(n)}<div class="stage"><div class="ask">${r.intro.q}</div><div class="stim many" style="font-size:84px">${r.intro.st}</div><div></div></div></section>`, { back: toTab });
    say(r.intro.q); later(ask, r.intro.ms);
  };
  round();
}
function memoryGame() {
  const L = lvl('memory').l, pairs = S.band < 5 ? [2, 3, 3, 4, 6][L - 1] : [3, 4, 6, 6, 8][L - 1], cols = pairs === 2 ? 2 : pairs === 3 ? 2 : pairs === 8 ? 4 : pairs === 4 ? 2 : 3;
  const cards = shuffle(pick(WORDS, pairs).flatMap(w => [w, w])); let up = [], ok = 0, miss = 0, busy = false;
  show(`<section class="screen play"><header class="bar"><button class="round" data-act="back" aria-label="خروج">${I.close}</button><h1>البِطَاقَاتُ</h1></header><div class="stage"><div class="ask">${spk('ابْحَثْ عَنِ البِطَاقَتَيْنِ المُتَشَابِهَتَيْنِ')}<span>أَيْنَ أُخْتُهَا؟</span></div>
   <div class="mem" style="grid-template-columns:repeat(${cols},1fr);max-width:${cols === 2 ? (pairs === 4 ? 230 : 280) : 400}px">${cards.map((c, i) => `<button class="mc" data-act="c" data-x="${i}" data-w="${c[0]}" aria-label="بطاقة ${ar(i + 1)}">${ic(c[0])}${I.sprout}</button>`).join('')}</div></div></section>`,
    { back: toTab, on: { c: (i, b) => {
      if (busy || b.classList.contains('up')) return; b.classList.add('up'); up.push([cards[i], b]); if (up.length < 2) return say(cards[i][1]);
      const [x, y] = up; up = [];
      if (x[0] === y[0]) { x[1].classList.add('ok'); y[1].classList.add('ok'); good(); say(x[0][1]); if (++ok === pairs) { score('memory', miss <= pairs); later(() => complete('mind', 'game', 'memory', 'memory', memoryGame), 1300); } }
      else { miss++; busy = true; soft(); later(() => { x[1].classList.remove('up'); y[1].classList.remove('up'); busy = false; }, 1100); }
    } } });
  say('أَيْنَ أُخْتُهَا؟');
}
function sortGame() {
  const g = pick(Object.keys(GROUPS), 2), items = shuffle([...pick(WORDS.filter(w => w[3] === g[0]), 3), ...pick(WORDS.filter(w => w[3] === g[1]), 2)]); let n = 0, clean = true, busy = false;
  const head = k => ({ animal: 'cat-face', fruit: 'red-apple', ride: 'automobile' })[k];
  const draw = () => {
    const w = items[n]; busy = false; clean = true;
    show(`<section class="screen play">${playBar(n)}<div class="stage"><div class="ask">${spk('أَيْنَ نَضَعُ ' + w[2] + '؟')}<span>أَيْنَ نَضَعُهُ؟</span></div><div class="stim">${ic(w[0])}</div>
     <div class="opts">${g.map(k => `<button class="bin" style="text-align:center" data-act="b" data-x="${k}" data-ok="${k === w[3] ? 1 : 0}">${ic(head(k))}${GROUPS[k]}</button>`).join('')}</div></div></section>`,
      { back: toTab, on: { b: (k, b) => { if (busy) return; if (k !== w[3]) { clean = false; soft(); b.classList.add('no', 'opt'); later(() => b.classList.remove('no', 'opt'), 400); return; }
        busy = true; b.style.background = '#D3F0CD'; good(); score('sort', clean); n++; later(() => n >= items.length ? complete('mind', 'game', 'sort', 'logic', sortGame) : draw(), 900); } } });
    say(`أَيْنَ نَضَعُ ${w[2]}؟`);
  }; draw();
}
// ضبط النفس: نلمس النجمة، ونصبر عند غيرها
function goGame() {
  const L = lvl('go').l, ms = [2600, 2300, 2000, 1700, 1500][L - 1], seq = shuffle(['star', 'star', 'star', 'star', 'star', ...pick(['crescent-moon', 'cloud', 'sun', 'balloon'], 3), ...(L > 2 ? ['glowing-star'] : [])]);
  if (seq[0] !== 'star') { const i = seq.indexOf('star');[seq[0], seq[i]] = [seq[i], seq[0]]; }
  let n = -1, hits = 0, bad = 0, open = false;
  show(`<section class="screen play"><header class="bar"><button class="round" data-act="back" aria-label="خروج">${I.close}</button><div class="prog">${seq.map(() => '<i></i>').join('')}</div></header><div class="stage"><div class="ask">${spk('اِلْمِسِ النَّجْمَةَ فَقَطْ')}<span>اِلْمِسِ ${ic('star')} فَقَطْ</span></div>
   <button class="opt" id="go" data-act="t" style="width:240px;height:240px;font-size:150px" aria-label="المس"></button><p style="min-height:32px;font-weight:700" id="gm"></p></div></section>`, { back: toTab, on: { t: (_, b) => {
    if (!open) return; open = false; const star = seq[n] === 'star';
    if (star) { hits++; good(); b.classList.add('yes'); } else { bad++; soft(); $('#gm').textContent = 'نَصْبِرُ… لَيْسَتْ نَجْمَةً'; }
  } } });
  const next = () => {
    if (open && seq[n] !== 'star') { good(); $('#gm').textContent = 'رَائِع! صَبَرْتَ'; } else if (n >= 0 && !bad) $('#gm').textContent = '';
    open = false; if (n >= 0) document.querySelectorAll('.prog i')[n].className = 'on'; n++;
    const b = $('#go'); b.classList.remove('yes'); b.innerHTML = '';
    if (n >= seq.length) { score('go', bad === 0 && hits >= 4); return later(() => complete('mind', 'game', 'go', 'emotion', goGame), 600); }
    later(() => { b.innerHTML = ic(seq[n]); b.dataset.k = seq[n]; open = true; later(next, ms); }, 500);
  };
  say('اِلْمِسِ النَّجْمَةَ فَقَطْ'); later(next, 1800);
}
function orderGame(title, list, id) {
  const mix = shuffle(list.map((x, i) => ({ ...x, n: i }))); let n = 0;
  show(`<section class="screen play"><header class="bar"><button class="round" data-act="back" aria-label="خروج">${I.close}</button><h1>${title}</h1></header><div class="stage"><div class="ask">${spk('مَا الخُطْوَةُ التَّالِيَةُ؟')}<span id="oq">مَا الأَوَّلُ؟</span></div>
   <div class="ostack">${mix.map((m, i) => `<button class="orow" data-act="o" data-x="${i}" data-n="${m.n}">${ic(m.i)}${m.t}</button>`).join('')}</div></div></section>`, { back: toTab, on: { o: (i, b) => {
    const m = mix[i]; if (b.classList.contains('yes')) return;
    if (m.n !== n) { b.classList.add('no'); soft(); later(() => b.classList.remove('no'), 400); return; }
    n++; b.classList.add('yes'); b.insertAdjacentHTML('beforeend', `<em>${ar(n)}</em>`); good(); say(m.t); $('#oq').textContent = 'وَمَاذَا بَعْدَهُ؟';
    if (n === list.length) later(() => complete('faith', 'learn', id), 1600);
  } } });
  say('مَا الأَوَّلُ؟');
}

// ---------- بستاني ----------
function garden() {
  const spots = { faith: [[312, 196, .62], [218, 222, .78], [326, 300, .95]], mind: [[74, 206, .62], [140, 282, .8], [62, 346, 1]] };
  let t = ''; const all = [];
  for (const w of ['faith', 'mind']) {
    const d = S.drops[w], full = Math.floor(d / DROPS), cur = d % DROPS; const st = [...Array(full).fill(4), cur].slice(-3);
    spots[w].forEach((p, i) => { if (st[i] !== undefined) all.push([w, st[i], ...p]); });
  }
  all.sort((a, b) => a[3] - b[3]).forEach(a => { t += tree(...a); });
  const fl = Math.min(24, S.drops.faith + S.drops.mind); let f = '';
  for (let i = 0; i < fl; i++) { const x = (i * 97 + 30) % 380, y = 372 + (i * 53) % 76; f += `<g transform="translate(${x} ${y})"><path d="M0 0v12" stroke="#3E8F4C" stroke-width="3"/><circle r="6" fill="${['#FFC24B', '#F2785C', '#fff', '#8FA9EA'][i % 4]}"/><circle r="2.2" fill="#8A5A1C"/></g>`; }
  const led = S.band < 2, box = (w, l) => `<div class="${w[0]}"><b>${ar(Math.floor(S.drops[w] / DROPS))}</b>${l}</div>`;
  show(`<section class="screen world garden"><header class="bar"><h1>${S.name ? 'بُسْتَانُ ' + esc(S.name) : 'بُسْتَانِي'}</h1></header><div class="gard"><svg viewBox="0 0 390 460" preserveAspectRatio="xMidYMax slice" role="img" aria-label="البستان">
   <circle cx="195" cy="66" r="34" fill="#FFD776"/><path d="M-200 170Q0 100 170 150T590 120V460H-200z" fill="#A9DB98"/><path d="M-200 250Q60 190 230 236T590 200V460H-200z" fill="#8CCB7A"/><path d="M-200 370Q150 320 590 360V460H-200z" fill="#7CC06B"/>${t}${f}</svg></div>
   <div class="count" style="background:#7CC06B;padding-top:12px">${box('faith', led ? 'نخلات الإيمان' : 'نَخَلَاتُ الإِيمَانِ')}${box('mind', led ? 'أشجار العقل' : 'أَشْجَارُ العَقْلِ')}</div>${nav()}</section>`);
}

// ---------- ركن الوالدين ----------
function parentArea() {
  resting = false;
  const since = new Date(); since.setDate(since.getDate() - 6); const wk = S.log.filter(l => l.d >= dayKey(since));
  const cnt = k => wk.filter(l => l.s === k).length, fa = wk.filter(l => l.w === 'faith').length, mx = Math.max(1, fa, ...Object.keys(SKILLS).map(cnt));
  const br = (t, n) => `<div class="barrow"><span>${t}</span><div><i style="width:${n / mx * 100}%"></i></div><span>${ar(n)}</span></div>`;
  const b = S.band, voice = N.hasVoice();
  show(`<section class="screen par">${bar('ركن الوالدين')}<div class="scroll">
   <div class="card"><h2>ما مارسه في آخر ٧ أيام</h2><div class="bars">${br('الإيمان', fa)}${Object.entries(SKILLS).map(([k, s]) => br(s.name, cnt(k))).join('')}</div><p class="muted" style="margin-top:10px">عدد الأنشطة فقط. هذا ليس تقييمًا لطفلك.</p></div>
   <div class="card"><h2>عمر الطفل</h2><div class="seg">${Object.entries(BANDS).map(([k, x]) => `<button data-act="band" data-x="${k}" aria-pressed="${+k === b}">${x.short}</button>`).join('')}</div>
    <label class="l" for="nm2">الاسم</label><input class="field" id="nm2" maxlength="20" value="${esc(S.name)}" autocomplete="off"></div>
   ${b >= 2 ? `<div class="card"><h2>الوقت اليومي أمام الشاشة</h2><div class="seg">${[10, 15, 20, 30].map(m => `<button data-act="lim" data-x="${m}" aria-pressed="${limit() === m}">${ar(m)} ${m === 10 ? 'دقائق' : 'دقيقة'}</button>`).join('')}</div><p class="muted" style="margin-top:8px">اليوم: ${ar(Math.floor(S.used / 60))} من ${ar(limit() + S.extra)} دقيقة</p></div>`
      : `<div class="card"><h2>قبل عمر السنتين</h2><p>توصي منظمة الصحة العالمية بعدم استخدام الشاشات في هذا العمر، لذلك البطاقات موجّهة إليك: اقرأ البطاقة، ضع الهاتف جانبًا، والعب مع طفلك.</p></div>`}
   <div class="card"><h2>الصوت</h2><button class="switch" role="switch" aria-checked="${S.sound}" data-act="snd"><span>أصوات التطبيق ونطق الكلمات</span><i></i></button>
    ${voice ? '' : `<p class="safe">لا يوجد صوت عربي على هذا الهاتف. ثبّته من إعدادات تحويل النص إلى كلام ليقرأ التطبيق الأسئلة.</p><button class="btn plain" style="margin-top:12px" data-act="tts">فتح الإعدادات</button>`}
    <p class="muted" style="margin-top:8px">لا يُقرأ القرآن بصوت آلي. يُسمع بصوت العائلة فقط.</p></div>
   <div class="card"><h2>عن المحتوى</h2><p>نص القرآن من موسوعة القرآن الكريم (quranenc.com). القصص صياغة مبسّطة للمعنى وليست نص آيات. <b>لم يراجع المحتوى الديني مختصٌّ بعد.</b></p>
    <p style="margin-top:8px">ألعاب العقل تمرّن مهارات محددة، ولا تَعِد برفع الذكاء. الحديث واللعب والنوم أهم.</p><p style="margin-top:8px">لا يتصل التطبيق بالإنترنت، وتبقى كل البيانات والتسجيلات على هذا الهاتف.</p></div>
   <button class="btn plain" data-act="reset" style="color:var(--mind-d)">مسح التقدّم والبدء من جديد</button></div></section>`, {
    parent: true, back: () => { S.name = $('#nm2').value.trim(); save(); tab = 'home'; go('home'); }, on: {
      band: x => { S.name = $('#nm2').value.trim(); if (+x !== S.band) { S.band = +x; S.limit = null; S.day = ''; S.levels = {}; const u = S.used, e = S.extra; newDay(); S.used = u; S.extra = e; filt = 'all'; save(); } parentArea(); },
      lim: x => { S.limit = +x; save(); parentArea(); }, snd: (_, e) => { S.sound = !S.sound; save(); e.setAttribute('aria-checked', S.sound); }, tts: () => N.openVoiceSettings(),
      reset: () => sheet(`<h2>مسح التقدّم؟</h2><p>سيُحذف البستان والسجلّ ولا يمكن استرجاعهما. تبقى التسجيلات الصوتية.</p><div style="margin-top:16px"><button class="btn rec" data-act="yes">امسح</button><button class="btn plain" data-act="no">إلغاء</button></div>`, { yes: () => { S = JSON.parse(JSON.stringify(FRESH)); save(); welcome(); }, no: closeSheet }),
    },
  });
}

// ---------- أحداث الهاتف ----------
window.onNative = (ev, data) => { if (voiceUi) voiceUi(ev, data); };
window.onNativePause = () => { save(); };
window.onNativeResume = () => { if (S.band !== null && S.day !== dayKey() && !inParent) { resting = false; go('home'); } };

if (S.band === null) welcome(); else go('home');
