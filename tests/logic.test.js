import test from 'node:test';
import assert from 'node:assert/strict';
import { groupProducts, buildReceipt, totalCount, lineLabel, receiptText, initials, textOn, nameToEmail, periodStart, periodLabel, periodRange, salesTotals, byCategory } from '../js/logic.js';

const P = [
  { id: 'a', group_name: 'Pepsi', name: 'Pepsi Max flaske', category: 'drikke', sort: 30 },
  { id: 'b', group_name: 'Gajol', name: 'Blå', category: 'slik', sort: 20 },
  { id: 'c', group_name: 'Pepsi', name: 'Pepsi lime', category: 'drikke', sort: 40 },
  { id: 'd', group_name: 'Red Bull', name: 'Red Bull', category: 'drikke', sort: 10 },
  { id: 'e', group_name: 'Gajol', name: 'Sort', category: 'slik', sort: 25, active: false },
];

test('groups follow sort order and hide inactive', () => {
  const g = groupProducts(P);
  assert.deepEqual(g.map(x => x.group), ['Red Bull', 'Gajol', 'Pepsi']);
  assert.deepEqual(g[1].items.map(x => x.id), ['b']);
});
test('category and search filter', () => {
  assert.deepEqual(groupProducts(P, 'slik').map(x => x.group), ['Gajol']);
  assert.deepEqual(groupProducts(P, 'alle', 'lime')[0].items.map(x => x.id), ['c']);
  assert.deepEqual(groupProducts(P, 'alle', 'gajol blå')[0].items.map(x => x.id), ['b']);
});
test('receipt keeps product order, drops zero', () => {
  const r = buildReceipt({ c: 2, d: 1, b: 0 }, P);
  assert.deepEqual(r, [{ group: 'Red Bull', name: 'Red Bull', qty: 1 }, { group: 'Pepsi', name: 'Pepsi lime', qty: 2 }]);
  assert.equal(totalCount({ a: 2, b: 3, x: 0 }), 5);
});
test('labels avoid repeating the group', () => {
  assert.equal(lineLabel('Red Bull', 'Red Bull'), 'Red Bull');
  assert.equal(lineLabel('Pepsi', 'Pepsi lime'), 'Pepsi lime');
  assert.equal(lineLabel('Gajol', 'Blå'), 'Gajol Blå');
});
test('receipt text', () => {
  const t = receiptText([{ group: 'Gajol', name: 'Blå', qty: 3 }, { group: 'Pepsi', name: 'Pepsi lime', qty: 2 }], '2026-12-05T19:05:00Z');
  assert.match(t, /^Hent fra lageret \(5\. dec 2026 kl\. \d\d:05\)/);
  assert.match(t, /Gajol\n  3 x Gajol Blå\n\nPepsi\n  2 x Pepsi lime/);
  assert.match(t, /I alt 5 stk\.$/);
});
test('tile helpers', () => {
  assert.equal(initials('Faxe Kondi', 'Pink'), 'FP');
  assert.equal(initials('Red Bull', 'Red Bull'), 'RE');
  assert.equal(textOn('#e9e6df'), '#1d1d1d');
  assert.equal(textOn('#2b2b2b'), '#fff');
});
test('login name matches Rimbak', () => {
  assert.equal(nameToEmail(' Christian ', 'familiekalender.example'), 'christian@familiekalender.example');
  assert.equal(nameToEmail('Søren Å', 'x.example'), 'soerenaa@x.example');
  assert.throws(() => nameToEmail('  ', 'x'));
});

