// =====================================================
// NEXUS HR — Supabase client + API layer
// =====================================================

const SUPABASE_URL = 'https://aqifyvuqjaqhnptzjzmx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_TOAr6JsoH5gz7XLsKNGL-Q_PTp657Su';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Storage
const FILES_BUCKET = 'hr-files';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

// =====================================================
// Мапперы: DB row ↔ JS object
// =====================================================
function dbToEmployee(r) {
  return {
    id: r.id,
    personnelNumber: r.personnel_number,
    lastName: r.last_name,
    firstName: r.first_name,
    middleName: r.middle_name || '',
    fullName: r.full_name || [r.last_name, r.first_name, r.middle_name].filter(Boolean).join(' '),
    birthDate: r.birth_date || '',
    gender: r.gender || 'male',
    taxId: r.tax_id || '',
    disability: r.disability || '',
    isVpl: !!r.is_vpl,
    passportSeries: r.passport_series || '',
    passportNumber: r.passport_number || '',
    passportDate: r.passport_date || '',
    passportIssuedBy: r.passport_issued_by || '',
    addressReg: r.address_reg || '',
    addressActual: r.address_actual || '',
    phone: r.phone || '',
    email: r.email || '',
    status: r.status || 'active',
    position: r.position_title || '',
    department: r.department_name || '',
    departmentCode: r.department_code || '',
    project: r.project || '',
    region: r.region || '',
    city: r.city || '',
    salary: Number(r.salary) || 0,
    hireDate: r.hire_date || '',
    orderNumber: r.order_number || '',
    orderDate: r.order_date || '',
    contractType: r.contract_type || '',
    military: r.military_data || { isRegistered: false },
    leaveBalance: r.leave_balance || { annual: 24, additional: 0, used: 0 },
    contract: null,
    applications: []
  };
}

function employeeToDb(emp) {
  return {
    personnel_number: String(emp.personnelNumber || '').trim(),
    last_name: emp.lastName || '',
    first_name: emp.firstName || '',
    middle_name: emp.middleName || null,
    birth_date: emp.birthDate || null,
    gender: emp.gender || 'male',
    tax_id: emp.taxId || null,
    disability: emp.disability || null,
    is_vpl: !!emp.isVpl,
    passport_series: emp.passportSeries || null,
    passport_number: emp.passportNumber || null,
    passport_date: emp.passportDate || null,
    passport_issued_by: emp.passportIssuedBy || null,
    address_reg: emp.addressReg || null,
    address_actual: emp.addressActual || null,
    phone: emp.phone || null,
    email: emp.email || null,
    status: emp.status || 'active',
    position_title: emp.position || null,
    department_name: emp.department || null,
    department_code: emp.departmentCode || null,
    project: emp.project || null,
    region: emp.region || null,
    city: emp.city || null,
    salary: Number(emp.salary) || 0,
    hire_date: emp.hireDate || null,
    order_number: emp.orderNumber || null,
    order_date: emp.orderDate || null,
    contract_type: emp.contractType || null,
    military_data: emp.military || {},
    leave_balance: emp.leaveBalance || { annual: 24, additional: 0, used: 0 }
  };
}

// В колонке signed_file_url хранится ПУТЬ к файлу в бакете hr-files
// (не публичная ссылка). Временная ссылка выдаётся через HRApi.getFileUrl().
function dbToContract(r) {
  return {
    number: r.number || '',
    date: r.date || '',
    status: r.status || 'draft',
    kind: r.kind || 'indefinite',
    text: r.body || '',
    signedFileName: r.signed_file_name || null,
    signedFilePath: r.signed_file_url || null
  };
}

function contractToDb(c) {
  return {
    number: c.number || '',
    date: c.date || null,
    status: c.status || 'draft',
    kind: c.kind || 'indefinite',
    body: c.text || null,
    signed_file_name: c.signedFileName || null,
    signed_file_url: c.signedFilePath || null
  };
}

