# Task Report: Project Rules and Safety Backup

## Branch and commits

- Task branch: `chore/project-rules-2026-12-20`, created in a separate worktree from the latest committed local branch, `docs/fees-schema` at `2b34604`.
- Task commit: `72a149c` adds the root agent rules and this execution report; the report hash reference is recorded in a follow-up documentation commit.
- Safety backup: pushed `fix/contract-tests` at `ff2487f` and tag `backup-2026-12-20` at the same commit.
- Pull request: [#1](https://github.com/ShediDebugger/Kunuuzul-Jannaa-Markaz-Management-System/pull/1), from `fix/contract-tests` to `main`.

## Changes

- Added root `AGENTS.md` with the supplied project rules and an instruction for agents to read it at the start of every task.
- Did not modify application code, translations, tests, fee/payment logic, or schema.
- Preserved the original worktree; it had 42 changed paths before this task.
- The repository was already public. The requested branch scan found no tracked media, student-data files, `.env`, or key files; `server/.env.example` contains a placeholder only.

## Tests and build

| Check | Before | After |
| --- | --- | --- |
| Server tests | 47 total; 20 pass; 27 fail | 47 total; 20 pass; 27 fail |
| Client tests | 17 pass; 0 fail | 17 pass; 0 fail |
| Client production build | Pass | Pass |

The server failures were present before this documentation change. Beyond the two retired credit cases, failures include fee API/role contract mismatches, missing exports/files, and session-change service API mismatches. No tests were skipped, weakened, or removed. The wider suite must be reviewed before subsequent code lanes; this task did not attempt to repair it.

## Translations

- None added; no UI text changed.

## Gaps and uncertainties

- The requested `fix/contract-tests` branch is not the latest tip: it is an ancestor of the current committed `docs/fees-schema` tip, which is three commits newer (`d4c7bbf`, `83a38b2`, `2b34604`). The PR intentionally uses the branch specified in the request and does not include those later fees-policy, billing-month, and schema-proposal commits or any uncommitted work.
- The task text references lane scopes “below,” but no platform or remaining-pages task details were present. No parallel implementation lanes were started.
- The long report path uses nested branch components: `docs/reports/chore/project-rules-2026-12-20.md`.

## Stop-gates

- Server suite has 27 baseline failures beyond the two listed retired credit tests. Stop before unrelated implementation lanes until these are triaged; do not change tests to hide them.
- `main` branch protection could not be enabled: current GitHub account has push but not admin permission. Repository settings still show no branch protection. An owner/admin must require pull requests.
- Fees/schema work remains reviewer-gated by policy; no SQL was applied and no money logic was changed.