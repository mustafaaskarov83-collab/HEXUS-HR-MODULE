// =====================================================
// NEXUS HR — Expanded realistic mock data
// =====================================================

const AVATAR_COLORS = ['#2563eb','#7c3aed','#db2777','#dc2626','#d97706','#059669','#0891b2','#4f46e5'];

function getInitials(last, first) {
  return ((last?.[0] || '') + (first?.[0] || '')).toUpperCase();
}

function getAvatarColor(id) {
  return AVATAR_COLORS[id % AVATAR_COLORS.length];
}

const employees = [
  {
    id: 1, personnelNumber: '0001',
    lastName: 'Коваленко', firstName: 'Олександр', middleName: 'Іванович',
    fullName: 'Коваленко Олександр Іванович',
    birthDate: '1985-03-12', taxId: '2850312345', gender: 'male',
    status: 'active', isVpl: false,
    position: 'Головний інженер', department: 'Інженерний відділ', departmentCode: 'ENG',
    contractType: 'indefinite', salary: 55000, hireDate: '2022-03-01',
    phone: '+380 67 123 45 67', email: 'o.kovalenko@nexus.ua',
    addressReg: 'м. Київ, вул. Хрещатик, 15, кв. 42',
    addressActual: '',
    military: {
      isRegistered: true, tcc: 'ТЦК та СП м. Києва',
      vusCode: '214', vusName: 'Інженер з автоматизації',
      fitness: 'A', rank: 'лейтенант', composition: 'офіцерський',
      isReserved: true, reservationDoc: 'БР-2025-0847',
      reservationStart: '2025-01-15', reservationEnd: '2025-12-31',
      isMobilized: false, mobilizationDate: null, unit: null
    },
    leaveBalance: { annual: 18, additional: 4, used: 6 }
  },
  {
    id: 2, personnelNumber: '0002',
    lastName: 'Петренко', firstName: 'Марія', middleName: 'Сергіївна',
    fullName: 'Петренко Марія Сергіївна',
    birthDate: '1990-07-22', taxId: '2900722345', gender: 'female',
    status: 'active', isVpl: false,
    position: 'Керівник відділу кадрів', department: 'Відділ кадрів', departmentCode: 'HR',
    contractType: 'indefinite', salary: 45000, hireDate: '2023-06-15',
    phone: '+380 50 111 22 33', email: 'm.petrenko@nexus.ua',
    addressReg: 'м. Київ, вул. Саксаганського, 42, кв. 8',
    addressActual: '',
    military: { isRegistered: false },
    leaveBalance: { annual: 20, additional: 0, used: 4 }
  },
  {
    id: 3, personnelNumber: '0003',
    lastName: 'Сидоренко', firstName: 'Андрій', middleName: 'Олегович',
    fullName: 'Сидоренко Андрій Олегович',
    birthDate: '1988-11-05', taxId: '2881105345', gender: 'male',
    status: 'mobilized', isVpl: false,
    position: 'Інженер польових робіт', department: 'Польові роботи / Монтаж', departmentCode: 'FIELD',
    contractType: 'indefinite', salary: 42000, hireDate: '2021-09-01',
    phone: '+380 93 123 45 67', email: 'a.sydorenko@nexus.ua',
    addressReg: 'м. Харків, вул. Сумська, 10',
    addressActual: '',
    military: {
      isRegistered: true, tcc: 'ТЦК та СП м. Харкова',
      vusCode: '100', vusName: 'Рядовий',
      fitness: 'B', rank: 'солдат', composition: 'рядовий',
      isReserved: false, reservationDoc: null,
      isMobilized: true, mobilizationDate: '2024-05-15', unit: '72 ОМБр'
    },
    leaveBalance: { annual: 24, additional: 7, used: 0 }
  },
  {
    id: 4, personnelNumber: '0004',
    lastName: 'Іванова', firstName: 'Олена', middleName: 'Вікторівна',
    fullName: 'Іванова Олена Вікторівна',
    birthDate: '1995-01-18', taxId: '2950118345', gender: 'female',
    status: 'active', isVpl: true,
    position: 'Бухгалтер', department: 'Фінансовий відділ', departmentCode: 'FIN',
    contractType: 'indefinite', salary: 35000, hireDate: '2024-02-01',
    phone: '+380 67 111 22 33', email: 'o.ivanova@nexus.ua',
    addressReg: 'м. Маріуполь (тимчасово окупований)',
    addressActual: 'м. Київ, вул. Оболонська, 5, кв. 12',
    military: { isRegistered: false },
    leaveBalance: { annual: 24, additional: 0, used: 5 }
  },
  {
    id: 5, personnelNumber: '0005',
    lastName: 'Мельник', firstName: 'Віктор', middleName: 'Петрович',
    fullName: 'Мельник Віктор Петрович',
    birthDate: '1982-09-30', taxId: '2820930345', gender: 'male',
    status: 'active', isVpl: false,
    position: 'Монтажник', department: 'Польові роботи / Монтаж', departmentCode: 'FIELD',
    contractType: 'indefinite', salary: 32000, hireDate: '2020-04-12',
    phone: '+380 50 333 44 55', email: 'v.melnyk@nexus.ua',
    addressReg: 'м. Дніпро, пр. Яворницького, 25',
    addressActual: '',
    military: {
      isRegistered: true, tcc: 'ТЦК та СП м. Дніпра',
      vusCode: '837', vusName: 'Водій',
      fitness: 'A', rank: 'сержант', composition: 'сержантський',
      isReserved: true, reservationDoc: 'БР-2025-1123',
      reservationStart: '2025-02-01', reservationEnd: '2025-12-31',
      isMobilized: false, mobilizationDate: null
    },
    leaveBalance: { annual: 14, additional: 7, used: 10 }
  },
  {
    id: 6, personnelNumber: '0006',
    lastName: 'Бондаренко', firstName: 'Сергій', middleName: 'Миколайович',
    fullName: 'Бондаренко Сергій Миколайович',
    birthDate: '1991-12-08', taxId: '2911208345', gender: 'male',
    status: 'active', isVpl: false,
    position: 'Інженер-проектувальник', department: 'Інженерний відділ', departmentCode: 'ENG',
    contractType: 'indefinite', salary: 38000, hireDate: '2023-01-20',
    phone: '+380 67 199 88 77', email: 's.bondarenko@nexus.ua',
    addressReg: 'м. Київ, вул. Антоновича, 72',
    addressActual: '',
    military: {
      isRegistered: true, tcc: 'ТЦК та СП м. Києва',
      vusCode: '203', vusName: 'Інженер-конструктор',
      fitness: 'A', rank: 'молодший лейтенант', composition: 'офіцерський',
      isReserved: true, reservationDoc: 'БР-2025-0912',
      reservationStart: '2025-01-10', reservationEnd: '2025-12-31',
      isMobilized: false, mobilizationDate: null
    },
    leaveBalance: { annual: 22, additional: 0, used: 2 }
  },
  {
    id: 7, personnelNumber: '0007',
    lastName: 'Ткаченко', firstName: 'Ірина', middleName: 'Олександрівна',
    fullName: 'Ткаченко Ірина Олександрівна',
    birthDate: '1987-04-14', taxId: '2870414345', gender: 'female',
    status: 'on_leave', isVpl: false,
    position: 'Інженер з охорони праці', department: 'Інженерний відділ', departmentCode: 'ENG',
    contractType: 'indefinite', salary: 36000, hireDate: '2022-08-01',
    phone: '+380 50 555 66 77', email: 'i.tkachenko@nexus.ua',
    addressReg: 'м. Київ, вул. Васильківська, 30',
    addressActual: '',
    military: { isRegistered: false },
    leaveBalance: { annual: 8, additional: 0, used: 16 }
  },
  {
    id: 8, personnelNumber: '0008',
    lastName: 'Кравчук', firstName: 'Дмитро', middleName: 'Васильович',
    fullName: 'Кравчук Дмитро Васильович',
    birthDate: '1993-06-25', taxId: '2930625345', gender: 'male',
    status: 'active', isVpl: false,
    position: 'Монтажник', department: 'Польові роботи / Монтаж', departmentCode: 'FIELD',
    contractType: 'fixed_term', salary: 30000, hireDate: '2024-09-01',
    phone: '+380 93 777 88 99', email: 'd.kravchuk@nexus.ua',
    addressReg: 'м. Львів, вул. Городоцька, 120',
    addressActual: '',
    military: {
      isRegistered: true, tcc: 'ТЦК та СП м. Львова',
      vusCode: '100', vusName: 'Рядовий',
      fitness: 'A', rank: 'солдат', composition: 'рядовий',
      isReserved: false, reservationDoc: null,
      isMobilized: false, mobilizationDate: null
    },
    leaveBalance: { annual: 24, additional: 7, used: 0 }
  }
];


