import * as db from './backend.js';
import { groupProducts, buildReceipt, totalCount, lineLabel, formatDate, receiptText, initials, textOn, periodRange, salesTotals, byCategory } from './logic.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CART_KEY = 'automater-cart';
const TICK_KEY = id => 'automater-tick-' + id;
const FOLD_KEY = 'automater-folded';
const EDIT_FOLD_KEY = 'automater-edit-folded';

let products = [];
let cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
let filter = 'alle';
let query = '';
let admin = false;
let folded = new Set(JSON.parse(localStorage.getItem(FOLD_KEY) || '[]'));   // group names folded on this phone
let editFolded = new Set(JSON.parse(localStorage.getItem(EDIT_FOLD_KEY) || '[]'));   // same, for the edit list under the gear
let per = { kind: 'maaned', off: 0 };   // period picker: 'maaned'/'kvartal'/'aar', steps back from now

function saveCart() { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
function saveFolded() { localStorage.setItem(FOLD_KEY, JSON.stringify([...folded])); }
// Heading of a group: tap to fold. Shows how many of its items are in the cart.
function groupHead(g, isFolded) {
  const n = g.items.reduce((s, p) => s + (cart[p.id] || 0), 0);
  return `<button class="group${isFolded ? ' folded' : ''}" data-g="${esc(g.group)}" aria-expanded="${!isFolded}"><span>${esc(g.group)}${n ? `<span class="gc"> · ${n}</span>` : ''}</span><span class="arr" aria-hidden="true">▾</span></button>`;
}
function toast(msg, ms = 2200) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), ms);
}

function picture(p) {
  if (p.image_url) return `<img src="${esc(p.image_url)}" alt="" loading="lazy">`;
  const bg = p.color || '#3d7fb8';
  return `<div class="tile" style="background:${esc(bg)};color:${textOn(bg)}">${esc(initials(p.group_name, p.name))}</div>`;
}

// ---------- Fyld op ----------
function renderFill() {
  const groups = groupProducts(products, filter, query);
  const searching = query.trim() !== '';          // a search shows every match, folded or not
  const isFolded = g => !searching && folded.has(g.group);
  const allFolded = groups.length > 0 && groups.every(isFolded);
  $('#view').innerHTML = `
    <div class="tools">
      ${['alle', 'drikke', 'slik'].map(c => `<button class="chip${c === filter ? ' on' : ''}" data-f="${c}">${{ alle: 'Alle', drikke: 'Drikke', slik: 'Slik og snacks' }[c]}</button>`).join('')}
      ${searching || !groups.length ? '' : `<button class="chip fold" data-fold="${allFolded ? 'open' : 'fold'}">${allFolded ? 'Åbn alle' : 'Fold alle'}</button>`}
      <input class="search" type="search" placeholder="Søg" value="${esc(query)}" aria-label="Søg">
    </div>
    ${groups.length ? groups.map(g => `
      ${groupHead(g, isFolded(g))}
      <div class="grid" data-g="${esc(g.group)}"${isFolded(g) ? ' hidden' : ''}>${g.items.map(itemCard).join('')}</div>`).join('') : '<div class="empty">Ingen varer matcher.</div>'}`;
  $('#view').querySelectorAll('.chip[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; renderFill(); });
  const fb = $('.chip.fold');
  if (fb) fb.onclick = () => {
    groups.forEach(g => fb.dataset.fold === 'fold' ? folded.add(g.group) : folded.delete(g.group));
    saveFolded(); renderFill();
  };
  $('#view').querySelectorAll('button.group').forEach(h => h.onclick = () => {
    if (searching) return;
    const name = h.dataset.g;
    folded.has(name) ? folded.delete(name) : folded.add(name);
    saveFolded(); renderFill();
  });
  const s = $('.search');
  s.oninput = () => { query = s.value; const pos = s.selectionStart; renderFill(); const n = $('.search'); n.focus(); n.setSelectionRange(pos, pos); };
  // Sets one product's count and redraws only its card, its group's count and the bar.
  const setCount = (grid, id, n) => {
    if (n > 0) cart[id] = Math.min(999, n); else delete cart[id];
    saveCart();
    const el = grid.querySelector(`.item[data-id="${CSS.escape(id)}"]`);
    if (el) el.outerHTML = itemCard(products.find(x => x.id === id));
    const g = groups.find(x => x.group === grid.dataset.g);
    if (g) {   // refresh only the count, so the heading keeps its tap handler
      const c = g.items.reduce((s, p) => s + (cart[p.id] || 0), 0);
      grid.previousElementSibling.firstElementChild.innerHTML = esc(g.group) + (c ? `<span class="gc"> · ${c}</span>` : '');
    }
    updateBar();
  };
  $('#view').querySelectorAll('.grid').forEach(grid => {
    // Long-press (about half a second) opens the number box. Its release lands on the open box, so taps
    // are only ignored while the box is open (no flag that could swallow the next real tap).
    let timer = null, start = null;
    const cancel = () => { clearTimeout(timer); timer = null; };
    grid.onpointerdown = e => {
      const el = e.target.closest('.item'); if (!el || e.target.closest('.minus')) return;
      start = [e.clientX, e.clientY];
      timer = setTimeout(() => { timer = null; askCount(el.dataset.id, n => setCount(grid, el.dataset.id, n)); }, 500);
    };
    grid.onpointermove = e => { if (timer && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) cancel(); };
    grid.onpointerup = grid.onpointercancel = grid.onpointerleave = cancel;
    grid.oncontextmenu = e => { if (e.target.closest('.item')) e.preventDefault(); };
    grid.onclick = e => {
      const el = e.target.closest('.item'); if (!el) return;
      if ($('#qtybox')?.open) return;
      const id = el.dataset.id;
      if (e.target.closest('.qty')) return askCount(id, n => setCount(grid, id, n));
      if (e.target.closest('.minus')) setCount(grid, id, (cart[id] || 0) - 1);
      else setCount(grid, id, (cart[id] || 0) + 1);
    };
  });
  updateBar();
}

// Number box: type how many of one product. done(n) is called on Gem; Annuller changes nothing.
function askCount(id, done) {
  const p = products.find(x => x.id === id); if (!p) return;
  let d = $('#qtybox');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'qtybox'; d.className = 'qtybox';
    d.innerHTML = `<form method="dialog"><div class="qn"></div>
      <input type="number" inputmode="numeric" pattern="[0-9]*" aria-label="Antal">
      <div class="actions"><button value="cancel" class="ghost" formnovalidate>Annuller</button><button value="ok" class="primary">Gem</button></div></form>`;
    document.body.appendChild(d);
  }
  const same = p.name.toLowerCase() === p.group_name.toLowerCase();
  d.querySelector('.qn').textContent = same ? p.name : `${p.group_name} · ${p.name}`;
  const input = d.querySelector('input');
  input.value = cart[id] || '';
  d.onclose = () => {
    if (d.returnValue !== 'ok') return;
    const n = parseInt(input.value, 10);
    done(Number.isFinite(n) && n > 0 ? Math.min(999, n) : 0);
  };
  d.returnValue = '';
  d.showModal();
  input.focus(); input.select();
}

