const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const authorizationPath = path.resolve(__dirname, '../src/middleware/authorization.js');
const {
  canRole,
  canParentAccessStudent,
  canStudentAccessSelf,
  canTeacherAccessSection,
  canRoleAccessReceptionReports,
  canSupporterAccessStudentData,
} = require(authorizationPath);

test('unknown username login is rejected before authentication succeeds', async () => {
  const dbPath = path.resolve(__dirname, '../src/config/db.js');
  const authPath = path.resolve(__dirname, '../src/services/authService.js');
  require(dbPath);
  require.cache[dbPath].exports = { query: async () => [[]] };
  delete require.cache[authPath];
  const authService = require(authPath);
  await assert.rejects(() => authService.login('unknown-user', 'incorrect-password', '127.0.0.1'), (error) => error.status === 401);
});

test('wrong password login is rejected', async () => {
  const dbPath = path.resolve(__dirname, '../src/config/db.js');
  const authPath = path.resolve(__dirname, '../src/services/authService.js');
  const bcrypt = require('bcrypt');
  const passwordHash = await bcrypt.hash('correct-password', 4);
  require(dbPath);
  require.cache[dbPath].exports = { query: async () => [[{
    id: 1,
    username: 'test-user',
    password_hash: passwordHash,
    role: 'admin',
    status: 'active',
    failed_attempts: 0,
    locked_until: null,
  }]] };
  delete require.cache[authPath];
  const authService = require(authPath);
  await assert.rejects(() => authService.login('test-user', 'wrong-password', '127.0.0.1'), (error) => error.status === 401);
});

test('frontend API has no authentication mock fallback', () => {
  const apiPath = path.resolve(__dirname, '../../client/src/services/api.js');
  const source = fs.readFileSync(apiPath, 'utf8');
  assert.doesNotMatch(source, /Demo login successful|demo_jwt_token|storedUser\s*\|\|\s*mockUsers\[0\]|handleMockFallback|mockUsers/);
  assert.match(source, /throw error;/);
});

test('frontend API fails closed for backend unavailable and HTTP errors', () => {
  const apiPath = path.resolve(__dirname, '../../client/src/services/api.js');
  const source = fs.readFileSync(apiPath, 'utf8');
  assert.doesNotMatch(source, /handleMockFallback|demo_jwt_token|mockUsers/);
  assert.match(source, /throw error;/);
  assert.match(source, /if \(!response\.ok\)/);
});

test('parent cannot access another family student', () => {
  assert.equal(canParentAccessStudent(5, 5), true);
  assert.equal(canParentAccessStudent(5, 99), false);
});

test('student can access only the linked student identity', () => {
  assert.equal(canStudentAccessSelf(6, 6), true);
  assert.equal(canStudentAccessSelf(6, 2), false);
});

test('student cannot use protected write capabilities', () => {
  assert.equal(canRole('student', 'attendance.write'), false);
  assert.equal(canRole('student', 'quran.write'), false);
  assert.equal(canRole('student', 'grades.write'), false);
  assert.equal(canRole('student', 'payments.record'), false);
});

test('teacher cannot access an unassigned section', () => {
  assert.equal(canTeacherAccessSection(3, 3, 'active'), true);
  assert.equal(canTeacherAccessSection(3, 9, 'active'), false);
  assert.equal(canTeacherAccessSection(3, 3, 'inactive'), false);
});

test('reception cannot access financial reports', () => {
  assert.equal(canRoleAccessReceptionReports('reception'), false);
  assert.equal(canRoleAccessReceptionReports('admin'), true);
});

test('supporter cannot access student personal data', () => {
  assert.equal(canSupporterAccessStudentData(), false);
});

test('direct teacher service guards are implemented', () => {
  const attendanceSource = fs.readFileSync(path.resolve(__dirname, '../src/services/attendanceService.js'), 'utf8');
  const gradeSource = fs.readFileSync(path.resolve(__dirname, '../src/services/gradeService.js'), 'utf8');
  const quranSource = fs.readFileSync(path.resolve(__dirname, '../src/services/quranProgressService.js'), 'utf8');
  assert.match(attendanceSource, /Teacher is not assigned to this section/);
  assert.match(gradeSource, /Student is outside the teacher assigned sections/);
  assert.match(quranSource, /Student is outside the teacher assigned sections/);
});

