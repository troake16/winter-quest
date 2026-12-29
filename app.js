import { CONFIG as C } from './config.js';
import * as L from './logic.js';
import { art, hero, scene } from './art.js';

const KEY = 'winter-quest';
const PRACTICE_DAY = C.season.start;
const $ = (s) => document.querySelector(s);
const fmt = (d, o = { weekday: 'short', month: 'short', day: 'numeric' }) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

let state = load();
const ui = { tab: 'today', practiceDay: PRACTICE_DAY, open: new Set(), edit: null, error: '', restore: null, update: null };
let shownDay = L.localDay();

function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return L.emptyState(); }
  if (!raw) return L.emptyState();
  let s = null;
  try { s = L.cleanState(JSON.parse(raw)); } catch { /* handled below */ }
  if (!s) {
    try { localStorage.setItem(`${KEY}-unreadable`, raw); } catch { /* nothing more to do */ }
    setTimeout(() => toast('Your saved log could not be read. Restore a backup in More.', true));
    return L.emptyState();
  }
  return s;
}
function save(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {
    toast('Not saved. Your phone refused to store it.', true);
    return false;
  }
  state = next;
  return true;
}

const practising = () => L.phase(L.localDay()) === 'before';
const today = () => (practising() ? ui.practiceDay : L.localDay());
const logKey = () => (practising() ? 'practice' : 'logs');
const logs = () => state[logKey()];
const setLogs = (l) => save({ ...state, [logKey()]: l });

let toastTimer;
function toast(text, bad) {
  const t = $('#toast');
  t.textContent = text;
  t.className = bad ? 'on bad' : 'on';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, bad ? 6000 : 2600);
}

const btn = (act, arg, label, cls = 'btn', extra = '') => `<button type="button" class="${cls}" data-act="${act}" data-arg="${arg}" ${extra}>${label}</button>`;
const amount = (ex, t) => (ex.weight ? `${t.weight} lb × ${t.reps}` : `${t.reps}`) + (ex.unit ? ` ${ex.unit}` : ex.weight ? '' : ' reps');

function exercise(ex, { week, short, log }) {
  const t = L.target(ex, logs(), state.edits);
  const sets = short ? Math.min(ex.sets, C.shortSets) : ex.sets;
  const editing = ui.edit === ex.id;
  const goalText = `${log ? 'Next: ' : ''}${amount(ex, t)}`;
  const sub = [sets > 1 ? `${sets} sets` : '', ex.each || ''].filter(Boolean).join(', ');
  const goal = ex.fixed
    ? `<div class="goal fixed">${amount(ex, t)}<span>${sub}</span></div>`
    : btn('edit', ex.id, `<b>${goalText}</b>${sub ? `<span>${sub}</span>` : ''}`, 'goal', `aria-expanded="${editing}" aria-label="${ex.name}: ${goalText}. Change it"`);
  const guess = !log && L.isGuess(ex, logs(), state.edits);
  const atTop = ex.top && t.reps >= ex.reps[1];
  const feel = log?.feel[ex.id];
  return `<li><div class="exrow"><div><h4>${ex.name}</h4>${log ? '' : `<small>${ex.how}</small>`}
    ${guess ? '<small class="guess">Starting guess. Adjust it to fit.</small>' : ''}${atTop ? `<small>${ex.top}</small>` : ''}</div>${goal}</div>
    ${editing ? `<form class="edit" data-form="edit" data-arg="${ex.id}">
      ${ex.weight ? `<label>Weight (lb)<input type="text" inputmode="decimal" name="weight" value="${t.weight}"></label>` : ''}
      <label>${ex.unit === 'sec' ? 'Seconds' : ex.unit === 'climbs' ? 'Climbs' : 'Reps'}<input type="text" inputmode="numeric" name="reps" value="${t.reps}"></label>
      <button class="btn small">Save</button>${ui.error ? `<p class="error" role="alert">${ui.error}</p>` : ''}</form>` : ''}
    ${log && !ex.fixed ? `<div class="feel" role="group" aria-label="${ex.name} felt">${feelButtons(`${log.id}|${ex.id}`, feel)}</div>` : ''}</li>`;
}
const feelButtons = (arg, on) => [['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard']]
  .map(([k, label]) => btn('feel', `${arg}|${k}`, label, '', `aria-pressed="${on === k}"`)).join('');

