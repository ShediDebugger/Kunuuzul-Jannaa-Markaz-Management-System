const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const Module = require('node:module');

const servicePath = path.resolve(__dirname, '../src/services/feeService.js');
let transactionQueue = Promise.resolve();
const state = {};

const snapshotState = () => ({
  changes: structuredClone(state.changes),
  obligations: structuredClone(state.obligations),
  credits: structuredClone(state.credits),
  usage: structuredClone(state.usage),
  payments: structuredClone(state.payments),
  freeRequests: structuredClone(state.freeRequests),
  ledger: structuredClone(state.ledger),
  audits: state.audits.map(({ connection, ...entry }) => structuredClone(entry)),
});

const restoreState = (snapshot) => {
  for (const key of Object.keys(snapshot)) state[key] = snapshot[key];
};

const makePool = () => ({
  async query(sql, params = []) {
    if (sql.includes('FROM free_student_requests fsr')) {
      return [state.freeRequests.map((row) => ({ ...row })), []];
    }
    throw new Error(`Unexpected pool query: ${sql}`);
  },
  async getConnection() {
    const connection = {
      snapshot: null,
      unlock: null,
      released: false,
      async beginTransaction() {
        const previous = transactionQueue;
        transactionQueue = new Promise((resolve) => { this.unlock = resolve; });
        await previous;
        this.snapshot = snapshotState();
      },
      async commit() {
        this.snapshot = null;
        this.unlock?.();
        this.unlock = null;
      },
      async rollback() {
        if (this.snapshot) restoreState(this.snapshot);
        this.snapshot = null;
        this.unlock?.();
        this.unlock = null;
      },
      release() {
        this.released = true;
      },
      async query(sql, params = []) {
        if (/^SELECT 1 FROM \w+ LIMIT 1$/.test(sql.trim())) return [[{ 1: 1 }], []];
        if (sql.includes('FROM payment_monthly_obligations allocation')) {
          const allocations = state.allocations.filter((row) => row.obligation_id === Number(params[0]));
          const valid = allocations.filter((allocation) =>
            !state.payments.find((payment) => payment.id === allocation.payment_id)?.is_reversed
          );
          return [[{
            cash_paid: valid.reduce((sum, row) => sum + Number(row.amount_allocated), 0),
            last_payment_id: valid.at(-1)?.payment_id || null,
          }], []];
        }
        if (sql.includes('FROM monthly_fee_obligations') && sql.includes('WHERE student_id = ?') && sql.includes('billing_month = ?')) {
          const obligation = state.obligations.find(
            (row) => row.student_id === Number(params[0]) && row.billing_month === params[1]
          );
          return [[obligation ? { ...obligation } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM free_student_requests fsr')) return [[], []];
        if (sql.includes('FROM free_student_requests') && sql.includes('WHERE id = ?')) {
          const request = state.freeRequests.find((row) => row.id === Number(params[0]));
          return [[request ? { ...request } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM free_student_requests')) return [[], []];
        if (sql.includes('UPDATE free_student_requests')) {
          const request = state.freeRequests.find((row) => row.id === Number(params[2]));
          if (!request || request.status !== 'pending') return [{ affectedRows: 0 }, []];
          request.status = params[0];
          request.approved_by = Number(params[1]);
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes('FROM session_fee_plans') && sql.includes('WHERE session_id = ?')) {
          const plan = state.plans.get(Number(params[0]));
          if (!plan) return [[], []];
          const effectiveDate = params[1];
          if (plan.valid_from > effectiveDate || (plan.valid_to && plan.valid_to < effectiveDate)) return [[], []];
          return [[{ ...plan }], []];
        }
        if (sql.includes('FROM monthly_fee_obligations' && sql.includes('WHERE student_id = ?') && sql.includes('billing_month = ?'))) {
          const obligation = state.obligations.find(
            (row) => row.student_id === Number(params[0]) && row.billing_month === params[1]
          );
          return [[obligation ? { ...obligation } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM monthly_fee_obligations WHERE id = ?')) {
          const obligation = state.obligations.find((row) => row.id === Number(params[0]));
          return [[obligation ? { ...obligation } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM free_student_requests')) {
          return [[], []];
        }
        if (sql.includes('UPDATE monthly_fee_obligations') && sql.includes('session_change_id = ?')) {
          const obligation = state.obligations.find((row) => row.id === Number(params[9]));
          if (!obligation) return [{ affectedRows: 0 }, []];
          Object.assign(obligation, {
            session_id: Number(params[0]),
            fee_plan_id: Number(params[1]),
            fee_plan_valid_from_snapshot: params[2],
            fee_amount_snapshot: Number(params[3]),
            source_session_name_snapshot: params[4],
            expected_amount: Number(params[5]),
            status: params[6],
            settled_payment_id: params[7],
            session_change_id: Number(params[8]),
          });
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes('INSERT INTO monthly_fee_obligations')) {
          const obligation = {
            id: state.obligations.length + 1,
            student_id: Number(params[0]),
            session_id: Number(params[1]),
            fee_plan_id: Number(params[2]),
            fee_plan_valid_from_snapshot: params[3],
            fee_amount_snapshot: Number(params[4]),
            source_session_name_snapshot: params[5],
            billing_month: params[6],
            expected_amount: Number(params[7]),
            status: 'due',
            waiver_request_id: null,
            credit_applied_amount: 0,
            session_change_id: Number(params[8]),
          };
          state.obligations.push(obligation);
          return [{ insertId: obligation.id }, []];
        }
        if (sql.includes('INSERT INTO student_session_changes')) {
          const change = {
            id: state.changes.length + 1,
            student_id: Number(params[0]),
            previous_session_id: params[1],
            new_session_id: Number(params[2]),
            requested_on: params[3],
            effective_date: params[4],
            changed_by: params[5],
            reason: params[6],
          };
          state.changes.push(change);
          return [{ insertId: change.id }, []];
        }
        if (sql.includes('INSERT INTO student_credits')) {
          const credit = {
            id: state.credits.length + 1,
            student_id: Number(params[0]),
            source_session_change_id: Number(params[1]),
            original_amount: Number(params[2]),
            remaining_amount: Number(params[3]),
            reason: params[4],
            created_by: Number(params[5]),
          };
          state.credits.push(credit);
          return [{ insertId: credit.id }, []];
        }
        if (sql.includes('INSERT INTO student_credit_usage')) {
          if (state.failUsageInsert) throw new Error('simulated credit usage insert failure');
          const usage = {
            id: state.usage.length + 1,
            credit_id: Number(params[0]),
            obligation_id: Number(params[1]),
            payment_id: null,
            amount_used: Number(params[2]),
            usage_request_key: params[3],
            payload_hash: params[4],
            used_by: Number(params[5]),
            response_snapshot: null,
          };
          state.usage.push(usage);
          return [{ insertId: usage.id }, []];
        }
        if (sql.includes('INSERT INTO student_credit_ledger')) {
          let operation = 'CREDIT_APPLIED';
          let usageId = null;
          let obligationId = null;
          let sourceChangeId = null;
          let originalEntryId = null;
          let requestKey;
          let payloadHash;
          let reason;
          let amount;
          let signedDelta;
          if (sql.includes("'CREDIT_CORRECTED'")) {
            operation = 'CREDIT_CORRECTED';
            originalEntryId = Number(params[4]);
            usageId = null;
            obligationId = null;
            sourceChangeId = null;
            amount = Number(params[2]);
            signedDelta = Number(params[3]);
            reason = params[6];
            requestKey = params[7];
            payloadHash = params[8];
          } else if (sql.includes("'CREDIT_REVERSAL'")) {
            operation = 'CREDIT_REVERSAL';
            amount = Number(params[2]);
            signedDelta = Number(params[3]);
            originalEntryId = Number(params[4]);
            usageId = Number(params[5]);
            obligationId = Number(params[6]);
            sourceChangeId = null;
            reason = params[8];
            requestKey = params[9];
            payloadHash = params[10];
          } else {
            amount = Number(params[2]);
            signedDelta = Number(params[3]);
            usageId = Number(params[4]);
            obligationId = Number(params[5]);
            sourceChangeId = Number(params[6]);
            reason = params[8];
            requestKey = params[9];
            payloadHash = params[10];
          }
          const entry = {
            id: state.ledger.length + 1,
            student_id: Number(params[0]),
            credit_id: Number(params[1]),
            operation,
            amount,
            signed_delta: signedDelta,
            original_entry_id: originalEntryId,
            usage_id: usageId,
            obligation_id: obligationId,
            source_session_change_id: sourceChangeId,
            reason,
            request_key: requestKey,
            payload_hash: payloadHash,
            response_snapshot: null,
          };
          state.ledger.push(entry);
          return [{ insertId: entry.id }, []];
        }
        if (sql.includes('UPDATE student_credit_ledger SET response_snapshot')) {
          const entry = state.ledger.find((row) => row.id === Number(params[1]));
          if (!entry) return [{ affectedRows: 0 }, []];
          entry.response_snapshot = params[0];
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes('UPDATE student_credit_usage SET response_snapshot')) {
          const usage = state.usage.find((row) => row.id === Number(params[1]));
          if (!usage) return [{ affectedRows: 0 }, []];
          usage.response_snapshot = params[0];
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes('FROM student_credit_ledger WHERE request_key = ?')) {
          const entry = state.ledger.find((row) => row.request_key === params[0]);
          return [[entry ? { id: entry.id, payload_hash: entry.payload_hash, response_snapshot: entry.response_snapshot || null } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM student_credit_ledger WHERE id = ?')) {
          const entry = state.ledger.find((row) => row.id === Number(params[0]))
            || state.ledger.find((row) => row.original_entry_id === Number(params[0]) && row.operation === 'CREDIT_APPLIED');
          return [[entry ? { ...entry } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM student_credit_ledger WHERE operation = ?') && sql.includes('original_entry_id = ?')) {
          const entry = state.ledger.find((row) => row.operation === params[0] && row.original_entry_id === Number(params[1]));
          return [[entry ? { id: entry.id } : undefined].filter(Boolean), []];
        }
        if (sql.includes('SELECT id, student_id, credit_id, operation, amount') && sql.includes('FROM student_credit_ledger')) {
          const entry = state.ledger.find((row) => row.id === Number(params[0]) || row.original_entry_id === Number(params[0]));
          return [[entry ? { ...entry } : undefined].filter(Boolean), []];
        }
        if (sql.includes('UPDATE student_credits SET remaining_amount = ?')) {
          const credit = state.credits.find((row) => row.id === Number(params[1]));
          if (!credit) return [{ affectedRows: 0 }, []];
          if (sql.includes('AND remaining_amount = ?') && Number(params[2]) !== credit.remaining_amount) {
            return [{ affectedRows: 0 }, []];
          }
          credit.remaining_amount = Number(params[0]);
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes('UPDATE monthly_fee_obligations SET credit_applied_amount = ?')) {
          const obligation = state.obligations.find((row) => row.id === Number(params[2]));
          if (!obligation) return [{ affectedRows: 0 }, []];
          obligation.credit_applied_amount = Number(params[0]);
          obligation.status = params[1];
          obligation.settled_payment_id = null;
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes('UPDATE monthly_fee_obligations') && sql.includes('credit_applied_amount = credit_applied_amount + ?')) {
          const obligation = state.obligations.find((row) => row.id === Number(params[3]));
          if (!obligation || Number(params[4]) !== Number(obligation.credit_applied_amount || 0)) {
            return [{ affectedRows: 0 }, []];
          }
          obligation.credit_applied_amount = Number((Number(obligation.credit_applied_amount || 0) + Number(params[0])).toFixed(2));
          obligation.status = params[1];
          obligation.settled_payment_id = params[2] || null;
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes('SELECT id, status, session_id FROM students WHERE id = ?')) {
          const student = state.student;
          return [[student && Number(student.id) === Number(params[0]) ? { ...student } : undefined].filter(Boolean), []];
        }
        if (sql.includes('SELECT id, effective_date FROM student_session_changes')) {
          const change = [...state.changes]
            .filter((row) => row.student_id === Number(params[0]) && row.effective_date >= params[1])
            .sort((a, b) => a.effective_date.localeCompare(b.effective_date) || a.id - b.id)[0];
          return [[change].filter(Boolean), []];
        }
        if (sql.includes('FROM students s') && sql.includes('JOIN sessions ses')) {
          const student = state.student;
          const session = state.sessions.get(student.session_id);
          return [[student ? { id: student.id, session_id: student.session_id, session_name: session?.name } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM student_session_changes change') && sql.includes('LEFT JOIN sessions ses')) {
          const change = [...state.changes]
            .filter((row) => row.student_id === Number(params[0]) && row.effective_date <= params[1])
            .sort((a, b) => b.effective_date.localeCompare(a.effective_date) || b.id - a.id)[0];
          if (!change) return [[], []];
          const session = state.sessions.get(change.new_session_id);
          return [[{ ...change, session_name: session?.name || null }], []];
        }
        if (sql.includes('FROM sessions WHERE id IN')) {
          return [params.map((id) => state.sessions.get(Number(id))).filter(Boolean), []];
        }
        if (sql.includes('SELECT canonical_session_id FROM session_aliases')) return [[], []];
        if (sql.includes('FROM student_credit_usage WHERE usage_request_key = ?')) {
          const usage = state.usage.find((row) => row.usage_request_key === params[0]);
          return [[usage ? { ...usage } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM student_credits WHERE id = ?')) {
          const credit = state.credits.find((row) => row.id === Number(params[0]));
          return [[credit ? { ...credit } : undefined].filter(Boolean), []];
        }
        if (sql.includes('FROM student_session_changes WHERE id = ?')) {
          const change = state.changes.find((row) => row.id === Number(params[0]));
          return [[change ? { ...change } : undefined].filter(Boolean), []];
        }
        throw new Error(`Unexpected session/credit query: ${sql}`);
      },
    };
    return connection;
  },
});

const pool = makePool();
const originalLoad = Module._load;
Module._load = function loadWithIsolatedDependencies(request, parent, isMain) {
  if (request === '../config/db' && parent?.filename === servicePath) return pool;
  if (request === './auditService' && parent?.filename === servicePath) {
    return {
      logAudit: async (entry) => {
        if (state.failAudit) throw new Error('simulated audit failure');
        state.audits.push(entry);
        return { id: state.audits.length };
      },
    };
  }
  return Reflect.apply(originalLoad, this, [request, parent, isMain]);
};
const feeService = require('../src/services/feeService');
Module._load = originalLoad;

const reset = () => {
  transactionQueue = Promise.resolve();
  Object.assign(state, {
    student: { id: 501, status: 'active', session_id: 1 },
    sessions: new Map([
      [1, { id: 1, name: 'Ganama' }],
      [2, { id: 2, name: 'Asrii' }],
      [3, { id: 3, name: 'Adaarii' }],
    ]),
    plans: new Map([
      [1, { id: 1, session_id: 1, monthly_amount: 25, valid_from: '2026-01-01' }],
      [2, { id: 2, session_id: 2, monthly_amount: 40, valid_from: '2026-01-01' }],
      [3, { id: 3, session_id: 3, monthly_amount: 10, valid_from: '2026-01-01' }],
    ]),
    changes: [],
    obligations: [],
    credits: [],
    usage: [],
    ledger: [],
    allocations: [],
    payments: [],
    freeRequests: [],
    audits: [],
    failAudit: false,
    failUsageInsert: false,
    failResponseUpdate: false,
  });
};

test.beforeEach(reset);

test('session upgrade starts next month and creates the full new monthly obligation without proration', async () => {
  state.obligations.push({
    id: 1,
    student_id: 501,
    session_id: 1,
    fee_plan_id: 1,
    fee_amount_snapshot: 25,
    expected_amount: 25,
    billing_month: '2026-03',
    status: 'due',
    credit_applied_amount: 0,
  });
  const result = await feeService.scheduleStudentSessionChange(
    { student_id: 501, new_session_id: 2, reason: 'Moved to next session' },
    7,
    '127.0.0.1',
    '2026-03-19'
  );
  assert.equal(result.effective_date, '2026-04-01');
  assert.equal(result.billing_month, '2026-04');
  assert.equal(result.new_fee, 40);
  assert.equal(result.upgrade_difference, 15);
  assert.equal(result.outstanding_difference, 40);
  assert.equal(state.obligations.find((row) => row.billing_month === '2026-03').expected_amount, 25);
  assert.equal(state.obligations.find((row) => row.billing_month === '2026-04').expected_amount, 40);
  assert.equal(state.obligations.find((row) => row.billing_month === '2026-04').session_id, 2);
});

test('downgrade with prepaid excess is blocked instead of double-representing cash as credit', async () => {
  const receipt = { id: 801, amount: 25, receipt_number: 'REC-2026-00801', is_reversed: 0 };
  state.payments.push(receipt);
  state.obligations.push({
    id: 1,
    student_id: 501,
    session_id: 1,
    fee_plan_id: 1,
    fee_plan_valid_from_snapshot: '2026-01-01',
    fee_amount_snapshot: 25,
    expected_amount: 25,
    billing_month: '2026-04',
    status: 'paid',
    settled_payment_id: 801,
    waiver_request_id: null,
    credit_applied_amount: 0,
  });
  state.allocations.push({ payment_id: 801, obligation_id: 1, amount_allocated: 25 });

  await assert.rejects(
    feeService.scheduleStudentSessionChange(
      { student_id: 501, new_session_id: 3, reason: 'Moved to lower session' },
      7,
      '127.0.0.1',
      '2026-03-20'
    ),
    (error) => error.code === 'SESSION_CHANGE_CREDIT_ACCOUNTING_REVIEW'
  );

  assert.equal(state.changes.length, 0);
  assert.equal(state.credits.length, 0);
  assert.equal(state.obligations[0].expected_amount, 25);
  assert.equal(state.obligations[0].status, 'paid');
  assert.deepEqual(state.payments[0], receipt);
  assert.equal(state.usage.length, 0);
});

test('downgrade without prepaid excess is allowed and does not move the student session prematurely', async () => {
  state.obligations.push({
    id: 1,
    student_id: 501,
    session_id: 1,
    fee_plan_id: 1,
    fee_amount_snapshot: 25,
    expected_amount: 25,
    billing_month: '2026-04',
    status: 'due',
    waiver_request_id: null,
    credit_applied_amount: 0,
  });
  const result = await feeService.scheduleStudentSessionChange(
    { student_id: 501, new_session_id: 3, reason: 'Moved to lower session before payment' },
    7,
    '127.0.0.1',
    '2026-03-20'
  );
  assert.equal(result.effective_date, '2026-04-01');
  assert.equal(result.credit_amount, 0);
  assert.equal(state.credits.length, 0);
  assert.equal(state.obligations[0].expected_amount, 10);
  assert.equal(state.student.session_id, 1);
});

test('session-change replay cannot create a second change for the same effective month', async () => {
  state.obligations.push({
    id: 1,
    student_id: 501,
    session_id: 1,
    fee_plan_id: 1,
    fee_amount_snapshot: 25,
    expected_amount: 25,
    billing_month: '2026-04',
    status: 'due',
    credit_applied_amount: 0,
  });
  const input = { student_id: 501, new_session_id: 3, reason: 'Lower session' };
  await feeService.scheduleStudentSessionChange(input, 7, '127.0.0.1', '2026-03-20');
  await assert.rejects(
    feeService.scheduleStudentSessionChange(input, 7, '127.0.0.1', '2026-03-20'),
    (error) => error.code === 'SESSION_CHANGE_ALREADY_SCHEDULED'
  );
  assert.equal(state.changes.length, 1);
  assert.equal(state.credits.length, 0);
});

const seedApplicableCredit = ({ creditAmount = 20, expectedAmount = 25 } = {}) => {
  state.changes.push({
    id: 1,
    student_id: 501,
    previous_session_id: 2,
    new_session_id: 1,
    effective_date: '2026-04-01',
  });
  state.obligations.push({
    id: 1,
    student_id: 501,
    session_id: 1,
    fee_plan_id: 1,
    fee_amount_snapshot: expectedAmount,
    expected_amount: expectedAmount,
    billing_month: '2026-04',
    status: 'due',
    waiver_request_id: null,
    credit_applied_amount: 0,
    session_change_id: 1,
  });
  state.credits.push({
    id: 10,
    student_id: 501,
    original_amount: creditAmount,
    remaining_amount: creditAmount,
    source_session_change_id: 1,
  });
};

test('credit cannot be applied before the effective month', async () => {
  for (const referenceDate of ['2026-03-31', '2026-03-01']) {
    reset();
    seedApplicableCredit();
    await assert.rejects(
      feeService.applyStudentCredit({
        student_id: 501,
        credit_id: 10,
        billing_month: '2026-04',
        usage_request_key: `credit-before-${referenceDate}`,
      }, 7, '127.0.0.1', referenceDate),
      (error) => error.code === 'CREDIT_BILLING_MONTH_FUTURE'
    );
  }
});

test('credit may be applied throughout the effective month', async () => {
  for (const referenceDate of ['2026-04-01', '2026-04-15', '2026-04-30']) {
    reset();
    seedApplicableCredit();
    const result = await feeService.applyStudentCredit({
      student_id: 501,
      credit_id: 10,
      billing_month: '2026-04',
      usage_request_key: `credit-timing-${referenceDate}`,
    }, 7, '127.0.0.1', referenceDate);
    assert.equal(result.amount_used, 20, referenceDate);
  }
});

test('credit cannot be applied after the session-change month', async () => {
  seedApplicableCredit();
  await assert.rejects(
    feeService.applyStudentCredit({
      student_id: 501,
      credit_id: 10,
      billing_month: '2026-04',
      usage_request_key: 'credit-usage-request-0005',
    }, 7, '127.0.0.1', '2026-05-01'),
    (error) => error.code === 'CREDIT_BILLING_MONTH_PAST'
  );
  assert.equal(state.usage.length, 0);
});

test('credit cannot be applied to a month after the session-change month', async () => {
  seedApplicableCredit();
  await assert.rejects(
    feeService.applyStudentCredit({
      student_id: 501,
      credit_id: 10,
      billing_month: '2026-05',
      usage_request_key: 'credit-usage-request-0006',
    }, 7, '127.0.0.1', '2026-03-10'),
    (error) => error.code === 'CREDIT_BILLING_MONTH_MISMATCH'
  );
  assert.equal(state.usage.length, 0);
});

test('credit cannot be applied to a credit owned by another student', async () => {
  seedApplicableCredit();
  state.credits[0].student_id = 999;
  await assert.rejects(
    feeService.applyStudentCredit({
      student_id: 501,
      credit_id: 10,
      billing_month: '2026-04',
      usage_request_key: 'credit-usage-request-0007',
    }, 7, '127.0.0.1', '2026-03-10'),
    (error) => error.code === 'STUDENT_CREDIT_NOT_FOUND'
  );
  assert.equal(state.usage.length, 0);
});

test('credit cannot be applied to an obligation unrelated to its session change', async () => {
  seedApplicableCredit();
  state.obligations[0].session_change_id = 99;
  await assert.rejects(
    feeService.applyStudentCredit({
      student_id: 501,
      credit_id: 10,
      billing_month: '2026-04',
      usage_request_key: 'credit-usage-request-0008',
    }, 7, '127.0.0.1', '2026-04-10'),
    (error) => error.code === 'CREDIT_OBLIGATION_MISMATCH'
  );
  assert.equal(state.usage.length, 0);
});

test('credit cannot be applied where cash is already allocated to the obligation', async () => {
  seedApplicableCredit();
  state.payments.push({ id: 1, is_reversed: 0 });
  state.allocations.push({ payment_id: 1, obligation_id: 1, amount_allocated: 5 });
  await assert.rejects(
    feeService.applyStudentCredit({
      student_id: 501,
      credit_id: 10,
      billing_month: '2026-04',
      usage_request_key: 'credit-usage-request-0009',
    }, 7, '127.0.0.1', '2026-04-10'),
    (error) => error.code === 'CREDIT_OBLIGATION_HAS_CASH'
  );
  assert.equal(state.usage.length, 0);
  assert.equal(state.credits[0].remaining_amount, 20);
});

test('credit application is atomic, cashless, and permanently idempotent', async () => {
  seedApplicableCredit();
  const request = {
    student_id: 501,
    credit_id: 10,
    billing_month: '2026-04',
    usage_request_key: 'credit-usage-request-0001',
  };
  const first = await feeService.applyStudentCredit(request, 7, '127.0.0.1', '2026-04-10');
  const replayAfterMonth = await feeService.applyStudentCredit(request, 7, '127.0.0.1', '2026-06-10');
  const replay = await feeService.applyStudentCredit(request, 7, '127.0.0.1', '2026-04-10');
  assert.equal(first.amount_used, 20);
  assert.equal(first.payment_id, null);
  assert.equal(first.receipt_number, null);
  assert.equal(first.cash_received, 0);
  assert.deepEqual(replayAfterMonth, first);
  assert.deepEqual(replay, first);
  assert.equal(replay.remaining_obligation, 5);
  assert.equal(state.usage.length, 1);
  assert.equal(state.credits[0].remaining_amount, 0);
  assert.equal(state.obligations[0].credit_applied_amount, 20);
  assert.equal(state.obligations[0].status, 'due');
  assert.equal(state.payments.length, 0);
  assert.equal(state.audits.length, 1);
  await assert.rejects(
    feeService.applyStudentCredit({ ...request, billing_month: '2026-05' }, 7, '127.0.0.1', '2026-04-10'),
    (error) => error.code === 'CREDIT_USAGE_PAYLOAD_MISMATCH'
  );
});

test('concurrent credit requests cannot consume the same balance twice', async () => {
  seedApplicableCredit();
  const results = await Promise.allSettled([
    feeService.applyStudentCredit({
      student_id: 501, credit_id: 10, billing_month: '2026-04', usage_request_key: 'credit-usage-request-0002',
    }, 7, '127.0.0.1', '2026-04-10'),
    feeService.applyStudentCredit({
      student_id: 501, credit_id: 10, billing_month: '2026-04', usage_request_key: 'credit-usage-request-0003',
    }, 7, '127.0.0.1', '2026-04-10'),
  ]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.filter((result) => result.status === 'rejected').length, 1);
  assert.equal(state.credits[0].remaining_amount, 0);
  assert.equal(state.usage.length, 1);
  assert.equal(state.obligations[0].credit_applied_amount, 20);
});

test('failed credit application rolls back usage, balance, and obligation atomically', async () => {
  seedApplicableCredit();
  state.failAudit = true;
  await assert.rejects(
    feeService.applyStudentCredit({
      student_id: 501,
      credit_id: 10,
      billing_month: '2026-04',
      usage_request_key: 'credit-usage-request-0004',
    }, 7, '127.0.0.1', '2026-04-10'),
    /simulated audit failure/
  );
  assert.equal(state.usage.length, 0);
  assert.equal(state.credits[0].remaining_amount, 20);
  assert.equal(state.obligations[0].credit_applied_amount, 0);
  assert.equal(state.payments.length, 0);
});

test('a free-student request can be decided only once', async () => {
  state.freeRequests.push({ id: 1, status: 'pending' });

  await feeService.decideFreeStudentRequest(1, 'approved', 7, '127.0.0.1');
  assert.equal(state.freeRequests[0].status, 'approved');

  await assert.rejects(
    feeService.decideFreeStudentRequest(1, 'rejected', 7, '127.0.0.1'),
    (error) => error.code === 'FREE_REQUEST_ALREADY_DECIDED'
  );
  assert.equal(state.freeRequests[0].status, 'approved');
});

test('a free-student decision rolls back when its audit write fails', async () => {
  state.freeRequests.push({ id: 1, status: 'pending' });
  state.obligations.push({ id: 1, expected_amount: 25, status: 'due' });
  state.failAudit = true;

  await assert.rejects(
    feeService.decideFreeStudentRequest(1, 'approved', 7, '127.0.0.1'),
    /simulated audit failure/
  );
  assert.equal(state.freeRequests[0].status, 'pending');
  assert.equal(state.obligations[0].expected_amount, 25);
  assert.equal(state.obligations[0].status, 'due');
});

test('deciding an unknown free-student request is rejected', async () => {
  await assert.rejects(
    feeService.decideFreeStudentRequest(999, 'approved', 7, '127.0.0.1'),
    (error) => error.status === 404
  );
});
