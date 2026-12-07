// Data layer. Real mode talks to Supabase; demo mode (empty supabaseUrl) keeps everything in this browser.
import { config } from './config.js';
import { nameToEmail } from './logic.js';

let sb = null;
const demo = !config.supabaseUrl;
const DEMO_KEY = 'automater-demo';

async function client() {
  if (sb) return sb;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
  sb = createClient(config.supabaseUrl, config.supabaseAnonKey, { auth: { storageKey: config.storageKey } });
  return sb;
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
    const rows = check(await (await client()).from('automat_products').select('*').order('sort'));
    localStorage.setItem(PRODUCTS_CACHE, JSON.stringify(rows));
    return rows;
  } catch (e) {
    const cached = JSON.parse(localStorage.getItem(PRODUCTS_CACHE) || 'null');
    if (cached) return cached;
    throw e;
  }
}

// Receipts live only on this phone (Christian, 2026-12-06: one person fills the machines), newest
// first, at most 200. No signal needed to make, read, tick or delete them.
const RECEIPTS_KEY = 'automater-receipts';
const MAX_RECEIPTS = 200;
const loadReceipts = () => JSON.parse(localStorage.getItem(RECEIPTS_KEY) || '[]');
const saveReceipts = list => localStorage.setItem(RECEIPTS_KEY, JSON.stringify(list.slice(0, MAX_RECEIPTS)));

export async function createReceipt(items) {
  const id = (crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now() + Math.random().toString(36).slice(2, 8));
  const r = { id, created_at: new Date().toISOString(), items };
  saveReceipts([r, ...loadReceipts()]);
  return r;
}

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
  return !error && ok === true;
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
