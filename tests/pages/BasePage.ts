import { Page, Locator, expect } from '@playwright/test';

/**
 * Base Page Object Model
 * Contains common functionality shared across all page objects
 */
export abstract class BasePage {
  protected page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Navigate to a specific URL path
   * @param path - The path to navigate to (e.g., '/dashboard')
   */
  async goto(path: string = '/'): Promise<void> {
    await this.page.goto(path);
    await this.waitForPageLoad();
  }

  /**
   * Wait for the page to fully load
   */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get the current page title
   */
  async getTitle(): Promise<string> {
    return await this.page.title();
  }

  /**
   * Get the current page URL
   */
  getCurrentURL(): string {
    return this.page.url();
  }

  /**
   * Check if an element is visible
   * @param selector - The CSS selector or locator
   * @param timeout - Optional timeout in milliseconds
   */
  async isVisible(selector: string | Locator, timeout: number = 5000): Promise<boolean> {
    try {
      const locator = typeof selector === 'string' ? this.page.locator(selector) : selector;
      await expect(locator).toBeVisible({ timeout });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Wait for an element to be visible
   * @param selector - The CSS selector or locator
   * @param timeout - Optional timeout in milliseconds
   */
  async waitForElement(selector: string | Locator, timeout: number = 10000): Promise<Locator> {
    const locator = typeof selector === 'string' ? this.page.locator(selector) : selector;
    await expect(locator).toBeVisible({ timeout });
    return locator;
  }

  /**
   * Click on an element after ensuring it's visible
   * @param selector - The CSS selector or locator
   * @param timeout - Optional timeout in milliseconds
   */
  async click(selector: string | Locator, timeout: number = 10000): Promise<void> {
    const locator = await this.waitForElement(selector, timeout);
    await locator.click();
  }

  /**
   * Fill a text input field
   * @param selector - The CSS selector or locator
   * @param text - The text to fill
   * @param timeout - Optional timeout in milliseconds
   */
  async fill(selector: string | Locator, text: string, timeout: number = 10000): Promise<void> {
    const locator = await this.waitForElement(selector, timeout);
    await locator.fill(text);
  }

  /**
   * Take a screenshot for debugging
   * @param name - Optional name for the screenshot
   */
  async screenshot(name?: string): Promise<Buffer> {
    const screenshotName = name ? `${name}.png` : `screenshot-${Date.now()}.png`;
    return await this.page.screenshot({ path: screenshotName, fullPage: true });
  }
}