import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Home Page Object Model
 * Handles interactions with the main landing/dashboard page
 */
export class HomePage extends BasePage {
  // Selectors
  private readonly navigationDrawer = 'nav[class*="QCDrawer"]';
  private readonly createProjectButton = 'button:has-text("Create Project")';
  private readonly pageTitle = 'h1, h2, h3';
  private readonly companyName = 'text=TechCorp';

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to the home page
   */
  async navigate(): Promise<void> {
    await this.goto('/');
  }

  /**
   * Wait for the home page to load completely
   */
  async waitForHomePageLoad(): Promise<void> {
    await this.waitForPageLoad();
    
    // Check for various indicators that the page loaded successfully
    const contentIndicators = [
      this.navigationDrawer,
      this.companyName,
      'text=Application',
      'text=Updates',
      this.pageTitle,
      'button',
      'a[href]'
    ];

    let pageLoaded = false;
    for (const indicator of contentIndicators) {
      if (await this.isVisible(indicator, 2000)) {
        console.log(`[SUCCESS] Home page loaded - found: ${indicator}`);
        pageLoaded = true;
        break;
      }
    }

    if (!pageLoaded) {
      const bodyText = await this.page.locator('body').textContent();
      const url = this.getCurrentURL();
      console.log(`[ERROR] Home page load verification failed. Current URL: ${url}`);
      console.log(`[ERROR] Page content preview: ${bodyText?.substring(0, 200)}...`);
      throw new Error('Home page did not load expected content');
    }
  }

  /**
   * Check if the navigation drawer is visible
   */
  async hasNavigationDrawer(): Promise<boolean> {
    return await this.isVisible(this.navigationDrawer);
  }

  /**
   * Click the Create Project button
   */
  async clickCreateProject(): Promise<void> {
    await this.click(this.createProjectButton);
  }

  /**
   * Get the main page heading text
   */
  async getHeadingText(): Promise<string> {
    const heading = this.page.locator(this.pageTitle).first();
    return await heading.textContent() || '';
  }

  /**
   * Check if user is properly logged in (not on signin page)
   */
  async isLoggedIn(): Promise<boolean> {
    const url = this.getCurrentURL();
    const isNotOnLoginPage = !url.includes('/signin') && !url.includes('/login');
    
    // Additional check: look for login-specific elements that shouldn't be present
    const hasLoginButton = await this.isVisible('text="Log in"', 1000);
    const hasEmailField = await this.isVisible('input[type="email"], [name="email"]', 1000);
    
    return isNotOnLoginPage && !hasLoginButton && !hasEmailField;
  }

  /**
   * Verify the page title doesn't indicate an error
   */
  async verifyNoErrors(): Promise<void> {
    const title = await this.getTitle();
    if (title.includes('404') || title.includes('Error')) {
      throw new Error(`Error detected in page title: ${title}`);
    }
  }
}