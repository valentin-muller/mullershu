import { $, api, date, deadline, el, ft, stash } from '../trip-api.js';
import { mode } from '../trip-config.js';

const entry = window.consumeSchoolEntry();
if (entry.parent !== null) stash('parent', null);
const token = entry.parent ?? stash('parent');
const message = text => { $('message').textContent = text; };
const count = r => { $('count').textContent = r.responseCount + ' / ' + r.pupils + ' család jelezte vissza, hogy elolvasta a tájékoztatót.'; };
async function render() {
  if (mode === 'inquiry' || !/^[\w-]{43}$/.test(token || '')) throw Error('unavailable');
  const data = await api('parent', { parent: token });
  stash('parent', token);
  $('building').textContent = data.building;
  $('stay').textContent = date(data.from) + ' – ' + date(data.to) + ' · ' + data.pupils + ' diák és ' + data.teachers + ' kísérő';
  $('price').textContent = ft(data.perPupilHuf) + '/diák, a teljes osztályra ' + ft(data.totalHuf) + '.';
  $('programme').replaceChildren(...data.programme.map(item => el('li', item)));
  $('meals').textContent = data.mealsRule;
  $('deposit').textContent = 'Az egész osztály előlege ' + ft(data.depositHuf) + '. Befizetési határidő: ' + deadline(data.depositDueAt) + '. Az utalást a pedagógus egyezteti a panzióval.';
  count(data); $('pack').hidden = false; message('');
  const feedback = $('feedback');
  feedback.disabled = !data.acceptsFeedback || data.responseCount >= data.pupils;
  if (!data.acceptsFeedback) message('A visszajelzési időszak lezárult.');
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  const key = 'schoolTrip.feedback.' + Array.from(digest, n => n.toString(16).padStart(2, '0')).join('');
  let participant;
  try {
    participant = localStorage.getItem(key) || crypto.randomUUID();
    localStorage.setItem(key, participant);
    if (localStorage.getItem(key + '.done')) { feedback.disabled = true; feedback.textContent = 'Visszajelzés rögzítve'; }
  } catch { feedback.disabled = true; message('A visszajelzéshez engedélyezze a böngésző helyi tárolóját.'); }
  feedback.addEventListener('click', async () => {
    feedback.disabled = true;
    try {
      count(await api('parent/feedback', { parent: token, body: { participant } }));
      feedback.textContent = 'Visszajelzés rögzítve';
      try { localStorage.setItem(key + '.done', '1'); } catch { /* The server deduplicates the participant. */ }
    } catch { feedback.disabled = false; message('A visszajelzést most nem sikerült rögzíteni. Próbálja újra.'); }
  });
  $('share').addEventListener('click', async () => {
    const link = location.origin + location.pathname + '#p=' + token;
    try { await navigator.clipboard.writeText(link); message('A továbbküldhető linket kimásoltuk.'); }
    catch {
      const field = el('input'); field.value = link; field.readOnly = true; field.setAttribute('aria-label', 'Továbbküldhető szülői link');
      $('share').replaceWith(field); field.select();
    }
  });
}
render().catch(() => { $('pack').hidden = true; message('A tájékoztató most nem nyitható meg. Használja a pedagógustól kapott teljes linket, vagy kérje el tőle az ajánlatot.'); });
