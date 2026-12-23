const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../blog/pizza-workshop/pizza-workshop.js');
const T = require('../osztalykirandulas/tervezo.js');
const html = fs.readFileSync(path.join(__dirname, '../blog/pizza-workshop/index.html'), 'utf8').replace(/\u00a0/g, ' ');

test('az árak megegyeznek az osztálykirándulás kalkulátorával és az oldal szövegével', () => {
  assert.deepEqual([P.PRICES.young, P.PRICES.older, P.PRICES.adult, P.PRICES.minClass],
    [T.PRICES.pizza.u14, T.PRICES.pizza.o14, T.PRICES.pizza.adult, T.PRICES.minClass]);
  for (const price of [P.PRICES.young, P.PRICES.older]) assert.ok(html.includes(P.ft(price).replace(' Ft', '')));
});

test('osztályra számolt összeg', () => {
  const r = P.calc({ young: '24', older: '', adults: '2' });
  assert.equal(r.status, 'ok');
  assert.equal(r.total, 24 * 4999 + 2 * 6990);
  assert.deepEqual(r.parts, ['24 fő × 4 999 Ft', '2 fő × 6 990 Ft']);
  assert.equal(P.calc({ young: '5', older: '4', adults: '1' }).status, 'small');
  assert.equal(P.calc({ young: '-3', older: 'x', adults: '' }).status, 'empty');
});

test('a levél csak a megadott adatokat tartalmazza, 15 fő alatt ár nélkül', () => {
  const full = P.letter({ school: ' Minta\nIskola ', dates: 'május 24–26.', young: '24', older: '3', adults: '2' });
  assert.match(full, /Iskola neve: Minta Iskola\n/);
  assert.match(full, /24 fő × 4 999 Ft \+ 5 fő × 6 990 Ft = 154 926 Ft/);
  assert.doesNotMatch(P.letter({ young: '8', adults: '1' }), /kiszámolt ár/);
});

test('a JavaScript nélküli gomb ugyanazt az üres levelet nyitja', () => {
  const href = html.match(/data-mail href="([^"]+)"/)[1].replace(/&amp;/g, '&');
  assert.equal(new URL(href).searchParams.get('body'), new URL(P.mailto({})).searchParams.get('body'));
  assert.equal(new URL(href).searchParams.get('subject'), new URL(P.mailto({})).searchParams.get('subject'));
});