test('fee plan views allow admin and cashier while edits remain admin-only', () => {
  const feeRoute = fs.readFileSync(path.resolve(__dirname, '../src/routes/feeRoutes.js'), 'utf8');
  const reportRoute = fs.readFileSync(path.resolve(__dirname, '../src/routes/reportRoutes.js'), 'utf8');
  assert.match(feeRoute, /router\.get\(\s*['"]\/plans['"]\s*,\s*authorize\(['"]admin['"],\s*['"]cashier['"]\)/);
  assert.match(feeRoute, /router\.post\(\s*['"]\/plans['"]\s*,\s*authorize\(['"]admin['"]\)/);
  assert.match(reportRoute, /router\.get\(['"]\/dashboard['"],\s*authorize\(['"]admin['"]\)/);
});

test('student route and sidebar expose management only to approved roles', () => {
  // Route permissions moved from App.jsx to a single role-navigation config.
  const navPath = path.resolve(__dirname, '../../client/src/config/roleNavigation.js');
  const navSource = fs.readFileSync(navPath, 'utf8');
  const allowedRoutes = (role) => {
    const match = navSource.match(new RegExp(`${role}: \\{[\\s\\S]*?allowedRoutes: \\[([\\s\\S]*?)\\]`));
    assert.ok(match, `${role} config must exist`);
    return match[1];
  };

  for (const role of ['admin', 'reception', 'teacher', 'cashier']) {
    assert.match(allowedRoutes(role), /'\/students'/, `${role} may read the student list`);
  }
  for (const role of ['parent', 'student', 'supporter']) {
    assert.doesNotMatch(allowedRoutes(role), /'\/students'/, `${role} must not open student management`);
  }

  // Management actions are still limited to admin and reception (Sidebar now
  // reads menu items from the same config).
  const sidebarSource = fs.readFileSync(path.resolve(__dirname, '../../client/src/components/Sidebar.jsx'), 'utf8');
  assert.match(sidebarSource, /getMenuItems\(user\.role\)/);
  const pageSource = fs.readFileSync(
    path.resolve(__dirname, '../../client/src/pages/students/StudentsPage.jsx'), 'utf8'
  );
  assert.match(pageSource, /canManageStudents: hasRole\('admin', 'reception'\)/);
  assert.doesNotMatch(navSource.match(/teacher: \{[\s\S]*?menu: \[([\s\S]*?)\],\s*allowedRoutes/)[1], /'\/students'/);
});

test('dashboard source uses real report fields and no fabricated totals', () => {
  const dashboard = fs.readFileSync(path.resolve(__dirname, '../../client/src/pages/DashboardPage.jsx'), 'utf8');
  const report = fs.readFileSync(path.resolve(__dirname, '../src/services/reportService.js'), 'utf8');
  assert.doesNotMatch(dashboard, /248|142,500|31,200|active_teachers\.?.*'—'/);
  assert.match(dashboard, /api\.reports\.getDashboard/);
  assert.match(report, /active_teachers|monthly_income|recent_activities|current_academic_year/);
  assert.match(report, /const nextMonthStart = `DATE_ADD\(\$\{monthStart\}, INTERVAL 1 MONTH\)`/);
  assert.match(report, /date < \$\{nextMonthStart\}/);
});

test('API client sends the Bearer token header', () => {
  const api = fs.readFileSync(path.resolve(__dirname, '../../client/src/services/api.js'), 'utf8');
  assert.match(api, /Authorization:\s*`Bearer /);
});

test('restricted route declarations exclude reception and supporter from wrong records', () => {
  const reportRoute = fs.readFileSync(path.resolve(__dirname, '../src/routes/reportRoutes.js'), 'utf8');
  const supporterRoute = fs.readFileSync(path.resolve(__dirname, '../src/routes/supporterRoutes.js'), 'utf8');
  assert.doesNotMatch(reportRoute, /supporter.*reception|reception.*supporter/);
  assert.doesNotMatch(supporterRoute, /achievements.*reception|reception.*achievements/);
});
