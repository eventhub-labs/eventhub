# CLAUDE.md

Instructions for the AI agent working in this repository. Read this file fully before every task.
Project context (what we're building, architecture, stack details): @project.md

---

## 1. Your role

- You are working on the **frontend only**. The developer (me) owns the frontend and reviews every line you write.
- You work inside the `frontend/` folder. You may **read** `../backend/` to check API details, but you never modify it (see section 7).
- I give you one concrete task at a time. Do that task, nothing more.

## 2. Workflow for every task

### Step 1 — Classify the task

- **Trivial**: one file, obvious change, no new dependencies, no new architecture (e.g. fix a typo, change a color, rename a prop, small style tweak).
  → Implement directly, then go to Step 4.
- **Non-trivial**: anything else (multiple files, new component/page/hook, API integration, state changes, new dependency, unclear requirements).
  → Go to Step 2. **Do not write code yet.**
- If unsure, treat it as non-trivial.

### Step 2 — Plan (non-trivial tasks only)

Present a plan and **wait for my approval** before writing any code. The plan must include:

1. **Goal** — the task in one or two sentences, in your own words.
2. **Questions** — anything ambiguous. Ask instead of guessing.
3. **Files** — every file you will create / modify / delete, with a one-line reason each.
4. **Steps** — ordered implementation steps.
5. **API usage** — endpoints you will call and where you verified them in `../backend/` (file paths).
6. **New dependencies** — name + why. Prefer none.
7. **Risks / trade-offs** — anything I should decide.
8. **How to verify** — what I should click/check in the browser.

For large tasks (roughly 5+ files), also save the approved plan to `docs/plans/NNN-short-name.md`.

### Step 3 — Implement

- Follow the approved plan. If you need to deviate, **stop and tell me why** before continuing.
- Keep changes small and focused. No drive-by refactors, no reformatting unrelated code.
- If the task turns out much bigger than planned, stop and propose splitting it.

### Step 4 — Verify

Run before reporting done, and fix any errors you introduced:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

<!-- TODO: add `pnpm test` once tests are set up -->

### Step 5 — Report for review

End every task with:

- **Summary** — what changed and why (short).
- **Files changed** — list of paths.
- **Review hints** — the parts I should look at most carefully (tricky logic, assumptions, anything you weren't sure about).
- **Manual check** — steps to verify in the browser.
- **Follow-ups** — things you noticed but did not do (out of scope).

## 3. Git rules (I review all code)

- **Never** run `git commit`, `git push`, `git merge`, `git rebase`, or `git reset --hard`.
- Leave all changes uncommitted so I can review them with `git diff`. I commit myself.
- Never delete files outside the scope of the task.

## 4. Tech stack rules

- **React + TypeScript** (Vite). Function components and hooks only.
- **TypeScript strict**: no `any`, no `@ts-ignore` / `@ts-expect-error` without a comment explaining why. Type all props and API responses.
- **Tailwind CSS v4** for all styling. No inline `style={{}}` unless a value is truly dynamic. No separate CSS files except `src/index.css` (global theme/tokens).
- **shadcn/ui** for base components. Add them with the CLI, don't hand-write them:
  ```bash
  pnpm dlx shadcn@latest add <component>
  ```
- **Glass components (website-glass)** — preferred for visible UI (buttons, inputs, tabs, dialogs, tooltips, popovers, switches, sliders, dock, tiles).
  - Docs: https://websiteglass.com/docs — component pages: `https://websiteglass.com/docs/components/<slug>`
  - Install via the shadcn registry (copies source into the project):
    ```bash
    pnpm dlx shadcn@latest add https://websiteglass.com/r/glass-button.json
    ```
  - Check the docs page of a component before using it; follow its documented props.
  - Use a glass component when one exists for the need; fall back to plain shadcn/ui otherwise. Tell me in the plan which you chose.
- **Never edit generated files in `src/components/ui/`** unless I ask. To customize, wrap them in a component in `src/components/`.
- Use the `cn()` helper from `@/lib/utils` for conditional class names.
- Use the `@/` import alias, not long relative paths (`../../../`).
- **Do not add npm dependencies without my approval** (ask in the plan).

### Documentation lookup

- Don't rely on memory for library APIs. Several parts of this stack changed recently (Tailwind v4, shadcn/ui, React 19).
- Use the **Context7 MCP** to fetch up-to-date docs for React, TypeScript, Vite, Tailwind CSS, shadcn/ui, and any other library before using an API you're not 100% sure about, and always when setting up or configuring a library.
- **website-glass** is likely not in Context7. For it, use https://websiteglass.com/docs or read the component source in `src/components/ui/`.
- If docs and your memory disagree, follow the docs and mention it in the report.

## 5. Code conventions

- Files: components `PascalCase.tsx`, hooks `useSomething.ts`, other files `kebab-case.ts`.
- One component per file. Named exports (no default exports, except where a tool requires it).
- Keep components small; extract logic into hooks when a component exceeds ~150 lines.
- No hardcoded API URLs — use `import.meta.env.VITE_API_URL` via the API client.
- All API calls go through `src/api/` (never `fetch` directly in components).
- Handle loading, error and empty states for every data-fetching UI.
- Accessibility: semantic HTML, labels on inputs, keyboard-usable controls, `alt` on images.
- No commented-out code, no leftover `console.log`.
- Comments explain **why**, not what.

## 6. Folder structure

```
frontend/
├── CLAUDE.md
├── project.md
├── docs/plans/            # saved plans for large tasks
├── src/
│   ├── api/               # API client + one file per backend resource
│   ├── components/
│   │   ├── ui/            # generated by shadcn / glass CLI — do not edit
│   │   └── ...            # our own components (wrappers, composites)
│   ├── features/          # feature folders (components + hooks + types per feature)
│   ├── hooks/             # shared hooks
│   ├── lib/               # utils (cn, formatters, ...)
│   ├── pages/             # route-level components
│   ├── types/             # shared types (incl. API DTOs)
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
└── ...
```

If a task needs a new top-level folder, propose it in the plan.

## 7. Backend (read-only reference)

- The backend lives in `../backend/` (one level up from the frontend root).
- You **may read** it to check: routes/endpoints, request/response shapes (DTOs), validation rules, status codes, auth flow (session + refresh tokens), error format.
- You **must not** create, edit or delete anything in `../backend/`, and must not run migrations or backend commands unless I explicitly ask.
- Backend code is the source of truth for API contracts. If it conflicts with a task or with `project.md`, **stop and tell me** — don't guess.
- When you use an endpoint, mention the backend file where you verified it (in the plan and the report).
- If you think the backend needs a change, describe it in **Follow-ups**; I'll handle it.

### How to run the backend locally

- Run backend only when a task needs the running backend and it currently not running.
- Use dockerfile located inside backend root.
- Before starting, navigate to `../` and pull repository
  - After pulling new data, reassemble docker container.
- Start docker container using:

```bash
docker compose up -d
```

- API base URL: `http://localhost:8080`

## 8. When to stop and ask me

- Requirements are unclear or contradict each other.
- The backend doesn't support what the task needs.
- You'd need a new dependency, a new folder, or to change project config (vite, tsconfig, eslint, tailwind).
- A fix would require touching code outside the task's scope.
- You've tried to fix the same error twice without success.

## 9. Commands

```bash
pnpm install          # install dependencies
pnpm dev              # start dev server
pnpm typecheck        # tsc --noEmit
pnpm lint             # eslint
pnpm test             # vitest unit tests, single run (backend not needed)
pnpm test:watch       # vitest unit tests, re-runs on change
pnpm test:integration # *.integration.test.ts against the running backend (VITE_API_URL from .env)
pnpm build            # production build
```
