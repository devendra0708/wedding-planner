/* ═══════════════════════════════════════════════════════════
   WEDDING PLANNER — Application Logic
   ═══════════════════════════════════════════════════════════ */

'use strict';

// ─── State ───────────────────────────────────────────────────────────────────
const state = {
  settings: {
    weddingDate: '',
    coupleNames: '',
    venue: '',
    totalBudget: 0,
  },
  budgetItems: [],
  guests: [],
  vendors: [],
  reminders: [],
};

// ─── ID Generator ────────────────────────────────────────────────────────────
const genId = () => '_' + Math.random().toString(36).slice(2, 10);

// ─── Render all tabs ─────────────────────────────────────────────────────────
function renderAll() {
  updateHeaderDate();
  updateCountdown();
  renderBudget();
  renderGuests();
  renderVendors();
  renderReminders();
  const overdueCount = state.reminders.filter(r => !r.completed && getReminderStatus(r) === 'overdue').length;
  if (overdueCount > 0) {
    setTimeout(() => showToast(`⚠️ You have ${overdueCount} overdue task${overdueCount > 1 ? 's' : ''}!`, 'warning'), 600);
  }
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show' + (type ? ' ' + type : '');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.className = 'toast'; }, 2800);
}

// ─── Tab Navigation ──────────────────────────────────────────────────────────
document.querySelectorAll('.nav-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
  });
});

// ─── Countdown ────────────────────────────────────────────────────────────────
function updateCountdown() {
  const wDate = state.settings.weddingDate;
  const banner = document.getElementById('countdownBanner');
  if (!wDate) { banner.style.display = 'none'; return; }
  banner.style.display = '';
  const target = new Date(wDate + 'T00:00:00');
  const now    = new Date();
  const diff   = target - now;

  if (diff <= 0) {
    document.getElementById('cdDays').textContent  = '0';
    document.getElementById('cdHours').textContent = '0';
    document.getElementById('cdMins').textContent  = '0';
    document.getElementById('cdSecs').textContent  = '0';
    document.getElementById('countdownLabel').textContent = '🎉 The big day is here!';
    return;
  }

  const days  = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins  = Math.floor((diff % 3600000) / 60000);
  const secs  = Math.floor((diff % 60000) / 1000);

  document.getElementById('cdDays').textContent  = days;
  document.getElementById('cdHours').textContent = String(hours).padStart(2, '0');
  document.getElementById('cdMins').textContent  = String(mins).padStart(2, '0');
  document.getElementById('cdSecs').textContent  = String(secs).padStart(2, '0');
  document.getElementById('countdownLabel').textContent = 'until the big day';
}

// ─── Settings Modal ──────────────────────────────────────────────────────────
const settingsModal = document.getElementById('settingsModal');

document.getElementById('settingsBtn').addEventListener('click', () => {
  document.getElementById('weddingDateInput').value  = state.settings.weddingDate;
  document.getElementById('coupleNames').value       = state.settings.coupleNames;
  document.getElementById('venueInput').value        = state.settings.venue;
  document.getElementById('totalBudgetInput').value  = state.settings.totalBudget || '';
  settingsModal.classList.add('open');
});

function closeSettings() { settingsModal.classList.remove('open'); }

document.getElementById('closeSettingsModal').addEventListener('click', closeSettings);
document.getElementById('cancelSettings').addEventListener('click', closeSettings);

document.getElementById('saveSettings').addEventListener('click', () => {
  state.settings.weddingDate  = document.getElementById('weddingDateInput').value;
  state.settings.coupleNames  = document.getElementById('coupleNames').value.trim();
  state.settings.venue        = document.getElementById('venueInput').value.trim();
  state.settings.totalBudget  = parseFloat(document.getElementById('totalBudgetInput').value) || 0;
  saveSettingsToDb(state.settings);
  updateHeaderDate();
  updateCountdown();
  renderBudgetStats();
  closeSettings();
  showToast('Settings saved!', 'success');
});

function updateHeaderDate() {
  const v = document.getElementById('weddingDateValue');
  if (state.settings.weddingDate) {
    const d = new Date(state.settings.weddingDate + 'T00:00:00');
    v.textContent = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  } else {
    v.textContent = 'Not set';
  }
}

// ─── Close modals on overlay click ───────────────────────────────────────────
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  BUDGET
// ═══════════════════════════════════════════════════════════════════════════════

const BUDGET_CATEGORY_COLORS = [
  '#c9748a','#c9a86c','#7ca5c9','#7cc9a0','#c97c7c',
  '#a07cc9','#c9bc7c','#7cc9c9','#c99b7c','#7c99c9',
  '#c97cbc','#9cc97c',
];

const budgetModal = document.getElementById('budgetModal');
let editBudgetId = null;

document.getElementById('addBudgetItemBtn').addEventListener('click', () => openBudgetModal());

function openBudgetModal(item = null) {
  editBudgetId = item ? item.id : null;
  document.getElementById('budgetModalTitle').textContent = item ? 'Edit Budget Item' : 'Add Budget Item';
  document.getElementById('budgetItemName').value       = item ? item.name : '';
  document.getElementById('budgetItemCategory').value   = item ? item.category : '';
  document.getElementById('budgetItemStatus').value     = item ? item.status : 'planned';
  document.getElementById('budgetItemEstimated').value  = item ? item.estimated : '';
  document.getElementById('budgetItemActual').value     = item ? item.actual : '';
  document.getElementById('budgetItemNotes').value      = item ? item.notes : '';
  budgetModal.classList.add('open');
  document.getElementById('budgetItemName').focus();
}

function closeBudgetModal() { budgetModal.classList.remove('open'); editBudgetId = null; }