// --- Employment contracts registry ---
// contractNumber is unique; system auto-assigns next, user can override
let contractSequence = 8; // next number after samples

const contractStatusLabels = {
  draft: 'Чернетка',
  ready: 'Готовий до підпису',
  signed: 'Підписаний',
  terminated: 'Припинений'
};

function nextContractNumber(year) {
  const y = year || new Date().getFullYear();
  contractSequence += 1;
  return `ТД-${y}-${String(contractSequence).padStart(4, '0')}`;
}

function getContractTemplate(emp) {
  const num = emp.contract?.number || 'ТД-____-____';
  const date = emp.contract?.date || '«___» ________ 20__ р.';
  const full = emp.fullName || `${emp.lastName} ${emp.firstName} ${emp.middleName || ''}`.trim();
  const pos = emp.position || '________________';
  const dep = emp.department || '________________';
  const sal = emp.salary ? `${emp.salary} грн` : '________ грн';
  const hire = emp.hireDate || '________';

  return `ТРУДОВИЙ ДОГОВІР № ${num}

м. Київ                                                    ${date}

Товариство з обмеженою відповідальністю «NEXUS» (далі — Роботодавець) в особі директора, з однієї сторони,
та громадянин(ка) ${full} (далі — Працівник), з іншої сторони,
уклали цей трудовий договір про таке:

1. ПРЕДМЕТ ДОГОВОРУ
1.1. Працівник приймається на роботу на посаду: ${pos}.
1.2. Структурний підрозділ: ${dep}.
1.3. Місце роботи: за місцезнаходженням Роботодавця / за місцем виконання робіт (проєкти, об'єкти).

2. СТРОК ДОГОВОРУ
2.1. Договір укладено ${emp.contractType === 'fixed_term' ? 'на визначений строк' : 'на невизначений строк (безстроковий)'}.
2.2. Дата початку роботи: ${hire}.

3. ОПЛАТА ПРАЦІ
3.1. Посадовий оклад (тарифна ставка): ${sal}.
3.2. Виплата заробітної плати здійснюється двічі на місяць у строки, встановлені колективним договором / правилами внутрішнього трудового розпорядку.
3.3. З заробітної плати утримуються ПДФО (18%) та військовий збір (5%) згідно з Податковим кодексом України.

4. РЕЖИМ РОБОТИ ТА ВІДПОЧИНКУ
4.1. Тривалість робочого часу — відповідно до КЗпП України та правил внутрішнього трудового розпорядку.
4.2. Працівнику надається щорічна основна відпустка тривалістю не менше 24 календарних днів (ст. 6 Закону України «Про відпустки»).

5. ПРАВА ТА ОБОВ'ЯЗКИ
5.1. Працівник зобов'язується виконувати роботу, обумовлену цим договором, дотримуватися трудової дисципліни та вимог охорони праці.
5.2. Роботодавець забезпечує умови праці, передбачені законодавством, та своєчасну оплату праці.

6. ГАРАНТІЇ ПРИ МОБІЛІЗАЦІЇ
6.1. У разі призову Працівника на військову службу за ним зберігаються місце роботи і посада (ст. 119 КЗпП України).

7. ПРИПИНЕННЯ ДОГОВОРУ
7.1. Трудовий договір може бути припинений з підстав, передбачених КЗпП України.

8. ПРИКІНЦЕВІ ПОЛОЖЕННЯ
8.1. Договір складено у двох примірниках, що мають однакову юридичну силу — по одному для кожної зі сторін.
8.2. Умови договору можуть бути змінені лише за згодою сторін шляхом укладення додаткової угоди.

________________________ / Роботодавець /          ________________________ / Працівник /

М.П.
`;
}

