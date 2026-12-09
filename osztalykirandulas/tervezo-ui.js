/* Árkalkulátor felülete – mindkét irány ugyanezt használja. Nem küld semmit:
 * az „ajánlatkérés” csak összefoglalót mutat, és megnyitja a látogató levelezőjét (mailto). */
(function () {
  'use strict';
  var T = window.OsztalyTervezo;
  var form = document.querySelector('[data-tervezo]');
  if (!T || !form) return;
  var out = document.querySelector('[data-tervezo-out]');
  var totals = document.querySelectorAll('[data-tervezo-total]');
  var subs = document.querySelectorAll('[data-tervezo-sub]');
  var dialog = document.querySelector('[data-tervezo-dialog]');
  var MAIL = 'mullers106@gmail.com';
  var last = null;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function val(name) {
    var el = form.elements[name];
    if (!el) return undefined;
    if (el.type === 'checkbox') return el.checked;
    return el.value;
  }
  function read() {
    return {
      students: val('students'), teachers: val('teachers'), age: val('age'), month: val('month'),
      nights: val('nights') || form.dataset.requestedNights, breakfast: val('breakfast'), dinner: val('dinner'), lunch: val('lunch'),
      pizza: val('pizza'), secondClass: val('secondClass')
    };
  }

  function render() {
    var r = T.calc(read());
    last = r;
    var html = '';
    var totalText = '—', subText = '';
    if (r.status === 'empty') {
      html = '<p class="t-msg">Adja meg a létszámot, és itt azonnal megjelenik az ár.</p>';
    } else if (r.status === 'small') {
      html = '<div class="t-msg t-msg--warm"><strong>Kisebb csoportot is szívesen fogadunk.</strong> Hivatalosan 15 főtől számolunk osztályárat. Ennél kisebb csoportnak egyedi, kedvezményes ajánlatot küldünk, ami nem sokban tér el az osztályártól. Írja meg az időpontot és a létszámot, és a pizza-workshopot is javasoljuk hozzá.</div>';
      totalText = 'Egyedi ajánlat'; subText = '15 fő alatt';
    } else if (r.status === 'extended') {
      html = '<p>Három éjszakánál hosszabb útra egyedi ajánlatot készítünk.</p>';
      totalText = 'Egyedi ajánlat'; subText = r.nights + ' éj';
    } else if (r.status === 'season') {
      html = '<div class="t-msg t-msg--warm"><strong>Ebben az időszakban egyedi ajánlatot küldünk.</strong> A kedvezményes osztálykirándulási árak 2027. április 1. és július 1., valamint szeptember 1. és november 1. között érvényesek.</div>';
      totalText = 'Egyedi ajánlat'; subText = 'időszakon kívül';
    } else {
      var groups = {};
      r.lines.forEach(function (l) { (groups[l.group] = groups[l.group] || []).push(l); });
      html += '<table class="t-table"><caption class="sr-only">Árkalkuláció</caption><tbody>';
      Object.keys(groups).forEach(function (g) {
        html += '<tr class="t-group"><th colspan="2" scope="rowgroup">' + esc(g) + '</th></tr>';
        groups[g].forEach(function (l) {
          var unitWord = l.group === 'Szállás' ? (l.times === 1 ? 'éj' : 'éj') : 'alkalom';
          html += '<tr class="' + (l.kind === 'discount' ? 't-discount' : '') + '"><td><span class="t-label">' + esc(l.label) + '</span><span class="t-calc">' +
            l.qty + ' fő × ' + l.times + ' ' + unitWord + ' × ' + T.ft(Math.abs(l.unit)) + '</span></td><td class="t-sum">' + T.ft(l.sum) + '</td></tr>';
        });
      });
      html += '<tr class="t-total"><td>Összesen</td><td class="t-sum">' + T.ft(r.total) + '</td></tr></tbody></table>';
      html += '<ul class="t-facts">' +
        '<li><strong>' + T.ft(r.perPerson) + '</strong> egy főre átlagosan</li>' +
        (r.teachers > 0 && r.students > 0 ? '<li><strong>' + T.ft(r.perStudent) + '</strong> egy diákra, ha a kísérők költségét is a diákok osztják el</li>' : '') +
        '<li>Idegenforgalmi adót osztálykirándulás esetén sem a diákok, sem a kísérő pedagógusok után nem kell fizetni.</li>' +
        '<li>' + esc(r.building.text) + '</li>' +
        r.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') +
        '</ul>';
      totalText = T.ft(r.total);
      subText = r.people + ' fő · ' + r.nights + ' éj' + (r.students > 0 ? ' · ' + T.ft(r.perStudent) + '/diák' : '');
    }
    out.innerHTML = html;
    totals.forEach(function (el) { el.textContent = totalText; });
    subs.forEach(function (el) { el.textContent = subText; });
    form.querySelectorAll('[data-show-when]').forEach(function (el) {
      var cond = el.getAttribute('data-show-when').split('=');
      el.hidden = val(cond[0]) !== cond[1];
    });
  }

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', function (e) { e.preventDefault(); openDialog(); });
  form.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.getAttribute('data-step').split(':');
      var el = form.elements[p[0]];
      var n = (parseInt(el.value, 10) || 0) + parseInt(p[1], 10);
      el.value = Math.max(parseInt(el.min || '0', 10), Math.min(parseInt(el.max || '999', 10), n));
      render();
    });
  });

  function contact() {
    if (!dialog) return {};
    var f = dialog.querySelector('form');
    return {
      name: f.elements.name.value.trim(), school: f.elements.school.value.trim(), email: f.elements.email.value.trim(),
      preferredBuilding: f.elements.preferredBuilding ? f.elements.preferredBuilding.value : '',
      phone: f.elements.phone.value.trim(), dates: f.elements.dates.value.trim(), note: f.elements.note.value.trim()
    };
  }
  function updateSummary() {
    if (!dialog || !last) return;
    var txt = T.summaryText(last, contact());
    dialog.querySelector('[data-summary]').textContent = txt;
    var subject = 'Osztálykirándulás 2027 – ajánlatkérés (' + last.people + ' fő, ' + last.month.label.toLowerCase() + ', ' + last.nights + ' éj)';
    dialog.querySelector('[data-mailto]').href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(txt);
  }
  function openDialog() {
    if (!dialog) return;
    render();
    updateSummary();
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  }
  document.querySelectorAll('[data-tervezo-cta]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (b.tagName === 'A') e.preventDefault();
      if (last && last.status === 'empty') { var s = form.elements.students; s.focus(); return; }
      openDialog();
    });
  });
  if (dialog) {
    dialog.querySelector('form').addEventListener('input', updateSummary);
    dialog.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { dialog.close ? dialog.close() : dialog.removeAttribute('open'); }); });
    var copy = dialog.querySelector('[data-copy]');
    if (copy) copy.addEventListener('click', function () {
      var txt = dialog.querySelector('[data-summary]').textContent;
      var done = function () { copy.textContent = 'Kimásolva ✓'; setTimeout(function () { copy.textContent = 'Szöveg másolása'; }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, function () { copy.textContent = 'Jelölje ki és másolja'; });
      else copy.textContent = 'Jelölje ki és másolja';
    });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
  }

  // Mintaprogram- és GYIK-fülek (mindkét irányban)
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = list.querySelectorAll('[role="tab"]');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on);
          t.tabIndex = on ? 0 : -1;
          document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        });
      });
      tab.addEventListener('keydown', function (e) {
        var arr = Array.prototype.slice.call(tabs), i = arr.indexOf(tab);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var n = arr[(i + (e.key === 'ArrowRight' ? 1 : -1) + arr.length) % arr.length];
          n.focus(); n.click();
        }
      });
    });
  });

  render();
})();
