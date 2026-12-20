const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const Module = require('node:module');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const bcrypt = require('bcrypt');

const execFileAsync = promisify(execFile);
const serverRoot = path.resolve(__dirname, '..');

test('login returns the same message for an unknown user and a wrong password', async () => {
  const authServicePath = path.resolve(serverRoot, 'src/services/authService.js');
  const knownHash = bcrypt.hashSync('correct-password', 4);
  const fakePool = {
    async query(sql, params = []) {
      if (sql.includes('FROM users WHERE username = ?')) {
        if (params[0] === 'known-user') {
          return [[{
            id: 1,
            username: 'known-user',
            password_hash: knownHash,
            role: 'teacher',
            status: 'active',
            failed_attempts: 0,
            locked_until: null,
          }], []];
        }
        return [[], []];
      }
      if (sql.startsWith('UPDATE users')) return [{ affectedRows: 1 }, []];
      throw new Error(`Unexpected query in login test: ${sql}`);
    },
  };

  const originalLoad = Module._load;
  Module._load = function loadIsolatedAuthDependencies(request, parent, isMain) {
    if (request === '../config/db' && parent?.filename === authServicePath) return fakePool;
    if (request === './auditService' && parent?.filename === authServicePath) {
      return { logAudit: async () => ({ id: 1 }) };
    }
    return Reflect.apply(originalLoad, this, [request, parent, isMain]);
  };

  let authService;
  try {
    authService = require(authServicePath);
  } finally {
    Module._load = originalLoad;
  }

  const unknownUser = await authService.login('does-not-exist', 'whatever').catch((error) => error);
  const wrongPassword = await authService.login('known-user', 'wrong-password').catch((error) => error);

  assert.equal(unknownUser.status, 401);
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownUser.message, 'Invalid username or password');
  assert.equal(wrongPassword.message, unknownUser.message);
  assert.doesNotMatch(unknownUser.message, /remaining|attempt/i);
});

test('login rate limiter returns 429 after the allowed number of attempts', async () => {
  const express = require('express');
  const { loginLimiter } = require('../src/middleware/rateLimiters');

  const app = express();
  app.post('/api/auth/login', loginLimiter, (req, res) => res.json({ ok: true }));

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();

  try {
    const statuses = [];
    for (let i = 0; i < 21; i += 1) {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      statuses.push(res.status);
      if (res.status === 429) {
        const body = await res.json();
        assert.equal(body.success, false);
        assert.match(body.message, /too many requests/i);
      }
    }
    assert.deepEqual(statuses.slice(0, 20), Array(20).fill(200));
    assert.equal(statuses[20], 429);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('production error responses hide internal messages but still log the real error', () => {
  const errorHandler = require('../src/middleware/errorHandler');
  const previousEnv = process.env.NODE_ENV;
  const previousConsoleError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);

  const makeRes = () => ({
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  });

  try {
    process.env.NODE_ENV = 'production';
    const internal = new Error('Access denied for user root: secret-password');
    const res = makeRes();
    errorHandler(internal, {}, res, () => {});

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, 'Internal Server Error');
    assert.doesNotMatch(JSON.stringify(res.body), /Access denied|secret-password|root/);
    assert.equal(logged.length, 1);
    assert.equal(logged[0][1], internal);

    // Client errors keep their safe, explicit message.
    const clientRes = makeRes();
    errorHandler({ status: 400, message: 'Invalid input' }, {}, clientRes, () => {});
    assert.equal(clientRes.statusCode, 400);
    assert.equal(clientRes.body.message, 'Invalid input');
  } finally {
    process.env.NODE_ENV = previousEnv;
    console.error = previousConsoleError;
  }
});

test('server refuses to start when JWT_SECRET is shorter than 32 characters', async () => {
  await assert.rejects(
    execFileAsync(process.execPath, ['src/index.js'], {
      cwd: serverRoot,
      env: { ...process.env, JWT_SECRET: 'too-short', PORT: '0' },
      timeout: 15000,
    }),
    (error) => {
      assert.notEqual(error.code, 0);
      assert.match(String(error.stderr), /JWT_SECRET must be set and at least 32 characters/);
      return true;
    }
  );
});
