const test = require('node:test');
const assert = require('node:assert');
const T = require('../osztalykirandulas/tervezo.js');

test('accommodation at the 2027 tariff', () => {
  // 2027 tariff (owner 2026-12-22): 1 / 2 / 3+ nights = 6 999 / 5 999 / 4 999 Ft/fő/éj
  assert.equal(T.calc({ students: 21, teachers: 2, nights: 2, month: 'maj' }).total, 275954);
  assert.equal(T.calc({ students: 23, teachers: 2, nights: 2, month: 'maj' }).total, 299950);
  assert.equal(T.calc({ students: 32, teachers: 2, nights: 1, month: 'jun' }).total, 237966);
});

test('3 nights use 4 999 Ft/fő/éj', () => {
  assert.equal(T.calc({ students: 20, teachers: 2, nights: 3, month: 'apr' }).total, 22 * 3 * 4999);
});

test('under 14: breakfast 1 999 either type, dinner 2 499 for everyone, pizza 4 999 kids / 6 990 adults swaps a dinner', () => {
  const r = T.calc({ students: 24, teachers: 2, nights: 2, month: 'maj', age: 'u14', breakfast: 'svedasztalos', dinner: true, pizza: true });
  const byLabel = Object.fromEntries(r.lines.map(l => [l.label, l]));
  assert.equal(byLabel['Svédasztalos reggeli'].unit, 1999);
  assert.equal(byLabel['Vacsora'].times, 1);
  assert.equal(byLabel['Vacsora'].unit, 2499);
  assert.equal(byLabel['Pizza-workshop (diákok, 14 év alatt)'].sum, 24 * 4999);
  assert.equal(byLabel['Pizza-workshop (kísérők)'].sum, 2 * 6990);
  assert.equal(r.total, 26*2*5999 + 26*2*1999 + 26*1*2499 + 24*4999 + 2*6990);
});

test('14+: buffet 2 999, traditional 1 999, meals 2 999, pizza 6 990', () => {
  const r = T.calc({ students: 28, teachers: 2, nights: 1, month: 'okt', age: 'o14', breakfast: 'svedasztalos', lunch: true, pizza: true });
  const u = Object.fromEntries(r.lines.map(l => [l.label, l.unit]));
  assert.equal(u['Svédasztalos reggeli'], 2999);
  assert.equal(u['Ebéd (az érkezés utáni napokon)'], 2999);
  assert.equal(u['Pizza-workshop'], 6990);
  assert.equal(T.calc({ students: 28, teachers: 2, nights: 1, month: 'okt', age: 'o14', breakfast: 'hagyomanyos' }).lines[1].unit, 1999);
});

test('returning school: at most two teachers stay free', () => {
  const r = T.calc({ students: 25, teachers: 3, nights: 2, month: 'maj', secondClass: true });
  assert.equal(r.total, 28*2*5999 - 2*2*5999);
});

test('below 15 people and outside the season there is no tariff', () => {
  assert.equal(T.calc({ students: 12, teachers: 2, nights: 2, month: 'maj' }).status, 'small');
  assert.equal(T.calc({ students: 25, teachers: 2, nights: 2, month: 'mas' }).status, 'season');
  assert.equal(T.calc({ students: 0, teachers: 0 }).status, 'empty');
});

test('no tourist tax line ever', () => {
  const r = T.calc({ students: 30, teachers: 2, nights: 3, month: 'jun', breakfast: 'hagyomanyos', dinner: true, lunch: true, pizza: true });
  assert.ok(!r.lines.some(l => /adó|IFA/i.test(l.label)));
});

test('summary text carries the breakdown', () => {
  const r = T.calc({ students: 21, teachers: 2, nights: 2, month: 'maj' });
  const s = T.summaryText(r, { name: 'Teszt Tanár', school: 'Teszt Iskola' });
  assert.match(s, /23 fő × 2 × 5 999 Ft = 275 954 Ft/);
  assert.match(s, /Teszt Iskola/);
});

test('long stay falls back to inquiry with the original duration', () => {
  const result = T.calc({ students: 28, teachers: 3, nights: 5, month: 'maj' });
  assert.equal(result.status, 'extended');
  assert.match(T.summaryText(result), /Éjszakák: 5/);
});