document.getElementById('closeBudgetModal').addEventListener('click', closeBudgetModal);
document.getElementById('cancelBudgetItem').addEventListener('click', closeBudgetModal);

document.getElementById('saveBudgetItem').addEventListener('click', () => {
  const name = document.getElementById('budgetItemName').value.trim();
  const cat  = document.getElementById('budgetItemCategory').value;
  if (!name) { showToast('Please enter an item name.', 'error'); return; }
  if (!cat)  { showToast('Please select a category.', 'error'); return; }

  const item = {
    id:        editBudgetId || genId(),
    name,
    category:  cat,
    status:    document.getElementById('budgetItemStatus').value,
    estimated: parseFloat(document.getElementById('budgetItemEstimated').value) || 0,
    actual:    parseFloat(document.getElementById('budgetItemActual').value) || 0,
    notes:     document.getElementById('budgetItemNotes').value.trim(),
  };

  if (editBudgetId) {
    const idx = state.budgetItems.findIndex(b => b.id === editBudgetId);
    if (idx !== -1) state.budgetItems[idx] = item;
  } else {
    state.budgetItems.push(item);
  }

  saveItem('budgetItems', item);
  renderBudget();
  closeBudgetModal();
  showToast(editBudgetId ? 'Budget item updated!' : 'Budget item added!', 'success');
});

function renderBudget() {
  renderBudgetStats();
  renderBudgetTable();
  renderCategoryBreakdown();
  populateBudgetCategoryFilter();
}

function renderBudgetStats() {
  const total    = state.settings.totalBudget || 0;
  const spent    = state.budgetItems.reduce((s, i) => s + (i.actual || i.estimated || 0), 0);
  const remaining = Math.max(0, total - spent);
  const pct      = total > 0 ? Math.min(100, Math.round(spent / total * 100)) : 0;

  document.getElementById('statTotalBudget').textContent = fmt(total);
  document.getElementById('statTotalSpent').textContent  = fmt(spent);
  document.getElementById('statRemaining').textContent   = fmt(remaining);
  document.getElementById('statPercent').textContent     = pct + '%';

  const bar = document.getElementById('budgetProgressBar');
  bar.style.width = Math.max(pct, 0) + '%';
  bar.style.background = pct > 90
    ? 'linear-gradient(90deg, #dc2626, #ef4444)'
    : pct > 70
      ? 'linear-gradient(90deg, #d97706, #f59e0b)'
      : 'linear-gradient(90deg, var(--rose-dark), var(--rose), var(--gold))';
  document.getElementById('budgetProgressLabel').textContent = pct + '%';
}

function renderBudgetTable() {
  const filter = document.getElementById('budgetCategoryFilter')?.value || '';
  const items  = filter ? state.budgetItems.filter(i => i.category === filter) : state.budgetItems;
  const tbody  = document.getElementById('budgetTableBody');

  if (!items.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">No budget items${filter ? ' in this category' : ''}. Click "+ Add Item" to get started.</td></tr>`;
    return;
  }

  tbody.innerHTML = items.map(item => `
    <tr>
      <td>
        <div style="font-weight:600">${esc(item.name)}</div>
        ${item.notes ? `<div class="text-muted">${esc(item.notes)}</div>` : ''}
      </td>
      <td><span class="badge badge-rose">${esc(item.category)}</span></td>
      <td class="nowrap">${fmt(item.estimated)}</td>
      <td class="nowrap" style="font-weight:600">${item.actual ? fmt(item.actual) : '<span class="text-muted">—</span>'}</td>
      <td>${statusBadge(item.status)}</td>
      <td class="nowrap">
        <button class="btn-icon-sm edit" onclick="editBudgetItem('${item.id}')">✏️</button>
        <button class="btn-icon-sm delete" onclick="deleteBudgetItem('${item.id}')">🗑️</button>
      </td>
    </tr>
  `).join('');
}

function renderCategoryBreakdown() {
  const cats = {};
  state.budgetItems.forEach(i => {
    if (!cats[i.category]) cats[i.category] = { estimated: 0, actual: 0 };
    cats[i.category].estimated += i.estimated || 0;
    cats[i.category].actual    += i.actual    || 0;
  });

  const el = document.getElementById('categoryBreakdown');
  const entries = Object.entries(cats);
  if (!entries.length) { el.innerHTML = ''; return; }

  const maxVal = Math.max(...entries.map(([, v]) => Math.max(v.estimated, v.actual)));

  el.innerHTML = entries.map(([name, v], idx) => {
    const color = BUDGET_CATEGORY_COLORS[idx % BUDGET_CATEGORY_COLORS.length];
    const pct   = maxVal > 0 ? Math.round(v.actual / maxVal * 100) : 0;
    return `
      <div class="cat-item">
        <div class="cat-name" style="color:${color}">${esc(name)}</div>
        <div class="cat-bar-wrap">
          <div class="cat-bar" style="width:${pct}%; background:${color}"></div>
        </div>
        <div class="cat-amounts">
          <span>Est: ${fmt(v.estimated)}</span>
          <span>Actual: ${fmt(v.actual)}</span>
        </div>
      </div>
    `;
  }).join('');
}

