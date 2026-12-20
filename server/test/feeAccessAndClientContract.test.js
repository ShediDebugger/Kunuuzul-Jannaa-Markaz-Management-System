const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const Module = require('node:module');
const { pathToFileURL } = require('node:url');
const { body, validationResult } = require('express-validator');

const root = path.resolve(__dirname, '../..');
const feeRoutesPath = path.join(root, 'server/src/routes/feeRoutes.js');
const feeServicePath = path.join(root, 'server/src/services/feeService.js');
const routePolicies = [];
const capturedQueries = [];

const originalLoad = Module._load;
Module._load = function loadIsolatedFeeDependencies(request, parent, isMain) {
  if (request === '../middleware/auth' && parent?.filename === feeRoutesPath) {
    return {
      authenticate: (req, res, next) => next(),
      authorize: (...roles) => {
        const middleware = (req, res, next) => next();
        middleware.allowedRoles = roles;
        routePolicies.push({ roles, middleware });
        return middleware;
      },
    };
  }
  if (request === '../controllers/feeController' && parent?.filename === feeRoutesPath) {
    return new Proxy({}, { get: () => (req, res) => res.status(204).end() });
  }
  if (request === '../middleware/validator' && parent?.filename === feeRoutesPath) {
    return Reflect.apply(originalLoad, this, [request, parent, isMain]);
  }
  if (request === '../middleware/authorization' && parent?.filename === feeRoutesPath) {
    return { requireStudentAccess: (req, res, next) => next() };
  }
  if (request === '../config/db' && parent?.filename === feeServicePath) {
    return {
      async query(sql, params) {
        capturedQueries.push({ sql, params });
        if (sql.includes('COUNT(*) AS total')) return [[{ total: 0 }], []];
        if (sql.includes('LIMIT ? OFFSET ?')) return [[], []];
        throw new Error(`Unexpected parent payment query: ${sql}`);
      },
    };
  }
  if (request === './auditService' && parent?.filename === feeServicePath) return { logAudit: async () => {} };
  return Reflect.apply(originalLoad, this, [request, parent, isMain]);
};

const feeRouter = require('../src/routes/feeRoutes');
const feeService = require('../src/services/feeService');
Module._load = originalLoad;

const findRouteMiddleware = (routePath, method, policyIndex = 0) => {
  const layer = feeRouter.stack.find((item) => item.route?.path === routePath && item.route.methods[method]);
  assert.ok(layer, `${method.toUpperCase()} ${routePath} should exist`);
  return layer.route.stack.map((item) => item.handle).find((handler) => handler.allowedRoles);
};

const runAuthorization = (middleware, role) => new Promise((resolve) => {
  const response = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  middleware({ user: { role } }, response, () => resolve({ statusCode: response.statusCode }));
  if (response.body) resolve({ statusCode: response.statusCode, body: response.body });
});

