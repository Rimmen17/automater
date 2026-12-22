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

// Login is by name; Supabase needs an email, so the name becomes name@loginDomain (onterra.example).
export function nameToEmail(name, domain) {
  const local = String(name).normalize('NFC').trim().toLowerCase()
    .replaceAll('æ', 'ae').replaceAll('ø', 'oe').replaceAll('å', 'aa')
    .normalize('NFD').replace(/[^a-z0-9]/g, '');
  if (!local) throw new Error('Skriv dit navn');
  return `${local}@${domain}`;
}

// ---------- Sales (admin) ----------
// Start of the current calendar month, quarter (jan-mar, apr-jun, jul-sep, okt-dec) or year, local time.
export function periodStart(kind, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth();
  if (kind === 'maaned') return new Date(y, m, 1);
  if (kind === 'kvartal') return new Date(y, m - (m % 3), 1);
  return new Date(y, 0, 1);
}

// The period `offset` steps from the current one (0 = now, -1 = the one before): { from, to, label },
// from inclusive, to exclusive.
export function periodRange(kind, offset = 0, now = new Date()) {
  const s = periodStart(kind, now), y = s.getFullYear(), m = s.getMonth();
  const step = kind === 'maaned' ? 1 : kind === 'kvartal' ? 3 : 12;
  const from = new Date(y, m + offset * step, 1), to = new Date(y, m + (offset + 1) * step, 1);
  return { from, to, label: periodLabel(kind, from) };
}

const MONTH_NAMES = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
export function periodLabel(kind, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth();
  if (kind === 'maaned') return `${MONTH_NAMES[m][0].toUpperCase()}${MONTH_NAMES[m].slice(1)} ${y}`;
  if (kind === 'kvartal') { const q = Math.floor(m / 3); return `${q + 1}. kvartal ${y} (${MONTHS[q * 3]}-${MONTHS[q * 3 + 2]})`; }
  return String(y);
}

// Splits the Solgt rows into drinks and sweets for the printed sheet. Receipts hold no category, so it
// comes from the product list: same group and name, else same name, else same group, else 'andet'.
export function byCategory(rows, products) {
  const find = r => products.find(p => p.group_name === r.group && p.name === r.name)
    || products.find(p => p.name === r.name) || products.find(p => p.group_name === r.group);
  const out = [['drikke', 'Drikke'], ['slik', 'Slik og snacks'], ['andet', 'Andre varer']].map(([key, title]) => ({ key, title, rows: [], total: 0 }));
  for (const r of rows) {
    const c = find(r)?.category, g = out.find(x => x.key === c) || out[2];
    g.rows.push(r); g.total += r.qty;
  }
  return out.filter(g => g.rows.length);
}

// How many of each product the receipts made on or after `from` add up to, most first.
// Lines are matched by group and name as written on the receipt, so renamed products still count.
export function salesTotals(receipts, from) {
  const t = from.getTime(), sums = new Map();
  let count = 0;
  for (const r of receipts) {
    if (new Date(r.created_at).getTime() < t) continue;
    count++;
    for (const it of r.items) {
      const key = it.group + '\u0000' + it.name;
      const s = sums.get(key) || { group: it.group, name: it.name, qty: 0 };
      s.qty += it.qty; sums.set(key, s);
    }
  }
  const rows = [...sums.values()].sort((a, b) => b.qty - a.qty || lineLabel(a.group, a.name).localeCompare(lineLabel(b.group, b.name), 'da'));
  return { rows, receipts: count, total: rows.reduce((s, r) => s + r.qty, 0) };
}