function itemCard(p) {
  const n = cart[p.id] || 0;
  const same = p.name.toLowerCase() === p.group_name.toLowerCase();
  return `<div class="item${n ? ' has' : ''}" data-id="${esc(p.id)}">
    <div class="pic">${picture(p)}</div>
    <div class="lbl">${esc(p.name)}${same ? '' : `<small>${esc(p.group_name)}</small>`}</div>
    ${n ? `<span class="qty">${n}</span><button class="minus" aria-label="Fjern en">−</button>` : ''}
  </div>`;
}

function updateBar() {
  const onFill = (location.hash || '#fyld').startsWith('#fyld');
  const n = totalCount(cart);
  $('#bar').hidden = !onFill;
  $('#make').disabled = n === 0;
  $('#make').textContent = n ? `Lav kvittering (${n} stk.)` : 'Tryk på varerne';
  $('#clear').hidden = n === 0;
}

$('#clear').onclick = () => {
  if (!totalCount(cart)) return;
  if (!$('#clear').dataset.armed) { $('#clear').dataset.armed = '1'; $('#clear').textContent = 'Sikker?'; setTimeout(() => { delete $('#clear').dataset.armed; $('#clear').textContent = 'Nulstil'; }, 3000); return; }
  delete $('#clear').dataset.armed; $('#clear').textContent = 'Nulstil';
  cart = {}; saveCart(); renderFill();
};

$('#make').onclick = async () => {
  const items = buildReceipt(cart, products);
  if (!items.length) return;
  $('#make').disabled = true;
  try {
    const r = await db.createReceipt(items);
    cart = {}; saveCart(); query = ''; filter = 'alle';
    location.hash = '#kvittering/' + r.id;
  } catch (e) {
    toast('Kunne ikke gemme kvitteringen: ' + e.message, 4000);
    $('#make').disabled = false;
  }
};