function populateBudgetCategoryFilter() {
  const sel = document.getElementById('budgetCategoryFilter');
  const cur = sel.value;
  const cats = [...new Set(state.budgetItems.map(i => i.category))].sort();
  sel.innerHTML = '<option value="">All Categories</option>' +
    cats.map(c => `<option value="${esc(c)}" ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
}

document.getElementById('budgetCategoryFilter').addEventListener('change', renderBudgetTable);

window.editBudgetItem = id => {
  const item = state.budgetItems.find(b => b.id === id);
  if (item) openBudgetModal(item);
};

window.deleteBudgetItem = id => confirmDelete('Are you sure you want to delete this budget item?', () => {
  state.budgetItems = state.budgetItems.filter(b => b.id !== id);
  deleteItem('budgetItems', id);
  renderBudget();
  showToast('Budget item deleted.', 'warning');
});

// ═══════════════════════════════════════════════════════════════════════════════
//  GUESTS
// ═══════════════════════════════════════════════════════════════════════════════

const guestModal = document.getElementById('guestModal');
let editGuestId = null;

document.getElementById('addGuestBtn').addEventListener('click', () => openGuestModal());

function openGuestModal(guest = null) {
  editGuestId = guest ? guest.id : null;
  document.getElementById('guestModalTitle').textContent = guest ? 'Edit Guest' : 'Add Guest';
  document.getElementById('guestFirstName').value = guest ? guest.firstName : '';
  document.getElementById('guestLastName').value  = guest ? guest.lastName  : '';
  document.getElementById('guestEmail').value     = guest ? guest.email     : '';
  document.getElementById('guestPhone').value     = guest ? guest.phone     : '';
  document.getElementById('guestSide').value      = guest ? guest.side      : 'Bride';
  document.getElementById('guestMeal').value      = guest ? guest.meal      : '';
  document.getElementById('guestRsvp').value      = guest ? guest.rsvp      : 'pending';
  document.getElementById('guestPlusOne').value   = guest ? guest.plusOne   : 'no';
  document.getElementById('guestNotes').value     = guest ? guest.notes     : '';
  guestModal.classList.add('open');
  document.getElementById('guestFirstName').focus();
}

function closeGuestModal() { guestModal.classList.remove('open'); editGuestId = null; }

document.getElementById('closeGuestModal').addEventListener('click', closeGuestModal);
document.getElementById('cancelGuest').addEventListener('click', closeGuestModal);

document.getElementById('saveGuest').addEventListener('click', () => {
  const firstName = document.getElementById('guestFirstName').value.trim();
  const lastName  = document.getElementById('guestLastName').value.trim();
  if (!firstName || !lastName) { showToast('Please enter the guest\'s full name.', 'error'); return; }

  const guest = {
    id:        editGuestId || genId(),
    firstName,
    lastName,
    email:     document.getElementById('guestEmail').value.trim(),
    phone:     document.getElementById('guestPhone').value.trim(),
    side:      document.getElementById('guestSide').value,
    meal:      document.getElementById('guestMeal').value,
    rsvp:      document.getElementById('guestRsvp').value,
    plusOne:   document.getElementById('guestPlusOne').value,
    notes:     document.getElementById('guestNotes').value.trim(),
  };

  if (editGuestId) {
    const idx = state.guests.findIndex(g => g.id === editGuestId);
    if (idx !== -1) state.guests[idx] = guest;
  } else {
    state.guests.push(guest);
  }

  saveItem('guests', guest);
  renderGuests();
  closeGuestModal();
  showToast(editGuestId ? 'Guest updated!' : 'Guest added!', 'success');
});

function renderGuests() {
  const search = document.getElementById('guestSearch').value.toLowerCase();
  const filter = document.getElementById('guestFilter').value;

  let list = state.guests;
  if (filter) list = list.filter(g => g.rsvp === filter);
  if (search) list = list.filter(g =>
    (g.firstName + ' ' + g.lastName).toLowerCase().includes(search) ||
    g.email.toLowerCase().includes(search)
  );

  const counts = { confirmed: 0, pending: 0, declined: 0 };
  state.guests.forEach(g => { if (counts[g.rsvp] !== undefined) counts[g.rsvp]++; });
  document.getElementById('guestTotal').textContent     = state.guests.length;
  document.getElementById('guestConfirmed').textContent = counts.confirmed;
  document.getElementById('guestPending').textContent   = counts.pending;
  document.getElementById('guestDeclined').textContent  = counts.declined;

  const tbody = document.getElementById('guestTableBody');
  if (!list.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="8">${search || filter ? 'No guests match your filter.' : 'No guests yet. Click "+ Add Guest" to get started.'}</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(g => `
    <tr>
      <td style="font-weight:600">${esc(g.firstName)} ${esc(g.lastName)}</td>
      <td class="text-muted">${g.email ? `<a href="mailto:${esc(g.email)}">${esc(g.email)}</a>` : '—'}</td>
      <td class="text-muted">${g.phone || '—'}</td>
      <td><span class="badge badge-gray">${esc(g.side)}</span></td>
      <td class="text-muted">${g.meal || '—'}</td>
      <td>${rsvpBadge(g.rsvp)}</td>
      <td>${g.plusOne === 'yes' ? '<span class="badge badge-blue">+1</span>' : '<span class="text-muted">—</span>'}</td>
      <td class="nowrap">
        <button class="btn-icon-sm edit" onclick="editGuest('${g.id}')">✏️</button>
        <button class="btn-icon-sm delete" onclick="deleteGuest('${g.id}')">🗑️</button>
      </td>
    </tr>
  `).join('');
}

document.getElementById('guestSearch').addEventListener('input', renderGuests);
document.getElementById('guestFilter').addEventListener('change', renderGuests);

window.editGuest = id => {
  const g = state.guests.find(g => g.id === id);
  if (g) openGuestModal(g);
};

window.deleteGuest = id => confirmDelete('Are you sure you want to remove this guest?', () => {
  state.guests = state.guests.filter(g => g.id !== id);
  deleteItem('guests', id);
  renderGuests();
  showToast('Guest removed.', 'warning');
});

// ═══════════════════════════════════════════════════════════════════════════════
//  VENDORS
// ═══════════════════════════════════════════════════════════════════════════════

const vendorModal = document.getElementById('vendorModal');
let editVendorId = null;

document.getElementById('addVendorBtn').addEventListener('click', () => openVendorModal());

function openVendorModal(vendor = null) {
  editVendorId = vendor ? vendor.id : null;
  document.getElementById('vendorModalTitle').textContent = vendor ? 'Edit Vendor' : 'Add Vendor';
  document.getElementById('vendorName').value      = vendor ? vendor.name     : '';
  document.getElementById('vendorCategory').value  = vendor ? vendor.category : '';
  document.getElementById('vendorContact').value   = vendor ? vendor.contact  : '';
  document.getElementById('vendorPhone').value     = vendor ? vendor.phone    : '';
  document.getElementById('vendorEmail').value     = vendor ? vendor.email    : '';
  document.getElementById('vendorWebsite').value   = vendor ? vendor.website  : '';
  document.getElementById('vendorPrice').value     = vendor ? vendor.price    : '';
  document.getElementById('vendorDeposit').value   = vendor ? vendor.deposit  : '';
  document.getElementById('vendorStatus').value    = vendor ? vendor.status   : 'considering';
  document.getElementById('vendorContract').value  = vendor ? vendor.contract : 'no';
  document.getElementById('vendorNotes').value     = vendor ? vendor.notes    : '';
  vendorModal.classList.add('open');
  document.getElementById('vendorName').focus();
}

function closeVendorModal() { vendorModal.classList.remove('open'); editVendorId = null; }

document.getElementById('closeVendorModal').addEventListener('click', closeVendorModal);
document.getElementById('cancelVendor').addEventListener('click', closeVendorModal);

document.getElementById('saveVendor').addEventListener('click', () => {
  const name = document.getElementById('vendorName').value.trim();
  const cat  = document.getElementById('vendorCategory').value;
  if (!name) { showToast('Please enter the vendor name.', 'error'); return; }
  if (!cat)  { showToast('Please select a vendor category.', 'error'); return; }

  const vendor = {
    id:       editVendorId || genId(),
    name,
    category: cat,
    contact:  document.getElementById('vendorContact').value.trim(),
    phone:    document.getElementById('vendorPhone').value.trim(),
    email:    document.getElementById('vendorEmail').value.trim(),
    website:  document.getElementById('vendorWebsite').value.trim(),
    price:    parseFloat(document.getElementById('vendorPrice').value) || 0,
    deposit:  parseFloat(document.getElementById('vendorDeposit').value) || 0,
    status:   document.getElementById('vendorStatus').value,
    contract: document.getElementById('vendorContract').value,
    notes:    document.getElementById('vendorNotes').value.trim(),
  };

  if (editVendorId) {
    const idx = state.vendors.findIndex(v => v.id === editVendorId);
    if (idx !== -1) state.vendors[idx] = vendor;
  } else {
    state.vendors.push(vendor);
  }

  saveItem('vendors', vendor);
  renderVendors();
  closeVendorModal();
  showToast(editVendorId ? 'Vendor updated!' : 'Vendor added!', 'success');
});

function renderVendors() {
  const filter = document.getElementById('vendorFilter').value;
  let list = state.vendors;
  if (filter) list = list.filter(v => v.status === filter);

  const booked    = state.vendors.filter(v => v.status === 'booked').length;
  const contacted = state.vendors.filter(v => v.status === 'contacted').length;
  const totalCost = state.vendors.reduce((s, v) => s + (v.price || 0), 0);

  document.getElementById('vendorTotal').textContent    = state.vendors.length;
  document.getElementById('vendorBooked').textContent   = booked;
  document.getElementById('vendorContacted').textContent = contacted;
  document.getElementById('vendorTotalCost').textContent = fmt(totalCost);

  const grid = document.getElementById('vendorGrid');
  if (!list.length) {
    grid.innerHTML = `<div class="empty-card">${filter ? 'No vendors match this status.' : 'No vendors yet. Click "+ Add Vendor" to get started.'}</div>`;
    return;
  }

  grid.innerHTML = list.map(v => `
    <div class="vendor-card">
      <div class="vendor-card-header">
        <div>
          <div class="vendor-card-name">${esc(v.name)}</div>
          <div class="vendor-card-category">${esc(v.category)}</div>
        </div>
        ${vendorStatusBadge(v.status)}
      </div>
      <div class="vendor-card-body">
        ${v.contact ? `<div class="vendor-info-item"><span class="vendor-info-label">Contact</span><span class="vendor-info-value">${esc(v.contact)}</span></div>` : ''}
        ${v.phone   ? `<div class="vendor-info-item"><span class="vendor-info-label">Phone</span><span class="vendor-info-value"><a href="tel:${esc(v.phone)}">${esc(v.phone)}</a></span></div>` : ''}
        ${v.email   ? `<div class="vendor-info-item"><span class="vendor-info-label">Email</span><span class="vendor-info-value"><a href="mailto:${esc(v.email)}">${esc(v.email)}</a></span></div>` : ''}
        ${v.website ? `<div class="vendor-info-item"><span class="vendor-info-label">Website</span><span class="vendor-info-value"><a href="${esc(v.website)}" target="_blank" rel="noopener">Visit ↗</a></span></div>` : ''}
        ${v.deposit ? `<div class="vendor-info-item"><span class="vendor-info-label">Deposit Paid</span><span class="vendor-info-value">${fmt(v.deposit)}</span></div>` : ''}
      </div>
      ${v.notes ? `<div class="text-muted" style="margin-bottom:10px;font-size:12px">${esc(v.notes)}</div>` : ''}
      <div class="vendor-card-footer">
        <div class="vendor-price">${v.price ? fmt(v.price) : '<span class="text-muted">TBD</span>'}</div>
        <div style="display:flex;align-items:center;gap:10px">
          <span class="vendor-contract ${v.contract === 'yes' ? 'signed' : ''}">${v.contract === 'yes' ? '✅ Signed' : '📋 No Contract'}</span>
          <div class="vendor-actions">
            <button class="btn-icon-sm edit" onclick="editVendor('${v.id}')">✏️</button>
            <button class="btn-icon-sm delete" onclick="deleteVendor('${v.id}')">🗑️</button>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

document.getElementById('vendorFilter').addEventListener('change', renderVendors);

window.editVendor = id => {
  const v = state.vendors.find(v => v.id === id);
  if (v) openVendorModal(v);
};

window.deleteVendor = id => confirmDelete('Are you sure you want to remove this vendor?', () => {
  state.vendors = state.vendors.filter(v => v.id !== id);
  deleteItem('vendors', id);
  renderVendors();
  showToast('Vendor removed.', 'warning');
});

// ═══════════════════════════════════════════════════════════════════════════════
//  REMINDERS
// ═══════════════════════════════════════════════════════════════════════════════

const reminderModal = document.getElementById('reminderModal');
let editReminderId = null;

document.getElementById('addReminderBtn').addEventListener('click', () => openReminderModal());

function openReminderModal(reminder = null) {
  editReminderId = reminder ? reminder.id : null;
  document.getElementById('reminderModalTitle').textContent = reminder ? 'Edit Reminder' : 'Add Reminder';
  document.getElementById('reminderTitle').value     = reminder ? reminder.title    : '';
  document.getElementById('reminderCategory').value  = reminder ? reminder.category : 'Invitation';
  document.getElementById('reminderPriority').value  = reminder ? reminder.priority : 'medium';
  document.getElementById('reminderDueDate').value   = reminder ? reminder.dueDate  : '';
  document.getElementById('reminderDueTime').value   = reminder ? reminder.dueTime  : '';
  document.getElementById('reminderNotes').value     = reminder ? reminder.notes    : '';
  reminderModal.classList.add('open');
  document.getElementById('reminderTitle').focus();
}

function closeReminderModal() { reminderModal.classList.remove('open'); editReminderId = null; }

document.getElementById('closeReminderModal').addEventListener('click', closeReminderModal);
document.getElementById('cancelReminder').addEventListener('click', closeReminderModal);

document.getElementById('saveReminder').addEventListener('click', () => {
  const title   = document.getElementById('reminderTitle').value.trim();
  const dueDate = document.getElementById('reminderDueDate').value;
  if (!title)   { showToast('Please enter a task title.', 'error'); return; }
  if (!dueDate) { showToast('Please set a due date.', 'error'); return; }

  const reminder = {
    id:       editReminderId || genId(),
    title,
    category: document.getElementById('reminderCategory').value,
    priority: document.getElementById('reminderPriority').value,
    dueDate,
    dueTime:  document.getElementById('reminderDueTime').value,
    notes:    document.getElementById('reminderNotes').value.trim(),
    completed: editReminderId ? (state.reminders.find(r => r.id === editReminderId)?.completed || false) : false,
  };

  if (editReminderId) {
    const idx = state.reminders.findIndex(r => r.id === editReminderId);
    if (idx !== -1) state.reminders[idx] = reminder;
  } else {
    state.reminders.push(reminder);
  }

  saveItem('reminders', reminder);
  renderReminders();
  closeReminderModal();
  showToast(editReminderId ? 'Reminder updated!' : 'Reminder added!', 'success');
});

function getReminderStatus(r) {
  if (r.completed) return 'completed';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(r.dueDate + 'T00:00:00');
  const diff = (due - today) / 86400000;
  if (diff < 0)  return 'overdue';
  if (diff <= 7) return 'upcoming';
  return 'future';
}

function renderReminders() {
  const filter = document.getElementById('reminderFilter').value;

  let list = state.reminders;

  // Sort: overdue → upcoming → future → completed
  const order = { overdue: 0, upcoming: 1, future: 2, completed: 3 };
  list = [...list].sort((a, b) => {
    const sa = order[getReminderStatus(a)];
    const sb = order[getReminderStatus(b)];
    if (sa !== sb) return sa - sb;
    return new Date(a.dueDate) - new Date(b.dueDate);
  });

  const counts = { overdue: 0, upcoming: 0, completed: 0 };
  state.reminders.forEach(r => {
    const s = getReminderStatus(r);
    if (counts[s] !== undefined) counts[s]++;
  });

  document.getElementById('reminderOverdue').textContent   = counts.overdue;
  document.getElementById('reminderUpcoming').textContent  = counts.upcoming;
  document.getElementById('reminderCompleted').textContent = counts.completed;
  document.getElementById('reminderTotal').textContent     = state.reminders.length;

  if (filter) {
    list = list.filter(r => {
      if (filter === 'overdue')   return getReminderStatus(r) === 'overdue';
      if (filter === 'upcoming')  return getReminderStatus(r) === 'upcoming';
      if (filter === 'completed') return r.completed;
      return true;
    });
  }

  const el = document.getElementById('reminderList');
  if (!list.length) {
    el.innerHTML = `<div class="empty-card">${filter ? 'No reminders match this filter.' : 'No reminders yet. Click "+ Add Reminder" to get started.'}</div>`;
    return;
  }

  el.innerHTML = list.map(r => {
    const status    = getReminderStatus(r);
    const dueLabel  = formatDueDate(r.dueDate, r.dueTime, status);
    const priBadge  = `<span class="reminder-priority priority-${r.priority}">${r.priority}</span>`;
    const catBadge  = `<span class="badge badge-gray" style="font-size:10px">${esc(r.category)}</span>`;

    return `
      <div class="reminder-item ${status}">
        <div class="reminder-check ${r.completed ? 'checked' : ''}" onclick="toggleReminder('${r.id}')" title="${r.completed ? 'Mark incomplete' : 'Mark complete'}">
          ${r.completed ? '✓' : ''}
        </div>
        <div class="reminder-body">
          <div class="reminder-title">${esc(r.title)}</div>
          <div class="reminder-meta">
            <span class="reminder-date ${status === 'overdue' ? 'overdue' : ''}">📅 ${dueLabel}</span>
            ${catBadge}
            ${priBadge}
          </div>
          ${r.notes ? `<div class="reminder-notes">${esc(r.notes)}</div>` : ''}
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button class="btn-icon-sm edit" onclick="editReminder('${r.id}')">✏️</button>
          <button class="btn-icon-sm delete" onclick="deleteReminder('${r.id}')">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
}

document.getElementById('reminderFilter').addEventListener('change', renderReminders);

window.toggleReminder = id => {
  const r = state.reminders.find(r => r.id === id);
  if (r) {
    r.completed = !r.completed;
    saveItem('reminders', r);
    renderReminders();
    showToast(r.completed ? 'Task completed! 🎉' : 'Task marked incomplete.', r.completed ? 'success' : '');
  }
};

window.editReminder = id => {
  const r = state.reminders.find(r => r.id === id);
  if (r) openReminderModal(r);
};

window.deleteReminder = id => confirmDelete('Are you sure you want to delete this reminder?', () => {
  state.reminders = state.reminders.filter(r => r.id !== id);
  deleteItem('reminders', id);
  renderReminders();
  showToast('Reminder deleted.', 'warning');
});

// ═══════════════════════════════════════════════════════════════════════════════
//  DELETE CONFIRMATION
// ═══════════════════════════════════════════════════════════════════════════════

let deleteCallback = null;
const deleteModal = document.getElementById('deleteModal');

function confirmDelete(msg, cb) {
  document.getElementById('deleteMessage').textContent = msg;
  deleteCallback = cb;
  deleteModal.classList.add('open');
}

document.getElementById('closeDeleteModal').addEventListener('click', () => deleteModal.classList.remove('open'));
document.getElementById('cancelDelete').addEventListener('click', () => deleteModal.classList.remove('open'));
document.getElementById('confirmDelete').addEventListener('click', () => {
  if (deleteCallback) { deleteCallback(); deleteCallback = null; }
  deleteModal.classList.remove('open');
});

// ═══════════════════════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

function fmt(n) {
  return '₹' + (n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function statusBadge(status) {
  const map = { planned: 'badge-gray', deposited: 'badge-blue', paid: 'badge-green' };
  return `<span class="badge ${map[status] || 'badge-gray'}">${status}</span>`;
}

function rsvpBadge(rsvp) {
  const map = { confirmed: 'badge-green', pending: 'badge-yellow', declined: 'badge-red' };
  return `<span class="badge ${map[rsvp] || 'badge-gray'}">${rsvp}</span>`;
}

function vendorStatusBadge(status) {
  const map = { booked: 'badge-green', contacted: 'badge-blue', considering: 'badge-yellow', rejected: 'badge-red' };
  return `<span class="badge ${map[status] || 'badge-gray'}">${status}</span>`;
}

function formatDueDate(dateStr, timeStr, status) {
  const d = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);

  let label;
  if (diff === 0) label = 'Today';
  else if (diff === 1) label = 'Tomorrow';
  else if (diff === -1) label = 'Yesterday';
  else if (diff < -1) label = `${Math.abs(diff)} days ago`;
  else label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  if (timeStr) label += ' at ' + formatTime(timeStr);
  return label;
}

function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + ' ' + ampm;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  SEED DATA (for first-time load)
// ═══════════════════════════════════════════════════════════════════════════════

function seedData() {
  if (state.budgetItems.length || state.guests.length || state.vendors.length || state.reminders.length) return;

  state.settings = {
    weddingDate: '2026-10-18',
    coupleNames: 'Priya & Arjun',
    venue: 'The Grand Leela Palace',
    totalBudget: 2500000,
  };

  state.budgetItems = [
    { id: genId(), name: 'Grand Leela Palace Banquet Hall', category: 'Venue', status: 'deposited', estimated: 800000, actual: 800000, notes: '10-hour rental includes tables & chairs' },
    { id: genId(), name: 'Catering — 200 guests', category: 'Catering', status: 'deposited', estimated: 600000, actual: 580000, notes: '₹3,000 per head, full thali + live counters' },
    { id: genId(), name: 'Wedding Photography & Videography', category: 'Photography', status: 'paid', estimated: 150000, actual: 150000, notes: '2-day coverage + pre-wedding shoot' },
    { id: genId(), name: 'Floral & Mandap Decoration', category: 'Flowers & Decor', status: 'planned', estimated: 250000, actual: 0, notes: 'Ceremony mandap + reception stage florals' },
    { id: genId(), name: 'DJ & Sound System', category: 'Music & Entertainment', status: 'deposited', estimated: 80000, actual: 80000, notes: 'Sangeet + reception night' },
    { id: genId(), name: 'Wedding Cake & Sweets', category: 'Catering', status: 'planned', estimated: 30000, actual: 0, notes: '4-tier fondant cake + mithai boxes' },
    { id: genId(), name: 'Bridal Lehenga & Jewellery', category: 'Attire & Beauty', status: 'paid', estimated: 200000, actual: 220000, notes: 'Includes blouse stitching & alterations' },
  ];

  state.guests = [
    { id: genId(), firstName: 'Sneha', lastName: 'Sharma', email: 'sneha.sharma@example.com', phone: '9876500101', side: 'Bride', meal: 'Vegetarian', rsvp: 'confirmed', plusOne: 'yes', notes: '' },
    { id: genId(), firstName: 'Rahul', lastName: 'Verma', email: 'rahul.verma@example.com', phone: '9876500102', side: 'Groom', meal: 'Chicken', rsvp: 'confirmed', plusOne: 'no', notes: '' },
    { id: genId(), firstName: 'Ananya', lastName: 'Patel', email: 'ananya.p@example.com', phone: '9876500103', side: 'Bride', meal: 'Vegetarian', rsvp: 'pending', plusOne: 'no', notes: 'Jain food required' },
    { id: genId(), firstName: 'Vikram', lastName: 'Singh', email: 'vikram.s@example.com', phone: '9876500104', side: 'Groom', meal: 'Chicken', rsvp: 'confirmed', plusOne: 'yes', notes: '' },
    { id: genId(), firstName: 'Meera', lastName: 'Iyer', email: 'meera.iyer@example.com', phone: '', side: 'Bride', meal: '', rsvp: 'declined', plusOne: 'no', notes: 'Travelling abroad' },
  ];

  state.vendors = [
    { id: genId(), name: 'Pushpa Floral Decorators', category: 'Florist', contact: 'Ramesh Gupta', phone: '9811002001', email: 'pushpa@floraldecore.com', website: 'https://pushpaflorals.com', price: 250000, deposit: 50000, status: 'booked', contract: 'yes', notes: 'Free site visit included' },
    { id: genId(), name: 'Memories Photography Studio', category: 'Photography', contact: 'Anil Kapoor', phone: '9811002002', email: 'anil@memoriesstudio.com', website: '', price: 150000, deposit: 40000, status: 'booked', contract: 'yes', notes: 'Edited album + reels included' },
    { id: genId(), name: 'DJ Ravi Events', category: 'DJ / Band', contact: 'Ravi Shankar', phone: '9811002003', email: 'djravi@events.com', website: '', price: 80000, deposit: 20000, status: 'booked', contract: 'yes', notes: '' },
    { id: genId(), name: 'Meetha Mithai & Cakes', category: 'Wedding Cake', contact: 'Sunita Joshi', phone: '9811002004', email: 'sunita@meethamithai.com', website: '', price: 30000, deposit: 0, status: 'contacted', contract: 'no', notes: 'Tasting session scheduled for June' },
  ];

  state.reminders = [
    { id: genId(), title: 'Mail invitations to extended family list', category: 'Invitation', priority: 'high', dueDate: '2026-06-01', dueTime: '', notes: '45 invitations to prepare', completed: false },
    { id: genId(), title: 'Confirm final guest count with caterer', category: 'Catering', priority: 'high', dueDate: '2026-09-15', dueTime: '', notes: 'Call Chef Roberto at 555-3001', completed: false },
    { id: genId(), title: 'Pick up wedding dress from boutique', category: 'Attire', priority: 'high', dueDate: '2026-10-01', dueTime: '10:00', notes: '', completed: false },
    { id: genId(), title: 'Send RSVP deadline reminders via email', category: 'Invitation', priority: 'medium', dueDate: '2026-07-01', dueTime: '', notes: 'RSVP deadline: July 31', completed: true },
    { id: genId(), title: 'Book honeymoon flights', category: 'Travel', priority: 'medium', dueDate: '2026-05-20', dueTime: '', notes: 'Maldives — check fare alerts', completed: false },
    { id: genId(), title: 'Get marriage license', category: 'Legal', priority: 'high', dueDate: '2026-10-10', dueTime: '09:00', notes: 'City Hall — bring IDs and birth certificates', completed: false },
  ];

  // Save all seed data to Firestore for the new user
  saveSettingsToDb(state.settings);
  state.budgetItems.forEach(i => saveItem('budgetItems', i));
  state.guests.forEach(g => saveItem('guests', g));
  state.vendors.forEach(v => saveItem('vendors', v));
  state.reminders.forEach(r => saveItem('reminders', r));
}

// ─── Start countdown ticker (runs independently of auth) ─────────────────────
setInterval(updateCountdown, 1000);

// ═══════════════════════════════════════════════════════════════════════════════
//  EXCEL EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

function downloadXlsx(workbook, filename) {
  XLSX.writeFile(workbook, filename);
}

function exportBudget() {
  if (!state.budgetItems.length) { showToast('No budget items to export.', 'error'); return; }

  const totalBudget = state.settings.totalBudget || 0;
  const totalEst    = state.budgetItems.reduce((s, i) => s + (i.estimated || 0), 0);
  const totalActual = state.budgetItems.reduce((s, i) => s + (i.actual || 0), 0);

  // Main items sheet
  const itemRows = state.budgetItems.map(i => ({
    'Item Name':        i.name,
    'Category':         i.category,
    'Status':           i.status.charAt(0).toUpperCase() + i.status.slice(1),
    'Estimated (₹)':   i.estimated || 0,
    'Actual (₹)':      i.actual    || 0,
    'Difference (₹)':  (i.estimated || 0) - (i.actual || 0),
    'Notes':            i.notes || '',
  }));

  // Summary sheet
  const summaryRows = [
    { 'Description': 'Total Wedding Budget',   'Amount (₹)': totalBudget },
    { 'Description': 'Total Estimated Cost',   'Amount (₹)': totalEst    },
    { 'Description': 'Total Actual Spent',     'Amount (₹)': totalActual },
    { 'Description': 'Remaining Budget',       'Amount (₹)': totalBudget - totalActual },
    { 'Description': '% Budget Used',          'Amount (₹)': totalBudget > 0 ? +(totalActual / totalBudget * 100).toFixed(1) + '%' : '0%' },
  ];

  // Category breakdown sheet
  const cats = {};
  state.budgetItems.forEach(i => {
    if (!cats[i.category]) cats[i.category] = { estimated: 0, actual: 0 };
    cats[i.category].estimated += i.estimated || 0;
    cats[i.category].actual    += i.actual    || 0;
  });
  const catRows = Object.entries(cats).map(([name, v]) => ({
    'Category':       name,
    'Estimated (₹)': v.estimated,
    'Actual (₹)':    v.actual,
    'Difference (₹)': v.estimated - v.actual,
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemRows),    'Budget Items');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(catRows),     'By Category');

  const date = new Date().toISOString().slice(0, 10);
  downloadXlsx(wb, `Wedding_Budget_${date}.xlsx`);
  showToast('Budget exported to Excel!', 'success');
}

function exportGuests() {
  if (!state.guests.length) { showToast('No guests to export.', 'error'); return; }

  // Main guest sheet
  const guestRows = state.guests.map(g => ({
    'First Name':        g.firstName,
    'Last Name':         g.lastName,
    'Full Name':         `${g.firstName} ${g.lastName}`,
    'Email':             g.email  || '',
    'Phone':             g.phone  || '',
    'Side':              g.side,
    'Meal Preference':   g.meal   || 'Not Set',
    'RSVP Status':       g.rsvp.charAt(0).toUpperCase() + g.rsvp.slice(1),
    '+1 Guest':          g.plusOne === 'yes' ? 'Yes' : 'No',
    'Notes':             g.notes  || '',
  }));

  // RSVP summary sheet
  const confirmed = state.guests.filter(g => g.rsvp === 'confirmed').length;
  const pending   = state.guests.filter(g => g.rsvp === 'pending').length;
  const declined  = state.guests.filter(g => g.rsvp === 'declined').length;
  const plusOnes  = state.guests.filter(g => g.plusOne === 'yes').length;
  const summaryRows = [
    { 'Status': 'Total Invited',    'Count': state.guests.length },
    { 'Status': 'Confirmed',        'Count': confirmed },
    { 'Status': 'Pending',          'Count': pending   },
    { 'Status': 'Declined',         'Count': declined  },
    { 'Status': 'With +1',          'Count': plusOnes  },
    { 'Status': 'Total Attending',  'Count': confirmed + plusOnes },
  ];

  // Meal count sheet
  const meals = {};
  state.guests.filter(g => g.rsvp === 'confirmed' && g.meal).forEach(g => {
    meals[g.meal] = (meals[g.meal] || 0) + 1;
  });
  const mealRows = Object.entries(meals).map(([meal, count]) => ({ 'Meal': meal, 'Count': count }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(guestRows),   'Guest List');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'RSVP Summary');
  if (mealRows.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mealRows), 'Meal Counts');

  const date = new Date().toISOString().slice(0, 10);
  downloadXlsx(wb, `Wedding_Guests_${date}.xlsx`);
  showToast('Guest list exported to Excel!', 'success');
}

function exportVendors() {
  if (!state.vendors.length) { showToast('No vendors to export.', 'error'); return; }

  const vendorRows = state.vendors.map(v => ({
    'Vendor Name':       v.name,
    'Category':          v.category,
    'Status':            v.status.charAt(0).toUpperCase() + v.status.slice(1),
    'Contact Person':    v.contact  || '',
    'Phone':             v.phone    || '',
    'Email':             v.email    || '',
    'Website':           v.website  || '',
    'Quoted Price (₹)': v.price    || 0,
    'Deposit Paid (₹)': v.deposit  || 0,
    'Balance Due (₹)':  (v.price || 0) - (v.deposit || 0),
    'Contract Signed':   v.contract === 'yes' ? 'Yes' : 'No',
    'Notes':             v.notes    || '',
  }));

  // Cost summary sheet
  const totalCost    = state.vendors.reduce((s, v) => s + (v.price   || 0), 0);
  const totalDeposit = state.vendors.reduce((s, v) => s + (v.deposit || 0), 0);
  const summaryRows = [
    { 'Description': 'Total Vendors',         'Value': state.vendors.length },
    { 'Description': 'Booked',                'Value': state.vendors.filter(v => v.status === 'booked').length },
    { 'Description': 'Contacted',             'Value': state.vendors.filter(v => v.status === 'contacted').length },
    { 'Description': 'Contracts Signed',      'Value': state.vendors.filter(v => v.contract === 'yes').length },
    { 'Description': 'Total Quoted Cost (₹)', 'Value': totalCost },
    { 'Description': 'Total Deposits Paid (₹)', 'Value': totalDeposit },
    { 'Description': 'Total Balance Due (₹)', 'Value': totalCost - totalDeposit },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(vendorRows),  'Vendors');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Cost Summary');

  const date = new Date().toISOString().slice(0, 10);
  downloadXlsx(wb, `Wedding_Vendors_${date}.xlsx`);
  showToast('Vendor list exported to Excel!', 'success');
}

document.getElementById('exportBudgetBtn').addEventListener('click', exportBudget);
document.getElementById('exportGuestsBtn').addEventListener('click', exportGuests);
document.getElementById('exportVendorsBtn').addEventListener('click', exportVendors);
