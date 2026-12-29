// Pure rules: no DOM, no storage. Days are 'YYYY-MM-DD' strings in the phone's own time zone.
import { CONFIG as C } from './config.js';

const DAY = 864e5;
export const num = (d) => Date.parse(d + 'T00:00:00Z') / DAY;
export const addDays = (d, n) => new Date((num(d) + n) * DAY).toISOString().slice(0, 10);
export const localDay = (t = new Date()) =>
  `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
export const weekOf = (d) => Math.floor((num(d) - num(C.season.start)) / 7) + 1;
export const weekday = (d) => (((num(d) - num(C.season.start)) % 7) + 7) % 7; // 0 = Monday
export const seasonEnd = addDays(C.season.start, C.season.weeks * 7 - 1);
export const phase = (d) => (d < C.season.start ? 'before' : d > seasonEnd ? 'after' : 'on');
export const actOf = (w) => {
  const i = C.season.acts.findLastIndex((a) => w >= a.from);
  return { number: i + 1, name: C.season.acts[i].name };
};
export const isLighter = (w) => C.season.lighterWeeks.includes(w);
export const scheduleFor = (w) => C.schedule.findLast((s) => w >= s.fromWeek).days;
export const isMain = (q) => C.quests[q].kind === 'main';
export const mains = Object.keys(C.quests).filter(isMain);

const byTime = (a, b) => a.at - b.at;
export const weekLogs = (logs, w) => logs.filter((l) => weekOf(l.day) === w).sort(byTime);

// XP is always worked out from the log, so undo can never leave stray points behind.
export function xpByLog(logs) {
  const out = new Map();
  const side = {};
  for (const l of [...logs].sort(byTime)) {
    const q = C.quests[l.quest];
    if (q.kind === 'main') out.set(l.id, l.short ? q.xp * C.shortShare : q.xp);
    else {
      const w = weekOf(l.day);
      side[w] = (side[w] || 0) + 1;
      out.set(l.id, side[w] <= C.sideXpPerWeek ? q.xp : 0);
    }
  }
  return out;
}
export const totalXp = (logs) => [...xpByLog(logs).values()].reduce((a, b) => a + b, 0);
export function levelOf(xp) {
  const i = C.levels.findLastIndex((n) => xp >= n);
  const next = C.levels[i + 1] ?? null;
  return { level: i + 1, next, toGo: next === null ? 0 : next - xp, share: next === null ? 1 : (xp - C.levels[i]) / (next - C.levels[i]) };
}
// Each quest's XP also feeds its stat, so the five stats always add up to total XP.
export function statPoints(logs) {
  const out = Object.fromEntries(Object.keys(C.statGoals).map((s) => [s, 0]));
  const xp = xpByLog(logs);
  for (const l of logs) out[C.quests[l.quest].stat] += xp.get(l.id);
  return out;
}
// 0 to 3 for each stat: how far the hero has visibly grown.
export const growthPoints = (stat) => C.growthAt.map((share) => Math.ceil(C.statGoals[stat] * share));
export const growthStages = (logs) =>
  Object.fromEntries(Object.entries(statPoints(logs)).map(([s, n]) => [s, growthPoints(s).filter((p) => n >= p).length]));
export const chestOpen = (chest, logs) => totalXp(logs) >= chest.xp;
// Everything that became new between two versions of the log.
export function gains(before, after) {
  const [a, b] = [levelOf(totalXp(before)).level, levelOf(totalXp(after)).level];
  const [g, h] = [growthStages(before), growthStages(after)];
  return {
    level: b > a ? b : 0,
    chests: C.chests.filter((c) => !chestOpen(c, before) && chestOpen(c, after)),
    growth: Object.keys(h).filter((s) => h[s] > g[s]).map((s) => ({ stat: s, name: C.growth[s][h[s] - 1] })),
  };
}
// Practice only: completes the planned quests, plus one meditation, for seven days from `day`.
export function playWeek(logs, day, at) {
  let out = logs;
  for (let i = 0; i < 7; i++) {
    const d = addDays(day, i);
    if (phase(d) !== 'on') break;
    const q = scheduleFor(weekOf(d))[weekday(d)];
    if (q) out = addLog(out, q, d, false, at);
    if (weekday(d) === 5) out = addLog(out, 'meditation', d, false, at);
  }
  return out;
}
export const roundOpen = (round, day) => round === 0 || (day >= C.season.start && weekOf(day) >= round);
export function compare(measure, from, to) {
  if (from === undefined || to === undefined) return null;
  const diff = Math.round((to - from) * 100) / 100;
  return { diff, verdict: diff === 0 ? 'same' : diff > 0 === (measure.better === 'up') ? 'better' : 'worse' };
}
export const sideCount = (logs, w) => weekLogs(logs, w).filter((l) => !isMain(l.quest)).length;

// The log that currently marks this quest done: this week for mains and weekly quests, today for the rest.
export function doneLog(logs, quest, day) {
  const weekly = isMain(quest) || C.quests[quest].oncePerWeek;
  return weekLogs(logs, weekOf(day)).find((l) => l.quest === quest && (weekly || l.day === day));
}
export function canLog(logs, quest, day) {
  return phase(day) === 'on' && weekOf(day) >= (C.quests[quest].fromWeek || 1) && !doneLog(logs, quest, day);
}
export function addLog(logs, quest, day, short, at) {
  if (!canLog(logs, quest, day)) return logs;
  const last = logs.reduce((m, l) => Math.max(m, l.at), 0);
  const t = Math.max(at, last + 1);
  return [...logs, { id: `${quest}-${day}-${t}`, quest, day, short: !!short && isMain(quest), at: t, feel: {} }];
}

// Main quests from earlier this week that are still open.
export function missedThisWeek(logs, day) {
  const days = scheduleFor(weekOf(day));
  return days.slice(0, weekday(day)).filter((q) => q && isMain(q) && !doneLog(logs, q, day));
}
// Resting: something is open from earlier this week, or last week ended with a miss and no main quest is done yet since.
export function atInn(logs, day) {
  if (phase(day) !== 'on') return false;
  if (missedThisWeek(logs, day).length) return true;
  const w = weekOf(day);
  const did = (wk) => new Set(weekLogs(logs, wk).filter((l) => isMain(l.quest)).map((l) => l.quest));
  return w > 1 && did(w).size === 0 && did(w - 1).size < mains.length;
}
// Today's main quest first, then anything to catch up on, then the next one coming.
export function nextMain(logs, day) {
  const days = scheduleFor(weekOf(day));
  const open = (q) => q && isMain(q) && !doneLog(logs, q, day);
  const today = days[weekday(day)];
  if (open(today)) return { quest: today, when: 'today' };
  const missed = missedThisWeek(logs, day)[0];
  if (missed) return { quest: missed, when: 'catchup' };
  for (let i = weekday(day) + 1; i < 7; i++) if (open(days[i])) return { quest: days[i], when: 'later', day: addDays(day, i - weekday(day)) };
  const w = weekOf(day) + 1;
  if (w > C.season.weeks) return null;
  const i = scheduleFor(w).findIndex((q) => q && isMain(q));
  return { quest: scheduleFor(w)[i], when: 'later', day: addDays(day, 7 - weekday(day) + i) };
}

export function exercisesFor(quest, week, { short = false, kettlebell = false } = {}) {
  const kb = kettlebell || week >= C.kettlebellAtGymFrom;
  return (C.exercises[quest] || []).filter((e) =>
    week >= (e.fromWeek || 1) && week <= (e.toWeek || 99) && (!short || e.short) && (e.kettlebell === undefined || e.kettlebell === kb));
}
// True until you have entered or rated a weight, so the app can say the number is only a guess.
export const isGuess = (ex, logs, edits) => !!ex.weight && !edits.some((e) => e.ex === ex.id) && !logs.some((l) => l.feel[ex.id]);
export const allExercises = Object.values(C.exercises).flat();

export function step(ex, t, feel) {
  if (ex.fixed || (feel !== 'easy' && feel !== 'hard')) return t;
  const [lo, hi] = ex.reps;
  const by = ex.repStep || 2;
  if (feel === 'easy') {
    if (t.reps < hi) return { ...t, reps: Math.min(hi, t.reps + by) };
    return ex.weight ? { weight: t.weight + ex.weightStep, reps: lo } : t;
  }
  if (t.reps > lo) return { ...t, reps: Math.max(lo, t.reps - by) };
  return ex.weight ? { ...t, weight: Math.max(Math.min(t.weight, ex.weightStep), t.weight - ex.weightStep) } : t;
}

// Current target: start from config, then replay your own edits and your ratings in order.
// Lighter weeks are meant to feel easy, so "too easy" does not raise anything then.
export function target(ex, logs, edits, before = Infinity) {
  const events = [
    ...edits.filter((e) => e.ex === ex.id).map((e) => ({ at: e.at, set: { weight: e.weight, reps: e.reps } })),
    ...logs.filter((l) => l.feel[ex.id]).map((l) => ({ at: l.at, feel: l.feel[ex.id], light: isLighter(weekOf(l.day)) })),
  ].filter((e) => e.at < before).sort(byTime);
  return events.reduce(
    (t, e) => (e.set ? e.set : e.light && e.feel === 'easy' ? t : step(ex, t, e.feel)),
    { weight: ex.weight || 0, reps: ex.reps[0] },
  );
}

const DAY_RE = /^\d{4}-\d\d-\d\d$/;
const okNum = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
export const emptyState = () => ({ app: 'winter-quest', v: 1, logs: [], practice: [], edits: [], measures: {}, practiceMeasures: {}, rewards: {}, kettlebell: false, lastBackup: 0 });

// Reads saved data or a backup file. Returns null if it isn't ours; drops any entry that doesn't make sense.
export function cleanState(raw) {
  if (!raw || raw.app !== 'winter-quest' || raw.v !== 1 || !Array.isArray(raw.logs)) return null;
  const list = (x) => (Array.isArray(x) ? x.filter((y) => y && typeof y === 'object') : []);
  const logs = (x) => list(x)
    .filter((l) => Object.hasOwn(C.quests, l.quest) && DAY_RE.test(l.day) && phase(l.day) === 'on' && okNum(l.at))
    .sort(byTime)
    .reduce((acc, l) => {
      const next = addLog(acc, l.quest, l.day, l.short, l.at);
      if (next !== acc) next.at(-1).feel = Object.fromEntries(
        Object.entries(l.feel || {}).filter(([k, v]) => allExercises.some((e) => e.id === k) && ['easy', 'right', 'hard'].includes(v)));
      return next;
    }, []);
  const s = emptyState();
  s.logs = logs(raw.logs);
  s.practice = logs(raw.practice);
  s.edits = list(raw.edits)
    .filter((e) => allExercises.some((x) => x.id === e.ex) && okNum(e.weight) && okNum(e.reps) && okNum(e.at))
    .map(({ ex, weight, reps, at }) => ({ ex, weight, reps, at }));
  for (const c of C.chests) {
    const r = raw.rewards?.[c.id];
    if (typeof r === 'string' && r.trim()) s.rewards[c.id] = r.trim().slice(0, 60);
  }
  for (const key of ['measures', 'practiceMeasures']) for (const w of C.bossWeeks) {
    const m = raw[key]?.[w];
    if (!m || typeof m !== 'object') continue;
    s[key][w] = Object.fromEntries(C.measures.filter((x) => okNum(x.signed ? Math.abs(m[x.id]) : m[x.id]) && typeof m[x.id] === 'number').map((x) => [x.id, m[x.id]]));
  }
  s.kettlebell = raw.kettlebell === true;
  s.lastBackup = okNum(raw.lastBackup) ? raw.lastBackup : 0;
  return s;
}
