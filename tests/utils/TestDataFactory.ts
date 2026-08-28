/**
 * TestDataFactory
 * ---------------
 * WHY THIS FILE EXISTS:
 *
 * The original test generated data with `Date.now()` and never cleaned it up:
 *
 *     const projectName = `${prefix} ${Date.now()}`;   // collision-prone
 *
 * Two problems at scale:
 *   1. COLLISIONS under parallel execution. `fullyParallel: true` is set, so
 *      multiple workers run at once. Two workers hitting the same millisecond
 *      produce the same name → tests interfere, causing confusing, flaky
 *      failures that are almost impossible to reproduce.
 *   2. NO CLEANUP. Every run leaves orphaned projects behind, polluting the
 *      environment, skewing later assertions, and eventually breaking tests
 *      that assume a clean slate.
 *
 * This factory fixes both. It is injected per-test as a fixture, hands out
 * collision-proof names, tracks everything it creates, and cleans up in
 * teardown — automatically, and without letting a cleanup failure mask a real
 * test result.
 *
 * DESIGN NOTE — why a class, injected per test:
 *   A per-test instance means each test owns exactly the entities it created.
 *   Cleanup is therefore scoped to the test and runs even when the test fails
 *   (the fixture calls cleanupAll() after `use`, in the teardown phase).
 */

import { TestInfo } from '@playwright/test';
import { randomUUID } from 'crypto';
import { ProjectApi } from '../api/ProjectApi';

export class TestDataFactory {
  // Entities this test created, so we can delete them precisely in teardown.
  private readonly createdProjectIds: string[] = [];

  constructor(
    private readonly projectApi: ProjectApi,
    private readonly testInfo: TestInfo,
  ) {}

  /**
   * Produce a collision-proof, human-readable project name.
   * @param label - short context label (e.g. the test id "TC002")
   *
   * WHY this shape: `${label}-${workerIndex}-${shortUuid}`
   *   - label        → so a human scanning the environment knows which test
   *                    created it.
   *   - workerIndex  → guarantees isolation between parallel workers even if
   *                    two start at the same instant.
   *   - short uuid   → guarantees uniqueness within a worker across retries
   *                    and repeated runs. UUID, not Date.now(), because a
   *                    timestamp is not unique under concurrency.
   *
   * The returned name is NOT yet created in the system — it is "reserved" for
   * the test to use however it needs (via UI in TC002, or via API seeding).
   */
  reserveProjectName(label: string): string {
    const workerIndex = this.testInfo.workerIndex;
    const shortUuid = randomUUID().slice(0, 8);
    return `${label}-w${workerIndex}-${shortUuid}`;
  }

  /**
   * Seed a project directly via API and register it for cleanup.
   * @returns the created project's id and name
   *
   * WHY seed via API rather than the UI:
   *   Most tests need a project to *exist* as a precondition; they are not
   *   testing project creation itself. Creating that precondition through the
   *   UI is slow, flaky, and couples unrelated tests to the create-project
   *   screen. Seeding via API is fast, reliable, and keeps each test focused
   *   on the one thing it actually verifies. (TC002 is the exception — it
   *   tests creation, so it uses the UI on purpose.)
   */
  async createProject(label: string): Promise<{ id: string; name: string }> {
    const name = this.reserveProjectName(label);
    const project = await this.projectApi.createProject(name);
    this.trackProject(project.id);
    return { id: project.id, name };
  }

  /**
   * Register an entity created by other means (e.g. via the UI in TC002) so
   * the factory still cleans it up.
   * WHY expose this: even UI-created data should be torn down. TC002 can call
   * this with the id returned from the UI flow to get automatic cleanup.
   */
  trackProject(projectId: string): void {
    this.createdProjectIds.push(projectId);
  }

  /**
   * Delete everything this test created. Called automatically in teardown.
   *
   * WHY best-effort, never throwing:
   *   Teardown must not turn a passing test red, nor mask a failing test's real
   *   cause. Each deletion is guarded; failures are collected and logged as a
   *   warning via testInfo annotations, not thrown. Cleanup is important but it
   *   is not the assertion under test.
   *
   * WHY reverse order:
   *   If entities had dependencies (e.g. a resource inside a project), deleting
   *   in reverse creation order removes children before parents. Harmless here,
   *   correct as the model grows.
   */
  async cleanupAll(): Promise<void> {
    const failures: string[] = [];

    for (const id of [...this.createdProjectIds].reverse()) {
      try {
        await this.projectApi.deleteProject(id);
      } catch (err) {
        // Collect, don't throw — see WHY above.
        failures.push(`${id}: ${(err as Error).message}`);
      }
    }

    if (failures.length > 0) {
      // Surface cleanup problems in the report without failing the test.
      this.testInfo.annotations.push({
        type: 'cleanup-warning',
        description: `Failed to delete ${failures.length} project(s): ${failures.join('; ')}`,
      });
    }
  }
}
