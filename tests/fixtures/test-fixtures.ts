/**
 * Custom Test Fixtures
 * ---------------------
 * WHY THIS FILE EXISTS (the single most important abstraction added):
 *
 * In the original framework every spec repeated the same boilerplate:
 *
 *     const homePage = new HomePage(page);
 *     await homePage.navigate();
 *     // ...then manually new-up every other page object as needed
 *
 * That is duplicated setup, it couples every test to construction details,
 * and it does not scale: when TC100 is written months from now, the author
 * has to remember the exact wiring. Playwright's fixture system solves this
 * by dependency-injecting ready-to-use page objects and services into each
 * test. The test just asks for what it needs by name and Playwright builds it.
 *
 * This is the equivalent of Dependency Injection in a Java framework
 * (PicoContainer / Spring): the test declares its dependencies, the framework
 * provides them, and construction lives in exactly one place.
 *
 * Fixtures are also worker-aware and automatically torn down, which is what
 * makes them the right home for parallel-safe test data (see dataFactory).
 */

import { test as base } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { ProjectPage } from '../pages/ProjectPage';
import { TestDataFactory } from '../utils/TestDataFactory';
import { ProjectApi } from '../api/ProjectApi';

/**
 * The shape of everything our custom fixtures inject into a test.
 * Adding a new page object here makes it available to every test with
 * zero per-test boilerplate.
 */
type TestFixtures = {
  homePage: HomePage;
  projectPage: ProjectPage;
  dataFactory: TestDataFactory;
};

type WorkerFixtures = {
  projectApi: ProjectApi;
};

/**
 * Extend Playwright's base test with our fixtures.
 * Tests import { test, expect } from this file instead of '@playwright/test'.
 */
export const test = base.extend<TestFixtures, WorkerFixtures>({
  // ----- Page object fixtures (test-scoped) -----------------------------
  // Each is built fresh per test from the already-authenticated `page`
  // (storageState is applied globally in playwright.config.ts), so tests
  // never re-do construction or navigation wiring.

  homePage: async ({ page }, use) => {
    // WHY: constructing here removes `new HomePage(page)` from every spec.
    await use(new HomePage(page));
  },

  projectPage: async ({ page }, use) => {
    // WHY: the create-project form logic used to live inline in TC002.
    // It now lives in ProjectPage and is injected ready to use.
    await use(new ProjectPage(page));
  },

  // ----- Test data factory (test-scoped) --------------------------------
  // WHY test-scoped, not worker-scoped: each test gets its own factory that
  // tracks the entities IT created, so cleanup is automatic and isolated.
  // The `use` call sits between setup and teardown — anything after `use`
  // runs as teardown even if the test fails, which guarantees cleanup.
  dataFactory: async ({ projectApi }, use, testInfo) => {
    const factory = new TestDataFactory(projectApi, testInfo);

    await use(factory);

    // TEARDOWN: always runs, even on test failure. Cleanup is best-effort
    // and never throws, so a cleanup problem cannot mask the real test result.
    await factory.cleanupAll();
  },

  // ----- API client (worker-scoped) -------------------------------------
  // WHY worker-scoped ({ scope: 'worker' }): one authenticated API client is
  // reused across every test on a worker instead of rebuilt per test. API
  // clients are stateless and expensive to authenticate, so sharing per
  // worker is both correct and faster. Worker scope still keeps parallel
  // workers fully isolated from one another.
  projectApi: [
    async ({}, use) => {
      const api = await ProjectApi.create();
      await use(api);
      await api.dispose();
    },
    { scope: 'worker' },
  ],
});

// Re-export expect so specs have a single import source for both.
export { expect } from '@playwright/test';
