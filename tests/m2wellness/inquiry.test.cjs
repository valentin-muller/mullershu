const test = require('node:test');
const assert = require('node:assert/strict');
const {createHandler, validateInquiry, makeMail} = require('../../api/mellow-inquiry.js');
const {cleanAttribution, fromVisit} = require('../../m2wellness/attribution.js');
const now = Date.parse('2026-12-22T10:00:00Z');
const form = {arrivalDate:'2027-01-15', departureDate:'2027-01-17', familyName:'Teszt', givenName:'Vendég', phone:'+36301234567',
  email:'teszt@example.com', guests:14, source:'mullers2-privat', intent:'offer', website:'', requestId:'d2167162-dc92-4a97-a78d-9e82732b9fba'};
const mailFor = attribution => makeMail(validateInquiry({...form, attribution}, now).values);

test('keeps clean campaign labels and drops everything else', () => {
  const clean = {source:'mullers', medium:'email', campaign:'m2-b2b-logisztika', content:'p03', term:'csapat', ref:'mullers2', referrer:'l.facebook.com'};
  assert.deepEqual(cleanAttribution({...clean, gclid:'x', landedAt:'y'}), clean);
  assert.deepEqual(cleanAttribution({campaign:'<script>M2\r\nBcc: X</script>', source:'a'.repeat(200), medium:7, ref:'vendeg@example.com', referrer:'https://a.hu/x?y=1'}),
    {campaign:'scriptm2bccxscript', source:'a'.repeat(80)});
  for (const bad of [undefined, null, 'x', 5, [], {campaign:'  '}]) assert.deepEqual(cleanAttribution(bad), {});
});
test('reads the visit once: labels, foreign host only, no click identifiers', () => {
  assert.deepEqual(fromVisit('?utm_source=Facebook&utm_medium=social&utm_campaign=m2-tel-2026&utm_content=p01&fbclid=abc', 'https://l.facebook.com/l.php?u=1', 'www.mullerssiofok.hu'),
    {source:'facebook', medium:'social', campaign:'m2-tel-2026', content:'p01', referrer:'l.facebook.com'});
  assert.deepEqual(fromVisit('?ref=mullers2', 'https://mullerssiofok.hu/mullers2/', 'www.mullerssiofok.hu'), {ref:'mullers2'});
  assert.deepEqual(fromVisit('', '', 'www.mullerssiofok.hu'), {});
});
test('bad attribution never rejects an inquiry', () => {
  for (const attribution of [undefined, null, 'x', [], {campaign:{}}, {campaign:'\r\nBcc: x'}]) assert.deepEqual(validateInquiry({...form, attribution}, now).errors, {});
});
test('the letter names each B2B campaign in subject, text and header', () => {
  for (const group of ['disztribucio', 'uzleti', 'muszaki', 'logisztika']) {
    const mail = mailFor({source:'mullers', medium:'email', campaign:'m2-b2b-' + group, content:'p03', referrer:'l.facebook.com'});
    assert.ok(mail.subject.endsWith(` – 14 fő [m2-b2b-${group}]`));
    assert.equal(mail.headers['X-Mullers-Campaign'], 'm2-b2b-' + group);
    assert.ok(mail.text.includes(`Kampány: m2-b2b-${group}\nForrás / csatorna: mullers / email\nTartalom: p03\nHivatkozó oldal: l.facebook.com\n\nAzonosító:`));
  }
});
test('an untagged visit is marked direct; a known link or site is not called direct', () => {
  const direct = mailFor();
  assert.ok(direct.subject.endsWith('[közvetlen]'));
  assert.equal(direct.headers['X-Mullers-Campaign'], 'direct');
  assert.match(direct.text, /Kampány: nincs \(közvetlen\)/);
  const internal = mailFor({ref:'mullers2'});
  assert.ok(internal.subject.endsWith('[mullers2]'));
  assert.equal(internal.headers['X-Mullers-Campaign'], 'mullers2');
  assert.match(internal.text, /Kampány: nincs\nBelső hivatkozás: mullers2/);
  assert.ok(mailFor({referrer:'www.google.com'}).subject.endsWith('[www.google.com]'));
});
test('the house takes 42 guests at most and says what a larger group can do', () => {
  assert.deepEqual(validateInquiry({...form, guests:42}, now).errors, {});
  assert.match(validateInquiry({...form, guests:43}, now).errors.guests, /legfeljebb 42 főt .*\+36 20 413 1146/);
  assert.match(validateInquiry({...form, guests:0}, now).errors.guests, /egész számmal/);
});
test('a booked stay is refused, the days around it stay open', () => {
  const dates = (arrivalDate, departureDate) => validateInquiry({...form, arrivalDate, departureDate}, now).errors.dates;
  for (const stay of [['2026-12-31', '2027-01-02'], ['2026-12-30', '2027-01-01'], ['2027-01-01', '2027-01-03'], ['2026-12-28', '2027-01-05']]) assert.match(dates(...stay), /már foglalt/);
  for (const stay of [['2026-12-29', '2026-12-31'], ['2027-01-02', '2027-01-04']]) assert.equal(dates(...stay), undefined);
});
test('the endpoint accepts a tagged inquiry and hands the tag to the mail transport', async () => {
  let clock = now, mail;
  const handler = createHandler({env:{GMAIL_APP_PASSWORD:'abcdefghijklmnop'}, now:() => clock,
    transportFactory:() => ({sendMail:async message => { mail = message; return {accepted:[message.to]}; }})});
  const call = (method, body) => new Promise(resolve => handler({method, body, headers:{origin:'https://www.mullerssiofok.hu', 'content-type':'application/json'}},
    {setHeader() {}, status:status => ({json:data => resolve({status, data})})}));
  const {token} = (await call('GET')).data;
  clock += 3000;
  assert.equal((await call('POST', {...form, token, guests:43})).status, 422);
  assert.equal(mail, undefined);
  assert.equal((await call('POST', {...form, token, attribution:{campaign:'m2-b2b-uzleti'}})).status, 200);
  assert.ok(mail.subject.endsWith('[m2-b2b-uzleti]'));
});
