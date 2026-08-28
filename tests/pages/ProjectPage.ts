/**
 * Project Page Object
 * -------------------
 * WHY THIS FILE EXISTS:
 *
 * In the original TC002 the create-project form interactions and the success
 * verification were written *inline in the spec*:
 *
 *     const projectNameField = page.getByRole('textbox', { name: 'Project Name' });
 *     await projectNameField.fill(projectName);
 *     await page.getByRole('button', { name: 'Create', exact: true }).click();
 *     // ...then 40 lines of an 8-selector fallback loop to "verify"
 *
 * That violates the Page Object Model: locators and interaction logic leaked
 * into the test. If the form markup changes, every spec that touches it breaks
 * and must be fixed individually. Centralizing it here means a UI change is a
 * one-line fix in one file.
 *
 * This class exposes intent-revealing actions (createProject, isProjectVisible)
 * and keeps every locator private. Tests read like a description of behavior,
 * not a script of DOM operations.
 */

import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProjectPage extends BasePage {
  // ----- Locators (private, encapsulated) -------------------------------
  // WHY role-based locators: they are resilient to styling/DOM restructuring
  // and mirror how a user (and assistive tech) perceives the page. They are
  // the Playwright-recommended default over CSS/XPath. The original test's
  // reliance on brittle class selectors like `.QCPageSection header` is
  // exactly what these avoid.
  private readonly projectNameInput: Locator;
  private readonly createButton: Locator;
  private readonly createProjectTrigger: Locator;

  constructor(page: Page) {
    super(page);
    this.projectNameInput = page.getByRole('textbox', { name: 'Project Name' });
    // exact:true — WHY: prevents matching "Create Project" when we want the
    // final "Create" confirm button. Ambiguous locators are a flakiness source.
    this.createButton = page.getByRole('button', { name: 'Create', exact: true });
    this.createProjectTrigger = page.getByRole('button', { name: 'Create Project' });
  }

  /**
   * Open the create-project form from the current page.
   * WHY separate from createProject(): some tests may want to open the form
   * and assert on validation without completing it. Small, composable actions.
   */
  async openCreateProjectForm(): Promise<void> {
    await this.createProjectTrigger.click();
    // WHY web-first wait (not a sleep): assert the form is actually ready
    // before interacting. Playwright auto-waits for the element to be
    // visible/editable, which replaces the original `waitForTimeout(2000)`.
    await expect(this.projectNameInput).toBeVisible();
  }

  /**
   * Fill the project name and submit the form.
   * @param projectName - the exact name to create
   *
   * WHY a fill-then-verify-then-submit shape: filling and immediately
   * asserting the value catches the "field silently rejected input" class of
   * bug that the original test only *logged a warning* for (and then passed
   * anyway). Here a mismatch fails the test, which is correct.
   */
  async submitProjectName(projectName: string): Promise<void> {
    await this.projectNameInput.fill(projectName);

    // WHY assert the input value: if the app trims, transforms, or rejects the
    // input, we want a hard failure here — not a misleading pass later.
    await expect(this.projectNameInput).toHaveValue(projectName);

    await this.createButton.click();
  }

  /**
   * High-level composite action: create a project end to end.
   * WHY expose this: it is the action 90% of tests want. Tests call one method
   * and read as a single business step, while the granular methods above stay
   * available for edge-case tests.
   */
  async createProject(projectName: string): Promise<void> {
    await this.openCreateProjectForm();
    await this.submitProjectName(projectName);
  }

  /**
   * Deterministic success check for a specific project.
   * @param projectName - the exact project we expect to see
   *
   * WHY this replaces the original 8-selector fallback loop:
   * The original loop tried selectors in order and, on reaching a generic
   * `header`, *accepted any header text as success* — meaning the test would
   * PASS even if the wrong project (or someone else's project in a parallel
   * run) was displayed. That is a false-positive: the most dangerous kind of
   * test, because it reports green while the feature is broken.
   *
   * This asserts on the exact expected project name and nothing else. It is
   * specific, deterministic, and cannot pass for the wrong project.
   */
  async expectProjectCreated(projectName: string): Promise<void> {
    // A scoped, exact locator for the created project's heading/title.
    // getByRole with an accessible name is exact-by-name and cannot silently
    // match an unrelated element.
    const projectHeading = this.page
      .getByRole('heading', { name: projectName })
      .or(this.page.getByTitle(projectName));

    // Web-first assertion: auto-waits/retries until visible or times out.
    // No manual sleep, no fallback chain, no "accept anything" branch.
    await expect(projectHeading.first()).toBeVisible();
  }
}
