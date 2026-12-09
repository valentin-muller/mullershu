// Loopback-only contract fixture. This directory is excluded from Vercel.
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import planner from '../../osztalykirandulas/tervezo.js';

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const port = Number(process.env.PORT || 8732);
const mode = process.env.TRIP_TEST_MODE || 'fixture';
const previewOrigin = process.env.TRIP_PREVIEW_ORIGIN || '';
if (!['inquiry', 'fixture', 'live'].includes(mode) || (mode === 'live' && !previewOrigin)) throw Error('Specify a preview origin for integration');
const omId = '990001', school = { omId, name: 'Minta Iskola', address: 'Mintaváros, Példa utca 1.' };
const invited = 'tanar@example.test';
const token = 'p'.repeat(43);
const signature = 'a'.repeat(64);
const facts = [
  ['M1', 'A nagy udvarban együtt játszhat az osztály.', 'Fedett közösségi tér és saját fürdős szobák.'],
  ['M2', 'A Víztoronytól néhány perc séta.', 'Általában egy osztály lakik a házban.'],
  ['M3', 'A kísérő tanároknak külön szobák is tervezhetők.', 'Több osztály is egymás közelében lakhat.']
].map(([key, ...highlights_hu]) => ({ key, name: "Müller's " + key.slice(1), highlights_hu, photos: [], programme: ['Közös pizzasütés az osztállyal.'], mealsRule: 'A pizzasütés egy vacsorát kivált.', roomSplitClass: 'group' }));
const quotes = new Map(), checks = new Map(), holds = new Map(), parents = new Map(), inbox = [];
const nextDay = (d, n) => new Date(+new Date(d) + 86400000 * n).toISOString().slice(0,10);
const error = (code, status) => { throw Object.assign(Error(code), { status }); };
const knownProof = proof => proof === 'sample-invitation' ? { schoolOmId: omId, teacherEmail: invited } : [...checks.values()].find(c => c.proof && c.proof === proof);
function options(input) {
  return facts.map(({key}) => {
    const full = key === 'M2' && input.from.endsWith('-14');
    return { key, fits: !full, band: full ? 'full' : key === 'M3' ? 'tight' : 'free',
      alternatives: full ? [{ from: nextDay(input.from, 2), to: nextDay(input.to, 2) }] : [] };
  });
}
function roomList(kind, count, size) {
  return Array.from({ length: Math.ceil(count / size) }, (_, i) => ({ kind, people: Math.min(size, count - i * size) }));
}
function createQuote(b, proof) {
  const pupils = b.pupils, teachers = b.teachers, nights = (Date.parse(b.to)-Date.parse(b.from))/86400000;
  if (pupils + teachers < 15 || nights > 3) error('invalid',422);
  const price = planner.calc({ students: pupils, teachers, nights, age: 'u14', month: 'maj', breakfast:'hagyomanyos', dinner:true, pizza:true, ...b.meals, secondClass:Boolean(b.returning && knownProof(proof)?.schoolOmId === b.schoolOmId) });
  const result = { quoteId: randomUUID(), signature, validUntil: new Date(Date.now()+600000).toISOString(), totalHuf:price.total, perPupilHuf:price.perStudent,
    lines: price.lines.map(l=>({code:l.kind === 'discount' ? 'returning':'lodging',label:l.label,amountHuf:l.sum})) };
  quotes.set(result.quoteId,{ input:b, result });return result;
}
function handle(op,q,b,headers) {
  const proof = headers['x-school-trip-proof'];
  if (op === 'invitation') {
    if (proof !== 'sample-invitation') error('invalid',403);
    return {school,teacherEmail:invited,previousDates:{from:'2026-05-14',to:'2026-05-16'}};
  }
  if (op === 'buildings') return {buildings:facts};
  if (op === 'availability') return {generatedAt:new Date().toISOString(),buildings:options(q)};
  if (op === 'quote') return createQuote(b,proof);
  if (op === 'room-split') {
    const rooms = ['pupils','teachers'].flatMap(kind=>b.split?.[kind] ? b.split[kind].flatMap((n,i)=>roomList(kind+'-'+(i+1),n,kind==='teachers'?1:4)) : roomList(kind,b[kind],kind==='teachers'?1:4));
    return { rooms };
  }
  if (op === 'schools') return { schools: school.name.toLowerCase().includes(q.q.toLowerCase()) || q.q === omId ? [school] : [] };
  if (op === 'verify') {
    if (!quotes.has(b.quoteId) || b.signature !== signature || b.schoolOmId !== omId) error('invalid',400);
    const previous = [...checks.values()].find(c => c.quoteId === b.quoteId);
    if (previous) {
      if (previous.schoolOmId !== b.schoolOmId || previous.teacherEmail !== b.teacherEmail) error('invalid',409);
      return {verificationId:previous.verificationId};
    }
    const verificationId = randomUUID(); checks.set(verificationId,{...b,verificationId});
    return {verificationId};
  }
  if (op === 'verify/confirm') {
    const c=checks.get(b.verificationId); if (!c || b.code!=='123456') error('invalid',400);
    c.proof = 'test-proof-'+b.verificationId;return {proof:c.proof};
  }
  if (op === 'verify/resend') {
    if (checks.get(b.verificationId)?.teacherEmail !== b.teacherEmail) error('invalid',400);
    return {verificationId:b.verificationId};
  }
  if (op === 'hold') {
    const c=knownProof(proof),quote=quotes.get(b.quoteId);
    if (!c || !quote || c.schoolOmId!==b.schoolOmId || c.teacherEmail!==b.teacherEmail || !b.consent || b.signature!==signature) error('invalid',400);
    if (holds.has(b.quoteId)) return holds.get(b.quoteId);
    const receipt={holdId:'DEMO-'+String(holds.size+1),expiresAt:new Date(Date.now()+72*3600000).toISOString(),status:'OPTION'};
    holds.set(b.quoteId,receipt); const t=holds.size===1?token:randomUUID().replaceAll('-','')+'s'.repeat(11);
    parents.set(t,{quote,receipt,participants:new Set()}); inbox.push({ receipt, source: b.utm?.source || 'web', token:t, input:quote.input });
    return receipt;
  }
  if (op.startsWith('parent')) {
    const p=parents.get(headers['x-school-trip-parent']);if (!p) error('invalid',404);
    const {input,result}=p.quote;
    if (op==='parent/feedback') p.participants.add(b.participant);
    return { building: facts.find(f=>f.key===input.building).name, from:input.from,to:input.to,pupils:input.pupils,teachers:input.teachers,programme:['Közös pizzasütés és balatoni séta.'],
      mealsRule:'A pizzasütés egy vacsorát kivált.',perPupilHuf:result.perPupilHuf,totalHuf:result.totalHuf,depositHuf:30000,depositDueAt:p.receipt.expiresAt,responseCount:p.participants.size,acceptsFeedback:true };
  }
  error('invalid',404);
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon','.ttf':'font/ttf','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{
  const reply=(status,type,data)=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});res.end(data);};
  try {
    if (req.headers.host !== '127.0.0.1:'+port && req.headers.host !== 'localhost:'+port) return reply(403,'text/plain','Local only');
    const url=new URL(req.url,'http://127.0.0.1:'+port), pathname=url.pathname;
    if (pathname==='/osztalykirandulas/trip-config.js') return reply(200,mime['.js'],'export const mode='+JSON.stringify(mode)+'; export const apiOrigin='+JSON.stringify(previewOrigin)+';');
    if (mode==='fixture' && pathname.startsWith('/api/public/school-trip/')) {
      let raw=''; for await (const chunk of req) { raw+=chunk; if(raw.length>8192) error('invalid',413); }
      const result=handle(pathname.slice('/api/public/school-trip/'.length),Object.fromEntries(url.searchParams),raw?JSON.parse(raw):{},req.headers);
      return reply(200,'application/json',JSON.stringify(result));
    }
    if (mode==='fixture' && pathname==='/demo-inbox') {
      const row=inbox.at(-1);
      const html=row ? '<p>Osztálykirándulási ajánlat · '+row.receipt.holdId+'</p><p><a href="/osztalykirandulas/szulok/#p='+row.token+'">Szülői tájékoztató</a></p><p><a href="/demo-option">Az előjegyzés adatai</a></p>' : '<p>Még nincs ajánlat.</p>';
      return reply(200,mime['.html'],demoPage('Próbapostafiók',html));
    }
    if (mode==='fixture' && pathname==='/demo-option') {
      const row=inbox.at(-1);
      return reply(200,mime['.html'],demoPage('Előjegyzés · tesztadat',row?'<p>'+row.receipt.holdId+' · OPTION</p><p>Forrás: '+(row.source==='mullers'?'iskolai kampány':'web')+'</p><p>Határidő: '+new Date(row.receipt.expiresAt).toLocaleString('hu-HU',{timeZone:'Europe/Budapest'})+'</p>':''));
    }
    if (!/^\/(osztalykirandulas|assets)\/[\w/.-]*$/.test(pathname)) error('missing',404);
    const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if (!file.startsWith(root+path.sep) || !mime[path.extname(file)]) error('missing',404);
    return reply(200,mime[path.extname(file)],await readFile(file));
  } catch(e) {reply(e.status||404,'application/json',JSON.stringify({error:e.status?e.message:'invalid'}));}
});
function demoPage(title,html) {
  return '<!doctype html><html lang="hu"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/osztalykirandulas/a.css"><link rel="stylesheet" href="/osztalykirandulas/trip.css"><main class="parent-page"><p class="kicker">Helyi bemutató · szintetikus adatok</p><h1>'+title+'</h1>'+html+'</main></html>';
}
server.listen(port,'127.0.0.1',()=>console.log('School-trip '+mode+' ready on loopback '+port));
