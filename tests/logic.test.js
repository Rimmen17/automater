import test from 'node:test';
import assert from 'node:assert/strict';
import { groupProducts, buildReceipt, totalCount, lineLabel, receiptText, initials, textOn, nameToEmail } from '../js/logic.js';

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