function mainCard(quest, { tag = '', next = false, open = false } = {}) {
  const q = C.quests[quest];
  const day = today();
  const week = L.weekOf(day);
  const log = L.doneLog(logs(), quest, day);
  const opts = { short: log?.short, kettlebell: state.kettlebell };
  const list = L.exercisesFor(quest, week, opts);
  const show = open !== ui.open.has(quest); // tapping flips whatever the default is
  const xp = log ? L.xpByLog(logs()).get(log.id) : q.xp;
  const rated = log && list.filter((e) => !e.fixed).map((e) => log.feel[e.id]);
  const all = rated?.length && rated.every((f) => f && f === rated[0]) ? rated[0] : null;
  const unsure = list.some((e) => L.isGuess(e, logs(), state.edits));
  return `<article class="quest ${log ? 'done' : next ? 'next' : ''}">
    <div class="qhead">${art(q.icon, 48)}<div>${log || tag ? `<span class="tag">${log ? `Done ${fmt(log.day, { weekday: 'long' })}${log.short ? ', 10-minute version' : ''}` : tag}</span>` : ''}
      <h3>${quest}: ${q.name}</h3>${show ? '' : `<p>${list.length} exercises</p>`}</div><span class="pts">${log ? '+' : ''}${xp} XP</span></div>
    <div class="body">
    ${log ? `${show ? `<div class="feelall"><strong>How did it feel overall?</strong><div class="feel" role="group" aria-label="Whole workout felt">${feelButtons(`${log.id}|*`, all)}</div>
        <small>This sets your next weights and reps. It never changes your XP.</small></div>
        <ul class="ex">${list.map((e) => exercise(e, { week, short: log.short, log })).join('')}</ul>` : ''}
      <div class="btns">${btn('undo', log.id, 'Undo', 'btn second small')}${btn('toggle', quest, show ? 'Hide exercises' : 'Rate it, see next weights', 'link', `aria-expanded="${show}"`)}</div>`
    : `${btn('done', quest, 'Complete quest')}
      ${btn('short', quest, `Did the 10-minute version (+${q.xp * C.shortShare} XP)`, 'btn second')}
      ${btn('toggle', quest, show ? 'Hide exercises' : 'Show exercises', 'link', `aria-expanded="${show}"`)}
      ${show ? `<p>${q.about}</p>
        ${L.isLighter(week) ? '<p><strong>Lighter week.</strong> Do one set fewer and keep it easy. Same XP.</p>' : ''}
        ${unsure ? '<p><strong>Finding your weight:</strong> start light. If you could do 4 or more extra reps, go up a step. Then tap the number and enter what you used.</p>' : ''}
        <ul class="ex">${list.map((e) => exercise(e, { week, short: false })).join('')}</ul>
        <p><strong>10-minute version:</strong> ${L.exercisesFor(quest, week, { ...opts, short: true }).map((e) => e.name.toLowerCase()).join(', ')}, ${C.shortSets} sets each.</p>
        <p>If something hurts, stop that exercise. Skipping it costs nothing.</p>` : ''}`}
    </div></article>`;
}

function sideRow(quest) {
  const q = C.quests[quest];
  const log = L.doneLog(logs(), quest, today());
  const xp = log ? L.xpByLog(logs()).get(log.id) : L.sideCount(logs(), L.weekOf(today())) < C.sideXpPerWeek ? q.xp : 0;
  return `<div class="side">${art(q.icon, 36)}<div><strong>${q.name}</strong><p>${log ? (xp ? `Done, +${xp} XP` : 'Done, no extra XP') : q.about}</p></div>
    ${log ? btn('undo', log.id, 'Undo', 'btn second small on', `aria-label="Undo ${q.name}"`) : btn('done', quest, xp ? `+${xp} XP` : 'Done', 'btn second small', `aria-label="Complete ${q.name}"`)}</div>`;
}

