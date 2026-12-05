# 010 — Real-backend tests (finishing the `it.todo`)

## Goal

Replace the `it.todo` placeholder with tests that run against the real
backend: register a fresh user through the app's own functions, check the
real responses against our types and error mapping, and delete the user
afterwards with `DELETE /users/me`. They run separately
(`pnpm test:integration`) so `pnpm test` stays fast and backend-free.

## Decisions

- The developer rebuilds the backend (container predated the delete endpoint
  and the V4 migration); the agent doesn't run backend commands.
- Scope: register (incl. duplicate email / username → field mapping),
  login (incl. wrong password → wrong-credentials mapping), logout.
- Cleanup deletes the user via `apiRequest("/users/me", { method: "DELETE" })`
  in the test; no app-level `deleteAccount()` until a feature needs it.
- Vitest projects: `unit` (fake `http://api.test`, fetch-stub cleanup,
  excludes `*.integration.test.ts`) and `integration` (`VITE_API_URL` from
  `.env`, like `pnpm dev`).
- `pnpm test:integration` listed in CLAUDE.md §9, not in the Step 4 verify
  list (needs the backend running).

## Files

| Action | Path | Reason |
| --- | --- | --- |
| modify | `vite.config.ts` | `unit` / `integration` projects |
| modify | `package.json` | `test` / `test:watch` → unit; `test:integration` |
| create | `src/api/auth.integration.test.ts` | real-backend tests + cleanup |
| modify | `src/api/auth.test.ts` | remove the `it.todo` |
| modify | `src/types/api.ts` | 4 new backend error codes |
| modify | `CLAUDE.md` | §9 command |
| modify | `project.md` | Testing row, decision |

## API (verified in `../backend/src/main/java/com/eventhub/eventapp/`)

- `DELETE /users/me` `{ password }` — `user/controller/UserController.java`, `user/service/UserService.java`, `user/dto/DeleteAccountRequestDTO.java`
- `POST /auth/register`, `/auth/login`, `/auth/logout` — `auth/controller/AuthController.java`
- Error codes — `common/exception/ErrorCode.java`

## How to verify

- `pnpm test` → unit tests only, no todo, backend not needed.
- Backend rebuilt → `pnpm test:integration` passes; no `it-…` user left in Adminer.
- Backend stopped → `pnpm test:integration` fails fast with "Backend not reachable".
