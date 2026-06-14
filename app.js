/* ====================================================
   Spendwise — Personal Expense Tracker
   app.js — All application logic
   ==================================================== */

// ─── DATA LAYER ──────────────────────────────────────

const STORAGE_KEY = 'spendwise_expenses';

function loadExpenses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveExpenses(expenses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

let expenses = loadExpenses();
let editingId = null;
let deleteTargetId = null;

// ─── CATEGORY CONFIG ──────────────────────────────────

const CATEGORY_CONFIG = {
  Food:          { emoji: '🍜', cls: 'cat-food',          color: '#fbbf24' },
  Transport:     { emoji: '🚌', cls: 'cat-transport',     color: '#34d399' },
  Utilities:     { emoji: '💡', cls: 'cat-utilities',     color: '#22d3ee' },
  Health:        { emoji: '🏥', cls: 'cat-health',        color: '#f87171' },
  Entertainment: { emoji: '🎬', cls: 'cat-entertainment', color: '#a78bfa' },
  Shopping:      { emoji: '🛍️', cls: 'cat-shopping',      color: '#fb923c' },
  Education:     { emoji: '📚', cls: 'cat-education',     color: '#7c8dff' },
  Other:         { emoji: '📌', cls: 'cat-other',         color: '#8a90a4' },
};

function getCatConfig(cat) {
  return CATEGORY_CONFIG[cat] || CATEGORY_CONFIG['Other'];
}

// ─── NAVIGATION ───────────────────────────────────────

const sections   = { dashboard: 'section-dashboard', expenses: 'section-expenses', add: 'section-add' };
const pageLabels = { dashboard: 'Dashboard', expenses: 'All Expenses', add: 'Add Expense' };

function navigateTo(name) {
  // Hide all sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const sectionId = sections[name];
  if (!sectionId) return;

  document.getElementById(sectionId).classList.add('active');
  document.querySelector(`.nav-item[data-section="${name}"]`).classList.add('active');
  document.getElementById('pageTitle').textContent = pageLabels[name];

  // Close sidebar on mobile
  closeSidebar();

  if (name === 'dashboard') renderDashboard();
  if (name === 'expenses')  renderAllExpenses();
  if (name === 'add' && !editingId) resetForm();
}

// ─── SIDEBAR ──────────────────────────────────────────

const sidebar  = document.getElementById('sidebar');
const overlay  = document.getElementById('sidebarOverlay');

function openSidebar() {
  sidebar.classList.add('open');
  overlay.classList.add('show');
}
function closeSidebar() {
  sidebar.classList.remove('open');
  overlay.classList.remove('show');
}

document.getElementById('menuBtn').addEventListener('click', openSidebar);
document.getElementById('sidebarClose').addEventListener('click', closeSidebar);
overlay.addEventListener('click', closeSidebar);

// Nav links
document.querySelectorAll('.nav-item').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    navigateTo(link.dataset.section);
  });
});

// Top add button
document.getElementById('topAddBtn').addEventListener('click', () => {
  editingId = null;
  navigateTo('add');
  document.getElementById('formTitle').textContent = 'Add New Expense';
  document.getElementById('submitBtn').textContent  = 'Save Expense';
  document.getElementById('cancelEdit').style.display = 'none';
});

// Dynamic links (view-all, empty state links)
document.addEventListener('click', e => {
  const target = e.target.closest('[data-section]');
  if (target && !target.classList.contains('nav-item')) {
    e.preventDefault();
    navigateTo(target.dataset.section);
  }
});

// ─── FORM ─────────────────────────────────────────────

function resetForm() {
  document.getElementById('fTitle').value    = '';
  document.getElementById('fAmount').value   = '';
  document.getElementById('fCategory').value = '';
  document.getElementById('fDate').value     = '';
  document.getElementById('fNotes').value    = '';
  clearErrors();
}

function clearErrors() {
  ['Title','Amount','Category','Date'].forEach(f => {
    const el = document.getElementById(`err${f}`);
    if (el) el.textContent = '';
    const input = document.getElementById(`f${f}`);
    if (input) input.classList.remove('error');
  });
}