// ---------- Kvittering ----------
async function renderReceipt(id) {
  $('#view').innerHTML = '<div class="empty">Henter…</div>';
  let r;
  try { r = await db.getReceipt(id); } catch (e) { r = null; }
  if (!r) { $('#view').innerHTML = '<div class="empty">Kvitteringen findes ikke.</div>'; return; }
  const ticks = new Set(JSON.parse(localStorage.getItem(TICK_KEY(id)) || '[]'));
  let html = '', group = null;
  r.items.forEach((it, i) => {
    if (it.group !== group) { html += `<div class="rgroup">${esc(it.group)}</div>`; group = it.group; }
    html += `<div class="rline${ticks.has(i) ? ' done' : ''}" data-i="${i}"><span class="n">${it.qty} ×</span><span>${esc(lineLabel(it.group, it.name))}</span><span class="box">✓</span></div>`;
  });
  const total = r.items.reduce((s, it) => s + it.qty, 0);
  $('#view').innerHTML = `
    <div class="sheet">
      <h2>Hent fra lageret</h2>
      <div class="when">${formatDate(r.created_at)} · tryk på en linje når den er hentet</div>
      ${html}
      <div class="total">I alt ${total} stk.</div>
      <div class="actions">
        <button class="secondary" id="share">Del / kopier</button>
        <button class="secondary" id="back">Ny opfyldning</button>
      </div>
      <div class="actions"><button class="danger" id="del">Slet kvittering</button></div>
    </div>`;
  $('#view').querySelectorAll('.rline').forEach(el => el.onclick = () => {
    const i = +el.dataset.i;
    ticks.has(i) ? ticks.delete(i) : ticks.add(i);
    el.classList.toggle('done', ticks.has(i));
    localStorage.setItem(TICK_KEY(id), JSON.stringify([...ticks]));
  });
  $('#share').onclick = async () => {
    const text = receiptText(r.items, r.created_at);
    try {
      if (navigator.share) await navigator.share({ title: 'Automater', text });
      else { await navigator.clipboard.writeText(text); toast('Kopieret'); }
    } catch { /* share sheet closed */ }
  };
  $('#back').onclick = () => (location.hash = '#fyld');
  $('#del').onclick = () => confirmDelete($('#del'), id, () => (location.hash = '#historik'));
}

// ---------- Historik ----------
async function renderHistory() {
  $('#view').innerHTML = '<div class="empty">Henter…</div>';
  let rows = [];
  try { rows = await db.listReceipts(); } catch (e) { $('#view').innerHTML = `<div class="empty">Kunne ikke hente: ${esc(e.message)}</div>`; return; }
  $('#view').innerHTML = rows.length ? `<ul class="hist">${rows.map(r => `
      <li data-id="${esc(r.id)}"><span>${formatDate(r.created_at)}<br><span class="c">${r.items.reduce((s, it) => s + it.qty, 0)} stk.</span></span><button class="danger small" data-del="${esc(r.id)}">Slet</button></li>`).join('')}</ul>`
    : '<div class="empty">Ingen kvitteringer endnu.</div>';
  $('#view').querySelectorAll('.hist li').forEach(li => li.onclick = e => {
    const b = e.target.closest('[data-del]');
    if (b) return confirmDelete(b, b.dataset.del, () => li.remove());
    location.hash = '#kvittering/' + li.dataset.id;
  });
}

// Two taps: the first arms the button, the second deletes. Unarms itself after 3 seconds.
async function confirmDelete(btn, id, done) {
  if (!btn.dataset.armed) {
    btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = 'Tryk igen for at slette';
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; } }, 3000);
    return;
  }
  btn.disabled = true;
  try { await db.deleteReceipt(id); localStorage.removeItem(TICK_KEY(id)); toast('Kvittering slettet'); done(); }
  catch (e) { btn.disabled = false; toast(e.message, 4000); }
}