test('payment and free-request routes retain least-privilege role policies', async () => {
  const paymentCreateAuthorization = findRouteMiddleware('/payments', 'post');
  assert.deepEqual(paymentCreateAuthorization.allowedRoles, ['cashier', 'admin']);
  const paymentListAuthorization = findRouteMiddleware('/payments', 'get');
  assert.deepEqual(paymentListAuthorization.allowedRoles, ['cashier', 'admin', 'parent']);
  const detailAuthorization = findRouteMiddleware('/payments/:id', 'get');
  assert.deepEqual(detailAuthorization.allowedRoles, ['cashier', 'admin']);
  const { authorize } = require('../src/middleware/auth');
  for (const role of ['admin', 'cashier']) {
    assert.equal((await runAuthorization(authorize(...detailAuthorization.allowedRoles), role)).statusCode, 200);
  }
  const parentDetailResult = await runAuthorization(authorize(...detailAuthorization.allowedRoles), 'parent');
  assert.equal(parentDetailResult.statusCode, 403);
  assert.equal(parentDetailResult.body.success, false);

  const reversalAuthorization = findRouteMiddleware('/payments/:id/reverse', 'post');
  assert.deepEqual(reversalAuthorization.allowedRoles, ['admin']);
  assert.equal(
    (await runAuthorization(authorize(...reversalAuthorization.allowedRoles), 'admin')).statusCode,
    200
  );
  for (const role of ['cashier', 'reception', 'parent', 'teacher', 'student']) {
    assert.equal(
      (await runAuthorization(authorize(...reversalAuthorization.allowedRoles), role)).statusCode,
      403,
      `${role} must not reverse a payment`
    );
  }

  for (const role of ['admin', 'cashier']) {
    assert.equal(
      (await runAuthorization(authorize(...paymentCreateAuthorization.allowedRoles), role)).statusCode,
      200
    );
  }
  for (const role of ['parent', 'reception', 'teacher', 'student', 'supporter']) {
    assert.equal(
      (await runAuthorization(authorize(...paymentCreateAuthorization.allowedRoles), role)).statusCode,
      403,
      `${role} must not record a payment`
    );
  }
  for (const role of ['admin', 'cashier', 'parent']) {
    assert.equal(
      (await runAuthorization(authorize(...paymentListAuthorization.allowedRoles), role)).statusCode,
      200
    );
  }
  for (const role of ['reception', 'teacher', 'student', 'supporter']) {
    assert.equal(
      (await runAuthorization(authorize(...paymentListAuthorization.allowedRoles), role)).statusCode,
      403,
      `${role} must not access receipt history`
    );
  }

  assert.deepEqual(findRouteMiddleware('/free-requests', 'post').allowedRoles, ['reception']);
  assert.deepEqual(findRouteMiddleware('/free-requests/:id/decision', 'post').allowedRoles, ['admin']);
  const creditApplyAuthorization = findRouteMiddleware('/credits/apply', 'post');
  assert.deepEqual(creditApplyAuthorization.allowedRoles, ['cashier', 'admin']);
  for (const role of ['admin', 'cashier']) {
    assert.equal(
      (await runAuthorization(authorize(...creditApplyAuthorization.allowedRoles), role)).statusCode,
      200
    );
  }
  assert.equal(
    (await runAuthorization(authorize(...creditApplyAuthorization.allowedRoles), 'reception')).statusCode,
    403
  );
  const studentRoutes = fs.readFileSync(path.join(root, 'server/src/routes/studentRoutes.js'), 'utf8');
  assert.match(studentRoutes, /'\/:id\/session-change',\s*authorize\('admin'\)/);
  assert.equal(
    feeRouter.stack.some((layer) => layer.route?.methods.delete && String(layer.route.path).includes('payments')),
    false
  );

  // Route/tab permissions moved from App.jsx + Sidebar.jsx into the shared
  // role-navigation config; keep the exact role set strict.
  const navSource = fs.readFileSync(path.join(root, 'client/src/config/roleNavigation.js'), 'utf8');
  const allowedRoutes = (role) => {
    const match = navSource.match(new RegExp(`${role}: \\{[\\s\\S]*?allowedRoutes: \\[([\\s\\S]*?)\\]`));
    assert.ok(match, `${role} config must exist`);
    return match[1];
  };
  for (const role of ['admin', 'cashier', 'parent', 'reception']) {
    assert.match(allowedRoutes(role), /'\/fees'/, `${role} may use the fees page`);
  }
  for (const role of ['teacher', 'student', 'supporter']) {
    assert.doesNotMatch(allowedRoutes(role), /'\/fees'/, `${role} must not use the fees page`);
  }
  assert.match(fs.readFileSync(feeRoutesPath, 'utf8'), /authorize\('admin'\)[\s\S]*?feeController\.decideFreeRequest/);
  assert.match(fs.readFileSync(feeRoutesPath, 'utf8'), /body\('reason'\)\.trim\(\)\.notEmpty/);
});