function showError(field, msg) {
  const err = document.getElementById(`err${field}`);
  const inp = document.getElementById(`f${field}`);
  if (err) err.textContent = msg;
  if (inp) inp.classList.add('error');
}

function validateForm() {
  clearErrors();
  let valid = true;

  const title    = document.getElementById('fTitle').value.trim();
  const amount   = document.getElementById('fAmount').value.trim();
  const category = document.getElementById('fCategory').value;
  const date     = document.getElementById('fDate').value;

  if (!title)              { showError('Title',    'Title is required.');          valid = false; }
  if (title.length > 80)   { showError('Title',    'Max 80 characters.');          valid = false; }
  if (!amount)             { showError('Amount',   'Amount is required.');         valid = false; }
  else if (isNaN(amount) || Number(amount) <= 0) {
                             showError('Amount',   'Enter a positive number.');    valid = false; }
  if (!category)           { showError('Category', 'Pick a category.');            valid = false; }
  if (!date)               { showError('Date',     'Date is required.');           valid = false; }

  return valid;
}

document.getElementById('submitBtn').addEventListener('click', () => {
  if (!validateForm()) return;

  const expense = {
    id:       editingId || crypto.randomUUID(),
    title:    document.getElementById('fTitle').value.trim(),
    amount:   parseFloat(document.getElementById('fAmount').value),
    category: document.getElementById('fCategory').value,
    date:     document.getElementById('fDate').value,
    notes:    document.getElementById('fNotes').value.trim(),
    createdAt: editingId ? (expenses.find(e => e.id === editingId)?.createdAt || Date.now()) : Date.now(),
  };

  if (editingId) {
    expenses = expenses.map(e => e.id === editingId ? expense : e);
    showToast('Expense updated.', 'success');
  } else {
    expenses.unshift(expense);
    showToast('Expense added!', 'success');
  }

  saveExpenses(expenses);
  editingId = null;
  resetForm();
  navigateTo('dashboard');
});

document.getElementById('cancelEdit').addEventListener('click', () => {
  editingId = null;
  resetForm();
  navigateTo('expenses');
});

// ─── EDIT ─────────────────────────────────────────────

function editExpense(id) {
  const exp = expenses.find(e => e.id === id);
  if (!exp) return;
  editingId = id;

  document.getElementById('fTitle').value    = exp.title;
  document.getElementById('fAmount').value   = exp.amount;
  document.getElementById('fCategory').value = exp.category;
  document.getElementById('fDate').value     = exp.date;
  document.getElementById('fNotes').value    = exp.notes || '';
  clearErrors();

  document.getElementById('formTitle').textContent = 'Edit Expense';
  document.getElementById('submitBtn').textContent  = 'Update Expense';
  document.getElementById('cancelEdit').style.display = '';
  navigateTo('add');
}

// ─── DELETE ───────────────────────────────────────────

const deleteModal = document.getElementById('deleteModal');

function openDeleteModal(id) {
  deleteTargetId = id;
  deleteModal.classList.add('show');
}

document.getElementById('cancelDelete').addEventListener('click', () => {
  deleteTargetId = null;
  deleteModal.classList.remove('show');
});

document.getElementById('confirmDelete').addEventListener('click', () => {
  if (!deleteTargetId) return;
  expenses = expenses.filter(e => e.id !== deleteTargetId);
  saveExpenses(expenses);
  deleteTargetId = null;
  deleteModal.classList.remove('show');
  showToast('Expense deleted.', 'info');
  renderAllExpenses();
  renderDashboard();
});

deleteModal.addEventListener('click', e => {
  if (e.target === deleteModal) {
    deleteTargetId = null;
    deleteModal.classList.remove('show');
  }
});

// ─── RENDER EXPENSE ITEM ──────────────────────────────