// ---------- Rediger ----------
async function renderEdit(editId) {
  admin = await db.amAdmin().catch(() => false);   // no signal: show the login instead of hanging
  if (!admin) {
    $('#view').innerHTML = `
      <form class="login">
        <h2>Admin only</h2>
        <div class="when">Log ind for at redigere varer og billeder.</div>
        <input name="name" placeholder="Navn" autocomplete="username" required>
        <input name="pw" type="password" placeholder="Adgangskode" autocomplete="current-password" required>
        <button class="primary">Log ind</button>
        <div class="err"></div>
      </form>`;
    $('form.login').onsubmit = async e => {
      e.preventDefault();
      const f = e.target;
      try {
        await db.signIn(f.name.value, f.pw.value);
        if (db.isDemo) db.demoAdmin(true);
        if (!(await db.amAdmin())) { await db.signOut(); throw new Error('Den konto har ikke adgang til at redigere.'); }
        admin = true; renderEdit();
      } catch (err) { $('.err').textContent = err.message; }
    };
    return;
  }
  if (editId !== undefined) return renderEditForm(editId);
  const sorted = [...products].sort((a, b) => a.sort - b.sort);
  // Groups in list order (hidden products included), each with a heading that folds and moves.
  const groups = [];
  for (const p of sorted) {
    let g = groups.find(x => x.group === p.group_name);
    if (!g) groups.push(g = { group: p.group_name, items: [] });
    g.items.push(p);
  }
  const allFolded = groups.length > 0 && groups.every(g => editFolded.has(g.group));
  const row = p => `<div class="erow${p.active === false ? ' off' : ''}" data-id="${esc(p.id)}">
      <div class="pic">${picture(p)}</div>
      <div class="t">${esc(p.name)}<small>${esc(p.group_name)} · ${p.category === 'drikke' ? 'Drikke' : 'Slik'}${p.active === false ? ' · skjult' : ''}</small></div><span>›</span></div>`;
  $('#view').innerHTML = `
    <div class="actions" style="margin:0 0 10px"><button class="secondary" id="allr">Totale kvitteringer</button><button class="secondary" id="sold">Solgt</button></div>
    <div class="actions" style="margin:0 0 10px"><button class="primary" id="new">+ Ny vare</button><button class="ghost" id="efold">${allFolded ? 'Åbn alle' : 'Fold alle'}</button><button class="ghost" id="visits">Besøg: …</button><button class="ghost" id="out">Log ud</button></div>
    ${groups.map((g, i) => `
      <div class="ehead${editFolded.has(g.group) ? ' folded' : ''}" data-g="${esc(g.group)}">
        <button class="etoggle" data-g="${esc(g.group)}" aria-expanded="${!editFolded.has(g.group)}"><span>${esc(g.group)} <span class="ec">· ${g.items.length}</span></span><span class="arr" aria-hidden="true">▾</span></button>
        <button class="emove" data-move="-1" data-i="${i}" aria-label="Flyt ${esc(g.group)} op"${i === 0 ? ' disabled' : ''}>↑</button>
        <button class="emove" data-move="1" data-i="${i}" aria-label="Flyt ${esc(g.group)} ned"${i === groups.length - 1 ? ' disabled' : ''}>↓</button>
      </div>
      <div class="egroup"${editFolded.has(g.group) ? ' hidden' : ''}>${g.items.map(row).join('')}</div>`).join('')}`;
  $('#new').onclick = () => (location.hash = '#rediger/ny');
  $('#allr').onclick = () => (location.hash = '#alle');
  $('#sold').onclick = () => (location.hash = '#solgt');
  const showVisits = async () => {
    const b = $('#visits'); if (!b) return;
    b.textContent = 'Besøg: …';
    try { b.textContent = 'Besøg: ' + (await db.getVisits()); } catch { b.textContent = 'Besøg: ?'; }
  };
  $('#visits').onclick = showVisits; showVisits();
  $('#out').onclick = async () => { await db.signOut(); if (db.isDemo) db.demoAdmin(false); admin = false; renderEdit(); };
  const saveEditFolded = () => localStorage.setItem(EDIT_FOLD_KEY, JSON.stringify([...editFolded]));
  $('#efold').onclick = () => {
    groups.forEach(g => allFolded ? editFolded.delete(g.group) : editFolded.add(g.group));
    saveEditFolded(); renderEdit();
  };
  $('#view').querySelectorAll('.etoggle').forEach(b => b.onclick = () => {
    const name = b.dataset.g;
    editFolded.has(name) ? editFolded.delete(name) : editFolded.add(name);
    saveEditFolded(); renderEdit();
  });
  // Moving a group swaps it with its neighbour: both groups' sort values are pooled and handed out
  // again in the new order, so every other product keeps its place.
  $('#view').querySelectorAll('.emove').forEach(b => b.onclick = async () => {
    const i = +b.dataset.i, j = i + +b.dataset.move;
    if (j < 0 || j >= groups.length) return;
    const [first, second] = i < j ? [groups[i], groups[j]] : [groups[j], groups[i]];
    const slots = [...first.items, ...second.items].map(p => p.sort).sort((a, c) => a - c);
    const order = [...second.items, ...first.items];
    const pairs = order.map((p, k) => ({ id: p.id, sort: slots[k] })).filter(x => products.find(p => p.id === x.id).sort !== x.sort);
    $('#view').querySelectorAll('.emove').forEach(x => (x.disabled = true));
    try { await db.updateSorts(pairs); await reload(); renderEdit(); toast('Flyttet'); }
    catch (err) { toast('Kunne ikke flytte: ' + err.message, 4000); await reload().catch(() => {}); renderEdit(); }
  });
  $('#view').querySelectorAll('.erow').forEach(r => r.onclick = () => (location.hash = '#rediger/' + r.dataset.id));
}

