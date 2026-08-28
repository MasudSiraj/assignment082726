/**
 * ProjectApi
 * ----------
 * A thin API client used for TEST DATA setup and teardown — not for testing
 * the API itself.
 *
 * WHY THIS FILE EXISTS:
 *   Task 3 (test-data strategy) needs a way to create and delete projects
 *   without driving the UI. This client is that seam. It authenticates once,
 *   reuses the same storage state the UI tests use, and exposes the minimal
 *   create/delete operations the TestDataFactory needs.
 *
 * WHY it uses Playwright's APIRequestContext:
 *   Playwright ships a first-class HTTP client that can load the SAME
 *   storageState (cookies/tokens) produced by global-setup. That means the API
 *   client is authenticated as the same user as the browser tests, with no
 *   duplicate login logic. It also runs in-process — fast, no extra deps.
 *
 * NOTE: endpoint paths (`/api/projects`) are assumptions — the codebase isn't
 * connected to a live app. They are isolated here so that wiring them to the
 * real API later is a one-file change. See README_SOLUTION.md → Assumptions.
 */

import { request, APIRequestContext } from '@playwright/test';

export class ProjectApi {
  private constructor(private readonly ctx: APIRequestContext) {}

  /**
   * Factory that builds an authenticated API context.
   * WHY a static async factory (not a constructor): constructing the
   * APIRequestContext is async, and constructors can't be async. This keeps
   * the client fully ready-to-use once created.
   */
  static async create(): Promise<ProjectApi> {
    const baseURL = ProjectApi.resolveBaseURL();

    const ctx = await request.newContext({
      baseURL,
      // Reuse the authenticated session captured by global-setup, so the API
      // acts as the same logged-in user as the browser — no second login.
      storageState: 'state.json',
      extraHTTPHeaders: {
        Accept: 'application/json',
      },
    });

    return new ProjectApi(ctx);
  }

  /**
   * Resolve the base URL from the same env var the Playwright config uses,
   * so API and UI always target the same environment.
   */
  private static resolveBaseURL(): string {
    const env = process.env.PLAYWRIGHT_ENV;
    switch (env) {
      case 'dev':
        return 'https://dev-app.techcorp.com';
      case 'staging':
        return 'https://staging-app.techcorp.com';
      case 'prod':
        return 'https://app.techcorp.com';
      default:
        throw new Error(
          `PLAYWRIGHT_ENV must be dev|staging|prod (got: ${env ?? 'undefined'})`,
        );
    }
  }

  /**
   * Create a project via API for use as a test precondition.
   */
  async createProject(name: string): Promise<{ id: string; name: string }> {
    const res = await this.ctx.post('/api/projects', {
      data: { name },
    });

    if (!res.ok()) {
      throw new Error(
        `Failed to create project "${name}": ${res.status()} ${res.statusText()}`,
      );
    }

    const body = await res.json();
    return { id: body.id, name: body.name ?? name };
  }

  /**
   * Delete a project by id. Used in test cleanup.
   * WHY it tolerates 404: if the entity is already gone (e.g. the test itself
   * deleted it, or a prior partial cleanup ran), that is success from the
   * caller's point of view — cleanup is idempotent.
   */
  async deleteProject(id: string): Promise<void> {
    const res = await this.ctx.delete(`/api/projects/${id}`);

    if (!res.ok() && res.status() !== 404) {
      throw new Error(
        `Failed to delete project ${id}: ${res.status()} ${res.statusText()}`,
      );
    }
  }

  /**
   * Release the API context. Called in the worker fixture's teardown.
   */
  async dispose(): Promise<void> {
    await this.ctx.dispose();
  }
}
