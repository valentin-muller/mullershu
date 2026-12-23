/* Pizza-workshop: az időpontkérő levél és a szülői üzenet segédje.
 * Semmit nem küld és nem tárol: a látogató saját levelezőjét nyitja meg, vagy szöveget másol.
 * Az árak ugyanazok, mint az osztálykirándulás kalkulátorában (tests/pizza-workshop.test.cjs ellenőrzi). */
(function (root) {
  'use strict';

  var MAIL = 'mullers106@gmail.com';
  var PRICES = { young: 4999, older: 6990, adult: 6990, minClass: 15 };

  function count(value, max) {
    var n = parseInt(value, 10);
    return isFinite(n) && n > 0 ? Math.min(n, max) : 0;
  }
  function ft(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft'; }

  function calc(input) {
    var r = { young: count(input.young, 999), older: count(input.older, 999), adults: count(input.adults, 999) };
    r.people = r.young + r.older + r.adults;
    r.total = r.young * PRICES.young + r.older * PRICES.older + r.adults * PRICES.adult;
    r.status = r.people === 0 ? 'empty' : r.people < PRICES.minClass ? 'small' : 'ok';
    var full = r.older + r.adults;
    r.parts = [];
    if (r.young) r.parts.push(r.young + ' fő × ' + ft(PRICES.young));
    if (full) r.parts.push(full + ' fő × ' + ft(PRICES.older));
    return r;
  }

  function line(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
  function letter(input) {
    var r = calc(input);
    var who = function (n) { return n ? n + ' fő' : ''; };
    var rows = [
      "Kedves Müller's Csapat!", '',
      'Pizza-workshopra kérnék időpontot és ajánlatot.', '',
      'Iskola neve: ' + line(input.school),
      'Lehetséges időpontok: ' + line(input.dates),
      'Diákok 14 év alatt: ' + who(r.young),
      'Diákok 14 évtől: ' + who(r.older),
      'Kísérők: ' + who(r.adults),
      'Ételallergia, különleges étrend: '
    ];
    if (r.status === 'ok') rows.push('', 'Az oldalon kiszámolt ár: ' + r.parts.join(' + ') + ' = ' + ft(r.total));
    rows.push('', 'Üdvözlettel:', '');
    return rows.join('\n');
  }
  function mailto(input) {
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Pizza-workshop – időpont és ajánlat') +
      '&body=' + encodeURIComponent(letter(input).replace(/\n/g, '\r\n'));
  }

  if (typeof module === 'object' && module.exports) { module.exports = { PRICES: PRICES, calc: calc, letter: letter, mailto: mailto, ft: ft }; return; }

  var find = function (selector) { return document.querySelector(selector); };

  // Időpontkérő levél
  var form = find('[data-letter]'), mail = find('[data-mail]'), sum = find('[data-sum]');
  var copyBlock = find('[data-copy-block]'), text = find('[data-letter-text]');
  var copyStatus = find('[data-copy-status]'), emptySum = sum.textContent, waiting;
  function read() {
    var data = {};
    ['school', 'dates', 'young', 'older', 'adults'].forEach(function (name) { data[name] = form.elements[name].value; });
    return data;
  }
  function render() {
    var data = read();
    mail.href = mailto(data);
    text.value = letter(data);
    copyStatus.textContent = '';
    // Az összeg a beírás végén frissül, hogy a képernyőolvasó ne minden számjegynél szólaljon meg.
    clearTimeout(waiting);
    waiting = setTimeout(showSum, 450);
  }
  function showSum() {
    var r = calc(read());
    if (r.status === 'ok') {
      sum.textContent = '';
      var total = document.createElement('strong');
      total.textContent = ft(r.total);
      sum.append('A workshop ára az egész osztálynak: ', total, ' ' + r.parts.join(' + '));
    } else sum.textContent = r.status === 'small' ? '15 fő alatt egyedi ajánlatot küldünk.' : emptySum;
  }
  form.hidden = false;
  copyBlock.hidden = false;
  form.addEventListener('input', render);
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  // Visszalépéskor a böngésző visszatöltheti a mezőket.
  root.addEventListener('pageshow', render);
  render();

  function copy(value, status, fallback) {
    var failed = function () { status.textContent = 'A másolás nem sikerült. Jelöljék ki a szöveget, és másolják kézzel.'; fallback(); };
    if (!navigator.clipboard) { failed(); return; }
    navigator.clipboard.writeText(value).then(function () { status.textContent = 'Kimásolva, már csak be kell illeszteni.'; }, failed);
  }
  find('[data-copy]').addEventListener('click', function () {
    copy(text.value, copyStatus, function () { text.hidden = false; text.focus(); text.select(); });
  });

  // Szülői üzenet: telefonon a megosztás nyílik meg, máshol vágólapra kerül.
  var share = find('[data-share]'), shareStatus = find('[data-share-status]'), message = find('#szuloi-uzenet');
  var messageText = Array.prototype.map.call(message.querySelectorAll('p'), function (p) { return line(p.textContent); }).join('\n\n');
  var native = typeof navigator.share === 'function' && root.matchMedia('(pointer: coarse)').matches;
  function copyMessage() {
    copy(messageText, shareStatus, function () { root.getSelection().selectAllChildren(message); });
  }
  if (native) share.textContent = 'Továbbküldöm a szülőknek';
  share.hidden = false;
  share.addEventListener('click', function () {
    if (!native) { copyMessage(); return; }
    navigator.share({ text: messageText }).catch(function (error) { if (error.name !== 'AbortError') copyMessage(); });
  });

  // Telefonos alsó gomb: a felső gomb után jelenik meg, az időpontkérőnél eltűnik.
  var dock = find('[data-dock]'), top = find('.hero-action'), contact = find('#idopont');
  if ('IntersectionObserver' in root) {
    var passed = false, arrived = false;
    var update = function () { dock.classList.toggle('on', passed && !arrived); };
    new IntersectionObserver(function (entries) { var e = entries[entries.length - 1]; passed = !e.isIntersecting && e.boundingClientRect.top < 0; update(); }).observe(top);
    new IntersectionObserver(function (entries) { var e = entries[entries.length - 1]; arrived = e.isIntersecting || e.boundingClientRect.top < 0; update(); }).observe(contact);
  }
})(typeof window === 'undefined' ? this : window);
