// =====================================================
// NEXUS HR Module — Application Logic (v6, Storage Files)
// =====================================================

// -------------------- State --------------------
let employeeModalMode = null;
let currentModalEmployeeId = null;
let pendingImport = [];
let editingAppId = null;
let USE_SUPABASE = true;

// Роль берётся из таблицы hr_profiles (после входа). Это только для интерфейса:
// реальный доступ к данным ограничивают политики RLS в базе.
let CURRENT_USER = { name: '', email: '', role: null };
function isHrAdmin() { return CURRENT_USER.role === 'hr_admin'; }

const ROLE_LABELS = { hr_admin: 'HR-адміністратор' };

/** Загрузить профиль вошедшего пользователя. false — профиля нет (доступа нет). */
async function loadCurrentProfile(session) {
  try {
    const { data, error } = await supabaseClient
      .from('hr_profiles')
      .select('role, full_name')
      .eq('user_id', session.user.id)
      .maybeSingle();
    if (error || !data) {
      if (error) console.error('[NEXUS HR] profile load failed:', error);
      return false;
    }
    CURRENT_USER = {
      name: data.full_name || session.user.email || '',
      email: session.user.email || '',
      role: data.role
    };
    // Блок пользователя в сайдбаре
    const nameEl = document.querySelector('.sidebar-footer .user-name');
    const roleEl = document.querySelector('.sidebar-footer .user-role');
    const avatarEl = document.querySelector('.sidebar-footer .avatar');
    if (nameEl) nameEl.textContent = CURRENT_USER.name;
    if (roleEl) roleEl.textContent = ROLE_LABELS[CURRENT_USER.role] || CURRENT_USER.role;
    if (avatarEl) avatarEl.textContent = (CURRENT_USER.name || '?').trim().slice(0, 2).toUpperCase();
    return true;
  } catch (err) {
    console.error('[NEXUS HR] profile load exception:', err);
    return false;
  }
}

/** Вошёл пользователь без профиля: выходим и показываем экран входа с пояснением */
async function showNoAccess() {
  await supabaseClient.auth.signOut();
  const loginScreen = document.getElementById('login-screen');
  const loginError = document.getElementById('login-error');
  if (loginScreen) loginScreen.style.display = 'flex';
  if (loginError) {
    loginError.textContent = 'У вашого облікового запису немає доступу до HR-модуля. Зверніться до адміністратора.';
    loginError.style.display = 'block';
  }
}

// =====================================================
// Authentication (Supabase Auth)
// =====================================================
function initAuth() {
  const loginScreen = document.getElementById('login-screen');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');

  supabaseClient.auth.getSession().then(({ data: { session } }) => {
    if (session) {
      loginScreen.style.display = 'none';
      console.log('[NEXUS HR] User authenticated:', session.user.email);
    } else {
      loginScreen.style.display = 'flex';
      console.log('[NEXUS HR] No active session, showing login.');
    }
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    loginError.style.display = 'none';
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Вхід...';

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

    if (error) {
      loginError.textContent = 'Невірний email або пароль.';
      loginError.style.display = 'block';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Увійти';
    } else {
      window.location.reload();
    }
  });

  document.getElementById('btn-logout')?.addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    window.location.reload();
  });
}

// =====================================================
// localStorage cache (офлайн-fallback)
// =====================================================
const STORAGE_KEY = 'nexus_hr_state_v1';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    if (Array.isArray(s.employees)) {
      employees.length = 0;
      employees.push(...s.employees);
    }
    if (Array.isArray(s.orders)) {
      orders.length = 0;
      orders.push(...s.orders);
    }
    if (typeof s.contractSequence === 'number') contractSequence = s.contractSequence;
    if (typeof s.orderSequence === 'number') orderSequence = s.orderSequence;
    return true;
  } catch (err) {
    console.error('[NEXUS HR] loadFromStorage failed:', err);
    return false;
  }
}

function serializeState() {
  return {
    employees,
    orders,
    contractSequence,
    orderSequence
  };
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeState()));
  } catch (err) {
    if (err && err.name === 'QuotaExceededError') {
      showToast('Локальний кеш переповнено', 'error');
    }
  }
}

// =====================================================
// Bootstrap
// =====================================================
async function bootstrapData() {
  if (!USE_SUPABASE || typeof HRApi === 'undefined') {
    console.warn('[NEXUS HR] Supabase disabled, using localStorage');
    loadFromStorage();
    return;
  }

  try {
    const { employees: emps, orders: ords } = await HRApi.loadAll();

    if (emps.length === 0) {
      console.log('[NEXUS HR] First run: seeding DB from data.js');
      await HRApi.seedFromData(employees, orders);
      const fresh = await HRApi.loadAll();
      employees.length = 0; employees.push(...fresh.employees);
      orders.length = 0; orders.push(...fresh.orders);
      console.log('[NEXUS HR] Seeded:', fresh.employees.length, 'employees');
    } else {
      employees.length = 0; employees.push(...emps);
      orders.length = 0; orders.push(...ords);
      console.log('[NEXUS HR] Loaded from Supabase:', emps.length, 'employees');
    }
    saveToStorage();
  } catch (err) {
    console.error('[NEXUS HR] Supabase load failed:', err);
    showToast('Немає зв\'язку з базою — працюємо на локальних даних', 'error');
    loadFromStorage();
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initAuth();
  await new Promise(r => setTimeout(r, 500));

  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) return;

  if (!(await loadCurrentProfile(session))) {
    await showNoAccess();
    return;
  }

  await bootstrapData();

  const boot = [
    initNavigation,
    initEmployeesTable,
    initMilitaryTable,
    initLeavesView,
    initPayrollView,
    initReportsView,
    initLegislationView,
    initContractsJournal,
    initModal,
    initFilters,
    updateStats,
    initKeyboard,
    initImport,
    initContractUI,
    initApplicationsUI,
    initOrdersJournal,
    initApplicationsJournal,
    initEmployeeActions,
    initSaveHandlers
  ];
  boot.forEach(fn => {
    try {
      if (typeof fn === 'function') fn();
    } catch (err) {
      console.error('[NEXUS HR] init failed:', fn && fn.name, err);
    }
  });
});

// -------------------- Helpers --------------------
function showToast(message, type = 'success') {
  const container = document.querySelector('.toast-container') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✓' : '!'}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 0.2s';
    setTimeout(() => toast.remove(), 200);
  }, 2800);
}
function createToastContainer() {
  const c = document.createElement('div');
  c.className = 'toast-container';
  document.body.appendChild(c);
  return c;
}
function formatMoney(n) { return new Intl.NumberFormat('uk-UA').format(n) + ' ₴'; }
function formatDate(d) { if (!d) return '—'; const [y, m, day] = String(d).split('-'); return `${day}.${m}.${y}`; }
function setVal(id, value) { const el = document.getElementById(id); if (el) el.value = value ?? ''; }
function formatDateUa(iso) {
  if (!iso) return '«___» ________ 20__ р.';
  const [y, m, d] = String(iso).split('-');
  const months = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
  return `«${d}» ${months[parseInt(m, 10) - 1]} ${y} р.`;
}
function yesNo(val) {
  if (val == null) return false;
  const s = String(val).trim().toLowerCase();
  return s === 'так' || s === 'yes' || s === 'true' || s === '1' || s === 'y';
}
function getCurrentModalEmployee() { return employees.find(e => e.id === currentModalEmployeeId); }

// Табельный номер присваивает система (в Supabase — триггер БД).
// Локальный вариант нужен только в офлайн-режиме (USE_SUPABASE = false).
function nextPersonnelNumberLocal() {
  const max = employees.reduce((m, e) => {
    const n = /^\d+$/.test(String(e.personnelNumber)) ? parseInt(e.personnelNumber, 10) : 0;
    return Math.max(m, n);
  }, 0);
  return String(max + 1);
}
// Подсказка следующего номера договора (ТД-ГГГГ-NNNN) по реальным данным, а не по счётчику из data.js.
// Окончательный номер при пустом поле присваивает триггер БД.
function suggestNextContractNumber() {
  const y = new Date().getFullYear();
  const re = new RegExp('^ТД-' + y + '-(\\d+)$');
  const max = employees.reduce((m, e) => {
    const mm = re.exec(String(e.contract?.number || '').trim());
    return mm ? Math.max(m, parseInt(mm[1], 10)) : m;
  }, 0);
  return `ТД-${y}-${String(max + 1).padStart(4, '0')}`;
}
// Подсказка следующего номера приказа в системном формате Н-ГГГГ-NNNN.
// Номера в других форматах (например «1/260615») в расчёт не берутся.
function suggestNextOrderNumber() {
  const y = new Date().getFullYear();
  const re = new RegExp('^Н-' + y + '-(\\d+)$');
  let max = 0;
  const consider = (num) => {
    const mm = re.exec(String(num || '').trim());
    if (mm) max = Math.max(max, parseInt(mm[1], 10));
  };
  employees.forEach(e => consider(e.orderNumber));
  orders.forEach(o => consider(o.number));
  return `Н-${y}-${String(max + 1).padStart(4, '0')}`;
}

// Фильтр отделов строится из реальных данных (коды нормализуются: пробелы по краям и двойные)
function normDept(code) { return String(code || '').replace(/\s+/g, ' ').trim(); }
function refreshDepartmentFilter() {
  const sel = document.getElementById('filter-department');
  if (!sel) return;
  const groups = new Map();
  employees.forEach(e => {
    const code = normDept(e.departmentCode);
    if (!code) return;
    if (!groups.has(code)) groups.set(code, { count: 0, names: {} });
    const g = groups.get(code);
    g.count++;
    const n = String(e.department || '').trim();
    if (n) g.names[n] = (g.names[n] || 0) + 1;
  });
  const items = [...groups.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], 'uk'))
    .map(([code, g]) => {
      const name = Object.keys(g.names).sort((x, y) => g.names[y] - g.names[x])[0] || '';
      return { code, label: `${code}${name ? ' — ' + name : ''} (${g.count})` };
    });
  const signature = items.map(i => i.code + '|' + i.label).join('||');
  if (sel.dataset.sig === signature) return;
  const current = sel.value;
  sel.innerHTML = '';
  const all = document.createElement('option');
  all.value = ''; all.textContent = 'Всі відділи';
  sel.appendChild(all);
  items.forEach(i => {
    const opt = document.createElement('option');
    opt.value = i.code; opt.textContent = i.label;
    sel.appendChild(opt);
  });
  sel.dataset.sig = signature;
  if (current && items.some(i => i.code === current)) sel.value = current;
}

// Поле табельного номера всегда только для чтения
function lockPersonnelNumberField(isNew) {
  const el = document.getElementById('f-personnel-number');
  if (!el) return;
  el.readOnly = true;
  el.style.background = '#f1f5f9';
  el.style.cursor = 'not-allowed';
  el.placeholder = isNew ? 'Присвоюється автоматично' : '';
  el.title = 'Табельний номер присвоюється системою автоматично';
}
function setSavingState(isSaving) {
  const btn = document.getElementById('modal-save');
  if (!btn) return;
  btn.disabled = isSaving;
  btn.dataset.label = btn.dataset.label || btn.textContent;
  btn.textContent = isSaving ? 'Збереження…' : btn.dataset.label;
}

// Считаем дни отпуска
function calculateLeaveDays(start, end) {
  if (!start || !end) return 0;
  const d1 = new Date(start);
  const d2 = new Date(end);
  if (isNaN(d1) || isNaN(d2) || d2 < d1) return 0;
  const diffTime = Math.abs(d2 - d1);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
}