test('payment route accepts the four documented payment methods', async () => {
  const route = feeRouter.stack.find(
    (layer) => layer.route?.path === '/payments' && layer.route.methods.post
  );
  const validators = route.route.stack
    .map((layer) => layer.handle)
    .filter((handler) => typeof handler.run === 'function');

  const checkMethod = async (payment_method) => {
    const req = {
      body: {
        student_id: 1,
        amount: '10.00',
        ...(payment_method === undefined ? {} : { payment_method }),
        payment_date: '2026-12-02',
      },
      params: {},
      query: {},
    };
    for (const validator of validators) await validator.run(req);
    return validationResult(req).array().filter((error) => error.path === 'payment_method');
  };

  for (const method of [undefined, '', 'card', 'bank_transfer']) {
    assert.ok(
      (await checkMethod(method)).length > 0,
      `payment method ${JSON.stringify(method)} should be rejected`
    );
  }
  for (const method of ['cash', 'e_birr', 'cbe', 'other']) {
    assert.deepEqual(await checkMethod(method), []);
  }
});

test('free-payment request rejects missing, empty, and whitespace-only reasons', async () => {
  const feeRoutesSource = fs.readFileSync(feeRoutesPath, 'utf8');
  assert.match(feeRoutesSource, /body\('reason'\)\.trim\(\)\.notEmpty\(\)\.withMessage\('Written reason is required'\)/);
  for (const reason of [undefined, '', ' \t \n ']) {
    const req = {
      body: { student_id: 1, ...(reason === undefined ? {} : { reason }) },
      params: {},
      query: {},
    };
    await body('reason').trim().notEmpty().run(req);
    const errors = validationResult(req).array();
    assert.ok(errors.some((error) => error.path === 'reason'), `reason ${JSON.stringify(reason)} should be rejected`);
  }

  const validReq = { body: { student_id: 1, reason: 'Financial hardship' }, params: {}, query: {} };
  await body('reason').trim().notEmpty().run(validReq);
  assert.equal(validationResult(validReq).isEmpty(), true);
});

test('payment route validates amount boundaries and two-decimal precision', async () => {
  const route = feeRouter.stack.find(
    (layer) => layer.route?.path === '/payments' && layer.route.methods.post
  );
  const validators = route.route.stack
    .map((layer) => layer.handle)
    .filter((handler) => typeof handler.run === 'function');

  const checkAmount = async (amount) => {
    const req = {
      body: {
        student_id: 1,
        ...(amount === undefined ? {} : { amount }),
        payment_method: 'cash',
        payment_date: '2026-12-02',
      },
      params: {},
      query: {},
    };
    for (const validator of validators) await validator.run(req);
    return validationResult(req).array().filter((error) => error.path === 'amount');
  };

  for (const amount of [undefined, '', '0', '-1', 'abc', '1.001', '100000000.00']) {
    assert.ok((await checkAmount(amount)).length > 0, `amount ${JSON.stringify(amount)} should be rejected`);
  }
  assert.deepEqual(await checkAmount('0.01'), []);
  assert.deepEqual(await checkAmount('99999999.99'), []);
});

test('session fee plans require admin edits and allow cashier views', () => {
  assert.deepEqual(findRouteMiddleware('/plans', 'get').allowedRoles, ['admin', 'cashier']);
  assert.deepEqual(findRouteMiddleware('/plans', 'post').allowedRoles, ['admin']);
  const plansRoute = feeRouter.stack.find(
    (layer) => layer.route?.path === '/plans' && layer.route.methods.post
  );
  assert.ok(plansRoute, 'POST /fees/plans should exist');
  const serviceSource = fs.readFileSync(feeServicePath, 'utf8');
  assert.match(serviceSource, /INSERT INTO session_fee_plans/);
  assert.doesNotMatch(serviceSource, /for \(const level of levels\)[\s\S]*?INSERT INTO fee_plans/);
  assert.match(serviceSource, /SESSION_FEE_MIGRATION_REQUIRED/);
});

