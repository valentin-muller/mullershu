import { mode } from './trip-config.js';
import { $, action, addDays, api, date, deadline, el, ft, stash } from './trip-api.js';
import { teacherFlow } from './teacher.js';

const entry = window.consumeSchoolEntry();
const frm = $('trip-search'), f = frm.elements;
const invitation = {};
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest' }).format(new Date());
const horizon = addDays(today, 400);
const bands = { free: 'Van hely', tight: 'Szűkös', full: 'Telt' };
const photos = { M1: 'm1-udvar', M2: 'm2-haz', M3: 'm3-terasz' };
const cohort = { pupils: 'Diákok', 'pupils-1': 'Fiúk', 'pupils-2': 'Lányok', teachers: 'Tanárok', 'teachers-1': 'Tanár urak', 'teachers-2': 'Tanárnők' };
let version = 0, expireTimer, expires = 0, selected;
function attribution(campaign = entry) {
  let analyticsConsent = false;
  try { analyticsConsent = localStorage.getItem('mullers_cookie_consent_v1') === 'accepted'; } catch { /* Optional. */ }
  const utm = { ...campaign.utm, analyticsConsent };
  if (analyticsConsent && campaign.campaignId) utm.id = campaign.campaignId;
  const ga = analyticsConsent && document.cookie.match(/(?:^|;\s*)_ga=GA\d+\.\d+\.(\d{1,20}\.\d{1,20})(?:;|$)/);
  if (ga) utm.gaClientId = ga[1];
  return utm;
}
const teacher = teacherFlow({ invitation, entry: { attribution, campaign: { utm: entry.utm, campaignId: entry.campaignId } }, restoreSearch: input => {
  f.pupils.value = input.pupils; f.teachers.value = input.teachers;
  f.girls.value = input.split?.pupils?.[1] ?? ''; f.women.value = input.split?.teachers?.[1] ?? '';
  if (input.meals) {
    f.age.value = input.meals.age; f.breakfast.value = input.meals.breakfast;
    for (const key of ['lunch','dinner','pizza']) f[key].checked = input.meals[key];
  }
  setDates(input.from, input.to); syncFallback();
}, onTaken: async () => {
  await search(); $('search-status').textContent = 'Közben megváltozott a szabad helyek száma. Válasszon a friss találatokból.';
}, onSuccess: receipt => {
  invalidate(); $('idopont').hidden = true; $('receipt').hidden = false;
  $('receipt-text').textContent = 'Az előjegyzés azonosítója ' + receipt.holdId + '. Az előleg határideje ' + deadline(receipt.expiresAt) + '.';
  for (const link of document.querySelectorAll('.top .pill,.hero-cta .btn')) {
    link.href = '#receipt'; link.textContent = 'Az előjegyzésem';
  }
  $('receipt-title').focus();
}});
function invalidate(message = '') {
  version++; clearTimeout(expireTimer); selected = null; expires = 0;
  $('cards').replaceChildren(); $('results').hidden = true; $('search-status').textContent = message;
  if ($('house').open) $('house').close();
}
function checkFresh() {
  if (expires && Date.now() >= expires) invalidate('A korábbi találatok elévültek. Kérje le újra a szabad házakat.');
}
function dateBounds() {
  f.from.min = today; f.from.max = addDays(horizon, -1);
  f.to.min = addDays(f.from.value || today, 1);
  f.to.max = f.from.value ? [addDays(f.from.value, 7), horizon].sort()[0] : horizon;
  if (f.from.value && (!f.to.value || f.to.value < f.to.min || f.to.value > f.to.max)) f.to.value = f.to.min;
  f.alternative.min = today; f.alternative.max = addDays(horizon, -Math.max(1, (Date.parse(f.to.value) - Date.parse(f.from.value)) / 86400000 || 1));
  f.girls.max = f.pupils.value; f.women.max = f.teachers.value;
}
function party() { return { from: f.from.value, to: f.to.value, pupils: Number(f.pupils.value), teachers: Number(f.teachers.value) }; }
function meals() {
  return { age: f.age.value, breakfast: f.breakfast.value, lunch: f.lunch.checked, dinner: f.dinner.checked, pizza: f.pizza.checked };
}
function split() {
  const value = {};
  if (f.girls.value !== '') value.pupils = [+f.pupils.value - +f.girls.value, +f.girls.value];
  if (f.women.value !== '') value.teachers = [+f.teachers.value - +f.women.value, +f.women.value];
  return Object.keys(value).length ? { split: value } : {};
}
function range(from, to) { return date(from) + ' – ' + date(to); }
function setDates(from, to) { f.from.value = from; f.to.value = to; dateBounds(); }
function estimate(input) {
  const args = { ...input, ...(invitation.school ? { schoolOmId: invitation.school.omId, returning: true } : {}) };
  return api('quote', { body: args, proof: invitation.proof }).then(q => {
    if (!Number.isSafeInteger(q.perPupilHuf) || !Number.isSafeInteger(q.totalHuf) || q.totalHuf < 1 ||
        !Array.isArray(q.lines) || !q.signature || !q.quoteId || !(Date.parse(q.validUntil) > Date.now())) throw Error('quote');
    return q;
  }).catch(error => {
    if (error.status === 422) return null;
    throw error;
  });
}
function list(values) { const node = el('ul'); node.append(...values.map(v => el('li', v))); return node; }
function heading(title, content) { const node = el('section'); node.append(el('h3', title), content); return node; }
async function detail(item, input, quote, id) {
  checkFresh(); if (version !== id) return;
  selected = null; $('house-name').textContent = item.name; $('house-content').textContent = 'A szobabeosztás lekérése…';
  $('choose').disabled = true; $('house').showModal();
  try {
    const { rooms } = await api('room-split', { body: input });
    if (version !== id || !$('house').open || $('house-name').textContent !== item.name) return;
    const groups = new Map();
    for (const room of rooms) {
      if (!cohort[room.kind] || !Number.isInteger(room.people) || room.people < 1) throw Error('room');
      const group = groups.get(room.kind) || [];
      group.push(room.people); groups.set(room.kind, group);
    }
    const lines = [...groups].map(([kind, counts]) => cohort[kind] + ' · ' + counts.map(n => n + ' fő').join(' + '));
    $('house-content').replaceChildren(el('p', range(input.from, input.to) + ' · ' + input.pupils + ' diák és ' + input.teachers + ' tanár'),
      heading('Tervezett beosztás szobánként', list(lines)), heading('Program', list(item.programme)),
      heading('Étkezés', el('p', item.mealsRule)), heading('A kirándulás ára', list(quote.lines.map(l => l.label + ' · ' + ft(l.amountHuf)))),
      el('p', ft(quote.perPupilHuf) + '/diák · összesen ' + ft(quote.totalHuf), 'trip-price'));
    selected = { input, quote, name: item.name }; $('choose').disabled = false;
  } catch (error) {
    if (id !== version) return;
    $('house-content').textContent = error.code === 'taken' ? 'Ehhez a szobabeosztáshoz most nincs elegendő hely. Próbáljon másik házat vagy időpontot.' : 'A beosztás most nem ellenőrizhető. Kérjen személyre szabott ajánlatot.';
    $('house-content').append(action('Vissza az időpontokhoz', () => { $('house').close(); search(); }));
  }
}
function card(item, availability, input, quote, lower, id) {
  const node = el('article', null, 'trip-card'), body = el('div', null, 'trip-card-body');
  const img = el('img');
  const approvedPhoto = item.photos?.map(url => { try { return new URL(url, location.origin); } catch { return null; } })
    .find(url => url && [location.origin,'https://www.mullerssiofok.hu'].includes(url.origin) && /^\/osztalykirandulas\/img\/[a-z0-9-]+\.jpg$/.test(url.pathname));
  img.src = approvedPhoto?.pathname || '/osztalykirandulas/img/' + photos[item.key] + '-800.jpg'; img.alt = item.name + ' – a ház saját fényképe'; img.loading = 'lazy';
  node.append(img, body); body.append(el('span', bands[availability.band], 'band ' + availability.band), el('h3', item.name), list(item.highlights_hu.slice(0, 3)));
  if (quote) {
    const price = el('p', ft(quote.perPupilHuf) + '/diák', 'trip-price');
    price.append(el('small', input.pupils + ' diákkal · ' + input.teachers + ' kísérővel'));
    if (input.pupils > 4) price.append(el('small', (input.pupils - 4) + ' diákkal: ' + (lower ? ft(lower.perPupilHuf) + '/diák' : 'egyedi ajánlat')));
    body.append(price);
  } else { body.append(el('p', 'Ehhez a csoporthoz egyedi árat adunk.')); }
  const early = Date.parse(input.from) < Date.now() + 72 * 3600000;
  if (availability.fits && early) body.append(el('p', 'A közeli érkezés miatt személyesen egyeztetjük a foglalást.'));
  if (availability.fits && quote && !early) body.append(action('Szobabeosztás és program', () => detail(item, input, quote, id), 'btn'));
  if (!availability.fits) {
    body.append(el('p', availability.alternatives.length ? 'Közeli időpontok az egész osztálynak' : 'Próbáljon másik házat vagy időpontot.'));
    for (const alt of availability.alternatives) body.append(action(range(alt.from, alt.to), () => { setDates(alt.from, alt.to); search(); }));
  }
  if (!quote || !availability.fits || early) { const link = el('a', 'Ajánlatot kérek', 'link'); link.href = '#tervezo'; body.append(link); }
  return node;
}
async function search() {
  if (!frm.reportValidity()) return;
  invalidate('Megnézzük a szabad házakat és az árakat…');
  const id = version, query = party(); syncFallback();
  try {
    const [available, facts] = await Promise.all([api('availability', { query }), api('buildings')]);
    const timestamp = Date.parse(available.generatedAt), expiration = timestamp + 300000;
    const fresh = () => Number.isFinite(timestamp) && expiration > Date.now() && timestamp <= Date.now() + 30000;
    if (!fresh() || !available.buildings.length) throw Error('stale');
    const cards = await Promise.all(available.buildings.map(async row => {
      const item = facts.buildings.find(b => b.key === row.key);
      if (!item || !photos[item.key] || !Object.hasOwn(bands, row.band) || row.fits !== (row.band !== 'full')) throw Error('building');
      const input = { ...query, building: item.key, meals: meals(), ...split() };
      const [quote, lower] = await Promise.all([estimate(input), query.pupils > 4 ? estimate({ ...query, pupils: query.pupils - 4, building: item.key, meals: input.meals }) : null]);
      return card(item, row, input, quote, lower, id);
    }));
    if (id !== version) return;
    if (!fresh()) throw Error('stale');
    expires = expiration; expireTimer = setTimeout(checkFresh, expires - Date.now());
    $('cards').replaceChildren(...cards); $('results').hidden = false; $('search-status').textContent = '';
    $('result-period').textContent = range(query.from, query.to) + ' · ' + query.pupils + ' diák és ' + query.teachers + ' tanár';
    const alt = f.alternative.value;
    $('alternate-search').replaceChildren();
    if (alt && alt !== query.from) $('alternate-search').append(action('Második időpont: ' + date(alt), () => {
      f.alternative.value = query.from;
      setDates(alt, addDays(alt, (Date.parse(query.to) - Date.parse(query.from)) / 86400000)); search();
    }));
    $('results-title').focus();
  } catch {
    if (version === id) invalidate('Most nem tudjuk ellenőrizni a szabad helyeket. Az árkalkulátorral személyre szabott ajánlatot kérhet.');
  }
}
function syncInquiryLink() {
  if (frm.checkValidity()) syncFallback();
  else {
    const calc = document.querySelector('[data-tervezo]');
    if (f.pupils.value && f.pupils.validity.valid) calc.elements.students.value = f.pupils.value;
    if (f.teachers.value && f.teachers.validity.valid) calc.elements.teachers.value = f.teachers.value;
    document.querySelector('[data-tervezo-dialog] form').elements.dates.value = '';
    calc.dispatchEvent(new Event('input'));
  }
}
$('inquiry-link').addEventListener('click', syncInquiryLink);
function syncFallback() {
  const calc = document.querySelector('[data-tervezo]'), q = party();
  calc.elements.students.value = q.pupils; calc.elements.teachers.value = q.teachers;
  const nights = (Date.parse(q.to) - Date.parse(q.from)) / 86400000;
  const months = { '04': 'apr', '05': 'maj', '06': 'jun', '09': 'szep', '10': 'okt' };
  const inSeason = (q.from >= '2027-04-01' && q.to <= '2027-07-01') || (q.from >= '2027-09-01' && q.to <= '2027-11-01');
  calc.elements.month.value = inSeason ? months[q.from.slice(5, 7)] || 'mas' : 'mas';
  calc.dataset.requestedNights = String(nights);
  for (const radio of calc.querySelectorAll('input[name=nights]')) radio.checked = radio.value === String(nights);
  const selectedMeals = meals();
  calc.elements.age.value = selectedMeals.age; calc.elements.breakfast.value = selectedMeals.breakfast;
  for (const key of ['lunch','dinner','pizza']) calc.elements[key].checked = selectedMeals[key];
  const fields = document.querySelector('[data-tervezo-dialog] form').elements;
  fields.dates.value = q.from + ' – ' + q.to + ' (' + nights + ' éj)';
  if (f.alternative.value) fields.dates.value += '; másik időpont: ' + f.alternative.value + ' – ' + addDays(f.alternative.value, nights);
  if (f.girls.value !== '') fields.dates.value += '; ' + f.girls.value + ' lány, ' + (q.pupils - Number(f.girls.value)) + ' fiú';
  if (f.women.value !== '') fields.dates.value += '; női kísérő: ' + f.women.value + ', férfi kísérő: ' + (q.teachers - Number(f.women.value));
  calc.dispatchEvent(new Event('input'));
}
$('choose').addEventListener('click', () => {
  checkFresh(); if (!selected) return;
  const { input, quote, name } = selected; $('house').close();
  teacher.open(input, quote, name + ' · ' + range(input.from, input.to) + ' · ' + input.pupils + ' diák, ' + input.teachers + ' kísérő');
});
document.querySelectorAll('[data-dismiss], .trip-fallback').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
let inquiryChanged = false;
frm.addEventListener('submit', e => {
  e.preventDefault();
  if (mode !== 'inquiry') { search(); return; }
  syncFallback(); inquiryChanged = false;
  $('hazak-cim').focus({ preventScroll: true });
  $('hazak').scrollIntoView();
});
frm.addEventListener('input', () => { inquiryChanged = true; invalidate(); dateBounds(); });
document.addEventListener('visibilitychange', checkFresh);
window.addEventListener('pageshow', checkFresh);
window.addEventListener('offline', () => invalidate('A kapcsolat megszakadt. Az árkalkulátor továbbra is használható.'));
if (mode === 'live' || mode === 'fixture') {
  document.body.classList.add('live');
  $('idopont').hidden = false; dateBounds();
  for (const link of document.querySelectorAll('.top .pill,.hero-cta .btn')) {
    link.href = '#idopont'; link.textContent = 'Időpontot választok';
  }
  document.querySelector('.hero .lead').textContent = 'Saját fürdős szobák, külön hely a tanároknak, közös vacsora az udvaron. Nézze meg, melyik siófoki házunkban fér el az osztály.';
  if (mode === 'fixture') $('trip-heading').after(el('p', 'Bemutató · kitalált időpontok és árak, próba-előjegyzés.'));
  if (entry.invitation) {
    stash('verification', null); stash('pendingHold', null);
    try {
      const data = await api('invitation', { proof: entry.invitation });
      Object.assign(invitation, data, { proof: entry.invitation });
      $('invite-note').textContent = 'Az iskola adatait előkészítettük: ' + data.school.name + '.';
      if (data.previousDates) {
        const nextYear = d => String(Number(d.slice(0,4)) + 1) + d.slice(4);
        const from = nextYear(data.previousDates.from), to = nextYear(data.previousDates.to);
        if (from >= today && to <= horizon) $('suggestion').append(action('A tavalyi időpont alapján: ' + range(from,to), () => setDates(from,to)));
      }
    } catch { $('invite-note').textContent = 'A meghívó most nem használható. Az iskola és az e-mail-cím később is megadható.'; }
  }
  teacher.restore(entry.verification);
}