// -------------------- Files (Supabase Storage) --------------------
/** Открыть файл из Storage во вкладке по временной ссылке */
async function openStorageFile(path) {
  if (!path) { showToast('Файл не знайдено', 'error'); return; }
  if (!USE_SUPABASE || typeof HRApi === 'undefined') {
    showToast('Перегляд файлів потребує зв\'язку з базою', 'error');
    return;
  }
  // Вкладку открываем сразу (иначе браузер блокирует popup после await)
  const w = window.open('', '_blank');
  try {
    const url = await HRApi.getFileUrl(path);
    if (w) w.location.href = url;
    else window.location.href = url;
  } catch (err) {
    if (w) w.close();
    console.error(err);
    showToast('Не вдалося відкрити файл: ' + (err.message || err), 'error');
  }
}

/** Проверка, что можно загружать файлы */
function canUploadFiles() {
  if (!USE_SUPABASE || typeof HRApi === 'undefined') {
    showToast('Завантаження файлів потребує зв\'язку з базою', 'error');
    return false;
  }
  return true;
}

// -------------------- Navigation --------------------
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const views = document.querySelectorAll('.view');
  const titles = {
    employees: ['Співробітники', 'Управління персоналом компанії'],
    military: ['Військовий облік', 'Критичний модуль для звітності в ТЦК та СП'],
    leaves: ['Відпустки', 'Облік відпусток, лікарняних та збереження місця роботи'],
    timesheet: ['Табель', 'Облік робочого часу з урахуванням повітряних тривог'],
    payroll: ['Зарплата', 'Розрахунок • ПДФО 18% • Військовий збір 5% • ЄСВ 22%'],
    reports: ['Звіти для ТЦК', 'Списки заброньованих, мобілізованих, військовозобов\'язаних'],
    legislation: ['Законодавство України', 'Офіційні тексти ВРУ · моніторинг змін · норми для HR'],
    contracts: ['Трудові договори', 'Журнал договорів · номери · статуси · підписані файли'],
    orders: ['Накази', 'Накази про прийняття та кадрові накази · автонумерація'],
    applications: ['Заяви', 'Журнал усіх заяв співробітників']
  };
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const view = item.dataset.view;
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      views.forEach(v => v.classList.remove('active'));
      const target = document.getElementById(`view-${view}`);
      if (target) target.classList.add('active');
      document.getElementById('page-title').textContent = titles[view]?.[0] || view;
      document.getElementById('page-subtitle').textContent = titles[view]?.[1] || '';
    });
  });
}

// -------------------- Employees table --------------------
function initEmployeesTable() { renderEmployeesTable(employees); }

function renderEmployeesTable(data) {
  const tbody = document.getElementById('employees-tbody');
  if (!tbody) return;
  refreshDepartmentFilter();
  tbody.innerHTML = '';
  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><h3>Нічого не знайдено</h3><p>Спробуйте змінити фільтри або пошуковий запит</p></div></td></tr>`;
    return;
  }
  const statusMap = { active: 'Активний', mobilized: 'Мобілізований', on_leave: 'У відпустці', dismissed: 'Звільнений' };
  data.forEach(emp => {
    const tr = document.createElement('tr');
    tr.onclick = () => openEmployeeModal(emp.id);
    let militaryHtml = '<span class="tag tag-gray">—</span>';
    if (emp.military?.isMobilized) militaryHtml = '<span class="tag tag-amber">Мобілізований</span>';
    else if (emp.military?.isReserved) militaryHtml = '<span class="tag tag-blue">Заброньований</span>';
    else if (emp.military?.isRegistered) militaryHtml = '<span class="tag tag-gray">На обліку</span>';
    const color = getAvatarColor(emp.id);
    const initials = getInitials(emp.lastName, emp.firstName);
    tr.innerHTML = `
      <td><strong style="font-variant-numeric:tabular-nums">${emp.personnelNumber}</strong></td>
      <td><div class="emp-cell"><div class="emp-avatar" style="background:${color}">${initials}</div>
        <div><div class="emp-name">${emp.fullName}</div>
        <div class="emp-meta">${emp.isVpl ? '<span class="tag tag-purple" style="margin-right:4px">ВПЛ</span>' : ''}${emp.email || ''}</div></div></div></td>
      <td>${emp.position}</td>
      <td>${emp.department}</td>
      <td><span class="badge-status badge-${emp.status}">${statusMap[emp.status]}</span></td>
      <td>${militaryHtml}</td>
      <td onclick="event.stopPropagation()"><div class="actions">
        <button class="btn-icon" title="Відкрити картку" onclick="openEmployeeModal(${emp.id})">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button></div></td>`;
    tbody.appendChild(tr);
  });
  const countEl = document.getElementById('filter-count');
  if (countEl) countEl.textContent = `Показано: ${data.length} з ${employees.length}`;
}

// -------------------- Military --------------------
function initMilitaryTable() {
  const tbody = document.getElementById('military-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  const list = employees.filter(e => e.military?.isRegistered);
  list.forEach(emp => {
    const tr = document.createElement('tr');
    tr.onclick = () => openEmployeeModal(emp.id);
    const color = getAvatarColor(emp.id);
    const initials = getInitials(emp.lastName, emp.firstName);
    tr.innerHTML = `
      <td><div class="emp-cell"><div class="emp-avatar" style="background:${color}">${initials}</div>
        <div><div class="emp-name">${emp.fullName}</div><div class="emp-meta">${emp.personnelNumber}</div></div></div></td>
      <td><div style="font-weight:600">${emp.military.vusCode || '—'}</div><div class="emp-meta">${emp.military.vusName || ''}</div></td>
      <td><span class="tag tag-gray">${emp.military.fitness || '—'}</span></td>
      <td>${emp.military.rank || '—'}</td>
      <td style="font-size:12.5px">${emp.military.tcc || '—'}</td>
      <td>${emp.military.isReserved ? `<span class="tag tag-blue">Так</span><div class="emp-meta">${emp.military.reservationDoc || ''}</div>` : '<span class="tag tag-gray">Ні</span>'}</td>
      <td>${emp.military.isMobilized ? `<span class="tag tag-amber">Так</span><div class="emp-meta">${formatDate(emp.military.mobilizationDate)}</div>` : '<span class="tag tag-gray">Ні</span>'}</td>`;
    tbody.appendChild(tr);
  });
}

// -------------------- Leaves --------------------
function initLeavesView() {
  const container = document.getElementById('leaves-content');
  if (!container) return;
  let html = `<div class="alert alert-info"><span>ℹ</span><div>
    <strong>Закон України «Про відпустки», ст. 6:</strong> щорічна основна відпустка — <strong>не менше 24 календарних днів</strong>.<br>
    <strong>Мобілізовані (ст. 119 КЗпП):</strong> місце роботи і посада зберігаються.
  </div></div>
  <div class="table-card"><div class="table-header"><h3>Баланс відпусток на 2026 рік</h3></div>
  <table class="data-table"><thead><tr><th>Співробітник</th><th>Основна</th><th>Додаткова</th><th>Використано</th><th>Залишок</th><th>Статус</th></tr></thead><tbody>`;
  employees.forEach(emp => {
    const bal = emp.leaveBalance || { annual: 24, additional: 0, used: 0 };
    const remaining = bal.annual + bal.additional - bal.used;
    const color = getAvatarColor(emp.id);
    const initials = getInitials(emp.lastName, emp.firstName);
    html += `<tr onclick="openEmployeeModal(${emp.id})" style="cursor:pointer">
      <td><div class="emp-cell"><div class="emp-avatar" style="background:${color}">${initials}</div><div class="emp-name">${emp.fullName}</div></div></td>
      <td>${bal.annual} дн.</td><td>${bal.additional} дн.</td><td>${bal.used} дн.</td>
      <td><strong style="color:${remaining < 5 ? 'var(--danger)' : 'var(--success)'}">${remaining} дн.</strong></td>
      <td><span class="badge-status badge-${emp.status}">${emp.status === 'on_leave' ? 'У відпустці' : emp.status === 'mobilized' ? 'Мобілізований' : 'Активний'}</span></td></tr>`;
  });
  html += `</tbody></table></div>`;
  container.innerHTML = html;
}

// -------------------- Payroll --------------------
function initPayrollView() {
  const container = document.getElementById('payroll-content');
  if (!container) return;
  const active = employees.filter(e => e.status === 'active' || e.status === 'on_leave');
  const totalAccrued = active.reduce((s, e) => s + e.salary, 0);
  const totalPit = Math.round(totalAccrued * 0.18);
  const totalMil = Math.round(totalAccrued * 0.05);
  const totalNet = totalAccrued - totalPit - totalMil;
  const totalSsc = Math.round(totalAccrued * 0.22);
  let html = `<div class="payroll-summary">
    <div class="payroll-box"><div class="label">Нараховано (фонд)</div><div class="value">${formatMoney(totalAccrued)}</div></div>
    <div class="payroll-box"><div class="label">До виплати</div><div class="value green">${formatMoney(totalNet)}</div></div>
    <div class="payroll-box"><div class="label">ЄСВ роботодавця (22%)</div><div class="value">${formatMoney(totalSsc)}</div></div></div>
    <div class="table-card"><div class="table-header"><h3>Розрахунковий період: грудень 2026</h3></div>
    <table class="data-table"><thead><tr><th>Співробітник</th><th>Оклад</th><th>ПДФО 18%</th><th>Військ. збір 5%</th><th>До виплати</th><th>Статус</th></tr></thead><tbody>`;
  active.forEach(emp => {
    const pit = Math.round(emp.salary * 0.18);
    const mil = Math.round(emp.salary * 0.05);
    const net = emp.salary - pit - mil;
    const color = getAvatarColor(emp.id);
    const initials = getInitials(emp.lastName, emp.firstName);
    html += `<tr><td><div class="emp-cell"><div class="emp-avatar" style="background:${color}">${initials}</div><div class="emp-name">${emp.fullName}</div></div></td>
      <td>${formatMoney(emp.salary)}</td><td style="color:var(--danger)">${formatMoney(pit)}</td>
      <td style="color:var(--danger)">${formatMoney(mil)}</td><td><strong>${formatMoney(net)}</strong></td>
      <td><span class="badge-status badge-${emp.status}">${emp.status === 'on_leave' ? 'У відпустці' : 'Активний'}</span></td></tr>`;
  });
  html += `</tbody></table></div>`;
  container.innerHTML = html;
}

// -------------------- Reports --------------------
function exportToExcel(data, filename, headers) {
  if (typeof XLSX === 'undefined') { showToast('Бібліотека Excel не завантажилась', 'error'); return; }
  if (!data.length) { showToast('Немає даних для експорту', 'error'); return; }
  try {
    const ws = XLSX.utils.json_to_sheet(data, { header: headers });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Звіт');
    XLSX.writeFile(wb, filename);
    showToast(`Експортовано: ${filename}`);
  } catch (err) {
    console.error(err); showToast('Помилка експорту', 'error');
  }
}
function exportReservedReport() {
  const list = employees.filter(e => e.military?.isReserved);
  const data = list.map(e => ({
    'Табельний №': e.personnelNumber, 'ПІБ': e.fullName, 'Посада': e.position || '', 'Відділ': e.department || '',
    'ВУС код': e.military.vusCode || '', 'ВУС назва': e.military.vusName || '', 'Звання': e.military.rank || '',
    'ТЦК': e.military.tcc || '', 'Номер бронювання': e.military.reservationDoc || ''
  }));
  exportToExcel(data, `Заброньовані_${new Date().toISOString().slice(0, 10)}.xlsx`,
    ['Табельний №','ПІБ','Посада','Відділ','ВУС код','ВУС назва','Звання','ТЦК','Номер бронювання']);
}
function exportMobilizedReport() {
  const list = employees.filter(e => e.military?.isMobilized);
  const data = list.map(e => ({
    'Табельний №': e.personnelNumber, 'ПІБ': e.fullName, 'Посада': e.position || '', 'Відділ': e.department || '',
    'Дата мобілізації': e.military.mobilizationDate || '', 'Військова частина': e.military.unit || ''
  }));
  exportToExcel(data, `Мобілізовані_${new Date().toISOString().slice(0, 10)}.xlsx`,
    ['Табельний №','ПІБ','Посада','Відділ','Дата мобілізації','Військова частина']);
}
function exportLiableReport() {
  const list = employees.filter(e => e.military?.isRegistered);
  const data = list.map(e => ({
    'Табельний №': e.personnelNumber, 'ПІБ': e.fullName, 'Посада': e.position || '', 'Відділ': e.department || '',
    'ВУС код': e.military.vusCode || '', 'ВУС назва': e.military.vusName || '', 'Категорія': e.military.fitness || '',
    'Звання': e.military.rank || '', 'ТЦК': e.military.tcc || '',
    'Заброньований': e.military.isReserved ? 'Так' : 'Ні',
    'Номер бронювання': e.military.reservationDoc || '',
    'Мобілізований': e.military.isMobilized ? 'Так' : 'Ні',
    'Дата мобілізації': e.military.mobilizationDate || ''
  }));
  exportToExcel(data, `Військовий_облік_${new Date().toISOString().slice(0, 10)}.xlsx`,
    ['Табельний №','ПІБ','Посада','Відділ','ВУС код','ВУС назва','Категорія','Звання','ТЦК','Заброньований','Номер бронювання','Мобілізований','Дата мобілізації']);
}
function initReportsView() {
  const container = document.getElementById('reports-content');
  if (!container) return;
  const reserved = employees.filter(e => e.military?.isReserved);
  const mobilized = employees.filter(e => e.military?.isMobilized);
  const liable = employees.filter(e => e.military?.isRegistered);
  container.innerHTML = `
    <div class="alert alert-warning"><span>⚖</span><div><strong>Військовий облік (Постанова КМУ № 1487).</strong> Звіти мають містити лише актуальні перевірені дані.</div></div>
    <div class="stats-grid" style="margin-bottom:20px">
      <div class="stat-card"><div class="stat-icon indigo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div><div><div class="stat-value">${liable.length}</div><div class="stat-label">Військовозобов'язаних</div></div></div>
      <div class="stat-card"><div class="stat-icon blue"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div><div><div class="stat-value">${reserved.length}</div><div class="stat-label">Заброньованих</div></div></div>
      <div class="stat-card"><div class="stat-icon amber"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div><div><div class="stat-value">${mobilized.length}</div><div class="stat-label">Мобілізованих</div></div></div>
    </div>
    <div class="cards-grid">
      <div class="info-card"><h4>Список заброньованих</h4><p>Працівники з чинним бронюванням.</p><button class="btn btn-secondary btn-sm" style="margin-top:12px" data-report="reserved">Експорт Excel</button></div>
      <div class="info-card"><h4>Список мобілізованих</h4><p>Призвані на військову службу.</p><button class="btn btn-secondary btn-sm" style="margin-top:12px" data-report="mobilized">Експорт Excel</button></div>
      <div class="info-card"><h4>Повний військовий облік</h4><p>Усі військовозобов'язані.</p><button class="btn btn-secondary btn-sm" style="margin-top:12px" data-report="liable">Експорт Excel</button></div>
    </div>`;
  container.querySelectorAll('button[data-report]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.report === 'reserved') exportReservedReport();
      else if (btn.dataset.report === 'mobilized') exportMobilizedReport();
      else if (btn.dataset.report === 'liable') exportLiableReport();
    });
  });
}

// -------------------- Stats --------------------
function updateStats() {
  const el = (id, val) => { const n = document.getElementById(id); if (n) n.textContent = val; };
  el('stat-total', employees.length);
  el('stat-active', employees.filter(e => e.status === 'active').length);
  el('stat-mobilized', employees.filter(e => e.status === 'mobilized').length);
  el('stat-reserved', employees.filter(e => e.military?.isReserved).length);
}

// -------------------- Filters --------------------
function initFilters() {
  const statusFilter = document.getElementById('filter-status');
  const deptFilter = document.getElementById('filter-department');
  const militaryFilter = document.getElementById('filter-military');
  const searchInput = document.getElementById('search-input');
  function applyFilters() {
    let filtered = [...employees];
    const status = statusFilter?.value, dept = deptFilter?.value, military = militaryFilter?.value;
    const search = (searchInput?.value || '').toLowerCase().trim();
    if (status) filtered = filtered.filter(e => e.status === status);
    if (dept) filtered = filtered.filter(e => normDept(e.departmentCode) === dept);
    if (military === 'reserved') filtered = filtered.filter(e => e.military?.isReserved);
    if (military === 'mobilized') filtered = filtered.filter(e => e.military?.isMobilized);
    if (military === 'liable') filtered = filtered.filter(e => e.military?.isRegistered);
    if (search) filtered = filtered.filter(e =>
      e.fullName.toLowerCase().includes(search) ||
      (e.taxId || '').includes(search) ||
      (e.position || '').toLowerCase().includes(search) ||
      String(e.personnelNumber).includes(search) ||
      (e.email || '').toLowerCase().includes(search));
    renderEmployeesTable(filtered);
  }
  [statusFilter, deptFilter, militaryFilter].forEach(el => el?.addEventListener('change', applyFilters));
  searchInput?.addEventListener('input', applyFilters);
}

// -------------------- Modal --------------------
function initModal() {
  const modal = document.getElementById('employee-modal');
  const close = () => modal?.classList.remove('open');
  document.getElementById('modal-close')?.addEventListener('click', close);
  document.getElementById('modal-cancel')?.addEventListener('click', close);
  modal?.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`)?.classList.add('active');
    });
  });
  document.getElementById('btn-add')?.addEventListener('click', () => openNewEmployeeModal());
  document.getElementById('btn-gen-order-num')?.addEventListener('click', () => {
    const input = document.getElementById('f-order-number');
    if (input) input.value = suggestNextOrderNumber();
  });
}

