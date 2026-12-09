/* Osztálykirándulás 2027 – árkalkulátor (prototípus).
 * Csak számol: nem küld semmit, nem ír semmilyen rendszerbe.
 * Árforrás: mullerssiofok.hu/blog/osztalykirandulas (szállás 1/2/3 éj),
 * ~/Operations/templates/school-email/TEMPLATE.md (étkezés 14 év alatt / felett, pizza-workshop),
 * SecondBrain DECISIONS D052 (15 fő alatt egyedi ajánlat, vacsora ↔ pizza csere),
 * jóváhagyott ajánlatminta (visszatérő iskolai kedvezmény: osztályonként max. 2 tanár szállása ingyenes).
 */
(function (root) {
  'use strict';

  var PRICES = {
    room: { 1: 5999, 2: 4999, 3: 3999 },
    breakfast: {
      u14: { hagyomanyos: 1999, svedasztalos: 1999 },
      o14: { hagyomanyos: 1999, svedasztalos: 2999 }
    },
    meal: { u14: 2499, o14: 2999 },          // ebéd és vacsora, a kísérőknek is ugyanennyi
    pizza: { u14: 4999, o14: 6990, adult: 6990 },
    deposit: 30000,
    minClass: 15
  };

  // Kedvezményes időszakok 2027-ben: ápr. 1 – júl. 1. és szept. 1 – nov. 1.
  var MONTHS = [
    { id: 'apr', label: 'Április', ok: true },
    { id: 'maj', label: 'Május', ok: true },
    { id: 'jun', label: 'Június', ok: true },
    { id: 'szep', label: 'Szeptember', ok: true },
    { id: 'okt', label: 'Október', ok: true },
    { id: 'mas', label: 'Más hónap', ok: false }
  ];

  function int(v, min, max) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) n = 0;
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }

  function calc(input) {
    var i = input || {};
    var students = int(i.students, 0, 400);
    var teachers = int(i.teachers, 0, 40);
    var nights = int(i.nights, 1, 7);
    var age = i.age === 'o14' ? 'o14' : 'u14';
    var month = MONTHS.filter(function (m) { return m.id === i.month; })[0] || MONTHS[1];
    var people = students + teachers;
    var res = {
      students: students, teachers: teachers, people: people, nights: nights, age: age,
      month: month, lines: [], total: 0, status: 'ok', notes: []
    };

    if (people === 0) { res.status = 'empty'; return res; }
    if (people < PRICES.minClass) { res.status = 'small'; return res; }
    if (nights > 3) { res.status = 'extended'; return res; }
    if (!month.ok) { res.status = 'season'; return res; }

    function add(group, label, qty, times, unit, kind) {
      if (!qty || !times) return;
      var sum = qty * times * unit;
      res.lines.push({ group: group, label: label, qty: qty, times: times, unit: unit, sum: sum, kind: kind || 'cost' });
      res.total += sum;
    }

    var roomUnit = PRICES.room[nights];
    add('Szállás', 'Szállás (diákok és kísérők)', people, nights, roomUnit);
    if (i.secondClass && teachers > 0) {
      var free = Math.min(teachers, 2);
      add('Szállás', 'Visszatérő iskolai kedvezmény: ' + free + ' tanár szállása ingyenes', free, nights, -roomUnit, 'discount');
    }

    var bf = i.breakfast === 'svedasztalos' || i.breakfast === 'hagyomanyos' ? i.breakfast : 'none';
    if (bf !== 'none') {
      add('Étkezés', (bf === 'svedasztalos' ? 'Svédasztalos' : 'Hagyományos') + ' reggeli', people, nights, PRICES.breakfast[age][bf]);
    }

    var pizza = !!i.pizza;
    var dinners = i.dinner ? nights - (pizza ? 1 : 0) : 0;
    if (dinners > 0) add('Étkezés', 'Vacsora', people, dinners, PRICES.meal[age]);
    if (i.lunch) add('Étkezés', 'Ebéd (az érkezés utáni napokon)', people, nights, PRICES.meal[age]);

    if (pizza) {
      if (age === 'u14') {
        add('Program', 'Pizza-workshop (diákok, 14 év alatt)', students, 1, PRICES.pizza.u14);
        add('Program', 'Pizza-workshop (kísérők)', teachers, 1, PRICES.pizza.adult);
      } else {
        add('Program', 'Pizza-workshop', people, 1, PRICES.pizza.o14);
      }
      if (i.dinner) res.notes.push('A pizza-workshop egy vacsorát kivált: aznap a saját pizzájuk a vacsora.');
    }

    res.perPerson = Math.round(res.total / people);
    res.perStudent = students > 0 ? Math.round(res.total / students) : 0;
    res.deposit = PRICES.deposit;
    res.building = suggestBuilding(people);
    return res;
  }

  function suggestBuilding(people) {
    if (people <= 24) return { ids: ['M1', 'M2', 'M3'], text: 'Ekkora csoportnak mindhárom házunk megfelel, a Müller’s 2 is.' };
    if (people <= 60) return { ids: ['M1', 'M3'], text: 'Ekkora csoportot a Müller’s 1-ben vagy a Müller’s 3-ban várjuk.' };
    return { ids: ['M3'], text: 'Több osztálynak a Müller’s 3, a legnagyobb házunk a legjobb választás.' };
  }

  function ft(n) {
    var s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (n < 0 ? '−' : '') + s + ' Ft';
  }

  function summaryText(r, contact) {
    var c = contact || {};
    var L = [];
    L.push('Kedves Müller’s Panzió!');
    L.push('');
    L.push('Osztálykirándulásra kérnék ajánlatot 2027-re.');
    L.push('');
    if (c.preferredBuilding) L.push('Választott ház: ' + c.preferredBuilding);
    if (c.name) L.push('Kapcsolattartó: ' + c.name);
    if (c.school) L.push('Iskola: ' + c.school);
    if (c.email) L.push('E-mail: ' + c.email);
    if (c.phone) L.push('Telefon: ' + c.phone);
    L.push('Létszám: ' + r.students + ' diák + ' + r.teachers + ' kísérő (' + r.people + ' fő)');
    L.push('Életkor: ' + (r.age === 'u14' ? '14 év alatti diákok' : '14 éves vagy idősebb diákok'));
    L.push('Időszak: 2027. ' + r.month.label.toLowerCase() + (c.dates ? ' (' + c.dates + ')' : ''));
    L.push('Éjszakák: ' + r.nights);
    if (r.status === 'ok') {
      L.push('');
      L.push('Az oldalon kiszámolt tájékoztató ár:');
      r.lines.forEach(function (l) {
        L.push('- ' + l.label + ': ' + l.qty + ' fő × ' + l.times + ' × ' + ft(l.unit) + ' = ' + ft(l.sum));
      });
      L.push('Összesen: ' + ft(r.total) + ' (átlagosan ' + ft(r.perPerson) + '/fő)');
    } else if (r.status === 'small') {
      L.push('(15 fő alatti csoport: egyedi ajánlatot kérek.)');
    } else if (r.status === 'extended') {
      L.push('(Három éjszakánál hosszabb útra egyedi ajánlatot kérek.)');
    } else if (r.status === 'season') {
      L.push('(A kedvezményes időszakon kívüli időpont: egyedi ajánlatot kérek.)');
    }
    if (c.note) { L.push(''); L.push('Megjegyzés: ' + c.note); }
    L.push('');
    L.push('Köszönöm!');
    return L.join('\n');
  }

  var api = { PRICES: PRICES, MONTHS: MONTHS, calc: calc, ft: ft, summaryText: summaryText, suggestBuilding: suggestBuilding };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.OsztalyTervezo = api;
})(this);