function renderEditForm(id) {
  const isNew = id === 'ny';
  const p = isNew
    ? { group_name: '', name: '', category: 'drikke', color: '#3d7fb8', image_url: null, active: true, sort: Math.max(0, ...products.map(x => x.sort)) + 10 }
    : { ...products.find(x => x.id === id) };
  if (!isNew && !p.id) { location.hash = '#rediger'; return; }
  const groupsList = [...new Set(products.map(x => x.group_name))];
  const sorted = [...products].sort((a, b) => a.sort - b.sort);
  $('#view').innerHTML = `
    <form class="sheet edit">
      <h2>${isNew ? 'Ny vare' : 'Rediger vare'}</h2>
      <div class="row"><div class="preview pic">${picture(p)}</div>
        <div style="display:grid;gap:8px">
          <label class="secondary" style="text-align:center;cursor:pointer">Vælg / tag billede<input type="file" accept="image/*" id="file" hidden></label>
          <button type="button" class="ghost" id="noimg">Fjern billede</button>
        </div></div>
      <label>Gruppe<input name="group_name" list="groups" value="${esc(p.group_name)}" required maxlength="60"></label>
      <datalist id="groups">${groupsList.map(g => `<option value="${esc(g)}">`).join('')}</datalist>
      <label>Navn (variant)<input name="name" value="${esc(p.name)}" required maxlength="60"></label>
      <div class="two">
        <label>Type<select name="category"><option value="drikke"${p.category === 'drikke' ? ' selected' : ''}>Drikke</option><option value="slik"${p.category === 'slik' ? ' selected' : ''}>Slik og snacks</option></select></label>
        <label>Farve (uden billede)<input name="color" type="color" value="${esc(p.color || '#3d7fb8')}"></label>
      </div>
      <label>Placering: efter
        <select name="after"><option value="first">Først</option>${sorted.filter(x => x.id !== p.id).map(x => `<option value="${esc(x.id)}">${esc(lineLabel(x.group_name, x.name))}</option>`).join('')}</select>
      </label>
      <label class="check"><input type="checkbox" name="active"${p.active !== false ? ' checked' : ''}> Vis på listen</label>
      <div class="err"></div>
      <div class="actions"><button class="primary">Gem</button><button type="button" class="ghost" id="cancel">Tilbage</button></div>
      ${isNew ? '' : '<div class="actions"><button type="button" class="danger" id="delp">Slet vare</button></div>'}
    </form>`;
  const f = $('form.edit');
  // Preselect the product it currently sits after.
  const idx = sorted.findIndex(x => x.id === p.id);
  f.after.value = isNew ? (sorted.at(-1)?.id || 'first') : (idx > 0 ? sorted[idx - 1].id : 'first');
  let image = p.image_url;
  const preview = () => { $('.preview').innerHTML = picture({ ...p, image_url: image, color: f.color.value, group_name: f.group_name.value || '?', name: f.name.value || '?' }); };
  f.color.oninput = preview; f.name.oninput = preview; f.group_name.oninput = preview;
  $('#noimg').onclick = () => { image = null; preview(); };
  $('#file').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      $('.err').textContent = 'Uploader…';
      image = await db.uploadImage(await shrink(file));
      $('.err').textContent = ''; preview();
    } catch (err) { $('.err').textContent = 'Upload fejlede: ' + err.message; }
  };
  $('#cancel').onclick = () => (location.hash = '#rediger');
  if ($('#delp')) $('#delp').onclick = async () => {
    const b = $('#delp');
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tryk igen for at slette'; return; }
    try { await db.deleteProduct(p.id); await reload(); location.hash = '#rediger'; toast('Slettet'); } catch (err) { $('.err').textContent = err.message; }
  };
  f.onsubmit = async e => {
    e.preventDefault();
    // Sort value halfway between the chosen neighbour and the next one; renumbered later if they collide.
    const others = sorted.filter(x => x.id !== p.id);
    let sort;
    if (f.after.value === 'first') sort = (others[0]?.sort ?? 20) - 10;
    else {
      const i = others.findIndex(x => x.id === f.after.value);
      const a = others[i].sort, b = others[i + 1]?.sort;
      sort = b === undefined ? a + 10 : Math.floor((a + b) / 2);
      if (sort === a) sort = a + 1;   // no room: still after a; equal neighbours keep their order by group
    }
    try {
      await db.saveProduct({ id: isNew ? undefined : p.id, group_name: f.group_name.value.trim(), name: f.name.value.trim(), category: f.category.value, color: f.color.value, image_url: image, active: f.active.checked, sort });
      await reload(); location.hash = '#rediger'; toast('Gemt');
    } catch (err) { $('.err').textContent = err.message; }
  };
}