// Attach sample contracts to existing employees
employees.forEach((emp, i) => {
  const num = `ТД-2026-${String(i + 1).padStart(4, '0')}`;
  emp.contract = {
    number: num,
    date: emp.hireDate || '2024-01-01',
    status: emp.status === 'dismissed' ? 'terminated' : 'signed',
    kind: emp.contractType || 'indefinite',
    text: null, // filled on demand from template
    signedFileName: emp.status !== 'dismissed' ? `TD_${emp.personnelNumber}_signed.pdf` : null,
    signedFileData: null // in real system — Storage path; in demo — null or dataURL
  };
});

// =====================================================
// Application (заяви) templates — 17 types
// Replace body text later with your official .doc content
// =====================================================

const APPLICATION_TEMPLATES = [
  { id: 'hire', name: 'Заява про прийняття на роботу', category: 'оформлення' },
  { id: 'dismiss', name: 'Заява про звільнення', category: 'припинення' },
  { id: 'leave_annual', name: 'Заява про надання щорічної відпустки', category: 'відпустки' },
  { id: 'leave_unpaid', name: 'Заява про відпустку без збереження зарплати', category: 'відпустки' },
  { id: 'leave_study', name: 'Заява про навчальну відпустку', category: 'відпустки' },
  { id: 'leave_recall', name: 'Заява про відкликання з відпустки', category: 'відпустки' },
  { id: 'transfer', name: 'Заява про переведення на іншу посаду', category: 'кадри' },
  { id: 'part_time', name: 'Заява про встановлення неповного робочого часу', category: 'кадри' },
  { id: 'schedule', name: 'Заява про зміну графіка роботи', category: 'кадри' },
  { id: 'personal_data', name: 'Заява про зміну особистих даних', category: 'кадри' },
  { id: 'certificate', name: 'Заява про видачу довідки з місця роботи', category: 'довідки' },
  { id: 'docs_copy', name: 'Заява про видачу копій документів', category: 'довідки' },
  { id: 'trip', name: 'Заява про направлення у відрядження', category: 'відрядження' },
  { id: 'overtime', name: 'Заява про залучення до понаднормової роботи', category: 'час' },
  { id: 'aid', name: 'Заява про надання матеріальної допомоги', category: 'соц' },
  { id: 'remote', name: 'Заява про дистанційну / надомну роботу', category: 'кадри' },
  { id: 'combo', name: 'Заява про роботу за сумісництвом', category: 'кадри' }
];