if (mode === 'inquiry') {
  document.querySelectorAll('a[href="#tervezo"]:not(#inquiry-link)').forEach(link => {
    link.addEventListener('click', () => {
      if (inquiryChanged) syncInquiryLink();
    });
  });
  $('idopont').hidden = false; dateBounds();
  $('trip-heading').nextElementSibling.textContent = 'Adja meg az időpontot és a létszámot, majd válasszon a három ház közül. Az ajánlatban visszaigazoljuk, hol fér el az osztály.';
  frm.querySelector('button').textContent = 'Megnézem a három házat';
  $('inquiry-link').textContent = 'Előbb kiszámolom az árat';
  document.querySelectorAll('.top .pill,.hero-cta .btn').forEach(link => {
    link.href = '#idopont'; link.textContent = 'Időpontot választok';
  });
  document.querySelectorAll('#hazak .house-body').forEach((body, index) => {
    const name = "Müller's " + (index + 1);
    const chooseHouse = action('Erre a házra kérek ajánlatot', () => {
      if (inquiryChanged) {
        if (!frm.reportValidity()) return;
        syncFallback(); inquiryChanged = false;
      }
      document.querySelector('[data-tervezo-dialog] form').elements.preferredBuilding.value = name;
      document.querySelector('[data-tervezo-cta]').click();
    }, 'btn');
    chooseHouse.setAttribute('aria-label', name + ' – erre a házra kérek ajánlatot');
    body.append(chooseHouse);
  });
}