function openNewEmployeeModal() {
  employeeModalMode = 'new';
  currentModalEmployeeId = null;
  const modal = document.getElementById('employee-modal');
  if (!modal) return;
  const fields = ['f-last-name','f-first-name','f-middle-name','f-birth-date','f-tax-id','f-personnel-number',
    'f-status','f-gender','f-disability','f-passport-series','f-passport-number','f-passport-date',
    'f-passport-issued-by','f-department-code','f-project','f-region','f-city','f-order-number',
    'f-order-date','f-position','f-department','f-contract-type','f-salary','f-hire-date',
    'f-phone','f-email','f-address-reg','f-address-actual','f-tcc','f-vus-code','f-vus-name',
    'f-rank','f-reservation-doc','f-mobilization-date','f-contract-number','f-contract-date','f-contract-text'];
  fields.forEach(id => setVal(id, ''));
  setVal('f-status', 'active'); setVal('f-gender', 'male');
  setVal('f-is-registered', 'false'); setVal('f-is-reserved', 'false'); setVal('f-is-mobilized', 'false');
  setVal('f-fitness', ''); setVal('f-contract-status', 'draft'); setVal('f-contract-kind', 'indefinite');
  const vpl = document.getElementById('f-is-vpl'); if (vpl) vpl.checked = false;
  const today = new Date().toISOString().slice(0, 10);
  setVal('f-order-date', today); setVal('f-hire-date', today);
  setVal('f-order-number', suggestNextOrderNumber());
  setVal('f-contract-date', today);
  setVal('f-personnel-number', '');
  lockPersonnelNumberField(true);
  // Номер договора оставляем пустым: его присвоит база при сохранении (кнопка «Авто» подставляет подсказку)
  setVal('f-contract-number', '');
  const profileAvatar = document.getElementById('modal-avatar');
  if (profileAvatar) { profileAvatar.style.background = '#94a3b8'; profileAvatar.textContent = '+'; }
  document.getElementById('modal-fullname')?.replaceChildren(document.createTextNode('Новий співробітник'));
  document.getElementById('modal-title').textContent = 'Новий співробітник';
  const meta = document.getElementById('modal-meta');
  if (meta) meta.innerHTML = '<span class="tag tag-amber">Оформлення</span>';
  const appsBody = document.getElementById('apps-tbody');
  if (appsBody) appsBody.innerHTML = `<tr><td colspan="5"><div class="empty-state" style="padding:16px"><p>Після збереження можна додати заяви</p></div></td></tr>`;
  const appEd = document.getElementById('app-editor'); if (appEd) appEd.style.display = 'none';
  showSignedFileUI(null); showAppSignedUI(null); editingAppId = null;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  document.querySelector('.tab[data-tab="personal"]')?.classList.add('active');
  document.getElementById('tab-personal')?.classList.add('active');
  modal.classList.add('open');
}

function openEmployeeModal(id) {
  const emp = employees.find(e => e.id === id);
  if (!emp) return;
  employeeModalMode = 'edit';
  currentModalEmployeeId = emp.id;
  const modal = document.getElementById('employee-modal');
  const color = getAvatarColor(emp.id);
  const initials = getInitials(emp.lastName, emp.firstName);
  const profileAvatar = document.getElementById('modal-avatar');
  if (profileAvatar) { profileAvatar.style.background = color; profileAvatar.textContent = initials; }
  document.getElementById('modal-fullname')?.replaceChildren(document.createTextNode(emp.fullName));
  document.getElementById('modal-title').textContent = emp.fullName;
  const meta = document.getElementById('modal-meta');
  if (meta) {
    let tags = `<span class="badge-status badge-${emp.status}">${{active:'Активний',mobilized:'Мобілізований',on_leave:'У відпустці',dismissed:'Звільнений'}[emp.status]}</span>`;
    if (emp.isVpl) tags += ` <span class="tag tag-purple">ВПЛ</span>`;
    if (emp.military?.isReserved) tags += ` <span class="tag tag-blue">Заброньований</span>`;
    if (emp.military?.isMobilized) tags += ` <span class="tag tag-amber">Мобілізований</span>`;
    meta.innerHTML = tags;
  }
  setVal('f-last-name', emp.lastName); setVal('f-first-name', emp.firstName); setVal('f-middle-name', emp.middleName);
  setVal('f-birth-date', emp.birthDate); setVal('f-tax-id', emp.taxId);
  setVal('f-personnel-number', emp.personnelNumber); setVal('f-status', emp.status);
  const vpl = document.getElementById('f-is-vpl'); if (vpl) vpl.checked = !!emp.isVpl;
  setVal('f-gender', emp.gender || 'male'); setVal('f-disability', emp.disability || '');
  setVal('f-passport-series', emp.passportSeries || ''); setVal('f-passport-number', emp.passportNumber || '');
  setVal('f-passport-date', emp.passportDate || ''); setVal('f-passport-issued-by', emp.passportIssuedBy || '');
  setVal('f-department-code', emp.departmentCode || ''); setVal('f-project', emp.project || '');
  setVal('f-region', emp.region || ''); setVal('f-city', emp.city || '');
  setVal('f-order-number', emp.orderNumber || ''); setVal('f-order-date', emp.orderDate || '');
  const m = emp.military || {};
  setVal('f-is-registered', m.isRegistered ? 'true' : 'false'); setVal('f-tcc', m.tcc);
  setVal('f-vus-code', m.vusCode); setVal('f-vus-name', m.vusName); setVal('f-fitness', m.fitness || '');
  setVal('f-rank', m.rank); setVal('f-is-reserved', m.isReserved ? 'true' : 'false');
  setVal('f-reservation-doc', m.reservationDoc); setVal('f-is-mobilized', m.isMobilized ? 'true' : 'false');
  setVal('f-mobilization-date', m.mobilizationDate);
  setVal('f-position', emp.position); setVal('f-department', emp.department);
  setVal('f-contract-type', emp.contractType); setVal('f-salary', emp.salary); setVal('f-hire-date', emp.hireDate);
  setVal('f-phone', emp.phone); setVal('f-email', emp.email);
  setVal('f-address-reg', emp.addressReg); setVal('f-address-actual', emp.addressActual);
  lockPersonnelNumberField(false);
  loadContractIntoForm(emp);
  if (!emp.applications) emp.applications = [];
  renderEmployeeApplications(emp);
  const appEd = document.getElementById('app-editor'); if (appEd) appEd.style.display = 'none';
  editingAppId = null;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  document.querySelector('.tab[data-tab="personal"]')?.classList.add('active');
  document.getElementById('tab-personal')?.classList.add('active');
  modal.classList.add('open');
}

function initKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.getElementById('employee-modal')?.classList.remove('open');
  });
}

// -------------------- Legislation --------------------
function initLegislationView() {
  const container = document.getElementById('legislation-content');
  if (!container) return;
  const laws = [
    { group: 'Трудові відносини', items: [
      { title: 'КЗпП України', code: '322-VIII', url: 'https://zakon.rada.gov.ua/laws/show/322-08', note: 'Прийом, звільнення, ст. 119 — мобілізовані.' },
      { title: 'Закон «Про відпустки»', code: '504/96-ВР', url: 'https://zakon.rada.gov.ua/laws/show/504/96-%D0%B2%D1%80', note: 'Ст. 6 — щорічна основна відпустка.' }
    ]},
    { group: 'Військовий облік', items: [
      { title: 'Порядок військового обліку (КМУ № 1487)', code: '1487-2022-п', url: 'https://zakon.rada.gov.ua/laws/show/1487-2022-%D0%BF', note: 'Облік призовників, військовозобов’язаних.' }
    ]},
    { group: 'Податки', items: [
      { title: 'Податковий кодекс', code: '2755-VI', url: 'https://zakon.rada.gov.ua/laws/show/2755-17', note: 'ПДФО 18%, військовий збір 5%.' }
    ]}
  ];
  let html = `<div class="alert alert-info"><span>⚖</span><div><strong>Джерело:</strong> <a href="https://zakon.rada.gov.ua/" target="_blank" style="color:var(--primary)">zakon.rada.gov.ua</a></div></div>`;
  laws.forEach(g => {
    html += `<h3 style="font-size:15px;font-weight:650;margin:18px 0 10px">${g.group}</h3><div class="cards-grid">`;
    g.items.forEach(l => {
      html += `<div class="info-card"><div style="font-size:11px;color:var(--text-muted)">${l.code}</div><h4>${l.title}</h4><p>${l.note}</p>
        <a href="${l.url}" target="_blank" class="btn btn-primary btn-sm" style="text-decoration:none;margin-top:8px">Відкрити →</a></div>`;
    });
    html += `</div>`;
  });
  container.innerHTML = html;
}

// -------------------- Import --------------------
function initImport() {
  const modal = document.getElementById('import-modal');
  const dropzone = document.getElementById('import-dropzone');
  const fileInput = document.getElementById('import-file');
  const btnImport = document.getElementById('btn-import');
  const btnClose = document.getElementById('import-modal-close');
  const btnCancel = document.getElementById('import-cancel');
  const btnConfirm = document.getElementById('import-confirm');
  if (!modal || !btnImport) return;
  const open = () => {
    if (!isHrAdmin()) { showToast('Імпорт доступний лише адміністратору HR', 'error'); return; }
    pendingImport = [];
    document.getElementById('import-preview').style.display = 'none';
    btnConfirm.disabled = true;
    fileInput.value = '';
    document.getElementById('import-errors').textContent = '';
    dropzone.style.borderColor = ''; dropzone.style.background = '#fafbfc';
    modal.classList.add('open');
  };
  const close = () => modal.classList.remove('open');
  btnImport.addEventListener('click', open);
  btnClose?.addEventListener('click', close);
  btnCancel?.addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.style.borderColor = 'var(--primary)'; dropzone.style.background = '#eff6ff'; });
  dropzone.addEventListener('dragleave', () => { dropzone.style.borderColor = ''; dropzone.style.background = '#fafbfc'; });
  dropzone.addEventListener('drop', (e) => { e.preventDefault(); dropzone.style.borderColor = ''; dropzone.style.background = '#fafbfc'; const f = e.dataTransfer.files[0]; if (f) handleImportFile(f); });
  fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleImportFile(fileInput.files[0]); });

  btnConfirm.addEventListener('click', async () => {
    if (!pendingImport.length) return;
    btnConfirm.disabled = true;
    btnConfirm.textContent = 'Імпорт…';
    try {
      if (USE_SUPABASE && typeof HRApi !== 'undefined') {
        const result = await HRApi.bulkImport(pendingImport);
        const { employees: emps, orders: ords } = await HRApi.loadAll();
        employees.length = 0; employees.push(...emps);
        orders.length = 0; orders.push(...ords);
        saveToStorage();
        renderEmployeesTable(employees);
        initMilitaryTable(); initLeavesView(); initPayrollView(); initReportsView();
        renderContractsJournal(); renderOrdersJournal(); renderApplicationsJournal(); updateStats();
        close();
        showToast('Додано: ' + result.added + '; пропущено: ' + result.skipped + '; помилок: ' + result.failed + '; наказів: ' + result.ordersAdded);
      } else {
        let maxId = employees.reduce((m, e) => Math.max(m, Number(e.id) || 0), 0);
        let added = 0;
        pendingImport.forEach(row => {
          const duplicate = employees.some(e =>
            (row.personnelNumber && String(e.personnelNumber || '') === String(row.personnelNumber)) ||
            (!row.personnelNumber && row.taxId && String(e.taxId || '') === String(row.taxId))
          );
          if (duplicate) return;
          maxId += 1;
          const emp = {
            ...row, id: maxId,
            fullName: [row.lastName, row.firstName, row.middleName].filter(Boolean).join(' '),
            leaveBalance: { annual: 24, additional: 0, used: 0 },
            applications: [],
            contract: { number: '', date: row.hireDate || '', status: 'draft', kind: 'indefinite', text: null, signedFileName: null, signedFilePath: null }
          };
          employees.push(emp);
          if (row.orderNumber || row.orderDate) {
            orders.push({
              id: 'ord-' + emp.id, number: row.orderNumber || nextOrderNumber(),
              date: row.orderDate || row.hireDate || '', type: 'hire',
              typeLabel: 'Про прийняття на роботу', employeeId: emp.id,
              employeeName: emp.fullName, position: emp.position || '',
              department: emp.department || '', status: 'active'
            });
          }
          added++;
        });
        saveToStorage(); renderEmployeesTable(employees); initMilitaryTable(); initLeavesView(); updateStats();
        close(); showToast('Імпортовано: ' + added);
      }
    } catch (err) {
      console.error(err);
      showToast('Помилка імпорту: ' + (err.message || err), 'error');
    } finally {
      btnConfirm.disabled = false;
      btnConfirm.textContent = 'Імпортувати';
    }
  });
}