// ---------- Admin: all receipts and sales ----------
// Only for admins; anyone else is sent to the login under the gear.
async function needAdmin() {
  admin = await db.amAdmin().catch(() => false);
  if (!admin) location.hash = '#rediger';
  return admin;
}

// Period picker shared by Totale kvitteringer and Solgt: Måned / Kvartal / År, and ‹ › to step
// through earlier periods. Never past the current period or before the first receipt.
function periodBar(first) {
  const r = periodRange(per.kind, per.off);
  const canBack = first && first < r.from, canFwd = per.off < 0;
  return `
    <div class="tools">${[['maaned', 'Måned'], ['kvartal', 'Kvartal'], ['aar', 'År']].map(([k, l]) => `<button class="chip${k === per.kind ? ' on' : ''}" data-p="${k}">${l}</button>`).join('')}</div>
    <div class="pnav"><button class="pstep" id="pPrev" aria-label="Forrige periode"${canBack ? '' : ' disabled'}>‹</button><strong>${esc(r.label)}</strong><button class="pstep" id="pNext" aria-label="Næste periode"${canFwd ? '' : ' disabled'}>›</button></div>`;
}
function wirePeriodBar(redraw) {
  $('#view').querySelectorAll('.chip[data-p]').forEach(b => b.onclick = () => { if (per.kind !== b.dataset.p) { per = { kind: b.dataset.p, off: 0 }; redraw(); } });
  $('#pPrev').onclick = () => { per.off--; redraw(); };
  $('#pNext').onclick = () => { per.off++; redraw(); };
}

async function renderAll() {
  $('#view').innerHTML = '<div class="empty">Henter…</div>';
  if (!(await needAdmin())) return;
  const r = periodRange(per.kind, per.off);
  let rows, first;
  try { [rows, first] = await Promise.all([db.listAllReceipts(r.from, r.to), db.firstReceiptDate()]); }
  catch (e) { $('#view').innerHTML = `<div class="empty">Kunne ikke hente: ${esc(e.message)}</div>`; return; }
  $('#view').innerHTML = `
    <div class="actions" style="margin:0 0 10px"><button class="ghost" id="toEdit">‹ Varer</button><button class="secondary" id="toSold">Solgt</button></div>
    ${periodBar(first)}
    <div class="when" style="margin:0 2px 8px">Totale kvitteringer · alle telefoner · ${rows.length} stk.</div>
    ${rows.length ? `<ul class="hist">${rows.map(x => `
      <li data-id="${esc(x.id)}"><span>${formatDate(x.created_at)}<br><span class="c">${x.items.reduce((s, it) => s + it.qty, 0)} stk.</span></span><span>›</span></li>`).join('')}</ul>`
      : '<div class="empty">Ingen kvitteringer i perioden.</div>'}`;
  $('#toEdit').onclick = () => (location.hash = '#rediger');
  $('#toSold').onclick = () => (location.hash = '#solgt');
  wirePeriodBar(renderAll);
  $('#view').querySelectorAll('.hist li').forEach(li => li.onclick = () => (location.hash = '#alle/' + li.dataset.id));
}

async function renderAllReceipt(id) {
  $('#view').innerHTML = '<div class="empty">Henter…</div>';
  if (!(await needAdmin())) return;
  let r = null;
  try { r = await db.getAllReceipt(id); } catch { /* shown below */ }
  if (!r) { $('#view').innerHTML = '<div class="empty">Kvitteringen findes ikke.</div>'; return; }
  let html = '', group = null;
  for (const it of r.items) {
    if (it.group !== group) { html += `<div class="rgroup">${esc(it.group)}</div>`; group = it.group; }
    html += `<div class="rline static"><span class="n">${it.qty} ×</span><span>${esc(lineLabel(it.group, it.name))}</span></div>`;
  }
  $('#view').innerHTML = `
    <div class="sheet">
      <h2>Kvittering</h2>
      <div class="when">${formatDate(r.created_at)}</div>
      ${html}
      <div class="total">I alt ${r.items.reduce((s, it) => s + it.qty, 0)} stk.</div>
      <div class="actions"><button class="secondary" id="back">‹ Alle kvitteringer</button></div>
      <div class="actions"><button class="danger" id="del">Slet fra totalen</button></div>
    </div>`;
  $('#back').onclick = () => (location.hash = '#alle');
  $('#del').onclick = async () => {
    const b = $('#del');
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tryk igen for at slette'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Slet fra totalen'; } }, 3000); return; }
    b.disabled = true;
    try { await db.deleteAllReceipt(id); toast('Slettet fra totalen'); location.hash = '#alle'; }
    catch (e) { b.disabled = false; toast(e.message, 4000); }
  };
}

