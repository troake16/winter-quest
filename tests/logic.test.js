import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../config.js';
import * as L from '../logic.js';

let clock = 1;
const log = (logs, q, day, short) => L.addLog(logs, q, day, short, clock++);
const ex = (id) => L.allExercises.find((e) => e.id === id);
const rate = (logs, id, f) => logs.map((l, i) => (i === logs.length - 1 ? { ...l, feel: { [id]: f } } : l));

test('season dates', () => {
  assert.equal(new Date(C.season.start + 'T00:00:00Z').getUTCDay(), 1);
  assert.equal(L.seasonEnd, '2027-03-28');
  assert.equal(L.weekOf('2027-01-10'), 1);
  assert.equal(L.weekOf('2027-01-25'), 4);
  assert.equal(L.weekOf('2027-03-15'), 11); // the day after US clocks change
  assert.equal(L.scheduleFor(3)[0], 'A');
  assert.deepEqual(L.scheduleFor(4).slice(0, 5), ['topgolf', 'A', 'B', 'walk', 'C']);
  assert.equal(L.actOf(4).name, 'Rebuild');
  assert.equal(L.actOf(5).name, 'Level up');
  assert.equal(L.actOf(9).name, 'Unleash');
});
test('a perfect season is 468 XP', () => {
  let s = [];
  for (let i = 0; i < 84; i++) {
    const d = L.addDays(C.season.start, i);
    const q = L.scheduleFor(L.weekOf(d))[L.weekday(d)];
    if (q) s = log(s, q, d);
    s = log(s, 'meditation', d);
  }
  assert.equal(L.totalXp(s), 468);
});
test('main quests count once a week, short is half, undo refunds exactly', () => {
  let s = log([], 'A', '2027-01-04', true);
  assert.equal(L.totalXp(s), 5);
  assert.equal(log(s, 'A', '2027-01-06'), s);
  s = log(s, 'A', '2027-01-11');
  assert.equal(L.totalXp(s), 15);
  assert.equal(L.totalXp(s.slice(1)), 10);
});
test('only three side quests earn XP and undo frees a slot', () => {
  let s = [];
  for (const d of ['04', '05', '06', '07']) s = log(s, 'meditation', `2027-01-${d}`);
  assert.equal(log(s, 'meditation', '2027-01-07'), s);
  assert.equal(L.totalXp(s), 9);
  assert.equal(L.totalXp(s.slice(1)), 9);
  assert.equal(L.totalXp(s.slice(2)), 6);
});
test('TopGolf opens in week 4; nothing logs outside the season', () => {
  assert.equal(L.canLog([], 'topgolf', '2027-01-18'), false);
  assert.equal(L.canLog([], 'topgolf', '2027-01-25'), true);
  assert.equal(L.canLog([], 'A', '2027-01-03'), false);
  assert.equal(L.canLog([], 'A', '2027-03-29'), false);
});
test('sim hour: optional from week 4, once a week, inside the side quest cap', () => {
  assert.equal(L.canLog([], 'sim', '2027-01-22'), false);
  let s = log([], 'sim', '2027-01-30');
  assert.equal(L.totalXp(s), 3);
  assert.equal(log(s, 'sim', '2027-01-31'), s);
  assert.equal(L.canLog(s, 'sim', '2027-02-01'), true);
  s = [];
  for (const d of ['25', '26', '27']) s = log(s, 'meditation', `2027-01-${d}`);
  assert.equal(L.totalXp(log(s, 'sim', '2027-01-28')), 9);
  assert.equal(L.atInn([], '2027-01-26'), true);
  assert.ok(!L.missedThisWeek([], '2027-01-31').includes('sim'));
});
test('inn: rests after a miss, wakes on catch-up, no XP lost', () => {
  assert.equal(L.atInn([], '2027-01-04'), false);
  assert.equal(L.atInn([], '2027-01-05'), true);
  assert.deepEqual(L.nextMain([], '2027-01-05'), { quest: 'A', when: 'catchup' });
  assert.equal(L.nextMain([], '2027-01-06').quest, 'B');
  let s = log([], 'A', '2027-01-05');
  assert.equal(L.atInn(s, '2027-01-05'), false);
  assert.equal(L.nextMain(s, '2027-01-05').day, '2027-01-06');
  // C missed: still resting on Monday until the next main quest is done.
  s = log(s, 'B', '2027-01-06');
  assert.equal(L.atInn(s, '2027-01-11'), true);
  s = log(s, 'A', '2027-01-11');
  assert.equal(L.atInn(s, '2027-01-11'), false);
  assert.equal(L.nextMain([], '2027-03-28').quest, 'A'); // last Sunday: catch-up still offered
});
test('ratings move reps then weight, both ways, and undo reverses them', () => {
  const g = ex('leg-press');
  let s = [];
  const go = (w, f) => { s = rate(log(s, 'A', L.addDays(C.season.start, (w - 1) * 7)), g.id, f); return L.target(g, s, []); };
  assert.deepEqual(go(1, 'easy'), { weight: 90, reps: 10 });
  assert.deepEqual(go(2, 'easy'), { weight: 90, reps: 12 });
  assert.deepEqual(go(3, 'easy'), { weight: 100, reps: 8 });
  assert.deepEqual(go(4, 'right'), { weight: 100, reps: 8 });
  assert.deepEqual(go(5, 'hard'), { weight: 90, reps: 8 });
  assert.deepEqual(L.target(g, s.slice(0, -1), []), { weight: 100, reps: 8 });
  const xp = L.totalXp(s);
  assert.equal(xp, L.totalXp(s.map((l) => ({ ...l, feel: {} }))));
});
test('your own weight wins, and ratings continue from it', () => {
  const g = ex('leg-press');
  const edits = [{ ex: g.id, weight: 40, reps: 12, at: clock++ }];
  const s = rate(log([], 'A', '2027-01-04'), g.id, 'easy');
  assert.deepEqual(L.target(g, s, edits), { weight: 50, reps: 8 });
  assert.equal(L.isGuess(g, [], []), true);
  assert.equal(L.isGuess(g, [], edits), false);
});
test('limits: weight never reaches zero, bodyweight stops at the top, week 8 does not raise', () => {
  const g = ex('leg-press');
  assert.deepEqual(L.step(g, { weight: 10, reps: 8 }, 'hard'), { weight: 10, reps: 8 });
  assert.deepEqual(L.step(g, { weight: 3, reps: 8 }, 'hard'), { weight: 3, reps: 8 });
  assert.equal(L.step(ex('plank'), { weight: 0, reps: 60 }, 'easy').reps, 60);
  const s = rate(log([], 'A', '2027-02-23'), g.id, 'easy');
  assert.equal(L.target(g, s, []).reps, 8);
});
test('B works without a kettlebell until it moves to the gym', () => {
  const ids = (w, o) => L.exercisesFor('B', w, o).map((e) => e.id);
  assert.ok(!ids(1).some((i) => i.startsWith('kb')));
  assert.ok(ids(1, { kettlebell: true }).includes('kb-swing'));
  assert.ok(ids(4).includes('kb-swing') && !ids(4).includes('speed-swings') && !ids(4).includes('fast-squat') && !ids(4).includes('kb-press'));
  assert.ok(ids(1).includes('target-practice') && ids(4).includes('shoulder-press'));
  for (const q of L.mains) for (const w of [1, 4]) assert.ok(L.exercisesFor(q, w, { short: true }).length >= 2);
  assert.equal(new Set(L.allExercises.map((e) => e.id)).size, L.allExercises.length);
});
test('backups round-trip and junk is dropped', () => {
  const s = { ...L.emptyState(), logs: rate(log([], 'A', '2027-01-04'), 'leg-press', 'easy'), kettlebell: true, measures: { 0: { waist: 34.5 } } };
  assert.deepEqual(L.cleanState(JSON.parse(JSON.stringify(s))), s);
  assert.equal(L.cleanState({ hello: 1 }), null);
  assert.equal(L.cleanState(null), null);
  const bad = L.cleanState({ ...s, logs: [null, { quest: 'toString', day: '2027-01-04', at: 1 }, { quest: 'A', day: '<img>', at: 1 }, ...s.logs, ...s.logs], edits: [{ ex: 'plank', weight: '<b>', reps: 1, at: 1 }], measures: { 0: { waist: '<b>' } } });
  assert.equal(bad.logs.length, 1);
  assert.deepEqual(bad.edits, []);
  assert.deepEqual(bad.measures, { 0: {} });
});
test('levels follow the spec thresholds', () => {
  const at = (n) => L.levelOf(n).level;
  assert.deepEqual([0, 39, 40, 99, 100, 160, 210, 270, 330, 399, 400, 468].map(at), [1, 1, 2, 2, 3, 4, 5, 6, 7, 7, 8, 8]);
  assert.equal(L.levelOf(30).toGo, 10);
  assert.equal(L.levelOf(468).next, null);
});
test('stats add up to total XP, and unpaid side quests add nothing', () => {
  let s = log(log([], 'A', '2027-01-04'), 'B', '2027-01-06', true);
  for (const d of ['04', '05', '06', '07']) s = log(s, 'meditation', `2027-01-${d}`);
  assert.deepEqual(L.statPoints(s), { Strength: 10, Power: 5, Grip: 0, Stamina: 0, Focus: 9 });
  assert.equal(Object.values(C.statGoals).reduce((a, b) => a + b), 468);
  for (const q of Object.values(C.quests)) assert.ok(q.stat in C.statGoals);
});
test('Strokes Gained may be negative, other measurements may not', () => {
  const r = L.cleanState({ ...L.emptyState(), measures: { 0: { approachSg: -0.35, waist: -3, carry: '5' } } });
  assert.deepEqual(r.measures, { 0: { approachSg: -0.35 } });
});
test('gear, areas and growth names line up with levels and stats', () => {
  assert.equal(C.journey.length, C.levels.length);
  assert.deepEqual(Object.keys(C.growth), Object.keys(C.statGoals));
  for (const g of Object.values(C.growth)) assert.equal(g.length, C.growthAt.length);
});
test('a perfect practice season grows everything and opens every chest', () => {
  let s = [];
  for (let w = 0; w < 12; w++) s = L.playWeek(s, L.addDays(C.season.start, w * 7), 1);
  assert.equal(L.totalXp(s), 468);
  assert.deepEqual(Object.values(L.growthStages(s)), [3, 3, 3, 3, 3]);
  assert.ok(C.chests.every((c) => L.chestOpen(c, s)));
  assert.equal(L.playWeek(s, C.season.start, 1).length, s.length);
});
test('gains report levels, chests and growth once, and undo closes a chest again', () => {
  let s = [], seen = [], levels = [], grown = 0;
  for (let i = 0; i < 84; i++) {
    const d = L.addDays(C.season.start, i), q = L.scheduleFor(L.weekOf(d))[L.weekday(d)];
    if (!q) continue;
    const n = log(s, q, d), g = L.gains(s, n);
    seen.push(...g.chests.map((c) => c.id)); if (g.level) levels.push(g.level); grown += g.growth.length;
    if (g.chests.length) assert.equal(L.chestOpen(g.chests[0], s), false);
    s = n;
  }
  assert.deepEqual(seen, ['act1', 'act2', 'finale']);
  assert.deepEqual(levels, [2, 3, 4, 5, 6, 7, 8]);
  assert.ok(grown >= 12);
  assert.deepEqual(L.gains(s, s.slice(1)), { level: 0, chests: [], growth: [] });
});
test('boss rounds open on time and know which way is better', () => {
  assert.equal(L.roundOpen(0, '2026-12-29'), true);
  assert.equal(L.roundOpen(6, '2027-02-07'), false);
  assert.equal(L.roundOpen(6, '2027-02-08'), true);
  assert.equal(L.roundOpen(12, '2027-04-02'), true);
  const m = (id) => C.measures.find((x) => x.id === id);
  assert.deepEqual(L.compare(m('waist'), 35, 34), { diff: -1, verdict: 'better' });
  assert.deepEqual(L.compare(m('approachSg'), -0.4, -0.1), { diff: 0.3, verdict: 'better' });
  assert.equal(L.compare(m('pushups'), 20, 20).verdict, 'same');
  assert.equal(L.compare(m('pushups'), undefined, 20), null);
});
test('rewards and practice rounds survive a backup; old saves still load', () => {
  const s = { ...L.emptyState(), rewards: { act1: 'Spa <day>' }, practiceMeasures: { 6: { waist: 33 } } };
  assert.deepEqual(L.cleanState(JSON.parse(JSON.stringify(s))), s);
  assert.deepEqual(L.cleanState({ ...s, rewards: { act1: 5, nope: 'x' } }).rewards, {});
  const { rewards, practiceMeasures, ...old } = L.emptyState();
  assert.deepEqual(L.cleanState(old), L.emptyState());
});
