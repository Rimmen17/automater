// Pure helpers, no DOM and no network, so they can be unit tested with node --test.

// Products in display order, filtered by category ('alle', 'drikke', 'slik') and a search text,
// grouped as [{ group, items: [...] }] in the order the groups first appear.
export function groupProducts(products, category = 'alle', query = '') {
  const q = query.trim().toLowerCase();
  const shown = products
    .filter(p => p.active !== false)
    .filter(p => category === 'alle' || p.category === category)
    .filter(p => !q || `${p.group_name} ${p.name}`.toLowerCase().includes(q))
    .sort((a, b) => a.sort - b.sort);
  const groups = [];
  const byName = new Map();
  for (const p of shown) {
    if (!byName.has(p.group_name)) {
      const g = { group: p.group_name, items: [] };
      byName.set(p.group_name, g);
      groups.push(g);
    }
    byName.get(p.group_name).items.push(p);
  }
  return groups;
}

// cart is { productId: count }. Returns receipt lines in product order, only counts above 0.
// A line keeps the names, so an old receipt still reads right after a product is renamed or deleted.
export function buildReceipt(cart, products) {
  return products
    .filter(p => (cart[p.id] || 0) > 0)
    .sort((a, b) => a.sort - b.sort)
    .map(p => ({ group: p.group_name, name: p.name, qty: cart[p.id] }));
}

export function totalCount(cart) {
  return Object.values(cart).reduce((s, n) => s + (n > 0 ? n : 0), 0);
}

// "Ice tea Lemon" reads badly when the variant repeats the group ("Red Bull Red Bull").
export function lineLabel(group, name) {
  if (name.toLowerCase() === group.toLowerCase()) return group;
  if (name.toLowerCase().startsWith(group.toLowerCase())) return name;
  return `${group} ${name}`;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
export function formatDate(iso) {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()} kl. ${hh}:${mm}`;
}

// Plain text version for sharing or copying.
export function receiptText(items, iso) {
  const lines = [`Hent fra lageret (${formatDate(iso)})`, ''];
  let group = null;
  for (const it of items) {
    if (it.group !== group) {
      if (group !== null) lines.push('');
      lines.push(it.group);
      group = it.group;
    }
    lines.push(`  ${it.qty} x ${lineLabel(it.group, it.name)}`);
  }
  lines.push('', `I alt ${items.reduce((s, it) => s + it.qty, 0)} stk.`);
  return lines.join('\n');
}

// Two letters for a tile without a picture: "Faxe Kondi" + "Pink" gives "FP".
export function initials(group, name) {
  const first = s => (s.trim()[0] || '').toUpperCase();
  return name.toLowerCase() === group.toLowerCase() ? group.slice(0, 2).toUpperCase() : first(group) + first(name);
}

// Readable text colour on a tile colour.
export function textOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#fff';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? '#1d1d1d' : '#fff';
}

// Login is by name; Supabase needs an email, so the name becomes name@loginDomain (siemens.example).
export function nameToEmail(name, domain) {
  const local = String(name).normalize('NFC').trim().toLowerCase()
    .replaceAll('æ', 'ae').replaceAll('ø', 'oe').replaceAll('å', 'aa')
    .normalize('NFD').replace(/[^a-z0-9]/g, '');
  if (!local) throw new Error('Skriv dit navn');
  return `${local}@${domain}`;
}