function handleImportFile(file) {
  const name = (file.name || '').toLowerCase();
  if (!name.endsWith('.xlsx') && !name.endsWith('.xls') && !name.endsWith('.csv')) {
    showToast('Підтримуються лише .xlsx / .csv', 'error'); return;
  }
  if (typeof XLSX === 'undefined') { showToast('Бібліотека Excel не завантажилась', 'error'); return; }
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      // Keep Excel serials as numbers. Convert only actual date columns below.
      const workbook = XLSX.read(data, { type: 'array', cellDates: false, cellText: false });
      const sheetName = workbook.SheetNames.find(n => /співробітник/i.test(n)) || workbook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '', raw: true });
      if (!rows.length) { showToast('Файл порожній', 'error'); return; }

      const mapped = [];
      const errors = [];
      const normKey = (k) => String(k || '').replace(/\s+/g, ' ').trim().toLowerCase();
      const textValue = (value) => {
        if (value === null || value === undefined) return '';
        if (typeof value === 'number' && Number.isFinite(value)) return String(value).replace(/\.0$/, '');
        return String(value).trim();
      };
      const identifier = (value, padLength = 0) => {
        let result = textValue(value).replace(/\.0$/, '');
        if (padLength && /^\d+$/.test(result) && result.length < padLength) result = result.padStart(padLength, '0');
        return result;
      };
      const excelDate = (value) => {
        if (value === null || value === undefined || value === '') return '';
        if (value instanceof Date && !isNaN(value.getTime())) return value.toISOString().slice(0, 10);
        const str = String(value).trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
        const match = str.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
        if (match) return match[3] + '-' + match[2].padStart(2, '0') + '-' + match[1].padStart(2, '0');
        const serial = Number(str);
        if (Number.isFinite(serial) && serial > 20000 && serial < 80000) {
          const date = new Date(Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000);
          if (!isNaN(date.getTime())) return date.toISOString().slice(0, 10);
        }
        return str;
      };
      const yesNo = (value) => ['так', 'так.', 'yes', 'true', '1', 'y'].includes(normKey(value));

      rows.forEach((raw, idx) => {
        const record = {};
        Object.keys(raw).forEach(key => { record[normKey(key)] = raw[key]; });
        const get = (...aliases) => {
          for (const alias of aliases) {
            const key = normKey(alias);
            if (Object.prototype.hasOwnProperty.call(record, key) && textValue(record[key]) !== '') return record[key];
          }
          for (const alias of aliases) {
            const key = normKey(alias);
            if (key.length < 5) continue;
            const found = Object.keys(record).find(candidate => candidate.startsWith(key) && textValue(record[candidate]) !== '');
            if (found) return record[found];
          }
          return '';
        };

        const lastName = textValue(get('Прізвище', 'lastname'));
        const firstName = textValue(get("Ім'я", 'Імя', 'Имя', 'firstname'));
        if (!lastName || !firstName) {
          if (Object.values(raw).some(value => textValue(value) !== '')) errors.push('Рядок ' + (idx + 2) + ': немає Прізвища або Ім\'я');
          return;
        }

        const personnelNumber = identifier(get('Табельний номер', 'personnel number'));
        const passportRaw = get('Номер Паспорта', 'Номер паспорта');
        // Passport cells in this workbook were sometimes date-formatted by Excel.
        const passportNumber = identifier(passportRaw, typeof passportRaw === 'number' ? 6 : 0);
        const genderRaw = normKey(get('Стать', 'gender'));
        const isVpl = yesNo(get('ВПЛ (так/ні)', 'ВПЛ'));
        const isRegistered = yesNo(get('На військовому обліку (так/ні)', 'На військовому обліку'));
        const isReserved = yesNo(get('Заброньований (так/ні)', 'Заброньований'));
        const isMobilized = yesNo(get('Мобілізований (так/ні)', 'Мобілізований'));
        const salaryRaw = textValue(get('Оклад')).replace(/\s/g, '').replace(',', '.');
        const salary = Number.parseFloat(salaryRaw);

        mapped.push({
          personnelNumber: personnelNumber,
          lastName: lastName,
          firstName: firstName,
          middleName: textValue(get('По батькові')),
          birthDate: excelDate(get('Дата народження')),
          gender: (genderRaw.startsWith('ж') || genderRaw === 'female' || genderRaw === 'f') ? 'female' : 'male',
          disability: textValue(get('Група Інвалідності')),
          passportSeries: identifier(get('Серія Паспорта')),
          passportNumber: passportNumber,
          passportDate: excelDate(get('Дата видачі')),
          passportIssuedBy: textValue(get('Ким виданий')),
          addressReg: textValue(get('Адреса реєстрації')),
          isVpl: isVpl,
          addressActual: textValue(get('Фактична адреса (ВПЛ)', 'Фактична адреса')),
          taxId: identifier(get('ІПН')),
          phone: textValue(get('Телефон')),
          email: textValue(get('Email')),
          orderNumber: textValue(get('№  наказу', '№ наказу', 'Номер наказу')),
          orderDate: excelDate(get('від', 'дата наказу')),
          hireDate: excelDate(get('Дата виходу на роботу')),
          position: textValue(get('Посада')),
          department: textValue(get('Відділ')),
          departmentCode: textValue(get('Код відділу')),
          project: textValue(get('Проект', 'Проєкт')),
          region: textValue(get('Регіон')),
          city: textValue(get('Місто')),
          contractType: textValue(get('Тип договору')) || 'indefinite',
          salary: Number.isFinite(salary) ? salary : 0,
          status: isMobilized ? 'mobilized' : 'active',
          military: {
            isRegistered: isRegistered,
            tcc: textValue(get('ТЦК')),
            vusCode: identifier(get('ВУС код')),
            vusName: textValue(get('ВУС назва')),
            fitness: textValue(get('Категорія придатності (A/B/C/D/E)', 'Категорія придатності')).toUpperCase().replace(/[^A-EА-Е]/g, '').slice(0, 1),
            rank: textValue(get('Звання')),
            isReserved: isReserved,
            reservationDoc: textValue(get('Номер бронювання')),
            isMobilized: isMobilized,
            mobilizationDate: excelDate(get('Дата мобілізації')) || null
          }
        });
      });

      const seenPersonnel = new Set();
      const seenTaxIds = new Set();
      const unique = [];
      mapped.forEach(row => {
        const personnelKey = row.personnelNumber ? String(row.personnelNumber).trim() : '';
        const taxKey = row.taxId ? String(row.taxId).trim() : '';
        const duplicatePersonnel = personnelKey && seenPersonnel.has(personnelKey);
        const duplicateTax = taxKey && seenTaxIds.has(taxKey);
        if (duplicatePersonnel || duplicateTax) {
          errors.push('Дублікат у файлі: ' + (personnelKey || taxKey));
          return;
        }
        if (personnelKey) seenPersonnel.add(personnelKey);
        if (taxKey) seenTaxIds.add(taxKey);
        unique.push(row);
      });
      pendingImport = unique;

      const tbody = document.getElementById('import-preview-tbody');
      tbody.innerHTML = '';
      unique.slice(0, 50).forEach(row => {
        const tr = document.createElement('tr');
        const cells = [row.personnelNumber || 'авто', [row.lastName, row.firstName, row.middleName].filter(Boolean).join(' '), row.position || '—', row.department || '—', row.status];
        cells.forEach(value => {
          const td = document.createElement('td');
          td.textContent = value;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      document.getElementById('import-count').textContent = unique.length > 50 ? 'Показано 50 з ' + unique.length : 'До імпорту: ' + unique.length;
      document.getElementById('import-errors').textContent = errors.slice(0, 12).join('; ');
      document.getElementById('import-preview').style.display = 'block';
      document.getElementById('import-confirm').disabled = unique.length === 0;
      if (unique.length) showToast('Підготовлено: ' + unique.length);
      if (errors.length) showToast('Пропущено рядків/попереджень: ' + errors.length, 'error');
    } catch (err) {
      console.error(err);
      showToast('Помилка читання файлу: ' + (err.message || err), 'error');
    }
  };
  reader.onerror = () => showToast('Не вдалося прочитати файл', 'error');
  reader.readAsArrayBuffer(file);
}

// -------------------- Contract UI --------------------
function initContractUI() {
  document.getElementById('btn-gen-contract-num')?.addEventListener('click', () => {
    const input = document.getElementById('f-contract-number');
    if (input) input.value = suggestNextContractNumber();
  });
  document.getElementById('btn-fill-contract-template')?.addEventListener('click', () => {
    const emp = getCurrentModalEmployee();
    if (!emp) { showToast('Спочатку збережіть співробітника', 'error'); return; }
    const snapshot = {
      ...emp,
      fullName: [document.getElementById('f-last-name')?.value, document.getElementById('f-first-name')?.value, document.getElementById('f-middle-name')?.value].filter(Boolean).join(' '),
      position: document.getElementById('f-position')?.value || emp.position,
      department: document.getElementById('f-department')?.value || emp.department,
      salary: document.getElementById('f-salary')?.value || emp.salary,
      hireDate: document.getElementById('f-hire-date')?.value || emp.hireDate,
      contractType: document.getElementById('f-contract-kind')?.value || emp.contractType,
      contract: {
        number: document.getElementById('f-contract-number')?.value,
        date: formatDateUa(document.getElementById('f-contract-date')?.value)
      }
    };
    document.getElementById('f-contract-text').value = getContractTemplate(snapshot);
    showToast('Шаблон заповнено');
  });
  document.getElementById('btn-print-contract')?.addEventListener('click', () => {
    const text = document.getElementById('f-contract-text')?.value || '';
    if (!text.trim()) { showToast('Спочатку заповніть текст', 'error'); return; }
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Договір</title>
      <style>body{font-family:Times New Roman,serif;font-size:14px;line-height:1.5;max-width:700px;margin:40px auto;padding:0 20px;white-space:pre-wrap}@media print{body{margin:15mm}}</style>
      </head><body>${text.replace(/</g,'&lt;')}</body></html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
  });

  // Загрузка скана договора -> Supabase Storage
  const fileInput = document.getElementById('f-contract-file');
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0]; if (!file) return;
    const emp = getCurrentModalEmployee();
    if (!emp) { showToast('Спочатку збережіть співробітника', 'error'); fileInput.value = ''; return; }
    if (!canUploadFiles()) { fileInput.value = ''; return; }

    showToast('Завантаження файлу…');
    try {
      const newPath = await HRApi.uploadFile(file, emp.id, 'contract');
      if (!emp.contract) emp.contract = {};
      // Старый файл удалим только после успешного сохранения карточки
      if (emp.contract.signedFilePath && !emp.contract._replacedPath) {
        emp.contract._replacedPath = emp.contract.signedFilePath;
      }
      emp.contract.signedFileName = file.name;
      emp.contract.signedFilePath = newPath;
      emp.contract.status = 'signed';
      document.getElementById('f-contract-status').value = 'signed';
      showSignedFileUI(emp.contract);
      showToast('Файл завантажено — натисніть «Зберегти», щоб записати в картку');
    } catch (err) {
      console.error(err);
      showToast('Помилка завантаження: ' + (err.message || err), 'error');
    } finally {
      fileInput.value = '';
    }
  });
  document.getElementById('btn-replace-contract-file')?.addEventListener('click', () => document.getElementById('f-contract-file')?.click());
  document.getElementById('btn-open-contract-file')?.addEventListener('click', () => {
    const emp = getCurrentModalEmployee();
    openStorageFile(emp?.contract?.signedFilePath);
  });
}

function showSignedFileUI(contract) {
  const empty = document.getElementById('contract-signed-empty');
  const block = document.getElementById('contract-signed-file');
  if (!contract?.signedFileName) {
    if (empty) empty.style.display = 'block';
    if (block) block.style.display = 'none';
    return;
  }
  if (empty) empty.style.display = 'none';
  if (block) {
    block.style.display = 'flex';
    document.getElementById('contract-file-name').textContent = contract.signedFileName;
    document.getElementById('contract-file-meta').textContent = contract.status === 'signed' ? 'Підписаний примірник' : 'Файл завантажено';
  }
}

function loadContractIntoForm(emp) {
  const c = emp.contract || {};
  setVal('f-contract-number', c.number || '');
  setVal('f-contract-date', c.date || emp.hireDate || '');
  setVal('f-contract-status', c.status || 'draft');
  setVal('f-contract-kind', c.kind || emp.contractType || 'indefinite');
  const textEl = document.getElementById('f-contract-text'); if (textEl) textEl.value = c.text || '';
  showSignedFileUI(c);
}

// -------------------- Contracts journal --------------------
function initContractsJournal() { renderContractsJournal(); }

function renderContractsJournal() {
  const container = document.getElementById('contracts-content');
  if (!container) return;
  const rows = employees.filter(e => e.contract).map(e => ({ emp: e, c: e.contract }))
    .sort((a, b) => String(b.c.number || '').localeCompare(String(a.c.number || ''), 'uk'));
  const signed = rows.filter(r => r.c.status === 'signed').length;
  const draft = rows.filter(r => r.c.status === 'draft' || r.c.status === 'ready').length;
  const term = rows.filter(r => r.c.status === 'terminated').length;
  let html = `<div class="stats-grid" style="margin-bottom:18px">
    <div class="stat-card"><div class="stat-icon blue"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg></div><div><div class="stat-value">${rows.length}</div><div class="stat-label">Усього</div></div></div>
    <div class="stat-card"><div class="stat-icon green"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/></svg></div><div><div class="stat-value">${signed}</div><div class="stat-label">Підписані</div></div></div>
    <div class="stat-card"><div class="stat-icon amber"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg></div><div><div class="stat-value">${draft}</div><div class="stat-label">Чернетки</div></div></div>
    <div class="stat-card"><div class="stat-icon indigo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></div><div><div class="stat-value">${term}</div><div class="stat-label">Припинені</div></div></div>
  </div>
  <div class="filters-bar">
    <select id="filter-contract-status"><option value="">Всі статуси</option><option value="draft">Чернетка</option><option value="ready">До підпису</option><option value="signed">Підписаний</option><option value="terminated">Припинений</option></select>
    <input type="text" id="filter-contract-search" placeholder="Пошук: номер, ПІБ..." style="padding:8px 12px;border:1px solid var(--border);border-radius:8px;min-width:220px;font-size:13px">
    <span class="filter-count" id="contracts-filter-count">Показано: ${rows.length}</span>
  </div>
  <div class="table-card"><div class="table-header"><h3>Журнал трудових договорів</h3><button class="btn btn-secondary btn-sm" onclick="renderContractsJournal()">Оновити</button></div>
    <table class="data-table"><thead><tr><th>Номер</th><th>Дата</th><th>Співробітник</th><th>Посада</th><th>Тип</th><th>Статус</th><th>Файл</th><th></th></tr></thead><tbody id="contracts-tbody"></tbody></table>
  </div>`;
  container.innerHTML = html;
  const tbody = document.getElementById('contracts-tbody');
  const statusFilter = document.getElementById('filter-contract-status');
  const searchFilter = document.getElementById('filter-contract-search');
  const kindMap = { indefinite: 'Безстроковий', fixed_term: 'Строковий', contract: 'Контракт' };
  const statusMap = (typeof contractStatusLabels !== 'undefined') ? contractStatusLabels : { draft: 'Чернетка', ready: 'До підпису', signed: 'Підписаний', terminated: 'Припинений' };
  const statusClass = { draft: 'tag-gray', ready: 'tag-amber', signed: 'tag-green', terminated: 'tag-red' };
  function paint(list) {
    tbody.innerHTML = '';
    if (!list.length) { tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><h3>Договорів не знайдено</h3></div></td></tr>`; return; }
    list.forEach(({ emp, c }) => {
      const color = getAvatarColor(emp.id);
      const initials = getInitials(emp.lastName, emp.firstName);
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><strong>${c.number || '—'}</strong></td><td>${c.date ? formatDate(c.date) : '—'}</td>
        <td><div class="emp-cell"><div class="emp-avatar" style="background:${color}">${initials}</div><div><div class="emp-name">${emp.fullName}</div><div class="emp-meta">${emp.personnelNumber}</div></div></div></td>
        <td>${emp.position || '—'}</td><td>${kindMap[c.kind] || c.kind || '—'}</td>
        <td><span class="tag ${statusClass[c.status] || 'tag-gray'}">${statusMap[c.status] || c.status}</span></td>
        <td>${c.signedFileName ? `<span class="tag tag-blue">${c.signedFileName}</span>` : '<span class="tag tag-gray">немає</span>'}</td>
        <td><button class="btn-icon" onclick="openEmployeeModal(${emp.id})"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button></td>`;
      tbody.appendChild(tr);
    });
    const cnt = document.getElementById('contracts-filter-count'); if (cnt) cnt.textContent = `Показано: ${list.length} з ${rows.length}`;
  }
  function apply() {
    let list = [...rows];
    const st = statusFilter?.value; const q = (searchFilter?.value || '').toLowerCase().trim();
    if (st) list = list.filter(r => r.c.status === st);
    if (q) list = list.filter(r => String(r.c.number || '').toLowerCase().includes(q) || r.emp.fullName.toLowerCase().includes(q) || String(r.emp.personnelNumber).includes(q));
    paint(list);
  }
  statusFilter?.addEventListener('change', apply);
  searchFilter?.addEventListener('input', apply);
  paint(rows);
}