test('database review contracts include snapshots, reversals, aliases and idempotency', () => {
  const sql = fs.readFileSync(path.join(root, 'database/fees_database_readiness_review.sql'), 'utf8');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS session_fee_plans/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS monthly_fee_obligations/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS payment_monthly_obligations/);
  assert.match(sql, /UNIQUE KEY uk_monthly_obligation_student_month/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS session_aliases/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS student_session_changes/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS payment_reversals/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS payment_idempotency_keys/);
  assert.match(sql, /UNIQUE KEY uk_payment_request_key/);
  assert.doesNotMatch(sql, /expires_at/);
  assert.match(sql, /MODIFY COLUMN payment_method ENUM\('cash','e_birr','cbe','other'\)/);
  assert.match(sql, /Bultii.*Adaarii/i);
  assert.doesNotMatch(sql, /academic_year_id_snapshot/);
  assert.match(sql, /payments_immutable_financial_core/);
  assert.match(sql, /ADD COLUMN billing_period VARCHAR\(255\)/);
  assert.match(sql, /chk_payment_payer_relationship/);
  assert.match(sql, /idx_credit_usage_credit/);
  assert.match(sql, /-- CREATE TABLE student_credit_ledger/);
  assert.doesNotMatch(sql, /^CREATE TABLE student_credit_ledger/m);
  assert.doesNotMatch(sql, /INSERT INTO\s+(payments|payment_months|fee_plans)/i);

  const report = fs.readFileSync(path.join(root, 'FEES_DATABASE_MIGRATION_REVIEW.md'), 'utf8');
  assert.match(report, /No SQL was executed/i);
  assert.match(report, /lower-session/i);
  assert.match(report, /permanent with no expiry/i);
  assert.match(report, /Gregorian `YYYY-MM`/);

  const feePage = fs.readFileSync(path.join(root, 'client/src/pages/FeesPage.jsx'), 'utf8');
  assert.match(feePage, /paymentAttempt\.current/);
  assert.match(feePage, /billing_months: \[billingMonth\]/);
  assert.doesNotMatch(feePage, /selectedMonths|toggleMonth/);
  assert.match(feePage, /free_type: freeType/);
  assert.match(feePage, /effective_from: freeEffectiveFrom/);
  assert.match(feePage, /activeTab === 'receipts' && hasRole\('cashier', 'admin', 'parent'\)/);
  const studentService = fs.readFileSync(path.join(root, 'server/src/services/studentService.js'), 'utf8');
  assert.match(studentService, /SESSION_CHANGE_WORKFLOW_REQUIRED/);

  const calendarSource = fs.readFileSync(path.join(root, 'client/src/utils/calendar.js'), 'utf8');
  assert.match(calendarSource, /Gregorian \(YYYY-MM-DD\)/);
  assert.match(calendarSource, /calendarType === CALENDAR_TYPES\.ETHIOPIAN/);
});

test('Ethiopian/Gregorian conversion validates leap years, Pagume, and round trips', async () => {
  const calendarUrl = pathToFileURL(path.join(root, 'client/src/utils/calendar.js')).href;
  const calendar = await import(calendarUrl);
  const reference = new Intl.DateTimeFormat('en-u-ca-ethiopic', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  });
  assert.equal(calendar.isEthiopianLeapYear(2015), true);
  assert.equal(calendar.isEthiopianDateValid(2015, 13, 6), true);
  assert.equal(calendar.isEthiopianDateValid(2016, 13, 6), false);
  assert.equal(calendar.isEthiopianDateValid(2015, 13, 7), false);

  const gregorian = calendar.ethiopianToGregorian(2015, 1, 1);
  assert.equal(gregorian, '2022-09-11');
  assert.deepEqual(calendar.gregorianToEthiopian(gregorian), { year: 2015, month: 1, day: 1 });
  const pagumeGregorian = calendar.ethiopianToGregorian(2015, 13, 6);
  assert.equal(calendar.parseEthiopianDateInput('2015-13-6'), pagumeGregorian);
  assert.deepEqual(calendar.gregorianToEthiopian(pagumeGregorian), { year: 2015, month: 13, day: 6 });
  assert.equal(calendar.parseEthiopianDateInput('2016-13-6'), null);

  for (let year = 2000; year <= 2040; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      for (const day of [1, 15, 30]) {
        const gregorianDate = calendar.ethiopianToGregorian(year, month, day);
        const parts = Object.fromEntries(
          reference.formatToParts(new Date(`${gregorianDate}T12:00:00Z`))
            .filter((part) => ['year', 'month', 'day'].includes(part.type))
            .map((part) => [part.type, Number(part.value)])
        );
        assert.deepEqual(parts, { year, month, day }, `ICU reference mismatch for ${year}-${month}-${day}`);
        assert.deepEqual(calendar.gregorianToEthiopian(gregorianDate), { year, month, day });
      }
    }

    const pagumeDay = calendar.isEthiopianLeapYear(year) ? 6 : 5;
    const gregorianDate = calendar.ethiopianToGregorian(year, 13, pagumeDay);
    const parts = Object.fromEntries(
      reference.formatToParts(new Date(`${gregorianDate}T12:00:00Z`))
        .filter((part) => ['year', 'month', 'day'].includes(part.type))
        .map((part) => [part.type, Number(part.value)])
    );
    assert.deepEqual(parts, { year, month: 13, day: pagumeDay }, `ICU Pagume mismatch for ${year}`);
    assert.deepEqual(calendar.gregorianToEthiopian(gregorianDate), { year, month: 13, day: pagumeDay });
  }
});

