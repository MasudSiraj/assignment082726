import { chromium, FullConfig } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import { getBaseURL } from '../config/environments';
import { getUserCredentials } from '../config/users';

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

async function globalSetup(config: FullConfig) {
  // Get environment and base URL
  const env = process.env.PLAYWRIGHT_ENV;
  if (!env) {
    throw new Error('PLAYWRIGHT_ENV environment variable is required. Set it to: dev, staging, or prod');
  }
  const baseURL = getBaseURL(env);

  // Get user credentials using the centralized configuration
  const testUser = process.env.TEST_USER || 'user1';
  const { email, password, user } = getUserCredentials(testUser);

  console.log(`[SETUP] Global Setup: Logging in as ${email} (${user.name})`);

  // Launch browser for setup (respect headed mode from command line)
  const browser = await chromium.launch({
    headless: !process.argv.includes('--headed')
  });
  const page = await browser.newPage();

  try {
    // Navigate to signin page
    await page.goto(`${baseURL}/signin`);
    
    // Perform login
    await page.getByText('Log in').click();
    await page.getByRole('textbox', { name: 'Email address' }).fill(email);
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('textbox', { name: 'Password' }).fill(password);
    await page.getByRole('button', { name: 'Continue' }).click();
    
    // Wait for successful login - try multiple possible post-login URL patterns
    const postLoginPatterns = [
      '**/dashboard',
      '**/home', 
      '**/',
      '**/projects',
      '**/construct'
    ];
    
    let loginSuccessful = false;
    for (const pattern of postLoginPatterns) {
      try {
        await page.waitForURL(pattern, { timeout: 3000 });
        console.log(`[SUCCESS] Login successful - navigated to pattern: ${pattern}`);
        loginSuccessful = true;
        break;
      } catch (e) {
        // Try next pattern
      }
    }
    
    if (!loginSuccessful) {
      // Fallback: just wait for network to settle and check we're not on signin
      console.log('[WARNING] URL pattern matching failed, using fallback detection');
      await page.waitForLoadState('networkidle', { timeout: 10000 });
      const currentURL = page.url();
      if (currentURL.includes('/signin') || currentURL.includes('/login')) {
        throw new Error(`Login appears to have failed - still on login page: ${currentURL}`);
      }
      console.log(`[SUCCESS] Login appears successful - current URL: ${currentURL}`);
    }
    
    // Navigate to home page if not already there
    await page.goto(`${baseURL}/`);
    
    // Wait for home page to load
    await page.waitForLoadState('networkidle');
    
    // Save the authenticated session state
    await page.context().storageState({ path: 'state.json' });
    
    console.log(`[SUCCESS] Global Setup: Successfully logged in and saved authentication state for ${email}`);
    
  } catch (error) {
    console.error(`[ERROR] Global Setup failed for ${email}:`, error);
    throw error;
  } finally {
    await browser.close();
  }
}

export default globalSetup;