test('period starts: month, calendar quarter, year', () => {
  const now = new Date(2026, 11, 17, 12, 0);   // 17 Dec 2026
  assert.deepEqual(periodStart('maaned', now), new Date(2026, 11, 1));
  assert.deepEqual(periodStart('kvartal', now), new Date(2026, 9, 1));
  assert.deepEqual(periodStart('aar', now), new Date(2026, 0, 1));
  assert.deepEqual(periodStart('kvartal', new Date(2026, 2, 31)), new Date(2026, 0, 1));
  assert.deepEqual(periodStart('kvartal', new Date(2026, 3, 1)), new Date(2026, 3, 1));
  assert.equal(periodLabel('maaned', now), 'December 2026');
  assert.equal(periodLabel('kvartal', now), '4. kvartal 2026 (okt-dec)');
  assert.equal(periodLabel('aar', now), '2026');
});
test('sales add up per product inside the period, most first', () => {
  const R = [
    { created_at: new Date(2026, 11, 2).toISOString(), items: [{ group: 'Pepsi', name: 'Pepsi glas', qty: 4 }, { group: 'Slik', name: "M&M's", qty: 2 }] },
    { created_at: new Date(2026, 11, 9).toISOString(), items: [{ group: 'Slik', name: "M&M's", qty: 5 }] },
    { created_at: new Date(2026, 10, 30).toISOString(), items: [{ group: 'Pepsi', name: 'Pepsi glas', qty: 100 }] },
  ];
  const s = salesTotals(R, new Date(2026, 11, 1));
  assert.equal(s.receipts, 2);
  assert.equal(s.total, 11);
  assert.deepEqual(s.rows.map(r => [r.name, r.qty]), [["M&M's", 7], ['Pepsi glas', 4]]);
  assert.equal(salesTotals(R, new Date(2026, 9, 1)).total, 111);
  assert.equal(salesTotals([], new Date(2026, 0, 1)).total, 0);
});
test('period ranges step back through months, quarters and years', () => {
  const now = new Date(2026, 11, 17);
  const m = periodRange('maaned', -1, now);
  assert.deepEqual([m.from, m.to, m.label], [new Date(2026, 10, 1), new Date(2026, 11, 1), 'November 2026']);
  assert.equal(periodRange('maaned', -12, now).label, 'December 2025');
  const q = periodRange('kvartal', -4, now);
  assert.deepEqual([q.from, q.to, q.label], [new Date(2025, 9, 1), new Date(2026, 0, 1), '4. kvartal 2025 (okt-dec)']);
  assert.equal(periodRange('kvartal', -1, now).label, '3. kvartal 2026 (jul-sep)');
  const y = periodRange('aar', -1, now);
  assert.deepEqual([y.from, y.to, y.label], [new Date(2025, 0, 1), new Date(2026, 0, 1), '2025']);
  assert.deepEqual(periodRange('aar', 0, now).to, new Date(2027, 0, 1));
});

// Supabase never sends more than 1,000 rows at a time (here `cap`), whatever is asked for.
const { fetchAllPages } = await import('../js/backend.js');
const server = (n, cap = 1000) => {
  const all = Array.from({ length: n }, (_, i) => ({ id: 'r' + i }));
  const page = async (start, end) => { page.calls++; return { data: all.slice(start, Math.min(end + 1, start + cap)), error: null, count: n }; };
  page.calls = 0;
  return page;
};
test('fetchAllPages gets every row, also past 1,000', async () => {
  for (const [n, calls] of [[0, 1], [3, 1], [1000, 1], [1001, 2], [2500, 3]]) {
    const page = server(n), rows = await fetchAllPages(page);
    assert.equal(rows.length, n); assert.equal(new Set(rows.map(r => r.id)).size, n); assert.equal(page.calls, calls);
  }
  assert.equal((await fetchAllPages(server(1095, 400))).length, 1095);
});
test('fetchAllPages passes an error on', async () => {
  await assert.rejects(fetchAllPages(async () => ({ data: null, error: { message: 'nej' }, count: null })), /nej/);
});

test('byCategory splits sold rows into drinks, sweets and the rest', () => {
  const rows = [{ group: 'Pepsi', name: 'Pepsi lime', qty: 7 }, { group: 'Gajol', name: 'Omdøbt', qty: 5 }, { group: 'Ny gruppe', name: 'Sort', qty: 4 }, { group: 'Væk', name: 'Væk', qty: 1 }];
  const g = byCategory(rows, P);
  assert.deepEqual(g.map(x => [x.key, x.total, x.rows.length]), [['drikke', 7, 1], ['slik', 9, 2], ['andet', 1, 1]]);
  assert.equal(g.reduce((s, x) => s + x.total, 0), 17);
  assert.deepEqual(byCategory([], P), []);
});