// -------------------- Applications --------------------
function initApplicationsUI() {
  const sel = document.getElementById('f-app-template');
  if (sel && typeof APPLICATION_TEMPLATES !== 'undefined') {
    sel.innerHTML = '<option value="">— оберіть шаблон —</option>';
    const groups = {};
    APPLICATION_TEMPLATES.forEach(t => { if (!groups[t.category]) groups[t.category] = []; groups[t.category].push(t); });
    Object.keys(groups).forEach(cat => {
      const og = document.createElement('optgroup'); og.label = cat;
      groups[cat].forEach(t => { const opt = document.createElement('option'); opt.value = t.id; opt.textContent = t.name; og.appendChild(opt); });
      sel.appendChild(og);
    });
  }

  // Слушатели для автоподсчета дней отпуска
  ['f-app-leave-start', 'f-app-leave-end'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => {
      const start = document.getElementById('f-app-leave-start')?.value;
      const end = document.getElementById('f-app-leave-end')?.value;
      const daysInput = document.getElementById('f-app-leave-days');
      if (daysInput) {
        daysInput.value = calculateLeaveDays(start, end);
      }
    });
  });

  document.getElementById('btn-create-application')?.addEventListener('click', () => {
    const emp = getCurrentModalEmployee(); if (!emp) { showToast('Спочатку збережіть', 'error'); return; }
    const tid = document.getElementById('f-app-template')?.value;
    if (!tid) { showToast('Оберіть тип заяви', 'error'); return; }
    const tpl = APPLICATION_TEMPLATES.find(t => t.id === tid);
    const today = new Date().toISOString().slice(0, 10);
    editingAppId = null;

    // Сброс полей отпуска
    const isLeave = tid.startsWith('leave_');
    const leaveBlock = document.getElementById('leave-details-block');
    if (leaveBlock) leaveBlock.style.display = isLeave ? 'block' : 'none';
    setVal('f-app-leave-start', '');
    setVal('f-app-leave-end', '');
    setVal('f-app-leave-days', '');

    document.getElementById('f-app-date').value = today;
    document.getElementById('f-app-status').value = 'draft';
    document.getElementById('f-app-text').value = getApplicationText(tid, emp, today);

    const editor = document.getElementById('app-editor');
    editor.style.display = 'block';
    editor.dataset.templateId = tid;
    editor.dataset.templateName = tpl?.name || tid;
    editor.dataset.signedFileName = '';
    editor.dataset.signedFilePath = '';
    editor.dataset.originalFilePath = '';
    showAppSignedUI(null);
    showToast('Заяву створено — перевірте текст');
  });
  document.getElementById('btn-cancel-app')?.addEventListener('click', async () => {
    const editor = document.getElementById('app-editor');
    // Если во время редактирования загрузили новый файл, а заяву не сохранили — убираем «осиротевший» файл
    const pending = editor?.dataset.signedFilePath;
    const original = editor?.dataset.originalFilePath;
    if (pending && pending !== original && typeof HRApi !== 'undefined') {
      await HRApi.deleteFile(pending);
    }
    if (editor) editor.style.display = 'none';
    editingAppId = null;
  });
  document.getElementById('btn-save-app')?.addEventListener('click', async () => {
    const emp = getCurrentModalEmployee(); if (!emp) return;
    if (!emp.applications) emp.applications = [];
    const editor = document.getElementById('app-editor');

    const isLeave = editor.dataset.templateId && editor.dataset.templateId.startsWith('leave_');
    const newStatus = document.getElementById('f-app-status')?.value || 'draft';

    // Собираем данные
    const payload = {
      templateId: editor.dataset.templateId,
      templateName: editor.dataset.templateName,
      date: document.getElementById('f-app-date')?.value,
      status: newStatus,
      text: document.getElementById('f-app-text')?.value || '',
      signedFileName: editor.dataset.signedFileName || null,
      signedFilePath: editor.dataset.signedFilePath || null,
      leaveStart: isLeave ? (document.getElementById('f-app-leave-start')?.value || null) : null,
      leaveEnd: isLeave ? (document.getElementById('f-app-leave-end')?.value || null) : null,
      leaveDays: isLeave ? (parseInt(document.getElementById('f-app-leave-days')?.value) || 0) : 0
    };

    // Находим старую заявку (если редактируем)
    let oldStatus = 'draft';
    let oldDays = 0;
    if (editingAppId) {
      const oldApp = emp.applications.find(a => a.id === editingAppId);
      if (oldApp) {
        oldStatus = oldApp.status;
        oldDays = oldApp.leaveDays || 0;
      }
    }

    // МАГИЯ БАЛАНСА: Считаем разницу
    let balanceDiff = 0;
    if (oldStatus === 'approved' && newStatus === 'approved') {
      balanceDiff = payload.leaveDays - oldDays; // изменили дни в уже одобренной
    } else if (oldStatus !== 'approved' && newStatus === 'approved') {
      balanceDiff = payload.leaveDays; // одобрили новую
    } else if (oldStatus === 'approved' && newStatus !== 'approved') {
      balanceDiff = -oldDays; // отменили одобренную
    }

    // Обновляем баланс сотрудника
    if (balanceDiff !== 0 && emp.leaveBalance) {
      emp.leaveBalance.used = Math.max(0, (emp.leaveBalance.used || 0) + balanceDiff);
    }

    // Обновляем массив заявок
    if (editingAppId) {
      const idx = emp.applications.findIndex(a => a.id === editingAppId);
      if (idx >= 0) emp.applications[idx] = { ...emp.applications[idx], ...payload };
    } else {
      payload.id = 'app-' + emp.id + '-' + Date.now();
      emp.applications.unshift(payload);
    }

    // Сохраняем в базу (и заявку, и обновленный баланс)
    if (USE_SUPABASE && typeof HRApi !== 'undefined') {
      try {
        await HRApi.saveEmployee(emp);
        const { employees: emps } = await HRApi.loadAll();
        const fresh = emps.find(e => e.id === emp.id);
        if (fresh) {
          emp.applications = fresh.applications;
          emp.leaveBalance = fresh.leaveBalance;
        }
        // Заменили файл заявы — старый больше не нужен
        const original = editor.dataset.originalFilePath;
        if (original && original !== payload.signedFilePath) {
          await HRApi.deleteFile(original);
        }
      } catch (err) {
        console.error(err); showToast('Помилка збереження заяви', 'error'); return;
      }
    }
    renderEmployeeApplications(emp);
    renderApplicationsJournal();
    initLeavesView(); // Обновляем вкладку с балансом

    const appEd = document.getElementById('app-editor'); if (appEd) appEd.style.display = 'none';
    editingAppId = null;
    saveToStorage();
    showToast(balanceDiff < 0 ? 'Заяву скасовано, дні повернено' : 'Заяву збережено');
  });

  document.getElementById('btn-print-app')?.addEventListener('click', () => {
    const text = document.getElementById('f-app-text')?.value || '';
    if (!text.trim()) { showToast('Немає тексту', 'error'); return; }
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Заява</title>
      <style>body{font-family:Times New Roman,serif;font-size:14px;line-height:1.5;max-width:650px;margin:40px auto;padding:0 24px;white-space:pre-wrap}@media print{body{margin:15mm}}</style></head>
      <body>${text.replace(/</g,'&lt;')}</body></html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
  });

  // Загрузка скана заявы -> Supabase Storage
  document.getElementById('f-app-file')?.addEventListener('change', async (e) => {
    const input = e.target;
    const file = input.files?.[0]; if (!file) return;
    const emp = getCurrentModalEmployee();
    if (!emp) { showToast('Спочатку збережіть співробітника', 'error'); input.value = ''; return; }
    if (!canUploadFiles()) { input.value = ''; return; }

    showToast('Завантаження файлу…');
    try {
      const editor = document.getElementById('app-editor');
      const newPath = await HRApi.uploadFile(file, emp.id, 'applications');
      // Если до этого в этой же сессии редактирования уже загружали новый файл (не сохранённый) — удаляем его
      const prevPending = editor.dataset.signedFilePath;
      if (prevPending && prevPending !== editor.dataset.originalFilePath) {
        await HRApi.deleteFile(prevPending);
      }
      editor.dataset.signedFileName = file.name;
      editor.dataset.signedFilePath = newPath;
      document.getElementById('f-app-status').value = 'signed';
      showAppSignedUI({ signedFileName: file.name });
      showToast('Файл додано — натисніть «Зберегти заяву»');
    } catch (err) {
      console.error(err);
      showToast('Помилка завантаження: ' + (err.message || err), 'error');
    } finally {
      input.value = '';
    }
  });
  document.getElementById('btn-open-app-file')?.addEventListener('click', () => {
    const editor = document.getElementById('app-editor');
    openStorageFile(editor?.dataset.signedFilePath);
  });
}

function showAppSignedUI(app) {
  const empty = document.getElementById('app-signed-empty');
  const block = document.getElementById('app-signed-file');
  if (!app?.signedFileName) {
    if (empty) empty.style.display = 'block'; if (block) block.style.display = 'none'; return;
  }
  if (empty) empty.style.display = 'none';
  if (block) { block.style.display = 'flex'; document.getElementById('app-file-name').textContent = app.signedFileName; }
}

