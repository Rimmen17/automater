// Data layer. Real mode talks to Supabase; demo mode (empty supabaseUrl) keeps everything in this browser.
import { config } from './config.js';
import { nameToEmail } from './logic.js';

let sb = null;
const demo = !config.supabaseUrl;
const DEMO_KEY = 'automater-demo';

// 2026-12-21: on a weak signal a request could hang forever and leave the page blank, even with the
// products saved on the phone. Every network step at start now has a time limit (then: saved copy).
export const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('Ingen forbindelse')), ms))]);

let sbLoad = null;   // the library is loaded once; a slow or failed load is tried again next time
async function client() {
  if (sb) return sb;
  sbLoad ||= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm')
    .then(({ createClient }) => (sb ||= createClient(config.supabaseUrl, config.supabaseAnonKey, { auth: { storageKey: config.storageKey } })))
    .catch(e => { sbLoad = null; throw e; });
  return withTimeout(sbLoad, 6000);
}

async function demoState() {
  let s = JSON.parse(localStorage.getItem(DEMO_KEY) || 'null');
  if (!s) {
    const seed = await (await fetch('js/seed.json')).json();
    s = { products: seed.map((p, i) => ({ id: 'p' + i, active: true, ...p })), receipts: [] };
    localStorage.setItem(DEMO_KEY, JSON.stringify(s));
  }
  return s;
}
const demoSave = s => localStorage.setItem(DEMO_KEY, JSON.stringify(s));