const dropPrintSheet = () => document.querySelector('#print-sheet')?.remove();
// Prints the chosen period as a plain A4 sheet (Christian, 2026-12-22). No prices: the app has none.
// The title becomes the file name when it is saved as PDF.
function printSold(s, label, running) {
  dropPrintSheet();
  const el = document.createElement('section');
  el.id = 'print-sheet';
  el.innerHTML = `
    <h1>Indkøbsoversigt: ${esc(label)}</h1>
    <p>Automaterne · Udskrevet ${formatDate(new Date().toISOString())} · ${s.receipts} ${s.receipts === 1 ? 'kvittering' : 'kvitteringer'}${running ? ' · Perioden er ikke slut endnu' : ''}</p>
    <table>
      <thead><tr><th>Vare</th><th class="q">Antal</th><th class="b">Bestilt</th></tr></thead>
      ${byCategory(s.rows, products).map(g => `<tbody>
        <tr class="cat"><th>${esc(g.title)}</th><th class="q">${g.total}</th><th></th></tr>
        ${g.rows.map(x => `<tr><td>${esc(lineLabel(x.group, x.name))}</td><td class="q">${x.qty}</td><td class="b"><i></i></td></tr>`).join('')}</tbody>`).join('')}
      <tbody><tr class="sum"><th>I alt</th><th class="q">${s.total}</th><th></th></tr></tbody>
    </table>
    <p class="note">Antal fyldt op i automaterne i perioden, ikke lagerbeholdning. Ikke et regnskabsbilag.</p>`;
  document.body.append(el);
  const title = document.title;
  document.title = 'Indkøbsoversigt ' + label;
  addEventListener('afterprint', () => { document.title = title; }, { once: true });
  addEventListener('hashchange', dropPrintSheet, { once: true });
  window.print();
}

async function renderSold() {
  dropPrintSheet();
  $('#view').innerHTML = '<div class="empty">Henter…</div>';
  if (!(await needAdmin())) return;
  const r = periodRange(per.kind, per.off);
  let receipts, first;
  try { [receipts, first] = await Promise.all([db.listAllReceipts(r.from, r.to), db.firstReceiptDate()]); }
  catch (e) { $('#view').innerHTML = `<div class="empty">Kunne ikke hente: ${esc(e.message)}</div>`; return; }
  const s = salesTotals(receipts, r.from);
  $('#view').innerHTML = `
    <div class="actions" style="margin:0 0 10px"><button class="ghost" id="toEdit">‹ Varer</button><button class="secondary" id="toAll">Totale kvitteringer</button></div>
    ${periodBar(first)}
    <div class="sheet">
      <h2>Solgt · ${esc(r.label)}</h2>
      <div class="when">${s.receipts} ${s.receipts === 1 ? 'kvittering' : 'kvitteringer'} fra alle telefoner</div>
      ${s.rows.length ? '<div class="actions" style="margin:0 0 6px"><button class="secondary" id="print">Udskriv indkøbsoversigt</button></div>' : ''}
      ${s.rows.length ? s.rows.map(x => `<div class="rline static"><span class="n">${x.qty}</span><span>${esc(lineLabel(x.group, x.name))}</span></div>`).join('') : '<div class="empty">Intet solgt i perioden.</div>'}
      <div class="total">I alt ${s.total} stk.</div>
    </div>`;
  if ($('#print')) $('#print').onclick = () => printSold(s, r.label, per.off === 0);
  $('#toEdit').onclick = () => (location.hash = '#rediger');
  $('#toAll').onclick = () => (location.hash = '#alle');
  wirePeriodBar(renderSold);
}

// Phone photos are several MB: scale to 600 px and JPEG before upload.
function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => (b ? res(b) : rej(new Error('Kunne ikke læse billedet'))), 'image/jpeg', 0.82);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => rej(new Error('Kunne ikke læse billedet'));
    img.src = URL.createObjectURL(file);
  });
}

