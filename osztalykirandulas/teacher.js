import { $, api, action, ft, stash } from './trip-api.js';

export function teacherFlow({ invitation, entry, onTaken, onSuccess, restoreSearch }) {
  const box = $('checkout'), form = $('teacher');
  let school, challenge, quote, trip, binding, stage, sending = false, lookup = 0, timer;
  let submittedHold, verificationRequest, campaign = entry.campaign;
  const status = text => { $('checkout-status').textContent = text; };
  const schoolLabel = s => s.name + ' · ' + s.address + ' · OM ' + s.omId;
  function selectSchool(value) {
    school = value;
    $('kir').value = value.name;
    $('official').textContent = schoolLabel(value);
    $('choices').replaceChildren();
    lookup++;
  }
  $('kir').addEventListener('input', () => {
    school = null;
    $('official').textContent = '';
    $('choices').replaceChildren();
    const id = ++lookup, q = $('kir').value.trim();
    clearTimeout(timer);
    if (q.length < 3) return;
    timer = setTimeout(async () => {
      try {
        const { schools } = await api('schools', { query: { q } });
        if (id !== lookup) return;
        $('choices').replaceChildren(...schools.map(s => action(schoolLabel(s), () => selectSchool(s))));
        $('official').textContent = schools.length ? 'Válassza ki az iskolát a találatok közül.' : 'Nincs találat. Próbálja a hatjegyű OM-azonosítóval.';
      } catch { if (id === lookup) status('Az iskolajegyzék most nem érhető el. Próbálja újra, vagy kérjen ajánlatot.'); }
    }, 350);
  });
  const email = () => $('email').value.trim().toLowerCase();
  const validBinding = () => binding && school?.omId === binding.omId && email() === binding.email;
  const setStage = value => {
    stage = value;
    $('identity').disabled = value !== 'identity';
    $('code-step').hidden = value !== 'code';
    $('code').required = value === 'code';
    $('code').disabled = value !== 'code';
    $('hold-step').hidden = value !== 'hold';
    $('agree').required = value === 'hold';
    $('next').textContent = ({ identity: 'Tovább az e-mail ellenőrzéséhez', code: 'Kód ellenőrzése', hold: 'Lefoglalom 72 órára' })[value];
  };
  function updateResend() {
    const seconds = Math.max(0, Math.ceil((challenge?.resendAt - Date.now()) / 1000));
    $('resend').disabled = !challenge || challenge.resent || seconds > 0 || sending;
    $('resend').textContent = challenge?.resent ? 'Újraküldés kérve' : seconds ? 'Újraküldés ' + seconds + ' mp múlva' : 'Kód újraküldése';
  }
  setInterval(() => { if (stage === 'code' && box.open) updateResend(); }, 1000);
  function remember() {
    if (!challenge) return;
    const savedCampaign = { utm: campaign.utm };
    if (entry.attribution(campaign).analyticsConsent && campaign.campaignId) savedCampaign.campaignId = campaign.campaignId;
    stash('verification', { challenge, school, quote, trip, campaign: savedCampaign, summary: $('summary').textContent,
      name: $('teacher-name').value, email: email(), returning: $('returning').checked });
  }
  function show() { if (!box.open) box.showModal(); }
  function open(input, selectedQuote, summary) {
    if (resumeHold()) return;
    form.reset(); lookup++; clearTimeout(timer);
    $('choices').replaceChildren(); $('official').textContent = ''; status('');
    school = null; challenge = null; verificationRequest = null; campaign = entry.campaign; submittedHold = null; binding = null; quote = selectedQuote; trip = input;
    stash('verification', null);
    $('summary').textContent = summary;
    if (invitation.school) {
      selectSchool(invitation.school);
      $('email').value = invitation.teacherEmail;
      $('returning').checked = true;
      binding = { omId: school.omId, email: email(), proof: invitation.proof };
    }
    setStage('identity'); show();
  }
  function restore(link) {
    if (resumeHold()) return true;
    const pending = stash('verification');
    if (pending && Date.parse(pending.quote.validUntil) <= Date.now()) stash('verification', null);
    if (!link) return false;
    const match = /^([0-9a-f-]{36})\.(\d{6})$/i.exec(link);
    if (!match) return false;
    const saved = stash('verification');
    if (!saved || saved.challenge.verificationId !== match[1] || Date.parse(saved.quote.validUntil) <= Date.now()) {
      $('invite-note').textContent = 'Az ellenőrzőkódot az eredeti lapon adhatja meg: ' + match[2] + '.';
      return false;
    }
    ({ challenge, quote, trip, school, campaign = entry.campaign } = saved);
    restoreSearch(trip);
    selectSchool(school);
    $('summary').textContent = saved.summary; $('teacher-name').value = saved.name; $('email').value = saved.email;
    $('returning').checked = saved.returning; $('code').value = match[2]; updateResend();
    setStage('code'); status('Ellenőrizze a kódot, majd folytassa az előjegyzést.'); show(); return true;
  }
  function resumeHold() {
    const saved = stash('pendingHold');
    if (!saved) return false;
    if (saved.until < Date.now()) { stash('pendingHold', null); return false; }
    ({ submittedHold, binding, trip, school, quote } = saved);
    restoreSearch(trip); selectSchool(school);
    $('email').value = submittedHold.teacherEmail; $('teacher-name').value = submittedHold.teacherName;
    $('summary').textContent = saved.summary; $('final-price').textContent = ft(quote.perPupilHuf) + '/diák · összesen ' + ft(quote.totalHuf);
    setStage('hold'); $('agree').checked = submittedHold.consent;
    status('Az előjegyzés visszaigazolása függőben van. A gombbal ugyanazt a kérést ellenőrizheti.');
    show(); return true;
  }
  async function ready() {
    const final = await api('quote', { body: { ...trip, schoolOmId: school.omId, returning: $('returning').checked }, proof: binding.proof });
    quote = final;
    $('final-price').textContent = ft(final.perPupilHuf) + '/diák · összesen ' + ft(final.totalHuf) + '. ' +
      (final.lines.some(l => l.code === 'returning') ? 'A visszatérő iskolai kedvezményt levontuk.' :
        $('returning').checked ? 'Az ajánlat az általános iskolai csoportárat tartalmazza.' : '');
    setStage('hold'); status('A szobákat az alábbi gombbal jegyezheti elő.'); $('agree').focus();
  }
  async function requestCode() {
    if (!school) { status('Válassza ki az iskolát a KIR-találatok közül.'); $('kir').focus(); return; }
    if (!/^[\p{L}\p{M} .’'\-]{2,100}$/u.test($('teacher-name').value.trim())) {
      status('A pedagógus teljes nevét adja meg.'); $('teacher-name').focus(); return;
    }
    if (validBinding()) { await ready(); return; }
    // A changed invitation identity needs a standard quote and a new inbox proof.
    if (!verificationRequest || verificationRequest.schoolOmId !== school.omId || verificationRequest.teacherEmail !== email() || Date.parse(quote.validUntil) <= Date.now()) {
      quote = await api('quote', { body: { ...trip, schoolOmId: school.omId, returning: false } });
      verificationRequest = { schoolOmId: school.omId, teacherEmail: email(), quoteId: quote.quoteId, signature: quote.signature };
    }
    const data = await api('verify', { body: verificationRequest });
    challenge = { verificationId: data.verificationId, resendAt: Date.now() + 60000, resent: false };
    remember(); setStage('code'); updateResend();
    status('A hatjegyű kódot a megadott e-mail-címre küldjük. A kód legfeljebb 10 percig használható.');
    $('code').focus();
  }
  $('change-email').addEventListener('click', () => {
    if (sending) return;
    challenge = null; binding = null; verificationRequest = null; stash('verification', null);
    $('code').value = ''; setStage('identity'); status('Adja meg az új e-mail-címet.'); $('email').focus();
  });
  $('resend').addEventListener('click', async () => {
    if ($('resend').disabled) return;
    sending = true; updateResend(); $('next').disabled = true;
    try {
      await api('verify/resend', { body: { verificationId: challenge.verificationId, teacherEmail: email() } });
      challenge.resent = true; remember(); status('Ugyanazt a kódot küldjük ismét.');
    } catch { status('Az újraküldés most nem sikerült. Az első levél kódja is használható.'); }
    finally { sending = false; updateResend(); $('next').disabled = false; }
  });
  const busy = value => {
    sending = value;
    box.querySelector('.trip-fallback').hidden = value;
    $('change-email').disabled = value;
    $('next').disabled = value; box.querySelector('[data-dismiss]').disabled = value;
    $('identity').disabled = value || stage !== 'identity'; $('code').readOnly = value; $('agree').disabled = value;
  };
  box.addEventListener('cancel', event => { if (sending) event.preventDefault(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    busy(true);
    try {
      if (stage === 'identity') await requestCode();
      else if (stage === 'code') {
        const { proof } = await api('verify/confirm', { body: { verificationId: challenge.verificationId, code: $('code').value } });
        binding = { omId: school.omId, email: email(), proof }; await ready();
      } else {
        if (!validBinding() || !$('agree').checked) return;
        // A transport failure may follow a commit. Retry the identical signed request.
        submittedHold ??= { quoteId: quote.quoteId, signature: quote.signature, schoolOmId: school.omId,
          teacherName: $('teacher-name').value.trim(), teacherEmail: email(), consent: true, utm: entry.attribution(campaign) };
        stash('pendingHold', { submittedHold, binding, trip, school, quote, summary: $('summary').textContent, until: Date.now() + 3600000 });
        const receipt = await api('hold', { body: submittedHold, proof: binding.proof });
        if (receipt.status !== 'OPTION' || !receipt.holdId || !Number.isFinite(Date.parse(receipt.expiresAt))) throw Error('receipt');
        stash('verification', null); stash('pendingHold', null); box.close(); onSuccess(receipt);
      }
    } catch (error) {
      if (stage === 'hold' && error.status >= 400 && error.status < 500) stash('pendingHold', null);
      if (error.code === 'taken') { box.close(); onTaken(); }
      else if (error.status === 429 || error.code === 'limit') status('Most nem kérhető több előjegyzés vagy kód. Próbálja később, vagy írjon nekünk.');
      else if (stage === 'code' && error.status === 400) status('A kód hibás vagy lejárt. Ellenőrizze a hat számjegyet.');
      else if (stage === 'hold' && !error.status) status('A visszaigazolás még nem érkezett meg. Nyomja meg újra a gombot ugyanennek az előjegyzésnek az ellenőrzéséhez.');
      else status('A kérés most nem sikerült. Próbálja újra, vagy válasszon friss időpontot és kérjen ajánlatot.');
    } finally { busy(false); }
  });
  return { open, restore };
}
