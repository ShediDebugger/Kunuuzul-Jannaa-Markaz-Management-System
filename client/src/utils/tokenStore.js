const TOKEN_KEY = 'kjm_token';

// The auth token lives in sessionStorage: closing the tab/browser logs the user out.
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

export const setToken = (token) => sessionStorage.setItem(TOKEN_KEY, token);

export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);

// One-time cleanup of tokens stored by older versions in localStorage.
try {
  localStorage.removeItem(TOKEN_KEY);
} catch {
  // Storage may be unavailable (private mode); nothing to clean up then.
}
