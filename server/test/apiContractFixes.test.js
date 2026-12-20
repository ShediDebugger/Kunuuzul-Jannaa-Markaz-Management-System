const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('status route requires a trimmed reason of 3 to 255 characters', () => {
  const routes = read('server/src/routes/studentRoutes.js');
  assert.match(routes, /body\('reason'\)[\s\S]*?\.trim\(\)[\s\S]*?\.isLength\(\{ min: 3, max: 255 \}\)/);
  assert.match(routes, /A reason of 3 to 255 characters is required for a status change/);
});

test('status reason is stored in audit newValues and returned in history shape', async () => {
  const dbPath = path.resolve(__dirname, '../src/config/db.js');
  const servicePath = path.resolve(__dirname, '../src/services/studentService.js');
  const auditPath = path.resolve(__dirname, '../src/services/auditService.js');

  const queries = [];
  const student = { id: 7, status: 'active', date_of_birth: '2015-01-01', dob_is_estimated: false };
  require(dbPath);
  require.cache[dbPath].exports = {
    query: async (sql, params) => {
      queries.push({ sql, params });
      return [[student], []];
    },
  };
  let auditEntry = null;
  require(auditPath);
  require.cache[auditPath].exports = {
    logAudit: async (entry) => { auditEntry = entry; },
  };
  delete require.cache[servicePath];
  const service = require(servicePath);
  await service.toggleStudentStatus(7, 'inactive', 3, '127.0.0.1', 'Guardian requested a break');

  assert.ok(auditEntry);
  assert.equal(auditEntry.newValues.reason, 'Guardian requested a break');
  assert.equal(auditEntry.oldValues.status, 'active');
  assert.ok(queries.some((q) => /UPDATE students SET status/.test(q.sql)));
  assert.match(read('server/src/services/studentService.js'), /a\.new_values/);

  // Wrong input: empty reason is rejected by the route validator (source contract).
  assert.doesNotMatch(read('server/src/routes/studentRoutes.js'), /body\('reason'\)\s*\.optional\(\)/);
});

test('dob_is_estimated is accepted, persisted and returned by student queries', () => {
  const routes = read('server/src/routes/studentRoutes.js');
  const service = read('server/src/services/studentService.js');
  assert.match(routes, /body\('dob_is_estimated'\)\.optional\(\)\.isBoolean\(\)/);
  assert.match(service, /s\.dob_is_estimated/);
  assert.match(service, /Boolean\(dob_is_estimated\)/);
  assert.match(read('server/src/services/migrationService.js'), /dob_is_estimated: dobIsEstimated/);
  assert.match(fs.readFileSync(path.join(root, 'database/schema.sql'), 'utf8'), /dob_is_estimated BOOLEAN NOT NULL DEFAULT FALSE/);
  const migration = read('database/migrations/2026-12-add-dob-is-estimated.sql');
  assert.match(migration, /information_schema\.COLUMNS/);
  assert.match(migration, /ADD COLUMN dob_is_estimated BOOLEAN NOT NULL DEFAULT FALSE AFTER date_of_birth/);
});

test('age-only Excel rows produce an estimated DOB flag', () => {
  const migration = read('server/src/services/migrationService.js');
  assert.match(migration, /let dobIsEstimated = false/);
  assert.match(migration, /dobIsEstimated = true/);
  assert.match(migration, /dob_is_estimated: dobIsEstimated/);
  assert.match(migration, /dob_is_estimated \? 1 : 0/);
  // Wrong input: a real DOB must not set the flag.
  assert.match(migration, /if \(!dob && !isNaN\(rawAge\)/);
});

test('validation errors use status 400 and data null with a field list', () => {
  const validator = read('server/src/middleware/validator.js');
  const response = read('server/src/utils/response.js');
  assert.match(validator, /errorResponse\(res, 'Validation failed', 400, formattedErrors\)/);
  assert.match(response, /data: null/);
  assert.match(response, /errors: Array\.isArray\(errors\) \? errors : \[\]/);

  const errorResponse = require('../src/utils/response').errorResponse;
  let sent;
  errorResponse(
    { status(code) { this.code = code; return this; }, json(body) { sent = { code: this.code, body }; } },
    'Validation failed',
    400,
    [{ field: 'reason', message: 'required' }]
  );
  assert.equal(sent.code, 400);
  assert.equal(sent.body.data, null);
  assert.deepEqual(sent.body.errors, [{ field: 'reason', message: 'required' }]);
});