function getApplicationText(templateId, emp, appDate) {
  const full = emp.fullName || [emp.lastName, emp.firstName, emp.middleName].filter(Boolean).join(' ');
  const pos = emp.position || '____________________';
  const dep = emp.department || '____________________';
  const dateStr = appDate ? formatAppDate(appDate) : '«___» ________ 20__ р.';
  const header = `Директору ТОВ «NEXUS»\n\nвід ${full}\n${pos ? pos + '\n' : ''}`;

  const bodies = {
    hire: `${header}\nЗАЯВА\n\nПрошу прийняти мене на роботу на посаду ${pos} з ${emp.hireDate || '«___» ________ 20__ р.'} на умовах ${emp.contractType === 'fixed_term' ? 'строкового' : 'безстрокового'} трудового договору.\n\nЗ правилами внутрішнього трудового розпорядку, умовами праці та посадовою інструкцією ознайомлений(а).\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    dismiss: `${header}\nЗАЯВА\n\nПрошу звільнити мене з посади ${pos} за власним бажанням (ст. 38 КЗпП України) з «___» ________ 20__ р.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    leave_annual: `${header}\nЗАЯВА\n\nПрошу надати мені щорічну основну відпустку тривалістю ___ календарних днів з «___» ________ 20__ р. по «___» ________ 20__ р.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    leave_unpaid: `${header}\nЗАЯВА\n\nПрошу надати мені відпустку без збереження заробітної плати тривалістю ___ календарних днів з «___» ________ 20__ р. по «___» ________ 20__ р. у зв'язку з ____________________.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    leave_study: `${header}\nЗАЯВА\n\nПрошу надати мені навчальну відпустку тривалістю ___ календарних днів з «___» ________ 20__ р. по «___» ________ 20__ р. для ____________________ (сесія / захист / тощо).\nДо заяви додаю довідку-виклик.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    leave_recall: `${header}\nЗАЯВА\n\nПрошу відкликати мене з щорічної відпустки з «___» ________ 20__ р. у зв'язку з виробничою необхідністю.\nНевикористану частину відпустки прошу надати в інший період.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    transfer: `${header}\nЗАЯВА\n\nПрошу перевести мене з посади ${pos} на посаду ____________________ у підрозділ ____________________ з «___» ________ 20__ р.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    part_time: `${header}\nЗАЯВА\n\nПрошу встановити мені неповний робочий час: ___ годин на тиждень / неповний робочий день з «___» ________ 20__ р. у зв'язку з ____________________.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    schedule: `${header}\nЗАЯВА\n\nПрошу змінити графік моєї роботи з «___» ________ 20__ р. на такий: ____________________.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    personal_data: `${header}\nЗАЯВА\n\nПрошу внести зміни до моїх облікових даних у зв'язку з ____________________.\nНові дані: ____________________.\nДо заяви додаю копії підтвердних документів.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    certificate: `${header}\nЗАЯВА\n\nПрошу видати довідку з місця роботи (про займану посаду, стаж, розмір заробітної плати) для подання до ____________________.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    docs_copy: `${header}\nЗАЯВА\n\nПрошу видати засвідчені копії таких документів: ____________________.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    trip: `${header}\nЗАЯВА\n\nПрошу направити мене у відрядження до ____________________ з «___» ________ 20__ р. по «___» ________ 20__ р. з метою ____________________.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    overtime: `${header}\nЗАЯВА\n\nПогоджуюся на залучення до понаднормової роботи «___» ________ 20__ р. у зв'язку з ____________________.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    aid: `${header}\nЗАЯВА\n\nПрошу надати матеріальну допомогу у зв'язку з ____________________.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    remote: `${header}\nЗАЯВА\n\nПрошу встановити мені режим дистанційної (надомної) роботи з «___» ________ 20__ р.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`,

    combo: `${header}\nЗАЯВА\n\nПрошу прийняти / оформити мене для роботи за сумісництвом на посаді ____________________ з «___» ________ 20__ р.\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`
  };

  return bodies[templateId] || `${header}\nЗАЯВА\n\n[Текст заяви]\n\n${dateStr}\n\nПідпис: _____________ / ${full} /`;
}