function todayTab() {
  const day = today();
  const phase = L.phase(day);
  if (phase === 'after') return `<h2>Campaign complete</h2><p>The 12 weeks ended ${fmt(L.seasonEnd)}. You earned ${L.totalXp(logs())} XP.</p>`;
  const week = L.weekOf(day);
  const planned = L.scheduleFor(week)[L.weekday(day)];
  const next = L.nextMain(logs(), day);
  const missed = L.missedThisWeek(logs(), day);
  const inn = L.atInn(logs(), day);
  const mainToday = logs().some((l) => l.day === day && L.isMain(l.quest));
  const doneToday = logs().filter((l) => l.day === day && L.isMain(l.quest)).map((l) => l.quest);
  const todays = [...new Set([...(planned && L.isMain(planned) ? [planned] : []), ...doneToday])];
  const sides = Object.keys(C.quests).filter((q) => !L.isMain(q) && (C.quests[q].fromWeek || 1) <= week
    && (!C.quests[q].oncePerWeek || C.quests[q].anyDay || q === planned || L.doneLog(logs(), q, day)));
  sides.sort((a, b) => (b === planned) - (a === planned));
  const count = L.sideCount(logs(), week);
  const catchup = missed.filter((q) => !todays.includes(q));
  return `
    ${inn ? `<div class="note inn"><strong>Your hero is resting at the inn.</strong>You missed a main quest. No XP lost. Finish ${next?.quest ? `${next.quest}: ${C.quests[next.quest].name}` : 'the next one'} to get back on the road.</div>` : ''}
    <h2>Today's quest</h2>
    ${todays.map((q) => mainCard(q, { tag: 'Today', next: next?.quest === q, open: true })).join('')}
    ${planned && !L.isMain(planned) ? sideRow(planned) : ''}
    ${!planned && !todays.length ? '<p>Rest day. Nothing planned.</p>' : ''}
    ${catchup.length ? `<h2>Catch up by Sunday</h2>${mainToday || (planned && L.isMain(planned)) ? '<p class="note">One main quest a day is plenty. Save this for a day without one.</p>' : ''}
      ${catchup.map((q) => mainCard(q, { tag: 'Still open', next: next?.quest === q })).join('')}` : ''}
    ${next?.when === 'later' ? `<p class="note"><strong>Next main quest</strong>${next.quest}: ${C.quests[next.quest].name}, ${fmt(next.day)}</p>` : ''}
    <h2>Side quests</h2>
    <p>${count >= C.sideXpPerWeek ? `All ${C.sideXpPerWeek} XP slots used this week. More is fine, but earns nothing extra.` : `${count} of ${C.sideXpPerWeek} XP slots used this week.`}</p>
    <div style="margin-top:10px">${sides.filter((q) => q !== planned).map(sideRow).join('')}</div>`;
}

function weekTab() {
  const day = today();
  if (L.phase(day) === 'after') return seasonList();
  const week = L.weekOf(day);
  const monday = L.addDays(day, -L.weekday(day));
  const picked = ui.pick;
  return `<h2>Week ${week}</h2><ul class="week">${L.scheduleFor(week).map((q, i) => {
    const d = L.addDays(monday, i);
    const log = q && (L.isMain(q) || C.quests[q].oncePerWeek ? L.doneLog(logs(), q, day) : logs().find((l) => l.quest === q && l.day === d));
    const status = !q ? '' : log ? `<span class="st ok">Done${log.short ? ' (10 min)' : ''}</span>`
      : L.isMain(q) || C.quests[q].oncePerWeek ? btn('pick', q, picked === q ? 'Close' : 'Open', 'btn second small', `aria-label="${picked === q ? 'Close' : 'Open'} ${C.quests[q].name}"`)
      : `<span class="st">${d < day ? 'Not done' : ''}</span>`;
    return `<li class="${d === day ? 'today' : ''}"><span class="d">${DAYS[i]} ${+d.slice(8)}</span><span class="q">${q ? (L.isMain(q) ? `${q}: ` : '') + C.quests[q].name : 'Rest'}</span>${status}</li>`;
  }).join('')}</ul>
  ${picked && !L.doneLog(logs(), picked, day) ? (L.isMain(picked) ? mainCard(picked, { open: true, next: true }) : sideRow(picked)) : ''}
  ${seasonList()}`;
}
function seasonList() {
  const now = L.weekOf(today());
  const xp = L.xpByLog(logs());
  return `<h2>Campaign</h2><ul class="week">${Array.from({ length: Math.min(now, C.season.weeks) }, (_, i) => i + 1).reverse().map((w) => {
    const wl = L.weekLogs(logs(), w);
    const m = wl.filter((l) => L.isMain(l.quest)).map((l) => l.quest).sort().join(', ');
    return `<li><span class="d">Week ${w}</span><span class="q">${m || 'No main quests'}</span><span class="st">${wl.reduce((a, l) => a + xp.get(l.id), 0)} XP</span></li>`;
  }).join('')}</ul>`;
}

