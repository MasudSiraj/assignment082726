# QA Assessment — Solution Summary

**Author:** Masud Siraj
**Scope:** Refactor TC002 into a model test, add the framework's most critical
missing abstractions, and design a parallel-safe test-data strategy.

---

## 1. Overall approach and key decisions

I treated this as three connected problems, not three isolated tasks. TC002 is
brittle *because* the framework is missing abstractions, and the framework is
missing abstractions *because* there's no test-data strategy. Fixing them
together is what turns one broken test into a template the team can scale from.

### 1.1 TC002 — from brittle script to model test

The original TC002 had five categories of problems. Each is fixed and commented
inline in the refactored spec; the summary:

| Problem in the original | Why it's dangerous | Fix |
|---|---|---|
| **8-selector fallback loop that accepts *any* `header`** | **False positive** — the test passes even when the wrong project (or a parallel worker's project) is shown. A green test that isn't verifying anything is worse than no test. | One deterministic assertion on the **exact** project name (`ProjectPage.expectProjectCreated`). |
| `await page.waitForTimeout(2000)` | Hard-coded sleep: flaky (too short under load) and slow (wasted when fast). The #1 cause of flaky UI tests. | Web-first assertions that auto-wait for the real condition. |
| Locators + form logic inline in the spec | Violates Page Object Model; a UI change breaks every spec individually. | Moved into `ProjectPage`. |
| `console.log` × ~20 | Noise, no structure, invisible in the HTML report/trace. | `test.step()` named steps → readable report tree + trace nodes. |
| `if (value !== expected) console.warn()` then pass | The test *knows* it's wrong and passes anyway. | Assertions now **fail**, moved into the page object. |

**Key decision:** I did not just patch the bugs. The prompt explicitly asks for
*reusable patterns, not just fixes*, so every fix was implemented as an
abstraction the next test inherits for free.

### 1.2 The 2–3 most critical missing abstractions

I prioritized the abstractions that make **TC100 (a test written months from
now)** cheap and safe to write:

1. **Custom fixtures (`tests/fixtures/test-fixtures.ts`) — highest impact.**
   Every test manually did `new HomePage(page)`. Fixtures dependency-inject
   ready-to-use page objects, an API client, and the data factory. This is the
   backbone: it removes per-test boilerplate, centralizes construction, and is
   the correct home for parallel-safe data lifecycle. This is the DI pattern
   (PicoContainer/Spring in the Java world) applied via Playwright's native
   fixture system.

2. **A proper page object for the create-project flow (`ProjectPage.ts`).**
   The form was inlined in the spec. Extracting it restores the Page Object
   Model and gives future project tests a stable, reusable surface.

3. **A test-data factory + API client (`TestDataFactory.ts`, `ProjectApi.ts`).**
   See §1.3 — this is both an abstraction and the test-data strategy.

Each is implemented, type-checks cleanly under `strict`, and is commented with
the reasoning.

### 1.3 Test-data strategy (parallel-safe)

`playwright.config.ts` sets `fullyParallel: true`, so the strategy must assume
concurrent workers.

- **Collision-proof naming.** The original `Date.now()` collides when two
  workers hit the same millisecond. `TestDataFactory.reserveProjectName()`
  builds `label-w{workerIndex}-{uuid8}`: the worker index isolates parallel
  workers and the UUID guarantees uniqueness within a worker across retries and
  reruns.
- **Seed preconditions via API, not UI.** Tests that merely *need a project to
  exist* create it through `ProjectApi`, which is fast, reliable, and keeps the
  test focused on the one behavior it verifies. TC002 is the deliberate
  exception — it *tests* creation, so it uses the UI.
- **Per-test ownership + automatic cleanup.** The factory is a **test-scoped
  fixture** that tracks what each test created and deletes it in teardown. Because
  the fixture calls `cleanupAll()` after `use`, cleanup runs **even when the test
  fails**.
- **Cleanup is best-effort and never throws.** A cleanup failure is recorded as
  a test annotation, not raised — so it can't turn a passing test red or mask a
  failing test's real cause. Deletes tolerate 404 (idempotent).

---

## 2. What I'd build next (with more time)

In priority order:

1. **Wire `ProjectApi` to the real endpoints and add contract checks.** The
   endpoint paths (`/api/projects`) are assumptions (§3). Confirm them and add a
   lightweight schema assertion so data seeding fails loudly if the contract
   drifts.
2. **A fixture for API-seeded preconditions** (e.g. `seededProject`) so a test
   that needs an existing project gets one injected with zero setup lines —
   demonstrating the "TC100 is trivial to write" goal end to end.
3. **Negative/edge coverage for project creation** (empty name, duplicate name,
   max length). The refactored `ProjectPage` already exposes the granular
   actions needed; I stubbed one example at the bottom of the spec.
4. **Reporting & CI polish:** enable `trace: 'on-first-retry'` in CI (already
   present), publish the HTML report as a pipeline artifact, and add a
   `test.step`-aware failure annotation convention across the suite.
5. **A `test.beforeEach` navigation default** for suites where every test starts
   on the home page, removing the one remaining repeated line.
6. **ESLint + Prettier + a `typecheck` npm script** so static quality is
   enforced automatically in CI, not by review alone.
7. **Deduplicate `getBaseURL`.** It's defined in both `playwright.config.ts`
   and `config/environments.ts`. Collapse to the single `config/environments.ts`
   source of truth. I left the duplication untouched to keep the diff focused on
   the assessment's three tasks.

---

## 3. Assumptions

- **No live app.** Per the README, nothing runs; this is static/design work.
  The code is written to compile and to be correct by construction (it
  type-checks cleanly under TypeScript `strict`), but I could not execute it.
- **API shape.** `ProjectApi` assumes `POST /api/projects {name}` returns
  `{id, name}` and `DELETE /api/projects/{id}` exists. These are isolated in one
  file so wiring the real API later is a one-file change.
- **Auth reuse.** The API client reuses `state.json` from `global-setup`, i.e.
  the API and UI act as the same authenticated user. This assumes the app's API
  accepts the same session/cookie auth the browser uses.
- **Accessible names exist.** Role-based locators assume the app exposes
  accessible names ("Project Name", "Create", the created project's heading).
  If not, the fix is to request stable `data-testid` hooks from developers —
  itself a quality-by-design improvement I'd raise.
- **`workerIndex` for isolation.** I rely on Playwright's `testInfo.workerIndex`
  as the parallel-isolation key, which is stable within a run.

---

## 4. Files changed / added

**Refactored**
- `tests/specs/TC002-create-project.spec.ts` — rewritten as the model test.

**New**
- `tests/fixtures/test-fixtures.ts` — custom fixtures (DI for page objects, API, data factory).
- `tests/pages/ProjectPage.ts` — page object for the create-project flow.
- `tests/utils/TestDataFactory.ts` — parallel-safe data creation + cleanup.
- `tests/api/ProjectApi.ts` — API client for seeding/teardown.

**Unchanged (included for a complete, runnable tree)**
- `BasePage.ts`, `HomePage.ts`, `config/*`, `support/*`, `utils/helpers.ts`,
  `playwright.config.ts`, `package.json`.

> Note: `example.spec.ts` and `TC001` were left as-is; the brief scoped the work
> to TC002 + framework + data. TC001 would benefit from the same fixture/step
> treatment and is an easy follow-up.