// ---------- Routing ----------
async function reload() {
  products = await db.listProducts();
  // Drop cart entries for products that no longer exist.
  for (const id of Object.keys(cart)) if (!products.some(p => p.id === id && p.active !== false)) delete cart[id];
  saveCart();
}

function route() {
  const h = location.hash || '#fyld';
  const [view, arg] = h.slice(1).split('/');
  const navOn = view === 'kvittering' ? 'historik' : (view === 'alle' || view === 'solgt') ? 'rediger' : view;
  document.querySelectorAll('.top nav a').forEach(a => a.classList.toggle('on', a.dataset.view === navOn));
  window.scrollTo(0, 0);
  if (view === 'kvittering' && arg) renderReceipt(arg);
  else if (view === 'historik') renderHistory();
  else if (view === 'rediger') renderEdit(arg);
  else if (view === 'alle') arg ? renderAllReceipt(arg) : renderAll();
  else if (view === 'solgt') renderSold();
  else renderFill();
  updateBar();
}

// ---------- Fresh on comeback ----------
// Products are fetched again every 30 s while the app is on screen and at once when it comes back
// (home-screen apps resume instead of reloading), so changes from other phones show. Whether the
// site's files changed on GitHub is checked at most once a minute, and the app reloads if so.
// Never while the edit form is open or someone is typing; silent without signal.
const APP_FILES = ['index.html', 'js/app.js', 'js/backend.js', 'js/logic.js', 'js/config.js', 'css/style.css'];
let runningHash = null, lastCheck = Date.now(), updatePending = false, fetching = false;
const editing = () => (location.hash || '').startsWith('#rediger/');   // product form open
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');

// cache 'reload' fetches from the network AND refreshes the browser cache, so the reload that follows
// gets the new files instead of the up-to-10-minute cached copies.
async function siteHash(cache) {
  const texts = await Promise.all(APP_FILES.map(f => fetch(f, { cache }).then(r => { if (!r.ok) throw new Error(f); return r.text(); })));
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texts.join('|')));
  return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
}

function refreshView() {
  const view = (location.hash || '#fyld').slice(1).split('/')[0];
  const y = window.scrollY;
  if (view === 'historik') renderHistory();
  else if (view === 'rediger') renderEdit();
  else if (view === 'kvittering' || view === 'alle' || view === 'solgt') return;   // admin views refresh when opened
  else renderFill();
  updateBar();
  window.scrollTo(0, y);
}

async function onComeback() {
  if (document.visibilityState !== 'visible' || !navigator.onLine || fetching) return;
  fetching = true;
  try { await freshen(); } finally { fetching = false; }
}
async function freshen() {
  if (Date.now() - lastCheck >= 60000) {
    lastCheck = Date.now();
    try {
      if (runningHash && (await siteHash('reload')) !== runningHash) {
        if (editing()) updatePending = true; else { location.reload(); return; }
      }
    } catch { /* no signal: keep what is shown */ }
  }
  db.syncReceipts();   // send receipts made without signal
  if (editing() || typing()) return;
  try {
    const before = JSON.stringify(products);
    await reload();
    const view = (location.hash || '#fyld').slice(1).split('/')[0];
    if (JSON.stringify(products) !== before || view === 'historik') refreshView();
  } catch { /* no signal: keep what is shown */ }
}
document.addEventListener('visibilitychange', onComeback);
document.addEventListener('visibilitychange', () => { if (admin) db.reportSeen?.(); });
window.addEventListener('pageshow', e => { if (e.persisted) onComeback(); });
window.addEventListener('focus', onComeback);
window.addEventListener('online', onComeback);
setInterval(onComeback, 30000);

window.addEventListener('hashchange', () => { if (updatePending && !editing()) { location.reload(); return; } route(); });
(async () => {
  $('#demo').hidden = !db.isDemo;
  db.bumpVisits();   // count this visit; never blocks the page
  db.syncReceipts();   // receipts made without signal, and once the ones from before 2026-12-17
  try {
    await reload();
  } catch (e) {
    $('#view').innerHTML = `<div class="empty">Kunne ikke hente varerne: ${esc(e.message)}</div>`;
    return;
  }
  route();
  // In the background: the admin pages check for themselves when opened, so the start never waits on it.
  db.withTimeout(db.amAdmin(), 5000).then(a => (admin = a), () => {});
  siteHash('default').then(h => (runningHash = h)).catch(() => {});
})();