test('payment route requires payer identity and rejects missing payer name', async () => {
  const route = feeRouter.stack.find(
    (layer) => layer.route?.path === '/payments' && layer.route.methods.post
  );
  const validators = route.route.stack
    .map((layer) => layer.handle)
    .filter((handler) => typeof handler.run === 'function');
  const req = {
    body: { student_id: 1, amount: '25', payment_method: 'cash', payment_date: '2026-12-02' },
    params: {},
    query: {},
  };
  for (const validator of validators) await validator.run(req);
  assert.ok(validationResult(req).array().some((error) => error.path === 'payer_name'));
  assert.ok(validationResult(req).array().some((error) => error.path === 'payer_relationship'));
});

test('payment route requires a real YYYY-MM-DD date without date-range assumptions', async () => {
  const route = feeRouter.stack.find(
    (layer) => layer.route?.path === '/payments' && layer.route.methods.post
  );
  const validators = route.route.stack
    .map((layer) => layer.handle)
    .filter((handler) => typeof handler.run === 'function');
  const checkDate = async (payment_date) => {
    const req = {
      body: {
        student_id: 1,
        amount: '10.00',
        payment_method: 'cash',
        ...(payment_date === undefined ? {} : { payment_date }),
      },
      params: {},
      query: {},
    };
    for (const validator of validators) await validator.run(req);
    return validationResult(req).array().filter((error) => error.path === 'payment_date');
  };

  for (const date of [undefined, '', '2026/12/02', '2026-02-29', '2026-13-01']) {
    assert.ok((await checkDate(date)).length > 0, `date ${JSON.stringify(date)} should be rejected`);
  }
  assert.deepEqual(await checkDate('2020-02-29'), []);
  assert.deepEqual(await checkDate('2099-12-31'), []);
});

test('parent payment history query scopes both totals and rows to linked guardians', async () => {
  capturedQueries.length = 0;
  const result = await feeService.getAllPayments({ page: 1, limit: 20, parentUserId: 321 });

  assert.equal(result.total, 0);
  assert.equal(capturedQueries.length, 2);
  for (const { sql, params } of capturedQueries) {
    assert.match(sql, /linked_guardian\.user_id = \?/);
    assert.ok(params.includes(321));
  }
  const controllerSource = fs.readFileSync(path.join(root, 'server/src/controllers/feeController.js'), 'utf8');
  assert.match(controllerSource, /parentUserId: req\.user\.role === 'parent' \? req\.user\.id : undefined/);
});