function renderEmployeeApplications(emp) {
  const tbody = document.getElementById('apps-tbody'); if (!tbody) return;
  const list = emp.applications || [];
  tbody.innerHTML = '';
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state" style="padding:24px"><h3>Заяв ще немає</h3></div></td></tr>`;
    return;
  }
  const statusMap = { draft: 'Чернетка', ready: 'До підпису', signed: 'Підписана', approved: 'Задоволена', rejected: 'Відхилена' };
  const statusClass = { draft: 'tag-gray', ready: 'tag-amber', signed: 'tag-blue', approved: 'tag-green', rejected: 'tag-red' };
  list.forEach(app => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${app.date ? formatDate(app.date) : '—'}</td>
      <td>${app.templateName || app.templateId} ${app.leaveDays ? `<span class="tag tag-gray">${app.leaveDays} дн.</span>` : ''}</td>
      <td><span class="tag ${statusClass[app.status] || 'tag-gray'}">${statusMap[app.status] || app.status}</span></td>
      <td>${app.signedFileName ? `<span class="tag tag-blue">${app.signedFileName}</span>` : '—'}</td>
      <td><button class="btn-icon" data-app-id="${app.id}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button></td>`;
    tr.querySelector('button')?.addEventListener('click', (e) => { e.stopPropagation(); openApplicationForEdit(emp, app); });
    tbody.appendChild(tr);
  });
}

function openApplicationForEdit(emp, app) {
  editingAppId = app.id;
  const editor = document.getElementById('app-editor');
  editor.style.display = 'block';
  editor.dataset.templateId = app.templateId;
  editor.dataset.templateName = app.templateName;
  editor.dataset.signedFileName = app.signedFileName || '';
  editor.dataset.signedFilePath = app.signedFilePath || '';
  editor.dataset.originalFilePath = app.signedFilePath || '';

  const isLeave = app.templateId && app.templateId.startsWith('leave_');
  const leaveBlock = document.getElementById('leave-details-block');
  if (leaveBlock) leaveBlock.style.display = isLeave ? 'block' : 'none';

  if (isLeave) {
    setVal('f-app-leave-start', app.leaveStart || '');
    setVal('f-app-leave-end', app.leaveEnd || '');
    setVal('f-app-leave-days', app.leaveDays || (app.leaveStart && app.leaveEnd ? calculateLeaveDays(app.leaveStart, app.leaveEnd) : ''));
  } else {
    setVal('f-app-leave-start', '');
    setVal('f-app-leave-end', '');
    setVal('f-app-leave-days', '');
  }

  document.getElementById('f-app-date').value = app.date || '';
  document.getElementById('f-app-status').value = app.status || 'draft';
  document.getElementById('f-app-text').value = app.text || getApplicationText(app.templateId, emp, app.date);
  document.getElementById('f-app-template').value = app.templateId;
  showAppSignedUI(app);
}

// -------------------- Applications Journal --------------------
function initApplicationsJournal() {
  renderApplicationsJournal();
}

function renderApplicationsJournal() {
  const container = document.getElementById('applications-content');
  if (!container) return;

  let allApps = [];
  employees.forEach(emp => {
    (emp.applications || []).forEach(app => {
      allApps.push({
        ...app,
        empId: emp.id,
        empName: emp.fullName,
        personnelNumber: emp.personnelNumber
      });
    });
  });

  allApps.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  let html = `
    <div class="stats-grid" style="margin-bottom:18px">
      <div class="stat-card">
        <div class="stat-icon blue"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>
        <div><div class="stat-value">${allApps.length}</div><div class="stat-label">Усього заяв</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div>
        <div><div class="stat-value">${allApps.filter(a => a.status === 'signed' || a.status === 'approved').length}</div><div class="stat-label">Підписані / Задоволені</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon amber"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
        <div><div class="stat-value">${allApps.filter(a => a.status === 'draft' || a.status === 'ready').length}</div><div class="stat-label">Чернетки / До підпису</div></div>
      </div>
    </div>

    <div class="filters-bar">
      <select id="filter-app-status">
        <option value="">Всі статуси</option>
        <option value="draft">Чернетка</option>
        <option value="ready">Готова до підпису</option>
        <option value="signed">Підписана</option>
        <option value="approved">Задоволена</option>
        <option value="rejected">Відхилена</option>
      </select>
      <input type="text" id="filter-app-search" placeholder="Пошук: ПІБ, тип заяви..." style="padding:8px 12px;border:1px solid var(--border);border-radius:8px;min-width:220px;font-size:13px">
      <span class="filter-count" id="apps-filter-count">Показано: ${allApps.length}</span>
    </div>

    <div class="table-card">
      <div class="table-header">
        <h3>Журнал заяв</h3>
        <button class="btn btn-secondary btn-sm" onclick="renderApplicationsJournal()">Оновити</button>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Дата</th>
            <th>Співробітник</th>
            <th>Тип заяви</th>
            <th>Статус</th>
            <th>Файл</th>
            <th></th>
          </tr>
        </thead>
        <tbody id="apps-journal-tbody"></tbody>
      </table>
    </div>
  `;

  container.innerHTML = html;

  const tbody = document.getElementById('apps-journal-tbody');
  const statusFilter = document.getElementById('filter-app-status');
  const searchFilter = document.getElementById('filter-app-search');

  const statusMap = { draft: 'Чернетка', ready: 'До підпису', signed: 'Підписана', approved: 'Задоволена', rejected: 'Відхилена' };
  const statusClass = { draft: 'tag-gray', ready: 'tag-amber', signed: 'tag-blue', approved: 'tag-green', rejected: 'tag-red' };

  function paint(list) {
    tbody.innerHTML = '';
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><h3>Заяв не знайдено</h3><p>Спробуйте змінити фільтри</p></div></td></tr>`;
      return;
    }

    list.forEach(app => {
      const tr = document.createElement('tr');
      tr.onclick = () => {
        openEmployeeModal(app.empId);
        const tab = document.querySelector('.tab[data-tab="applications"]');
        if (tab) tab.click();
      };
      tr.style.cursor = 'pointer';

      tr.innerHTML = `
        <td>${app.date ? formatDate(app.date) : '—'}</td>
        <td>
          <div class="emp-name">${app.empName}</div>
          <div class="emp-meta">Таб. № ${app.personnelNumber}</div>
        </td>
        <td>${app.templateName || app.templateId} ${app.leaveDays ? `<span class="tag tag-gray">${app.leaveDays} дн.</span>` : ''}</td>
        <td><span class="tag ${statusClass[app.status] || 'tag-gray'}">${statusMap[app.status] || app.status}</span></td>
        <td>${app.signedFileName ? `<span class="tag tag-blue">${app.signedFileName}</span>` : '—'}</td>
        <td>
          <button class="btn-icon" title="Відкрити картку">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });
    const cnt = document.getElementById('apps-filter-count');
    if (cnt) cnt.textContent = `Показано: ${list.length} з ${allApps.length}`;
  }

  function apply() {
    let list = [...allApps];
    const st = statusFilter?.value;
    const q = (searchFilter?.value || '').toLowerCase().trim();

    if (st) list = list.filter(a => a.status === st);
    if (q) {
      list = list.filter(a =>
        a.empName.toLowerCase().includes(q) ||
        String(a.personnelNumber).includes(q) ||
        (a.templateName || '').toLowerCase().includes(q)
      );
    }
    paint(list);
  }

  statusFilter?.addEventListener('change', apply);
  searchFilter?.addEventListener('input', apply);
  paint(allApps);
}

// -------------------- Validation --------------------
function validateEmployeeForm() {
  const errors = [];
  const lastName = (document.getElementById('f-last-name')?.value || '').trim();
  const firstName = (document.getElementById('f-first-name')?.value || '').trim();
  const personnelNumber = (document.getElementById('f-personnel-number')?.value || '').trim();
  if (!lastName) errors.push('Вкажіть прізвище');
  if (!firstName) errors.push('Вкажіть ім\'я');
  const isNew = employeeModalMode === 'new' || !getCurrentModalEmployee();
  // Для нового сотрудника номер присваивает система, для существующего он уже есть
  if (!isNew && !personnelNumber) errors.push('Відсутній табельний номер');
  const excludeId = isNew ? null : currentModalEmployeeId;
  if (personnelNumber && employees.some(e => e.id !== excludeId && String(e.personnelNumber) === personnelNumber)) {
    errors.push('Табельний номер уже зайнятий');
  }
  const orderNumber = (document.getElementById('f-order-number')?.value || '').trim();
  if (orderNumber && typeof isOrderNumberUnique === 'function' && !isOrderNumberUnique(orderNumber, excludeId)) {
    errors.push('Номер наказу вже використовується');
  }
  const contractNumber = (document.getElementById('f-contract-number')?.value || '').trim().toLowerCase();
  if (contractNumber && employees.some(e => e.id !== excludeId && String(e.contract?.number || '').trim().toLowerCase() === contractNumber)) {
    errors.push('Номер договору вже використовується');
  }
  const phone = (document.getElementById('f-phone')?.value || '').trim();
  if (phone && !/^\+?[\d\s\-\(\)]{10,18}$/.test(phone)) errors.push('Невірний формат телефону');
  const email = (document.getElementById('f-email')?.value || '').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Невірний формат email');
  const taxId = (document.getElementById('f-tax-id')?.value || '').trim();
  if (taxId && !/^\d{10}$|^\d{12}$/.test(taxId)) errors.push('ІПН має містити 10 або 12 цифр');
  const birthDate = document.getElementById('f-birth-date')?.value;
  if (birthDate) {
    const bd = new Date(birthDate); const today = new Date();
    if (bd > today) errors.push('Дата народження не може бути в майбутньому');
    const minDate = new Date(); minDate.setFullYear(today.getFullYear() - 100);
    if (bd < minDate) errors.push('Дата народження занадто давня');
  }
  const salary = parseFloat(document.getElementById('f-salary')?.value) || 0;
  if (salary < 0) errors.push('Оклад не може бути від\'ємним');
  return errors;
}

