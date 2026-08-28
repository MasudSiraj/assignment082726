/**
 * Test Helper Utilities
 * Common helper functions for test execution
 */

import { Page } from '@playwright/test';

/**
 * Log debug information about the current page state
 * @param page - The Playwright page object
 * @param context - Context description for the log
 */
export const debugPageState = async (page: Page, context: string): Promise<void> => {
  const url = page.url();
  const title = await page.title();
  const bodyText = await page.locator('body').textContent();
  
  // Get some structural information about the page
  const headingCount = await page.locator('h1, h2, h3, h4, h5, h6').count();
  const buttonCount = await page.locator('button').count();
  const linkCount = await page.locator('a').count();
  const formCount = await page.locator('form').count();
  
  const pageStructure = {
    headings: headingCount,
    buttons: buttonCount,
    links: linkCount,
    forms: formCount
  };
  
  const bodyPreview = bodyText?.substring(0, 200) + '...';
  
  console.log(`[DEBUG] PAGE STATE - ${context}`);
  console.log(`  URL: ${url}`);
  console.log(`  Title: ${title}`);
  console.log(`  Structure: ${JSON.stringify(pageStructure)}`);
  console.log(`  Body preview: ${bodyPreview}`);
};