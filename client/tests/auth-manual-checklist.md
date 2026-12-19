# Auth and error handling - manual checklist

Run the app (`cd client && npm run dev`) with the API running and check each item:

- [ ] **Login storage:** after login, `kjm_token` is in Session Storage only. Local Storage has no `kjm_token`. Language (`kjm_language`) and calendar (`kjm_calendar`) remain in Local Storage.
- [ ] **Legacy token:** with an old `kjm_token` in Local Storage, reload once; the key is deleted from Local Storage.
- [ ] **Tab close:** close the tab (or the browser) and reopen the app - login is required again.
- [ ] **401:** with a valid page open, expire the token (e.g. restart with a different `JWT_SECRET` or delete the session entry) and trigger any API call. The token is cleared and the browser goes to `/login?redirect=<current page>` once. After logging in, you return to that page.
- [ ] **No loop:** opening `/login` directly with an invalid stored token does not redirect again.
- [ ] **Login failure:** a wrong username or password shows the error on the login page and does not redirect.
- [ ] **403:** a request that returns 403 keeps the session (still logged in) and the thrown error has `status === 403`; the affected screen can render `<NoAccess />` (no page currently wires it, to avoid changing layouts).
- [ ] **Private photos:** a student/guardian photo still loads for an authorized user, and a 401 while loading it follows the same redirect as any other request.
