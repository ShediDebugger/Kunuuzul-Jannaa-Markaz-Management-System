# Project Rules For Every Task

Agents: read and follow this file at the start of every task.

- New branch per task from the latest branch. Never push to `main`. Small commits with clear messages.
- Never put real student data, photos, `.env` files or tokens in the repo or in output. Never run anything against `kjm_system`. Use disposable databases whose names end in `_test`.
- Never weaken, skip or delete a test to make it pass. The only known failures are the 2 credit tests (retired by policy). Any other new failure is a stop-and-report.
- **Money is a stop-gate.** Do not change fee, payment, receipt or credit logic or tables unless the task says so. Schema proposals go only in `database/proposed/` until the reviewer approves. If a business rule is unclear, read `docs/fees-policy.md` and stop and report instead of guessing.
- Frontend: design tokens only; logical utilities only (`ms-`, `me-`, `start-`, `end-`); no text hard-coded (keys in en, om, ar, in the module's own namespace); never `brand-500/600` or `neutral-400/500` for text; every list and form has loading, empty, error and success states; never request what a role can't read; never show another role's data; unauthorized screens use `NoAccess`.
- After each task run server tests, client tests and the client build.
- **Report format, 30 lines maximum:** branch and commits; what changed (bullets); tests and build, before and after; new translation strings; gaps and things you were unsure about; stop-gates hit. Save the long version to `docs/reports/<branch>.md`.