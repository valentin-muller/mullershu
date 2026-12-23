/* Pizza-workshop: az időpontkérő levél és a szülői üzenet segédje.
 * Semmit nem küld és nem tárol: a látogató saját levelezőjét nyitja meg, vagy szöveget másol.
 * Az itt megszállók ára ugyanaz, mint az osztálykirándulás kalkulátorában (tests/pizza-workshop.test.cjs ellenőrzi). */
(function (root) {
  'use strict';

  var MAIL = 'mullers106@gmail.com';
  // guest: nálunk száll meg; classOut: osztály, amely máshol száll meg; out: más külsős csoport (külön gyerekár nincs)
  var PRICES = {
    guest: { young: 4999, older: 6990 },
    classOut: { young: 5999, older: 7990 },
    out: { older: 8990 }
  };
  var GROUPS = {
    'class': { text: 'osztály', subject: 'osztály', who: 'Iskola neve' },
    company: { text: 'cég', subject: 'cég', who: 'Cég neve' },
    family: { text: 'család, barátok', subject: 'társaság', who: 'Kapcsolattartó neve' }
  };
  var STAYS = {
    booked: { text: 'már foglaltunk Önöknél', subject: 'már foglaltunk' },
    lodging: { text: 'szállást is kérünk', subject: 'szállással együtt' },
    none: { text: 'nem Önöknél szállunk meg, csak a workshopra jönnénk', subject: 'szállás nélkül' }
  };

  function count(value, max) {
    var n = Math.floor(Number(value));
    return isFinite(n) && n > 0 ? Math.min(n, max) : 0;
  }
  function ft(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft'; }

  function tier(input) {
    if (input.stay === 'booked' || input.stay === 'lodging') return 'guest';
    if (input.stay !== 'none' || !GROUPS[input.group]) return '';
    return input.group === 'class' ? 'classOut' : 'out';
  }
  // Mely létszámmezők látszanak, és mi a nevük. Csak a látható mező számít bele az árba.
  function fields(input) {
    if (input.group === 'class') return { young: 'Diákok 14 év alatt', older: 'Diákok 14 évtől', adults: 'Kísérők' };
    if (tier(input) === 'out') return { older: 'Létszám' };
    return { young: '14 év alatt', older: '14 évtől' };
  }

  function calc(input) {
    var shown = fields(input), r = { tier: tier(input), parts: [], total: 0 };
    ['young', 'older', 'adults'].forEach(function (name) { r[name] = shown[name] ? count(input[name], 999) : 0; });
    r.people = r.young + r.older + r.adults;
    r.status = r.people && r.tier ? 'ok' : 'empty';
    if (r.status === 'empty') return r;
    var price = PRICES[r.tier], full = r.older + r.adults;
    if (r.young) r.parts.push(r.young + ' fő × ' + ft(price.young));
    if (full) r.parts.push(full + ' fő × ' + ft(price.older));
    r.total = (r.young ? r.young * price.young : 0) + full * price.older;
    return r;
  }

  function line(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
  function letter(input) {
    var r = calc(input), shown = fields(input), group = GROUPS[input.group], stay = STAYS[input.stay];
    var rows = [
      "Kedves Müller's Csapat!", '',
      'Pizza-workshopra kérnék időpontot és ajánlatot.', '',
      group ? 'Csoport: ' + group.text : 'Csoport (osztály, cég, család vagy barátok): ',
      stay ? 'Szállás: ' + stay.text : 'Szállás (már foglaltunk Önöknél, szállást is kérünk, vagy csak a workshopra jönnénk): ',
      (group ? group.who : 'Iskola, cég vagy kapcsolattartó neve') + ': ' + line(input.who),
      'Lehetséges időpontok: ' + line(input.dates)
    ];
    ['young', 'older', 'adults'].forEach(function (name) {
      if (shown[name]) rows.push(shown[name] + ': ' + (r[name] ? r[name] + ' fő' : ''));
    });
    rows.push('Ételallergia, gluténmentes tészta, különleges étrend: ');
    if (r.status === 'ok') rows.push('', 'Az oldalon kiszámolt ár: ' + r.parts.join(' + ') + ' = ' + ft(r.total));
    rows.push('', 'Üdvözlettel:', '');
    return rows.join('\n');
  }
  // A tárgyból a beérkezéskor azonnal látszik, ki jön, és hogy külsős-e.
  function subject(input) {
    var group = GROUPS[input.group], stay = STAYS[input.stay];
    if (!group && !stay) return 'Pizza-workshop – időpont és ajánlat';
    return 'Pizza-workshop – ' + (input.stay === 'none' ? 'külsős ' : '') + (group ? group.subject : 'csoport') + (stay ? ', ' + stay.subject : '');
  }
  function mailto(input) {
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject(input)) +
      '&body=' + encodeURIComponent(letter(input).replace(/\n/g, '\r\n'));
  }
  function parentsPrice(input) {
    var price = PRICES[tier(input)];
    return price && price.young ? 'Az ára 14 év alatt ' + ft(price.young) + '/fő, 14 évtől ' + ft(price.older) + '/fő.' : '';
  }

  if (typeof module === 'object' && module.exports) { module.exports = { PRICES: PRICES, calc: calc, letter: letter, subject: subject, mailto: mailto, parentsPrice: parentsPrice, ft: ft }; return; }

  var find = function (selector) { return document.querySelector(selector); };

  // Időpontkérő levél
  var form = find('[data-letter]'), mail = find('[data-mail]'), sum = find('[data-sum]');
  var copyBlock = find('[data-copy-block]'), text = find('[data-letter-text]');
  var copyStatus = find('[data-copy-status]'), emptySum = sum.textContent, waiting;
  var share = find('[data-share]'), shareStatus = find('[data-share-status]'), message = find('#szuloi-uzenet');
  var parents = find('[data-parents]'), parentsPriceText = find('[data-parents-price]');
  function read() {
    var data = {};
    ['group', 'stay', 'who', 'dates', 'young', 'older', 'adults'].forEach(function (name) { data[name] = form.elements[name].value; });
    return data;
  }
  var typed;
  function remember() {
    typed = {};
    ['young', 'older', 'adults'].forEach(function (name) {
      var field = form.elements[name];
      if (Number(field.value) > 999) field.value = 999;
      typed[name] = field.value;
    });
  }
  function showFields() {
    var data = read(), shown = fields(data), group = GROUPS[data.group];
    // Amelyik mező eltűnik, annak a létszáma a közös mezőben jelenik meg. Visszaváltáskor a beírt bontás tér vissza.
    var moved = 0;
    ['young', 'adults'].forEach(function (name) {
      if (!shown[name]) moved += count(typed[name], 999);
      form.elements[name].value = shown[name] ? typed[name] : '';
      find('[data-field="' + name + '"]').hidden = !shown[name];
    });
    form.elements.older.value = moved ? Math.min(count(typed.older, 999) + moved, 999) : typed.older;
    if (shown.young) find('[data-label="young"]').textContent = shown.young;
    find('[data-label="older"]').textContent = shown.older;
    find('[data-label="who"]').textContent = group ? group.who : 'Kapcsolattartó neve';
    form.elements.who.autocomplete = data.group === 'class' || data.group === 'company' ? 'organization' : 'name';
    parents.hidden = data.group !== 'class';
    parentsPriceText.textContent = parentsPrice(data);
    shareStatus.textContent = '';
  }
  function render() {
    showFields();
    var data = read();
    mail.href = mailto(data);
    text.value = letter(data);
    copyStatus.textContent = '';
    // Az összeg a beírás végén frissül, hogy a képernyőolvasó ne minden számjegynél szólaljon meg.
    clearTimeout(waiting);
    waiting = setTimeout(showSum, 450);
  }
  function showSum() {
    var data = read(), r = calc(data);
    if (r.status !== 'ok') { sum.textContent = emptySum; return; }
    sum.textContent = '';
    var total = document.createElement('strong');
    total.textContent = ft(r.total);
    sum.append('A workshop ára az egész ' + (data.group === 'class' ? 'osztálynak' : 'csoportnak') + ': ', total, ' ' + r.parts.join(' + '));
  }
  form.hidden = false;
  copyBlock.hidden = false;
  form.addEventListener('input', function (event) {
    if (event.target.type === 'number') remember();
    render();
  });
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  // Visszalépéskor a böngésző visszatöltheti a mezőket.
  root.addEventListener('pageshow', function (event) {
    if (!event.persisted) remember();
    render();
  });
  remember();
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
  function messageText() {
    return Array.prototype.map.call(message.querySelectorAll('p'), function (p) { return line(p.textContent); }).join('\n\n');
  }
  var native = typeof navigator.share === 'function' && root.matchMedia('(pointer: coarse)').matches;
  function copyMessage() {
    copy(messageText(), shareStatus, function () { root.getSelection().selectAllChildren(message); });
  }
  if (native) share.textContent = 'Továbbküldöm a szülőknek';
  share.addEventListener('click', function () {
    if (!native) { copyMessage(); return; }
    navigator.share({ text: messageText() }).catch(function (error) { if (error.name !== 'AbortError') copyMessage(); });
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