function moreTab() {
  const m = state.measures[0] || {};
  const last = state.lastBackup ? `Last backup: ${fmt(L.localDay(new Date(state.lastBackup)))}.` : 'No backup yet.';
  return `<h2>Week 0 measurements</h2><p>Your starting point for the boss fight. Fill in what you have and come back for the rest.</p>
    <form data-form="measure" style="margin-top:10px">${C.measures.map((x) => `<div class="field"><label for="m-${x.id}">${x.name}${x.note ? `<small>${x.note}</small>` : ''}</label><span><input type="text" inputmode="${x.signed ? 'text' : 'decimal'}" autocomplete="off" id="m-${x.id}" name="${x.id}" value="${m[x.id] ?? ''}"> ${x.unit}</span></div>`).join('')}
    <p class="error" role="alert" id="measure-error"></p><button class="btn">Save measurements</button></form>
    <h2>Equipment</h2>
    <label class="switch"><input type="checkbox" data-change="kettlebell" ${state.kettlebell ? 'checked' : ''}> I have a kettlebell at home</label>
    <p>Without one, B uses bodyweight exercises until it moves to the gym in week ${C.kettlebellAtGymFrom}.</p>
    <h2>Backup</h2><p>Your log lives only on this phone. ${last}</p>
    <div style="margin:12px 0 8px">${btn('backup', '', 'Save a backup')}
    ${btn('choose', '', 'Restore from a backup', 'btn second')}</div><input type="file" id="file" accept=".json,application/json" hidden>
    ${ui.restore ? `<div class="note inn" role="alert"><strong>Replace everything on this phone?</strong>The backup has ${ui.restore.logs.length} completed quests and ${L.totalXp(ui.restore.logs)} XP. This phone has ${state.logs.length} and ${L.totalXp(state.logs)} XP.
      <div class="btns">${btn('restore', '', 'Replace', 'btn small')}${btn('cancel', '', 'Cancel', 'btn second small')}</div></div>` : ''}`;
}

function heroTab() {
  const xp = L.totalXp(logs());
  const lv = L.levelOf(xp);
  const pts = L.statPoints(logs());
  const resting = L.atInn(logs(), today());
  const bar = (share) => `<div class="bar" aria-hidden="true"><i style="width:${Math.min(100, share * 100)}%"></i></div>`;
  return `<section class="portrait"><div class="${ui.cheer ? 'cheer' : resting ? '' : 'idle'}">${hero(160, { resting })}</div></section>
    ${ui.levelled ? `<div style="margin-top:14px">${btn('tab', 'today', "Back to today's quest", 'btn second')}</div>` : ''}<h2>Level ${lv.level}</h2>${bar(lv.share)}
    <p>${lv.next === null ? `${xp} XP. Top level reached.` : `${lv.toGo} XP to level ${lv.level + 1}`}${resting ? '. Resting at the inn for now.' : ''}</p>
    <h2>Stats</h2><ul class="stats">${Object.entries(C.statGoals).map(([s, goal]) => `<li><div><strong>${s}</strong><span>${pts[s]} of ${goal}</span></div>${bar(pts[s] / goal)}
      <small>${Object.values(C.quests).filter((q) => q.stat === s).map((q) => q.name).join(', ')}</small></li>`).join('')}</ul>
    <h2>Levels</h2><ul class="week">${C.levels.map((n, i) => `<li><span class="q">Level ${i + 1}</span><span class="st ${xp >= n ? 'ok' : ''}">${xp >= n ? 'Reached' : `${n} XP`}</span></li>`).join('')}</ul>`;
}

const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isPhone = /iPhone|iPad|Android/.test(navigator.userAgent);
const backupDue = () => state.logs.length > 0 && Date.now() - Math.max(state.lastBackup, state.logs[0].at) > C.backupEveryDays * 864e5;

