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

export async function listProducts() {
  if (demo) return (await demoState()).products;
  return check(await (await client()).from('automat_products').select('*').order('sort'));
}

export async function createReceipt(items) {
  if (demo) {
    const s = await demoState();
    const r = { id: 'r' + Date.now(), created_at: new Date().toISOString(), items };
    s.receipts.unshift(r); demoSave(s); return r;
  }
  return check(await (await client()).from('automat_receipts').insert({ items }).select().single());
}

export async function listReceipts(limit = 40) {
  if (demo) return (await demoState()).receipts.slice(0, limit);
  return check(await (await client()).from('automat_receipts').select('*').order('created_at', { ascending: false }).limit(limit));
}

export async function getReceipt(id) {
  if (demo) return (await demoState()).receipts.find(r => r.id === id) || null;
  return check(await (await client()).from('automat_receipts').select('*').eq('id', id).maybeSingle());
}

export async function deleteReceipt(id) {
  if (demo) { const s = await demoState(); s.receipts = s.receipts.filter(r => r.id !== id); demoSave(s); return; }
  const rows = check(await (await client()).from('automat_receipts').delete().eq('id', id).select('id'));
  if (!rows.length) throw new Error('Kvitteringen blev ikke slettet.');
}

// ---- Admin ----

export async function signIn(name, password) {
  if (demo) { if (password !== 'demo123') throw new Error('Forkert navn eller adgangskode'); return; }
  const { error } = await (await client()).auth.signInWithPassword({ email: nameToEmail(name, config.loginDomain), password });
  if (error) throw new Error('Forkert navn eller adgangskode');
}

export async function signOut() {
  if (demo) return;
  await (await client()).auth.signOut({ scope: 'local' });   // only this device, never Rimbak's other sessions
}

// true when signed in as Rimbak's admin, false when signed out or a normal member.
export async function amAdmin() {
  if (demo) return sessionStorage.getItem('automater-demo-admin') === '1';
  const c = await client();
  const { data } = await c.auth.getSession();
  if (!data.session) return false;
  const { data: ok, error } = await c.schema('rimbak').rpc('is_admin');
  return !error && ok === true;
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
