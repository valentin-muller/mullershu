import { apiOrigin, mode } from './trip-config.js';

export const $ = id => document.getElementById(id);
export const ft = n => new Intl.NumberFormat('hu-HU').format(n) + ' Ft';
export const date = iso => new Intl.DateTimeFormat('hu-HU', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
export const deadline = iso => new Intl.DateTimeFormat('hu-HU', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Budapest' }).format(new Date(iso));
export const addDays = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
export const el = (tag, content, cls) => {
  const node = document.createElement(tag);
  if (content != null) node.textContent = content;
  if (cls) node.className = cls;
  return node;
};
export function action(label, callback, cls = 'ghost') {
  const node = el('button', label, cls);
  node.type = 'button';
  node.addEventListener('click', callback);
  return node;
}
export async function api(path, { query, body, proof, parent } = {}) {
  if (mode !== 'live' && mode !== 'fixture') throw new Error('inquiry mode');
  const url = new URL('/api/public/school-trip/' + path, apiOrigin || location.origin);
  if (query) url.search = new URLSearchParams(query);
  const headers = {};
  if (proof) headers['X-School-Trip-Proof'] = proof;
  if (parent) headers['X-School-Trip-Parent'] = parent;
  if (body) headers['Content-Type'] = 'application/json';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers,
      signal: controller.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error'
    });
    const data = await response.json();
    if (!response.ok) throw Object.assign(new Error('request'), { status: response.status, code: data.error });
    return data;
  } finally { clearTimeout(timer); }
}
export function stash(key, value) {
  try {
    if (value === undefined) return JSON.parse(sessionStorage.getItem('schoolTrip.' + key));
    if (value === null) sessionStorage.removeItem('schoolTrip.' + key);
    else sessionStorage.setItem('schoolTrip.' + key, JSON.stringify(value));
  } catch { /* The manual code also works with storage disabled. */ }
}