function formatAppDate(iso) {
  if (!iso) return '«___» ________ 20__ р.';
  const [y, m, d] = iso.split('-');
  const months = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
  return `«${d}» ${months[parseInt(m, 10) - 1]} ${y} р.`;
}

// Ensure each employee has applications array
employees.forEach(emp => {
  if (!emp.applications) emp.applications = [];
  // Seed first application for hired employees: hire statement
  if (emp.applications.length === 0 && emp.hireDate) {
    emp.applications.push({
      id: 'app-' + emp.id + '-hire',
      templateId: 'hire',
      templateName: 'Заява про прийняття на роботу',
      date: emp.hireDate,
      status: 'signed',
      text: null,
      signedFileName: `Zayava_pryynyattya_${emp.personnelNumber}.pdf`,
      signedFileData: null
    });
  }
});

// =====================================================
// Orders (накази) — hire and other HR orders
// =====================================================
let orderSequence = 0;
const orders = []; // { id, number, date, type, employeeId, employeeName, position, department, status }

// Seed sequence from existing employees' order numbers
employees.forEach(emp => {
  if (emp.orderNumber) {
    const m = String(emp.orderNumber).match(/(\d+)\s*$/);
    if (m) orderSequence = Math.max(orderSequence, parseInt(m[1], 10));
  }
  // Seed hire order if employee has order data
  if (emp.orderNumber || emp.hireDate) {
    orders.push({
      id: 'ord-' + emp.id,
      number: emp.orderNumber || ('Н-2026-' + String(emp.id).padStart(4, '0')),
      date: emp.orderDate || emp.hireDate || '',
      type: 'hire',
      typeLabel: 'Про прийняття на роботу',
      employeeId: emp.id,
      employeeName: emp.fullName,
      position: emp.position || '',
      department: emp.department || '',
      status: 'active'
    });
    const m2 = String(orders[orders.length - 1].number).match(/(\d+)\s*$/);
    if (m2) orderSequence = Math.max(orderSequence, parseInt(m2[1], 10));
  }
});

function nextOrderNumber(year) {
  const y = year || new Date().getFullYear();
  orderSequence += 1;
  return `Н-${y}-${String(orderSequence).padStart(4, '0')}`;
}

function isOrderNumberUnique(number, excludeEmployeeId) {
  const n = String(number || '').trim().toLowerCase();
  if (!n) return false;
  const takenByEmp = employees.some(e =>
    e.id !== excludeEmployeeId && String(e.orderNumber || '').trim().toLowerCase() === n
  );
  const takenByOrder = orders.some(o =>
    o.employeeId !== excludeEmployeeId && String(o.number || '').trim().toLowerCase() === n
  );
  return !takenByEmp && !takenByOrder;
}