test('receipt history applies search, date, method, and pagination to count and rows', async () => {
  capturedQueries.length = 0;
  const result = await feeService.getAllPayments({
    search: 'REC-2026-0007',
    payment_method: 'cash',
    payment_date: '2026-12-02',
    page: 2,
    limit: 5,
  });

  assert.equal(result.total, 0);
  assert.equal(result.page, 2);
  assert.equal(result.limit, 5);
  assert.equal(capturedQueries.length, 2);
  const [countQuery, rowsQuery] = capturedQueries;
  for (const query of [countQuery, rowsQuery]) {
    assert.match(query.sql, /p\.receipt_number LIKE \?/);
    assert.match(query.sql, /p\.payment_method = \?/);
    assert.match(query.sql, /p\.payment_date = \?/);
    assert.ok(query.params.includes('%REC-2026-0007%'));
    assert.ok(query.params.includes('cash'));
    assert.ok(query.params.includes('2026-12-02'));
  }
  assert.deepEqual(rowsQuery.params.slice(-2), [5, 5]);
});

test('Fees reference, query, search, pagination, retry and locale contracts are present', () => {
  const page = fs.readFileSync(path.join(root, 'client/src/pages/FeesPage.jsx'), 'utf8');
  const api = fs.readFileSync(path.join(root, 'client/src/services/api.js'), 'utf8');
  const studentRoutes = fs.readFileSync(path.join(root, 'server/src/routes/studentRoutes.js'), 'utf8');

  assert.match(page, /api\.students\.getAll\(\{ limit: 100, status: 'active' \}\)/);
  assert.match(page, /search: paymentStudentSearch\.trim\(\) \|\| undefined/);
  assert.match(page, /status: 'active',[\s\S]*?limit: 20/);
  assert.match(page, /student_search_no_results/);
  assert.match(page, /setPaymentStudentRetry/);
  assert.match(page, /max="99999999\.99"/);
  assert.match(page, /isValidPaymentAmountInput/);
  assert.match(page, /receiptSearch, t\]\)/);
  assert.match(page, /window\.setTimeout\(loadPayments, 300\)/);
  assert.match(page, /onClick=\{loadPayments\}/);
  assert.match(page, /setPayments\(\[\]\)/);
  assert.match(page, /paymentTotalPages/);
  assert.match(page, /loadingPayments \?/);
  assert.match(page, /paymentsError \?/);
  assert.match(page, /onClick=\{loadPayments\}/);
  assert.match(page, /p\.is_reversed\s*\?\s*t\('fees\.reversed'\)/);
  assert.match(page, /setViewingReceipt\(p\)/);
  assert.match(page, /viewingReceipt\.receipt_number/);
  assert.match(page, /viewingReceipt\.payment_date/);
  assert.match(page, /viewingReceipt\.payment_method/);
  assert.match(page, /viewingReceipt\.amount/);
  assert.match(page, /setReceiptSearch\(e\.target\.value\)/);
  assert.match(page, /setMethodFilter\(e\.target\.value\)/);
  assert.match(page, /setDateFilter\(e\.target\.value\)/);
  assert.match(api, /value !== undefined && value !== null && value !== ''/);
  assert.match(studentRoutes, /authorize\('admin', 'reception', 'teacher', 'cashier'\)/);

  const keys = [...page.matchAll(/t\(['"`]fees\.([A-Za-z0-9_]+)['"`]/g)].map((match) => match[1]);
  for (const locale of ['en', 'om', 'ar']) {
    const messages = JSON.parse(fs.readFileSync(path.join(root, `client/src/locales/${locale}.json`), 'utf8'));
    for (const key of keys) {
      assert.equal(typeof messages.fees[key], 'string', `${locale} locale should define fees.${key}`);
    }
    assert.equal(typeof messages.fees.receipt_sequence_note, 'string');
    assert.equal(typeof messages.fees.student_search_placeholder, 'string');
    assert.equal(typeof messages.fees.invalid_payment_amount, 'string');
  }
});

test('Fees query builder omits undefined, null, empty, and serialized-null filters', async () => {
  const { api } = await import(pathToFileURL(path.join(root, 'client/src/services/api.js')).href);
  assert.equal(
    api.fees.buildQuery({
      search: 'receipt 1',
      page: 2,
      missing: undefined,
      absent: null,
      empty: '',
      invalidUndefined: 'undefined',
      invalidNull: 'null',
    }),
    'search=receipt+1&page=2'
  );
});