function buildExpenseItem(exp) {
  const cfg = getCatConfig(exp.category);
  const amt = formatCurrency(exp.amount);
  const dt  = formatDate(exp.date);

  const div = document.createElement('div');
  div.className = 'expense-item';
  div.dataset.id = exp.id;
  div.innerHTML = `
    <div class="exp-cat-dot ${cfg.cls}">${cfg.emoji}</div>
    <div class="exp-info">
      <div class="exp-title">${escHtml(exp.title)}</div>
      <div class="exp-meta">
        <span class="exp-cat-tag ${cfg.cls}">${exp.category}</span>
        <span>${dt}</span>
        ${exp.notes ? `<span title="${escHtml(exp.notes)}">📝</span>` : ''}
      </div>
    </div>
    <div class="exp-amount">${amt}</div>
    <div class="exp-actions">
      <button class="btn-icon edit" title="Edit" data-action="edit" data-id="${exp.id}">✏️</button>
      <button class="btn-icon delete" title="Delete" data-action="delete" data-id="${exp.id}">🗑️</button>
    </div>
  `;
  return div;
}

// Delegate action clicks
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'edit')   editExpense(id);
  if (action === 'delete') openDeleteModal(id);
});

// ─── DASHBOARD ────────────────────────────────────────

let pieChart = null;
let barChart = null;

function renderDashboard() {
  const sorted = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

  // Stats
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const now   = new Date();
  const thisMonthExps = expenses.filter(e => {
    const d = new Date(e.date);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const monthTotal = thisMonthExps.reduce((s, e) => s + e.amount, 0);

  const catTotals = {};
  expenses.forEach(e => { catTotals[e.category] = (catTotals[e.category] || 0) + e.amount; });
  const topCat = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0];

  document.getElementById('statTotal').textContent     = formatCurrency(total);
  document.getElementById('statTotalSub').textContent   = `${expenses.length} expense${expenses.length !== 1 ? 's' : ''}`;
  document.getElementById('statMonth').textContent     = formatCurrency(monthTotal);
  document.getElementById('statMonthSub').textContent  = `${thisMonthExps.length} this month`;
  document.getElementById('statTopCat').textContent    = topCat ? topCat[0] : '—';
  document.getElementById('statTopSub').textContent    = topCat ? `${formatCurrency(topCat[1])} spent` : 'no data';
  document.getElementById('statAvg').textContent       = expenses.length ? formatCurrency(total / expenses.length) : 'PKR 0';

  // Recent list (last 5)
  const recentList  = document.getElementById('recentList');
  const recentEmpty = document.getElementById('recentEmpty');
  recentList.innerHTML = '';
  if (sorted.length === 0) {
    recentEmpty.classList.add('show');
  } else {
    recentEmpty.classList.remove('show');
    sorted.slice(0, 5).forEach(exp => recentList.appendChild(buildExpenseItem(exp)));
  }

  renderPieChart(catTotals);
  renderBarChart();
}

function renderPieChart(catTotals) {
  const pieEmpty = document.getElementById('pieEmpty');
  const canvas   = document.getElementById('pieChart');
  const entries  = Object.entries(catTotals);

  if (entries.length === 0) {
    pieEmpty.classList.add('show');
    canvas.style.display = 'none';
    return;
  }

  pieEmpty.classList.remove('show');
  canvas.style.display = '';

  const labels = entries.map(([k]) => k);
  const data   = entries.map(([,v]) => v);
  const colors = labels.map(l => getCatConfig(l).color);

  if (pieChart) pieChart.destroy();
  pieChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data, backgroundColor: colors, borderWidth: 0, hoverOffset: 8 }]
    },
    options: {
      responsive: true,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#8a90a4',
            font: { size: 11, family: 'Inter' },
            boxWidth: 10,
            padding: 12,
          }
        },
        tooltip: {
          callbacks: {
            label: ctx => `  ${formatCurrency(ctx.parsed)}`
          },
          backgroundColor: '#1e2333',
          titleColor: '#e8eaf0',
          bodyColor: '#8a90a4',
          borderColor: 'rgba(255,255,255,0.07)',
          borderWidth: 1,
        }
      }
    }
  });
}

