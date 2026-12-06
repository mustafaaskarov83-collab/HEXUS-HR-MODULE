// =====================================================
// NEXUS HR — Supabase client + API layer
// =====================================================

// ⚠️ ЗАМЕНИ НА СВОИ ЗНАЧЕНИЯ:
const SUPABASE_URL = 'https://aqifyvuqjaqhnptzjzmx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_TOAr6JsoH5gz7XLsKNGL-Q_PTp657Su';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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

function dbToContract(r) {
  return {
    number: r.number || '',
    date: r.date || '',
    status: r.status || 'draft',
    kind: r.kind || 'indefinite',
    text: r.body || '',
    signedFileName: r.signed_file_name || null,
    signedFileData: null
  };
}

function contractToDb(c) {
  return {
    number: c.number || '',
    date: c.date || null,
    status: c.status || 'draft',
    kind: c.kind || 'indefinite',
    body: c.text || null,
    signed_file_name: c.signedFileName || null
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
    signedFileData: null,
    // Новые поля для отпуска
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
    // Новые поля для отпуска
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

    // Контракт — 1 на сотрудника: delete + insert
    await supabaseClient.from('hr_contracts').delete().eq('employee_id', dbId);
    if (emp.contract && emp.contract.number) {
      await supabaseClient.from('hr_contracts').insert({
        employee_id: dbId,
        ...contractToDb(emp.contract)
      });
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

  /** Удалить сотрудника — каскадно удалит contract/applications/orders */
  async deleteEmployee(id) {
    const { error } = await supabaseClient.from('hr_employees').delete().eq('id', id);
    if (error) throw error;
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

  /** Массовый импорт из Excel (для пачки сотрудников) */
  async bulkImport(rows) {
    let added = 0;
    for (const row of rows) {
      const emp = {
        id: null,
        personnelNumber: row.personnelNumber,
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
        taxId: row.taxId || '',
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
        orderNumber: row.orderNumber || '',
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
          signedFileData: null,
          leaveStart: null, // Новые поля
          leaveEnd: null,
          leaveDays: 0
        }],
        contract: {
          number: typeof nextContractNumber === 'function' ? nextContractNumber() : '',
          date: row.hireDate || '',
          status: 'draft',
          kind: 'indefinite',
          text: null,
          signedFileName: null,
          signedFileData: null
        }
      };
      try {
        await this.saveEmployee(emp);
        added++;
      } catch (e) {
        console.error('[NEXUS HR] import row failed:', row.personnelNumber, e);
      }
    }
    return added;
  },

  /** Проверка соединения при старте */
  async ping() {
    const { error } = await supabaseClient.from('hr_employees').select('id').limit(1);
    return !error;
  }
};

window.HRApi = HRApi;
window.supabaseClient = supabaseClient;