function render() {
  const active = document.activeElement?.dataset?.act ? [document.activeElement.dataset.act, document.activeElement.dataset.arg] : null;
  const day = today();
  shownDay = L.localDay();
  const phase = L.phase(day);
  const week = Math.min(L.weekOf(day), C.season.weeks);
  const act = L.actOf(week);
  const wait = L.num(C.season.start) - L.num(L.localDay());
  $('#app').innerHTML = `<header class="top"><div class="row"><div><h1>Week ${week}</h1><p>Act ${act.number}: ${act.name}</p><p>${fmt(day, { weekday: 'long', month: 'long', day: 'numeric' })}</p></div>
      <div class="xp"><b>${L.totalXp(logs())}</b><span>${practising() ? 'practice XP' : 'XP'}</span><span class="lv">Level ${L.levelOf(L.totalXp(logs())).level}</span></div></div>${scene(phase === 'on' && L.atInn(logs(), day))}</header>
    <main>
    ${ui.update ? `<div class="note"><strong>An update is ready.</strong>Your progress stays.<br>${btn('update', '', 'Refresh now', 'btn second small')}</div>` : ''}
    ${isPhone && !standalone() ? '<div class="note inn"><strong>Add this to your Home Screen first.</strong>Tap Share, then Add to Home Screen, and log from that icon. Anything logged in the browser may not carry over.</div>' : ''}
    ${practising() ? `<div class="practice"><p><strong>Practice mode.</strong> The campaign starts in ${wait} day${wait === 1 ? '' : 's'}. Try anything: practice quests and ratings clear on ${fmt(C.season.start)}. Weights you type in and measurements are kept.</p>
      <div class="days">${btn('day', '-1', '◀', '', `aria-label="Previous day" ${day <= C.season.start ? 'disabled' : ''}`)}<strong>${fmt(day)}</strong>${btn('day', '1', '▶', '', `aria-label="Next day" ${day >= L.seasonEnd ? 'disabled' : ''}`)}</div></div>` : ''}
    ${backupDue() && ui.tab !== 'more' ? `<div class="note"><strong>Time for a backup.</strong>Your log lives only on this phone.<br>${btn('backup', '', 'Save a backup', 'btn second small')}</div>` : ''}
    ${ui.tab === 'today' && !Object.keys(state.measures[0] || {}).length && week <= 1 ? `<div class="note"><strong>Record your week 0 measurements.</strong>Do it before your first quest so you can see the change later.<br>${btn('tab', 'more', 'Open the form', 'btn second small')}</div>` : ''}
    ${{ today: todayTab, week: weekTab, hero: heroTab, more: moreTab }[ui.tab]()}</main>
    <nav aria-label="Main"><div>${[['today', 'Today'], ['week', 'Week'], ['hero', 'Hero'], ['more', 'More']].map(([k, n]) => btn('tab', k, n, 'tab', ui.tab === k ? 'aria-current="page"' : '')).join('')}</div></nav>`;
  if (active) [...document.querySelectorAll('[data-act]')].find((b) => b.dataset.act === active[0] && b.dataset.arg === active[1])?.focus({ preventScroll: true });
}