function check({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

export const isDemo = demo;

// Products are shared (Supabase). The last list fetched is kept on the phone, so the app still
// shows the products when there is no signal.
const PRODUCTS_CACHE = 'automater-products-cache';
export async function listProducts() {
  if (demo) return (await demoState()).products;
  try {
    const rows = check(await withTimeout((async () => (await client()).from('automat_products').select('*').order('sort'))(), 8000));
    localStorage.setItem(PRODUCTS_CACHE, JSON.stringify(rows));
    return rows;
  } catch (e) {
    const cached = JSON.parse(localStorage.getItem(PRODUCTS_CACHE) || 'null');
    if (cached) return cached;
    throw e;
  }
}

// Each phone keeps its own receipts, newest first, at most 200, so making, reading, ticking and
// deleting needs no signal. Every receipt is also sent to the shared table automat_receipts for
// the admins (Christian, 2026-12-17). Unsent receipts wait in a queue on the phone (whole receipts,
// so deleting the phone copy does not lose the sale) and go up when there is signal.
const RECEIPTS_KEY = 'automater-receipts';
const MAX_RECEIPTS = 200;
const loadReceipts = () => JSON.parse(localStorage.getItem(RECEIPTS_KEY) || '[]');
const saveReceipts = list => localStorage.setItem(RECEIPTS_KEY, JSON.stringify(list.slice(0, MAX_RECEIPTS)));

const UNSENT_KEY = 'automater-unsent';
const BACKFILL_KEY = 'automater-backfilled';   // receipts made before 2026-12-17 are queued once
const loadUnsent = () => JSON.parse(localStorage.getItem(UNSENT_KEY) || '[]');
const saveUnsent = list => localStorage.setItem(UNSENT_KEY, JSON.stringify(list));
const uuid = () => crypto.randomUUID ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export async function createReceipt(items) {
  const r = { id: uuid(), created_at: new Date().toISOString(), items };
  saveReceipts([r, ...loadReceipts()]);
  if (!demo) saveUnsent([...loadUnsent(), r]);
  syncReceipts();   // in the background; never blocks the receipt
  return r;
}

// Sends queued receipts. A receipt already on the server (sent before, answer lost) counts as sent.
let syncing = null;
export function syncReceipts() {
  if (demo) return Promise.resolve();
  return syncing ||= (async () => {
    try {
      if (!localStorage.getItem(BACKFILL_KEY)) {
        const queued = new Set(loadUnsent().map(r => r.id));
        // Old receipts may have a non-uuid id: give each a fixed server id once, so a resend is a no-op.
        saveUnsent([...loadUnsent(), ...loadReceipts().filter(r => !queued.has(r.id)).map(r => ({ ...r, sid: isUuid(r.id) ? r.id : uuid() }))]);
        localStorage.setItem(BACKFILL_KEY, '1');
      }
      const c = await client();
      for (const r of loadUnsent()) {
        const row = { id: r.sid || r.id, created_at: r.created_at, items: r.items };
        const { error } = await c.from('automat_receipts').insert(row);
        if (error && error.code !== '23505') break;   // no signal or refused: try again later
        saveUnsent(loadUnsent().filter(x => x.id !== r.id));
      }
    } catch { /* no signal: try again later */ }
    finally { syncing = null; }
  })();
}
export const unsentCount = () => loadUnsent().length;

export async function listReceipts(limit = 40) {
  return loadReceipts().slice(0, limit);
}

export async function getReceipt(id) {
  return loadReceipts().find(r => r.id === id) || null;
}

export async function deleteReceipt(id) {
  const list = loadReceipts();
  if (!list.some(r => r.id === id)) throw new Error('Kvitteringen findes ikke.');
  saveReceipts(list.filter(r => r.id !== id));
}

// ---- Admin ----

export async function signIn(name, password) {
  if (demo) { if (password !== 'demo123') throw new Error('Forkert navn eller adgangskode'); return; }
  const { error } = await (await client()).auth.signInWithPassword({ email: nameToEmail(name, config.loginDomain), password });
  if (error) throw new Error('Forkert navn eller adgangskode');
}

export async function signOut() {
  if (demo) return;
  await (await client()).auth.signOut({ scope: 'local' });   // only this device
}

// true when signed in with an account listed in automat_admins, false otherwise.
export async function amAdmin() {
  if (demo) return sessionStorage.getItem('automater-demo-admin') === '1';
  const c = await client();
  const { data } = await c.auth.getSession();
  if (!data.session) return false;
  const { data: ok, error } = await c.rpc('automat_is_admin');
  if (!error && ok === true) reportSeen();
  return !error && ok === true;
}
// Tells the App Dashboard that this person opened this app (supabase/app-seen.sql in the dashboard
// repository). Never shows an error: the site works the same without it.
export async function reportSeen() {
  if (document.visibilityState !== 'visible') return;
  try { await (await client()).rpc('app_seen', { p_app: 'automater' }); } catch { /* no signal: not counted */ }
}
// Visit counter: every page load adds 1 (open to all); only admins can read the number.
export async function bumpVisits() {
  if (demo) return;
  try { await (await client()).rpc('automat_bump_visits'); } catch { /* no signal: not counted */ }
}
export async function getVisits() {
  if (demo) return 0;
  return check(await (await client()).rpc('automat_get_visits'));
}

export const demoAdmin = on => sessionStorage.setItem('automater-demo-admin', on ? '1' : '0');

// Supabase answers with at most 1,000 rows, so fetch page after page until all rows are here.
// page(start, end) must return { data, error, count }. The id check drops a row that moved to the
// next page because a new receipt came in meanwhile.
export async function fetchAllPages(page, size = 1000) {
  const rows = new Map();
  for (let start = 0; ;) {
    const res = await page(start, start + size - 1);
    const data = check(res);
    for (const r of data) rows.set(r.id, r);
    start += data.length;
    if (!data.length || start >= res.count) return [...rows.values()];
  }
}

// All receipts from every phone (admins only), newest first. Demo mode shows this browser's own.
// from inclusive, to exclusive; both optional.
export async function listAllReceipts(from, to) {
  if (demo) return loadReceipts().filter(r => (!from || new Date(r.created_at) >= from) && (!to || new Date(r.created_at) < to));
  const c = await client();
  return fetchAllPages((start, end) => {
    let q = c.from('automat_receipts').select('id, created_at, items', { count: 'exact' })
      .order('created_at', { ascending: false }).order('id').range(start, end);
    if (from) q = q.gte('created_at', from.toISOString());
    if (to) q = q.lt('created_at', to.toISOString());
    return q;
  });
}
// When the oldest receipt was made (null if none), so the period picker knows how far back to go.
export async function firstReceiptDate() {
  if (demo) { const l = loadReceipts(); return l.length ? new Date(Math.min(...l.map(r => +new Date(r.created_at)))) : null; }
  const rows = check(await (await client()).from('automat_receipts').select('created_at').order('created_at').limit(1));
  return rows[0] ? new Date(rows[0].created_at) : null;
}
export async function getAllReceipt(id) {
  if (demo) return loadReceipts().find(r => r.id === id) || null;
  const rows = check(await (await client()).from('automat_receipts').select('id, created_at, items').eq('id', id));
  return rows[0] || null;
}
export async function deleteAllReceipt(id) {
  if (demo) return deleteReceipt(id);
  const rows = check(await (await client()).from('automat_receipts').delete().eq('id', id).select('id'));
  if (!rows.length) throw new Error('Ikke slettet (kun admin kan slette).');
}

export async function saveProduct(p) {
  const row = { group_name: p.group_name, name: p.name, category: p.category, sort: p.sort, color: p.color || null, image_url: p.image_url || null, active: p.active !== false };
  if (demo) {
    const s = await demoState();
    if (p.id) Object.assign(s.products.find(x => x.id === p.id), row);
    else s.products.push({ id: 'p' + Date.now(), ...row });
    demoSave(s); return;
  }
  const c = await client();
  const q = p.id ? c.from('automat_products').update(row).eq('id', p.id) : c.from('automat_products').insert(row);
  const rows = check(await q.select('id'));
  if (!rows.length) throw new Error('Ikke gemt (kun admin kan redigere).');
}

// Sets the sort value of several products (used to move a whole group up or down).
export async function updateSorts(pairs) {
  if (demo) { const s = await demoState(); for (const { id, sort } of pairs) s.products.find(p => p.id === id).sort = sort; demoSave(s); return; }
  const c = await client();
  for (const { id, sort } of pairs) {
    const rows = check(await c.from('automat_products').update({ sort }).eq('id', id).select('id'));
    if (!rows.length) throw new Error('Ikke gemt (kun admin kan redigere).');
  }
}

export async function deleteProduct(id) {
  if (demo) { const s = await demoState(); s.products = s.products.filter(p => p.id !== id); demoSave(s); return; }
  const rows = check(await (await client()).from('automat_products').delete().eq('id', id).select('id'));
  if (!rows.length) throw new Error('Ikke slettet (kun admin kan slette).');
}

// Uploads an already resized JPEG blob and returns its public address.
export async function uploadImage(blob) {
  if (demo) return await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
  const c = await client();
  const path = `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  check(await c.storage.from(config.bucket).upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
  return c.storage.from(config.bucket).getPublicUrl(path).data.publicUrl;
}