function renderBarChart() {
  const canvas = document.getElementById('barChart');

  // Build last 6 months
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth(), label: d.toLocaleString('default', { month: 'short' }) });
  }

  const totals = months.map(m =>
    expenses.filter(e => {
      const d = new Date(e.date);
      return d.getFullYear() === m.year && d.getMonth() === m.month;
    }).reduce((s, e) => s + e.amount, 0)
  );

  if (barChart) barChart.destroy();
  barChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: months.map(m => m.label),
      datasets: [{
        label: 'Total Spent',
        data: totals,
        backgroundColor: months.map((_, i) => i === 5 ? '#5b6ef5' : 'rgba(91,110,245,0.35)'),
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: ctx => `  ${formatCurrency(ctx.parsed.y)}` },
          backgroundColor: '#1e2333',
          titleColor: '#e8eaf0',
          bodyColor: '#8a90a4',
          borderColor: 'rgba(255,255,255,0.07)',
          borderWidth: 1,
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8a90a4', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8a90a4', font: { size: 11 }, callback: v => formatCurrencyShort(v) }, beginAtZero: true }
      }
    }
  });
}

// ─── ALL EXPENSES ─────────────────────────────────────

function renderAllExpenses() {
  const filterCat  = document.getElementById('filterCategory').value;
  const filterFrom = document.getElementById('filterFrom').value;
  const filterTo   = document.getElementById('filterTo').value;

  let filtered = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

  if (filterCat)  filtered = filtered.filter(e => e.category === filterCat);
  if (filterFrom) filtered = filtered.filter(e => e.date >= filterFrom);
  if (filterTo)   filtered = filtered.filter(e => e.date <= filterTo);

  const list  = document.getElementById('allExpensesList');
  const empty = document.getElementById('allEmpty');
  list.innerHTML = '';

  if (filtered.length === 0) {
    empty.classList.add('show');
  } else {
    empty.classList.remove('show');
    filtered.forEach(exp => list.appendChild(buildExpenseItem(exp)));
  }
}

['filterCategory', 'filterFrom', 'filterTo'].forEach(id => {
  document.getElementById(id).addEventListener('change', renderAllExpenses);
});

document.getElementById('clearFilters').addEventListener('click', () => {
  document.getElementById('filterCategory').value = '';
  document.getElementById('filterFrom').value     = '';
  document.getElementById('filterTo').value       = '';
  renderAllExpenses();
});

// ─── TOAST ────────────────────────────────────────────

let toastTimer = null;
function showToast(msg, type = 'info') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

// ─── HELPERS ──────────────────────────────────────────

function formatCurrency(n) {
  return 'PKR ' + n.toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatCurrencyShort(n) {
  if (n >= 1_000_000) return 'PKR ' + (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return 'PKR ' + (n / 1_000).toFixed(0) + 'K';
  return n === 0 ? '' : 'PKR ' + n;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── SEED DATA (demo) ─────────────────────────────────

function seedDemoData() {
  if (expenses.length > 0) return;
  const demo = [
    { title: 'Grocery run',      amount: 3200,  category: 'Food',          date: '2026-06-10', notes: 'Monthly groceries' },
    { title: 'Uber to office',   amount: 450,   category: 'Transport',     date: '2026-06-09', notes: '' },
    { title: 'Netflix sub',      amount: 1100,  category: 'Entertainment', date: '2026-06-08', notes: '' },
    { title: 'Electricity bill', amount: 5800,  category: 'Utilities',     date: '2026-06-05', notes: 'LESCO June bill' },
    { title: 'Clinic visit',     amount: 2500,  category: 'Health',        date: '2026-06-03', notes: '' },
    { title: 'Dinner with team', amount: 4200,  category: 'Food',          date: '2026-06-01', notes: 'Team dinner at Burning Brownie' },
    { title: 'Online course',    amount: 6000,  category: 'Education',     date: '2026-05-28', notes: 'React course on Udemy' },
    { title: 'New shirt',        amount: 1800,  category: 'Shopping',      date: '2026-05-20', notes: '' },
    { title: 'Lunch x3',         amount: 1350,  category: 'Food',          date: '2026-05-15', notes: '' },
    { title: 'Metro card',       amount: 600,   category: 'Transport',     date: '2026-05-10', notes: '' },
  ];
  expenses = demo.map(e => ({ ...e, id: crypto.randomUUID(), createdAt: Date.now() }));
  saveExpenses(expenses);
}

// ─── INIT ─────────────────────────────────────────────

seedDemoData();
navigateTo('dashboard');