// -------------------- Delete --------------------
function initEmployeeActions() {
  const btnImport = document.getElementById('btn-import');
  if (btnImport && !isHrAdmin()) btnImport.style.display = 'none';
  document.getElementById('btn-delete-employee')?.addEventListener('click', async () => {
    if (!isHrAdmin()) { showToast('Видалення лише для адміна HR', 'error'); return; }
    const emp = getCurrentModalEmployee(); if (!emp) return;
    const confirmed = confirm(
      `⚠️ НЕОБОРОТНА ДІЯ.\n\n` +
      `Співробітник: ${emp.fullName}\n` +
      `Табельний №: ${emp.personnelNumber}\n` +
      `Посада: ${emp.position || '—'}\n\n` +
      `Разом із карткою буде видалено:\n` +
      `  • договір (${emp.contract?.number || '—'})\n` +
      `  • заяви (${(emp.applications || []).length} шт.)\n` +
      `  • завантажені файли\n` +
      `  • пов'язані накази\n\n` +
      `Продовжити?`);
    if (!confirmed) return;
    const btn = document.getElementById('btn-delete-employee');
    if (btn) { btn.disabled = true; btn.textContent = 'Видалення…'; }
    try {
      if (USE_SUPABASE && typeof HRApi !== 'undefined') {
        await HRApi.deleteEmployee(emp.id);
        const { employees: emps, orders: ords } = await HRApi.loadAll();
        employees.length = 0; employees.push(...emps);
        orders.length = 0; orders.push(...ords);
      } else {
        const idx = employees.findIndex(e => e.id === emp.id);
        if (idx >= 0) employees.splice(idx, 1);
      }
      document.getElementById('employee-modal')?.classList.remove('open');
      renderEmployeesTable(employees);
      initMilitaryTable(); initLeavesView(); initPayrollView(); initReportsView();
      renderContractsJournal(); renderOrdersJournal(); renderApplicationsJournal(); updateStats();
      saveToStorage();
      showToast(`Видалено: ${emp.fullName}`);
    } catch (err) {
      console.error(err); showToast('Помилка видалення: ' + (err.message || err), 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Видалити'; }
    }
  });
}

// -------------------- Save --------------------
function initSaveHandlers() {
  document.getElementById('modal-save')?.addEventListener('click', async () => {
    const errors = validateEmployeeForm();
    if (errors.length) { showToast(errors[0], 'error'); return; }
    const lastName = (document.getElementById('f-last-name')?.value || '').trim();
    const firstName = (document.getElementById('f-first-name')?.value || '').trim();
    const personnelNumber = (document.getElementById('f-personnel-number')?.value || '').trim();
    const orderNumber = (document.getElementById('f-order-number')?.value || '').trim();
    const isNew = employeeModalMode === 'new' || !getCurrentModalEmployee();
    const readForm = (emp) => {
      emp.lastName = lastName;
      emp.firstName = firstName;
      emp.middleName = (document.getElementById('f-middle-name')?.value || '').trim();
      emp.fullName = [emp.lastName, emp.firstName, emp.middleName].filter(Boolean).join(' ');
      emp.birthDate = document.getElementById('f-birth-date')?.value || '';
      emp.taxId = document.getElementById('f-tax-id')?.value || '';
      emp.personnelNumber = personnelNumber;
      emp.status = document.getElementById('f-status')?.value || 'active';
      emp.isVpl = !!document.getElementById('f-is-vpl')?.checked;
      emp.gender = document.getElementById('f-gender')?.value || 'male';
      emp.disability = document.getElementById('f-disability')?.value || '';
      emp.passportSeries = document.getElementById('f-passport-series')?.value || '';
      emp.passportNumber = document.getElementById('f-passport-number')?.value || '';
      emp.passportDate = document.getElementById('f-passport-date')?.value || '';
      emp.passportIssuedBy = document.getElementById('f-passport-issued-by')?.value || '';
      emp.position = document.getElementById('f-position')?.value || '';
      emp.department = document.getElementById('f-department')?.value || '';
      emp.departmentCode = document.getElementById('f-department-code')?.value || '';
      emp.project = document.getElementById('f-project')?.value || '';
      emp.region = document.getElementById('f-region')?.value || '';
      emp.city = document.getElementById('f-city')?.value || '';
      emp.orderNumber = orderNumber;
      emp.orderDate = document.getElementById('f-order-date')?.value || '';
      emp.hireDate = document.getElementById('f-hire-date')?.value || '';
      emp.contractType = document.getElementById('f-contract-type')?.value || '';
      emp.salary = parseFloat(document.getElementById('f-salary')?.value) || 0;
      emp.phone = document.getElementById('f-phone')?.value || '';
      emp.email = document.getElementById('f-email')?.value || '';
      emp.addressReg = document.getElementById('f-address-reg')?.value || '';
      emp.addressActual = document.getElementById('f-address-actual')?.value || '';
      if (!emp.military) emp.military = {};
      emp.military.isRegistered = document.getElementById('f-is-registered')?.value === 'true';
      emp.military.tcc = document.getElementById('f-tcc')?.value || '';
      emp.military.vusCode = document.getElementById('f-vus-code')?.value || '';
      emp.military.vusName = document.getElementById('f-vus-name')?.value || '';
      emp.military.fitness = document.getElementById('f-fitness')?.value || '';
      emp.military.rank = document.getElementById('f-rank')?.value || '';
      emp.military.isReserved = document.getElementById('f-is-reserved')?.value === 'true';
      emp.military.reservationDoc = document.getElementById('f-reservation-doc')?.value || '';
      emp.military.isMobilized = document.getElementById('f-is-mobilized')?.value === 'true';
      emp.military.mobilizationDate = document.getElementById('f-mobilization-date')?.value || null;
      if (!emp.contract) emp.contract = {};
      emp.contract.number = document.getElementById('f-contract-number')?.value || emp.contract.number;
      emp.contract.date = document.getElementById('f-contract-date')?.value || emp.contract.date;
      emp.contract.status = document.getElementById('f-contract-status')?.value || emp.contract.status || 'draft';
      emp.contract.kind = document.getElementById('f-contract-kind')?.value || emp.contract.kind;
      emp.contract.text = document.getElementById('f-contract-text')?.value || emp.contract.text;
    };
    const syncHireOrder = (emp) => {
      if (!emp.orderNumber) return;
      let ord = orders.find(o => o.employeeId === emp.id && o.type === 'hire');
      if (!ord) {
        ord = { id: 'ord-' + emp.id + '-' + Date.now(), type: 'hire', typeLabel: 'Про прийняття на роботу', employeeId: emp.id, status: 'active' };
        orders.unshift(ord);
      }
      ord.number = emp.orderNumber;
      ord.date = emp.orderDate || emp.hireDate || '';
      ord.employeeName = emp.fullName;
      ord.position = emp.position || '';
      ord.department = emp.department || '';
    };

    setSavingState(true);
    try {
      if (isNew) {
        const maxId = employees.reduce((m, e) => Math.max(m, Number(e.id) || 0), 0);
        let assignedNumber = '';
        const emp = {
          id: null, // assigned by DB
          leaveBalance: { annual: 24, additional: 0, used: 0 },
          applications: [],
          contract: { number: '', date: '', status: 'draft', kind: 'indefinite', text: null, signedFileName: null, signedFilePath: null },
          military: {}
        };
        readForm(emp);
        emp.applications.push({
          templateId: 'hire', templateName: 'Заява про прийняття на роботу',
          date: emp.hireDate || new Date().toISOString().slice(0, 10),
          status: 'draft', text: null, signedFileName: null, signedFilePath: null
        });
        if (USE_SUPABASE && typeof HRApi !== 'undefined') {
          await HRApi.saveEmployee(emp);
          const { employees: emps, orders: ords } = await HRApi.loadAll();
          employees.length = 0; employees.push(...emps);
          orders.length = 0; orders.push(...ords);
          const inserted = employees.find(e => e.id === emp.id);
          if (inserted) { assignedNumber = inserted.personnelNumber; currentModalEmployeeId = inserted.id; syncHireOrder(inserted); await HRApi.saveOrder(orders.find(o => o.employeeId === inserted.id) || {}); }
        } else {
          emp.id = maxId + 1;
          emp.personnelNumber = nextPersonnelNumberLocal();
          assignedNumber = emp.personnelNumber;
          employees.push(emp);
          currentModalEmployeeId = emp.id;
          syncHireOrder(emp);
        }
        employeeModalMode = 'edit';
        showToast(assignedNumber ? `Співробітника додано. Табельний № ${assignedNumber}` : 'Співробітника додано');
      } else {
        const emp = getCurrentModalEmployee();
        if (!emp) return;
        readForm(emp);
        if (USE_SUPABASE && typeof HRApi !== 'undefined') {
          await HRApi.saveEmployee(emp);
          // Заменили скан договора — старый файл теперь можно удалить из Storage
          if (emp.contract && emp.contract._replacedPath) {
            if (emp.contract._replacedPath !== emp.contract.signedFilePath) {
              await HRApi.deleteFile(emp.contract._replacedPath);
            }
            delete emp.contract._replacedPath;
          }
        }
        syncHireOrder(emp);
        if (USE_SUPABASE && typeof HRApi !== 'undefined') {
          const ord = orders.find(o => o.employeeId === emp.id && o.type === 'hire');
          if (ord) await HRApi.saveOrder(ord);
        }
        showToast('Зміни збережено');
      }
      renderEmployeesTable(employees);
      initMilitaryTable(); initLeavesView(); initPayrollView(); initReportsView();
      renderContractsJournal(); renderOrdersJournal(); renderApplicationsJournal(); updateStats();
      saveToStorage();
      document.getElementById('employee-modal')?.classList.remove('open');
    } catch (err) {
      console.error(err);
      const raw = String(err && (err.message || err.details) || err);
      let msg = 'Помилка збереження: ' + raw;
      if (raw.includes('hr_contracts_number_key')) msg = 'Номер договору вже використовується — вкажіть інший або залиште поле порожнім';
      else if (raw.includes('hr_employees_personnel_number_key')) msg = 'Такий табельний номер уже існує';
      showToast(msg, 'error');
    } finally {
      setSavingState(false);
    }
  });
}

// -------------------- Orders --------------------
function initOrdersJournal() { renderOrdersJournal(); }
function renderOrdersJournal() {
  const container = document.getElementById('orders-content'); if (!container) return;
  const list = (typeof orders !== 'undefined' ? orders : []).slice().sort((a, b) => String(b.number || '').localeCompare(String(a.number || ''), 'uk', { numeric: true }));
  const hireCount = list.filter(o => o.type === 'hire').length;
  let html = `<div class="alert alert-info"><span>📋</span><div><strong>Накази.</strong> Номер присвоюється автоматично.</div></div>
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="stat-card"><div class="stat-icon blue"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg></div><div><div class="stat-value">${list.length}</div><div class="stat-label">Усього</div></div></div>
      <div class="stat-card"><div class="stat-icon green"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/></svg></div><div><div class="stat-value">${hireCount}</div><div class="stat-label">Про прийняття</div></div></div>
      <div class="stat-card"><div class="stat-icon indigo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/></svg></div><div><div class="stat-value" style="font-size:20px">${suggestNextOrderNumber()}</div><div class="stat-label">Наступний номер</div></div></div>
    </div>
    <div class="table-card"><div class="table-header"><h3>Журнал наказів</h3><button class="btn btn-primary btn-sm" onclick="openNewEmployeeModal()">+ Новий / наказ</button></div>
      <table class="data-table"><thead><tr><th>№</th><th>Дата</th><th>Тип</th><th>Співробітник</th><th>Посада</th><th>Відділ</th><th>Статус</th><th></th></tr></thead><tbody id="orders-tbody"></tbody></table>
    </div>`;
  container.innerHTML = html;
  const tbody = document.getElementById('orders-tbody');
  if (!list.length) { tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><h3>Наказів немає</h3></div></td></tr>`; return; }
  list.forEach(o => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><strong>${o.number || '—'}</strong></td><td>${o.date ? formatDate(o.date) : '—'}</td>
      <td>${o.typeLabel || o.type || '—'}</td><td>${o.employeeName || '—'}</td><td>${o.position || '—'}</td><td>${o.department || '—'}</td>
      <td><span class="tag ${o.status === 'active' ? 'tag-green' : 'tag-gray'}">${o.status === 'active' ? 'Діючий' : o.status}</span></td>
      <td><button class="btn-icon" onclick="event.stopPropagation();openEmployeeModal(${o.employeeId})"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button></td>`;
    tbody.appendChild(tr);
  });
}

// -------------------- Global --------------------
window.openEmployeeModal = openEmployeeModal;
window.openNewEmployeeModal = openNewEmployeeModal;
window.showToast = showToast;
window.renderContractsJournal = renderContractsJournal;
window.renderOrdersJournal = renderOrdersJournal;
window.renderApplicationsJournal = renderApplicationsJournal;
