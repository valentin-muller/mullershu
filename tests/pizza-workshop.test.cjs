const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../blog/pizza-workshop/pizza-workshop.js');
const T = require('../osztalykirandulas/tervezo.js');
const html = fs.readFileSync(path.join(__dirname, '../blog/pizza-workshop/index.html'), 'utf8').replace(/\u00a0/g, ' ');

test('az árak Valentin 2026-12-23-i döntése szerint', () => {
  assert.deepEqual(P.PRICES, { guest: { young: 4999, older: 6999 }, classOut: { young: 5999, older: 7999 }, out: { older: 8999 } });
});

test('az itt megszállók ára megegyezik az osztálykirándulás kalkulátorával, és minden ár ott áll az oldalon', () => {
  assert.deepEqual([P.PRICES.guest.young, P.PRICES.guest.older, P.PRICES.guest.older],
    [T.PRICES.pizza.u14, T.PRICES.pizza.o14, T.PRICES.pizza.adult]);
  const onPage = [...html.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/(\d \d{3})(?=(<\/strong>)? Ft\/fő)/g)].map(m => +m[1].replace(' ', ''));
  const ours = Object.values(P.PRICES).flatMap(tier => Object.values(tier));
  assert.deepEqual([...new Set(onPage)].sort(), [...ours].sort());
  const text = part => part.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const ours14 = '6 999 Ft/fő 14 év alatt 4 999 Ft/fő Az ár a nálunk megszálló vendégeknek szól.';
  assert.equal(text(html.match(/<div class="price-paper">[\s\S]*?<\/div>/)[0]), ours14);
  assert.equal(text(html.match(/<div class="prices">[\s\S]*?<\/div>/)[0]), ours14);
  assert.ok(html.indexOf('class="questions') > html.indexOf('class="details'), 'a kérdések az ársáv után jönnek');
  assert.equal(html.match(/assets\/nyil-/g).length, 3);
  // Külsős ár csak a kérdésnél áll
  const outside = html.match(/<dt>Külsősként is jöhetünk\?<\/dt><dd>([\s\S]*?)<\/dd>/)[1];
  assert.match(outside, /8 999 Ft\/fő, osztályoknak 7 999 Ft\/fő, a 14 év alatti diákoknak 5 999 Ft\/fő/);
  assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(outside, ''), /[78] 999|5 999/);
  assert.match(html, /<strong>6 999 Ft\/fő<\/strong><span>nálunk megszállóknak<\/span>/);
  assert.doesNotMatch(html, /<del>|Eredeti ár/);
});

test('a strukturált adat ugyanazokat az árakat mondja', () => {
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const service = graph.find(node => node['@type'] === 'Service');
  assert.deepEqual(service.offers.map(offer => [offer.name, offer.price]), [
    ['Nálunk megszálló csoportnak, fejenként', 6999], ['Nálunk megszálló csoportnak, 14 év alatt, fejenként', 4999],
    ['Máshol megszálló osztálynak, fejenként', 7999], ['Máshol megszálló osztálynak, 14 év alatt, fejenként', 5999],
    ['Más külsős csoportnak, fejenként', 8999]
  ]);
  assert.equal(graph.some(node => /FAQPage|Review|AggregateRating/.test(node['@type'])), false);
});

test('az ár a két első válaszból adódik', () => {
  const people = { young: '24', older: '', adults: '2' };
  for (const stay of ['booked', 'lodging']) assert.equal(P.calc({ group: 'class', stay, ...people }).total, 24 * 4999 + 2 * 6999);
  const outside = P.calc({ group: 'class', stay: 'none', ...people });
  assert.equal(outside.total, 24 * 5999 + 2 * 7999);
  assert.deepEqual(outside.parts, ['24 fő × 5 999 Ft', '2 fő × 7 999 Ft']);
  assert.equal(P.calc({ group: 'company', stay: 'booked', young: '3', older: '10' }).total, 3 * 4999 + 10 * 6999);
  for (const group of ['company', 'family']) assert.equal(P.calc({ group, stay: 'none', older: '12' }).total, 12 * 8999);
});

test('válasz vagy létszám nélkül nincs összeg', () => {
  for (const input of [{ older: '20' }, { group: 'class', older: '20' }, { stay: 'none', older: '20' }, { group: 'class', stay: 'none' },
    { group: 'class', stay: 'booked', young: '-3', older: 'x' }]) {
    assert.equal(P.calc(input).status, 'empty');
    assert.doesNotMatch(P.letter(input), /kiszámolt ár/);
  }
});

test('a levél és a tárgy követi a válaszokat', () => {
  const school = { group: 'class', stay: 'booked', who: ' Minta\nIskola ', dates: 'május 24–26.', young: '24', older: '3', adults: '2' };
  assert.equal(P.subject(school), 'Pizza-workshop – osztály, már foglaltunk');
  assert.match(P.letter(school), /Csoport: osztály\nSzállás: már foglaltunk Önöknél\nIskola neve: Minta Iskola\n/);
  assert.match(P.letter(school), /24 fő × 4 999 Ft \+ 5 fő × 6 999 Ft = 154 971 Ft/);
  assert.equal(P.subject({ group: 'class', stay: 'lodging' }), 'Pizza-workshop – osztály, szállással együtt');
  assert.equal(P.subject({ group: 'company', stay: 'none' }), 'Pizza-workshop – külsős cég, szállás nélkül');
  assert.equal(P.subject({ group: 'family', stay: 'none' }), 'Pizza-workshop – külsős társaság, szállás nélkül');
  assert.equal(P.subject({ stay: 'none' }), 'Pizza-workshop – külsős csoport, szállás nélkül');
  const outside = P.letter({ group: 'company', stay: 'none', who: 'Minta Kft.', older: '12' });
  assert.match(outside, /Cég neve: Minta Kft\.\n/);
  assert.match(outside, /nem Önöknél szállunk meg/);
  assert.match(outside, /Létszám: 12 fő\n/);
  assert.doesNotMatch(outside, /14 év|Iskola|Kísérők/);
});

test('a szülői üzenet ára a szálláshoz igazodik', () => {
  assert.match(P.parentsPrice({ group: 'class', stay: 'booked' }), /4 999 Ft\/fő, 14 évtől 6 999 Ft\/fő/);
  assert.match(P.parentsPrice({ group: 'class', stay: 'none' }), /5 999 Ft\/fő, 14 évtől 7 999 Ft\/fő/);
  assert.equal(P.parentsPrice({ group: 'class' }), '');
});

test('a JavaScript nélküli gomb ugyanazt az üres levelet nyitja', () => {
  const href = html.match(/data-mail href="([^"]+)"/)[1].replace(/&amp;/g, '&');
  assert.equal(new URL(href).searchParams.get('body'), new URL(P.mailto({})).searchParams.get('body'));
  assert.equal(new URL(href).searchParams.get('subject'), new URL(P.mailto({})).searchParams.get('subject'));
});