function dbToApplication(r) {
  return {
    id: 'app-' + r.id,
    dbId: r.id,
    templateId: r.template_id,
    templateName: r.template_name,
    date: r.date || '',
    status: r.status || 'draft',
    text: r.body || '',
    signedFileName: r.signed_file_name || null,
    signedFilePath: r.signed_file_url || null,
    leaveStart: r.leave_start || '',
    leaveEnd: r.leave_end || '',
    leaveDays: r.leave_days || 0
  };
}

function applicationToDb(a) {
  return {
    template_id: a.templateId || null,
    template_name: a.templateName || null,
    date: a.date || null,
    status: a.status || 'draft',
    body: a.text || null,
    signed_file_name: a.signedFileName || null,
    signed_file_url: a.signedFilePath || null,
    leave_start: a.leaveStart || null,
    leave_end: a.leaveEnd || null,
    leave_days: a.leaveDays || 0
  };
}

function dbToOrder(r) {
  return {
    id: 'ord-' + r.id,
    dbId: r.id,
    number: r.number,
    date: r.date || '',
    type: r.type,
    typeLabel: r.type_label || '',
    employeeId: r.employee_id,
    employeeName: r.employee_name || '',
    position: r.position || '',
    department: r.department || '',
    status: r.status || 'active'
  };
}

function orderToDb(o) {
  return {
    number: o.number,
    date: o.date || null,
    type: o.type,
    type_label: o.typeLabel || null,
    employee_id: o.employeeId || null,
    employee_name: o.employeeName || null,
    position: o.position || null,
    department: o.department || null,
    status: o.status || 'active'
  };
}

