/**
 * TC002 - Create New Project  (REFACTORED as the model test)
 * ==========================================================
 *
 * This test is intended to be the template every future test copies. The
 * refactor is not just a bug fix — it demonstrates the patterns that keep a
 * suite maintainable and trustworthy at scale.
 *
 * WHAT CHANGED, AND WHY (summary — details are inline below):
 *
 *  1. Fixtures instead of manual construction.
 *     Was: `const homePage = new HomePage(page)` + inline page wiring.
 *     Now: page objects and the data factory are injected. Zero boilerplate.
 *
 *  2. Locators/actions moved into ProjectPage (Page Object Model).
 *     Was: getByRole(...).fill(...) and the Create button lived in the spec.
 *     Now: the spec expresses intent; the page object owns the DOM.
 *
 *  3. Deterministic assertion instead of an 8-selector fallback loop.
 *     Was: a loop that accepted ANY header as success → false positives.
 *     Now: assert the EXACT project we created is visible. Cannot pass wrong.
 *
 *  4. No hard-coded waits.
 *     Was: `await page.waitForTimeout(2000)` (flakiness + wasted time).
 *     Now: web-first assertions auto-wait for the real condition.
 *
 *  5. Parallel-safe, self-cleaning test data.
 *     Was: `Date.now()` names (collide under load) with no cleanup.
 *     Now: dataFactory issues collision-proof names and cleans up in teardown.
 *
 *  6. test.step for reporting instead of console.log noise.
 *     Was: ~20 console.log lines scattered through the test.
 *     Now: named steps that show up as a readable tree in the Playwright
 *     report and the trace viewer, with no manual logging.
 *
 *  7. Assertions fail; they don't warn.
 *     Was: `if (filledValue !== projectName) console.warn(...)` then pass.
 *     Now: a mismatch is a hard failure (moved into ProjectPage).
 */

import { test, expect } from '../fixtures/test-fixtures';

// storageState is applied globally in playwright.config.ts, so the per-spec
// `test.use({ storageState: 'state.json' })` is redundant and has been removed.
// WHY: one source of truth for auth; specs shouldn't re-declare global config.

test('TC002 - Create New Project', async ({ homePage, projectPage, dataFactory }) => {
  // 1. Reserve collision-proof test data.
  //    WHY: `reserveProjectName()` combines a worker id + a UUID so two
  //    parallel workers can never generate the same name in the same
  //    millisecond (the flaw in the old `Date.now()` approach). It also
  //    registers the name for automatic cleanup after the test.
  const projectName = dataFactory.reserveProjectName('TC002');

  // 2. Navigate. (Page object owns the URL + load wait.)
  await test.step('Navigate to home page', async () => {
    await homePage.navigate();
  });

  // 3. Create the project via the page object's high-level action.
  //    WHY test.step: this shows as a single, named node in the HTML report
  //    and trace, so a failure points to exactly which business step broke —
  //    far more useful than scanning console.log output.
  await test.step(`Create project "${projectName}"`, async () => {
    await projectPage.createProject(projectName);
  });

  // 4. Verify the EXACT project we created is visible.
  //    WHY: deterministic, specific assertion. It cannot pass for a different
  //    project, cannot pass on a stray generic header, and needs no fallback
  //    chain. This is the single most important correctness fix.
  await test.step('Verify project was created', async () => {
    await projectPage.expectProjectCreated(projectName);
  });
});

/**
 * OPTIONAL — a second scenario the model enables almost for free, showing how
 * cheap it now is to add TC100-style coverage. (Left commented so the file
 * stays focused on the required scenario; uncomment to include.)
 *
 * test('TC002a - Create Project requires a name', async ({ homePage, projectPage }) => {
 *   await homePage.navigate();
 *   await projectPage.openCreateProjectForm();
 *   // Attempt to submit empty — expect a validation message (page-object owned).
 *   await expect(projectPage.getValidationError()).toBeVisible();
 * });
 */