async function backup() {
  const name = `winter-quest-${L.localDay()}.json`;
  const at = Date.now();
  const text = JSON.stringify({ ...state, lastBackup: at }, null, 1);
  const file = new File([text], name, { type: 'application/json' });
  try {
    if (isPhone && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
  } catch (e) {
    if (e.name !== 'AbortError') toast('The backup was not saved. Try again.', true);
    return;
  }
  if (save({ ...state, lastBackup: at })) toast('Backup created');
  render();
}

const readNum = (v, whole, signed) => {
  const n = Number(v.trim().replace(',', '.').replace(/^[−–]/, '-'));
  return v.trim() && Number.isFinite(n) && (signed || n >= 0) && Math.abs(n) < 10000 && (!whole || Number.isInteger(n)) ? n : null;
};

const actions = {
  tab(k) { ui.tab = k; ui.edit = ui.pick = null; ui.levelled = false; ui.error = ''; render(); scrollTo(0, 0); },
  day(n) { ui.practiceDay = L.addDays(ui.practiceDay, +n); ui.open.clear(); ui.pick = ui.edit = null; render(); },
  done: (q) => complete(q, false),
  short: (q) => complete(q, true),
  undo(id) { if (setLogs(logs().filter((l) => l.id !== id))) toast('Undone'); render(); },
  toggle(q) { if (!ui.open.delete(q)) ui.open.add(q); render(); },
  pick(q) { ui.pick = ui.pick === q ? null : q; ui.open.delete(q); render(); },
  edit(id) { ui.edit = ui.edit === id ? null : id; ui.error = ''; render(); $('form.edit input')?.select(); },
  feel(arg) {
    const [id, ex, f] = arg.split('|');
    setLogs(logs().map((l) => {
      if (l.id !== id) return l;
      const list = L.exercisesFor(l.quest, L.weekOf(l.day), { short: l.short, kettlebell: state.kettlebell }).filter((e) => !e.fixed && (ex === '*' || e.id === ex)).map((e) => e.id);
      const feel = { ...l.feel };
      const clear = list.every((e) => feel[e] === f);
      for (const e of list) if (clear) delete feel[e]; else feel[e] = f;
      return { ...l, feel };
    }));
    render();
  },
  backup,
  choose() { $('#file').click(); },
  cancel() { ui.restore = null; render(); },
  restore() {
    try { localStorage.setItem(`${KEY}-before-restore`, JSON.stringify(state)); } catch { /* optional safety copy */ }
    if (save(ui.restore)) toast('Backup restored');
    ui.restore = null;
    render();
  },
  update() { ui.update.postMessage('update'); },
};
function complete(q, short) {
  const before = L.totalXp(logs());
  const next = L.addLog(logs(), q, today(), short, Date.now());
  if (next === logs()) return render();
  if (setLogs(next)) {
    const got = L.totalXp(next) - before;
    const level = L.levelOf(before + got).level;
    if (level > L.levelOf(before).level) {
      toast(`+${got} XP. Level up! You are now level ${level}.`);
      ui.cheer = ui.levelled = true;
      ui.tab = 'hero';
      setTimeout(() => { ui.cheer = false; if (ui.tab === 'hero') render(); }, 1600);
    } else toast(got ? `${C.quests[q].name} done. +${got} XP` : `${C.quests[q].name} done`);
    ui.open.delete(q);
  }
  render();
  if (ui.cheer) scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  // The day can change while the app is open. Show the new day instead of logging to the old one.
  if (L.localDay() !== shownDay && b.dataset.act !== 'tab') { render(); toast('It is a new day. Check today\'s quest.'); return; }
  actions[b.dataset.act](b.dataset.arg);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const data = new FormData(f);
  if (f.dataset.form === 'edit') {
    const ex = L.allExercises.find((x) => x.id === f.dataset.arg);
    const reps = readNum(data.get('reps'), true);
    const weight = ex.weight ? readNum(data.get('weight')) : 0;
    if (!reps || weight === null || (ex.weight && !weight)) {
      const msg = 'Enter numbers above zero.';
      let p = f.querySelector('.error');
      if (!p) { p = Object.assign(document.createElement('p'), { className: 'error' }); p.setAttribute('role', 'alert'); f.append(p); }
      p.textContent = msg;
      return;
    }
    const last = Math.max(0, ...logs().map((l) => l.at), ...state.edits.map((x) => x.at));
    if (save({ ...state, edits: [...state.edits, { ex: ex.id, weight, reps, at: Math.max(Date.now(), last + 1) }] })) { ui.edit = null; toast('Saved'); }
    render();
  } else {
    const m = {};
    for (const x of C.measures) {
      const v = data.get(x.id);
      if (!v.trim()) continue;
      const n = readNum(v, false, x.signed);
      if (n === null) { $('#measure-error').textContent = `${x.name} needs to be a number.`; $(`#m-${x.id}`).focus(); return; }
      m[x.id] = n;
    }
    if (save({ ...state, measures: { ...state.measures, 0: m } })) toast('Measurements saved');
    render();
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.dataset.change === 'kettlebell') { save({ ...state, kettlebell: e.target.checked }); return; }
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  try { ui.restore = L.cleanState(JSON.parse(await e.target.files[0].text())); } catch { ui.restore = null; }
  if (!ui.restore) toast('That file is not a Winter Quest backup.', true);
  render();
});

const checkDay = () => { if (!document.hidden && L.localDay() !== shownDay) render(); };
document.addEventListener('visibilitychange', checkDay);
setInterval(checkDay, 30000);
addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); render(); } });

if (!practising() && state.practice.length) save({ ...state, practice: [] });
render();
navigator.storage?.persist?.();

if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const offer = (w) => { if (w && navigator.serviceWorker.controller) { ui.update = w; if (!ui.edit && ui.tab !== 'more') render(); } };
    offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