// =====================================================
// API
// =====================================================
const HRApi = {
  /** Загрузить всё из БД */
  async loadAll() {
    const [empsRes, contractsRes, appsRes, ordersRes] = await Promise.all([
      supabaseClient.from('hr_employees').select('*').order('id'),
      supabaseClient.from('hr_contracts').select('*'),
      supabaseClient.from('hr_applications').select('*'),
      supabaseClient.from('hr_orders').select('*').order('id')
    ]);
    if (empsRes.error) throw empsRes.error;
    if (contractsRes.error) throw contractsRes.error;
    if (appsRes.error) throw appsRes.error;
    if (ordersRes.error) throw ordersRes.error;

    const empMap = {};
    empsRes.data.forEach(row => {
      empMap[row.id] = dbToEmployee(row);
    });
    contractsRes.data.forEach(row => {
      if (empMap[row.employee_id]) empMap[row.employee_id].contract = dbToContract(row);
    });
    appsRes.data.forEach(row => {
      if (empMap[row.employee_id]) empMap[row.employee_id].applications.push(dbToApplication(row));
    });

    return {
      employees: Object.values(empMap),
      orders: ordersRes.data.map(dbToOrder)
    };
  },

  /** Первый запуск: залить data.js в БД */
  async seedFromData(employeesData, ordersData) {
    const mapJsToDb = {};

    for (const emp of employeesData) {
      const { data, error } = await supabaseClient
        .from('hr_employees')
        .insert(employeeToDb(emp))
        .select('id')
        .single();
      if (error) throw error;
      mapJsToDb[emp.id] = data.id;

      if (emp.contract && emp.contract.number) {
        await supabaseClient.from('hr_contracts').insert({
          employee_id: data.id,
          ...contractToDb(emp.contract)
        });
      }
      for (const app of (emp.applications || [])) {
        await supabaseClient.from('hr_applications').insert({
          employee_id: data.id,
          ...applicationToDb(app)
        });
      }
    }

    for (const ord of ordersData) {
      const dbEmpId = mapJsToDb[ord.employeeId];
      if (!dbEmpId) continue;
      await supabaseClient.from('hr_orders').insert({
        ...orderToDb(ord),
        employee_id: dbEmpId
      });
    }
  },

  /** Сохранить сотрудника + его договор + заявки (upsert) */
  async saveEmployee(emp) {
    const isNew = !emp.id || emp.id < 0;
    const payload = employeeToDb(emp);

    let dbId = emp.id;
    if (isNew) {
      const { data, error } = await supabaseClient
        .from('hr_employees')
        .insert(payload)
        .select('id')
        .single();
      if (error) throw error;
      dbId = data.id;
      emp.id = dbId;
    } else {
      const { error } = await supabaseClient
        .from('hr_employees')
        .update(payload)
        .eq('id', dbId);
      if (error) throw error;
    }

    // Контракт — 1 на сотрудника. Обновляем на месте (delete+insert терял бы договор,
    // если вставка не пройдёт, например при дубле номера). Пустой номер присваивает триггер БД.
    if (emp.contract) {
      const { data: existing, error: exErr } = await supabaseClient
        .from('hr_contracts')
        .select('id')
        .eq('employee_id', dbId)
        .limit(1);
      if (exErr) throw exErr;
      const cPayload = contractToDb(emp.contract);
      if (existing && existing.length) {
        const { error: cErr } = await supabaseClient
          .from('hr_contracts')
          .update(cPayload)
          .eq('id', existing[0].id);
        if (cErr) throw cErr;
      } else {
        const { error: cErr } = await supabaseClient
          .from('hr_contracts')
          .insert({ employee_id: dbId, ...cPayload });
        if (cErr) throw cErr;
      }
    }

    // Заявки — delete + insert (просто и надёжно)
    await supabaseClient.from('hr_applications').delete().eq('employee_id', dbId);
    if ((emp.applications || []).length) {
      const rows = emp.applications.map(a => ({
        employee_id: dbId,
        ...applicationToDb(a)
      }));
      const { error: appErr } = await supabaseClient.from('hr_applications').insert(rows);
      if (appErr) throw appErr;
    }

    return emp;
  },

  /** Удалить сотрудника — каскадно удалит contract/applications/orders, а также его файлы из Storage */
  async deleteEmployee(id) {
    // Сначала собираем пути файлов, пока записи ещё есть в БД
    const paths = [];
    try {
      const [c, a] = await Promise.all([
        supabaseClient.from('hr_contracts').select('signed_file_url').eq('employee_id', id),
        supabaseClient.from('hr_applications').select('signed_file_url').eq('employee_id', id)
      ]);
      (c.data || []).forEach(r => { if (r.signed_file_url) paths.push(r.signed_file_url); });
      (a.data || []).forEach(r => { if (r.signed_file_url) paths.push(r.signed_file_url); });
    } catch (e) {
      console.warn('[NEXUS HR] could not collect file paths before delete:', e);
    }

    const { error } = await supabaseClient.from('hr_employees').delete().eq('id', id);
    if (error) throw error;

    if (paths.length) {
      const { error: rmErr } = await supabaseClient.storage.from(FILES_BUCKET).remove(paths);
      if (rmErr) console.warn('[NEXUS HR] storage cleanup failed:', rmErr);
    }
  },

  /** Сохранить наказ */
  async saveOrder(order) {
    const payload = orderToDb(order);
    if (order.dbId) {
      const { error } = await supabaseClient.from('hr_orders').update(payload).eq('id', order.dbId);
      if (error) throw error;
    } else {
      const { data, error } = await supabaseClient.from('hr_orders').insert(payload).select('id').single();
      if (error) throw error;
      order.dbId = data.id;
    }
    return order;
  },

  // ===================================================
  // Storage (бакет hr-files, приватный)
  // ===================================================

  /**
   * Загрузить файл в Storage.
   * folder: 'contract' | 'applications'
   * Возвращает путь внутри бакета (его и храним в БД).
   * Имя файла в Storage — технический (timestamp), оригинальное имя хранится в signed_file_name.
   */
  async uploadFile(file, employeeId, folder) {
    if (!file) throw new Error('Файл не вибрано');
    if (file.size > MAX_FILE_SIZE) throw new Error('Файл більший за 10 МБ');
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      throw new Error('Дозволені лише PDF, JPG, PNG, WEBP');
    }
    const extFromName = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const extFromMime = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
    const ext = extFromName || extFromMime || 'bin';
    const path = `employees/${employeeId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabaseClient.storage
      .from(FILES_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    return path;
  },

  /** Временная ссылка на файл (по умолчанию 10 минут) */
  async getFileUrl(path, expiresInSec = 600) {
    if (!path) throw new Error('Немає шляху до файлу');
    const { data, error } = await supabaseClient.storage
      .from(FILES_BUCKET)
      .createSignedUrl(path, expiresInSec);
    if (error) throw error;
    return data.signedUrl;
  },

  /** Удалить файл из Storage (ошибки не фатальны) */
  async deleteFile(path) {
    if (!path) return;
    const { error } = await supabaseClient.storage.from(FILES_BUCKET).remove([path]);
    if (error) console.warn('[NEXUS HR] deleteFile failed:', path, error);
  },

  /** Массовый импорт из Excel (для пачки сотрудников) */
  async bulkImport(rows) {
    const result = { added: 0, skipped: 0, failed: 0, ordersAdded: 0, errors: [] };

    // Read current keys once. Existing rows are never overwritten by an import.
    const { data: existingEmployees, error: employeesError } = await supabaseClient
      .from('hr_employees')
      .select('id, personnel_number, tax_id, order_number, order_date, last_name, first_name, middle_name, position_title, department_name');
    if (employeesError) throw employeesError;
    const existingPersonnel = new Set((existingEmployees || []).map(r => String(r.personnel_number || '').trim()).filter(Boolean));
    const existingTaxIds = new Set((existingEmployees || []).map(r => String(r.tax_id || '').trim()).filter(Boolean));

    const { data: existingOrders, error: ordersError } = await supabaseClient
      .from('hr_orders')
      .select('number, employee_id');
    if (ordersError) throw ordersError;
    const orderKeys = new Set((existingOrders || []).map(r => String(r.number || '').trim().toLowerCase() + '#' + String(r.employee_id || '')).filter(Boolean));

    for (const row of rows) {
      const personnelNumber = String(row.personnelNumber || '').trim();
      const taxId = String(row.taxId || '').trim();
      const personnelMatch = personnelNumber
        ? (existingEmployees || []).find(r => String(r.personnel_number || '').trim() === personnelNumber)
        : null;
      const taxMatch = taxId
        ? (existingEmployees || []).find(r => String(r.tax_id || '').trim() === taxId)
        : null;

      // If the two identifiers point to different people, stop this row for manual review.
      if (personnelMatch && taxMatch && String(personnelMatch.id) !== String(taxMatch.id)) {
        result.failed++;
        result.errors.push('Конфлікт ідентифікаторів для табельного номера ' + personnelNumber + ' та ІПН ' + taxId);
        continue;
      }
      const existingEmployee = personnelMatch || taxMatch;
      if (existingEmployee) {
        result.skipped++;
        // Backfill a missing order date from the source workbook without overwriting existing dates.
        if (!existingEmployee.order_date && row.orderDate) {
          const { error: dateUpdateError } = await supabaseClient
            .from('hr_employees')
            .update({ order_date: row.orderDate })
            .eq('id', existingEmployee.id);
          if (dateUpdateError) {
            result.failed++;
            result.errors.push('Дата наказу для ' + (personnelNumber || taxId) + ': ' + dateUpdateError.message);
            continue;
          }
          existingEmployee.order_date = row.orderDate;
        }
        // A previous partial import may have saved the employee but not its order.
        const existingOrderNumber = String(row.orderNumber || existingEmployee.order_number || '').trim();
        const existingOrderDate = row.orderDate || existingEmployee.order_date || '';
        const orderKey = existingOrderNumber.toLowerCase() + '#' + String(existingEmployee.id);
        if ((existingOrderNumber || existingOrderDate) && !orderKeys.has(orderKey)) {
          try {
            const generatedNumber = existingOrderNumber || nextOrderNumber();
            await this.saveOrder({
              number: generatedNumber,
              date: existingOrderDate || row.hireDate || '',
              type: 'hire',
              typeLabel: 'Про прийняття на роботу',
              employeeId: existingEmployee.id,
              employeeName: [existingEmployee.last_name, existingEmployee.first_name, existingEmployee.middle_name].filter(Boolean).join(' '),
              position: existingEmployee.position_title || row.position || '',
              department: existingEmployee.department_name || row.department || '',
              status: 'active'
            });
            result.ordersAdded++;
            orderKeys.add(generatedNumber.toLowerCase() + '#' + String(existingEmployee.id));
          } catch (orderError) {
            result.failed++;
            result.errors.push('Наказ для ' + (personnelNumber || taxId) + ': ' + (orderError.message || orderError));
          }
        }
        continue;
      }
      if (!row.lastName || !row.firstName) {
        result.failed++;
        result.errors.push('Пропущено запис без прізвища або імені');
        continue;
      }

      const importedOrderNumber = String(row.orderNumber || (row.orderDate ? nextOrderNumber() : '')).trim();
      const emp = {
        id: null,
        personnelNumber,
        lastName: row.lastName,
        firstName: row.firstName,
        middleName: row.middleName || '',
        fullName: [row.lastName, row.firstName, row.middleName].filter(Boolean).join(' '),
        birthDate: row.birthDate || '',
        gender: row.gender || 'male',
        disability: row.disability || '',
        passportSeries: row.passportSeries || '',
        passportNumber: row.passportNumber || '',
        passportDate: row.passportDate || '',
        passportIssuedBy: row.passportIssuedBy || '',
        taxId: taxId,
        status: row.status || 'active',
        isVpl: !!row.isVpl,
        position: row.position || '',
        department: row.department || '',
        departmentCode: row.departmentCode || '',
        project: row.project || '',
        region: row.region || '',
        city: row.city || '',
        contractType: row.contractType || '',
        salary: row.salary || 0,
        hireDate: row.hireDate || '',
        orderNumber: importedOrderNumber,
        orderDate: row.orderDate || '',
        phone: row.phone || '',
        email: row.email || '',
        addressReg: row.addressReg || '',
        addressActual: row.addressActual || '',
        military: row.military || { isRegistered: false },
        leaveBalance: { annual: 24, additional: 0, used: 0 },
        applications: [{
          templateId: 'hire',
          templateName: 'Заява про прийняття на роботу',
          date: row.hireDate || new Date().toISOString().slice(0, 10),
          status: 'draft',
          text: null,
          signedFileName: null,
          signedFilePath: null,
          leaveStart: null,
          leaveEnd: null,
          leaveDays: 0
        }],
        contract: {
          number: '',
          date: row.hireDate || '',
          status: 'draft',
          kind: 'indefinite',
          text: null,
          signedFileName: null,
          signedFilePath: null
        }
      };

      try {
        await this.saveEmployee(emp);
        result.added++;
        if (personnelNumber) existingPersonnel.add(personnelNumber);
        if (taxId) existingTaxIds.add(taxId);

        const orderNumber = importedOrderNumber;
        const orderKey = orderNumber.toLowerCase() + '#' + String(emp.id);
        if ((orderNumber || row.orderDate) && !orderKeys.has(orderKey)) {
          await this.saveOrder({
            number: orderNumber,
            date: row.orderDate || row.hireDate || '',
            type: 'hire',
            typeLabel: 'Про прийняття на роботу',
            employeeId: emp.id,
            employeeName: emp.fullName,
            position: emp.position || '',
            department: emp.department || '',
            status: 'active'
          });
          result.ordersAdded++;
          orderKeys.add(orderNumber.toLowerCase() + '#' + String(emp.id));
        }
      } catch (error) {
        result.failed++;
        result.errors.push((personnelNumber || taxId || emp.fullName) + ': ' + (error.message || error));
        console.error('[NEXUS HR] import row failed:', personnelNumber || taxId, error);
      }
    }
    return result;
  },

  /** Проверка соединения при старте */
  async ping() {
    const { error } = await supabaseClient.from('hr_employees').select('id').limit(1);
    return !error;
  }
};

window.HRApi = HRApi;
window.supabaseClient = supabaseClient;
