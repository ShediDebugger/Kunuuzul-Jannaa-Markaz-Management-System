import assert from 'node:assert/strict';
import test from 'node:test';

const makeStorage = () => {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
    clear: () => items.clear(),
  };
};

globalThis.sessionStorage = makeStorage();
globalThis.localStorage = makeStorage();

// Simulate an old session that stored the token in localStorage.
localStorage.setItem('kjm_token', 'legacy-token');
localStorage.setItem('kjm_language', 'ar');
localStorage.setItem('kjm_calendar', 'hijri');

const { getToken, setToken, clearToken } = await import('../src/utils/tokenStore.js');

test('the legacy localStorage token is removed on startup', () => {
  assert.equal(localStorage.getItem('kjm_token'), null);
});

test('language and calendar preferences stay in localStorage', () => {
  assert.equal(localStorage.getItem('kjm_language'), 'ar');
  assert.equal(localStorage.getItem('kjm_calendar'), 'hijri');
});

test('the auth token is stored in sessionStorage only and can be cleared', () => {
  assert.equal(getToken(), null);

  setToken('token-1');
  assert.equal(sessionStorage.getItem('kjm_token'), 'token-1');
  assert.equal(localStorage.getItem('kjm_token'), null);

  clearToken();
  assert.equal(getToken(), null);
  assert.equal(sessionStorage.getItem('kjm_token'), null);
});
