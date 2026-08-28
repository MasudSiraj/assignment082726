import { chromium, FullConfig } from '@playwright/test';
import fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

async function globalTeardown(config: FullConfig) {
  console.log('[TEARDOWN] Starting cleanup');

  // Check if we have saved authentication state
  if (!fs.existsSync('state.json')) {
    console.log('[TEARDOWN] No authentication state found, skipping cleanup');
    return;
  }

  // Launch browser to clear session data
  const browser = await chromium.launch({
    headless: !process.argv.includes('--headed')
  });
  const context = await browser.newContext({ storageState: 'state.json' });
  const page = await context.newPage();

  try {
    // Clear all cookies and storage
    await context.clearCookies();
    
    // Clear local and session storage
    await page.evaluate(() => {
      if (typeof localStorage !== 'undefined') {
        localStorage.clear();
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.clear();
      }
    });

    console.log('[TEARDOWN] Session data cleared');
  } catch (error) {
    console.error('[TEARDOWN] Error during cleanup:', error);
    // Don't throw - teardown failures shouldn't break the test run
  } finally {
    await browser.close();
    
    // Remove the saved state file
    if (fs.existsSync('state.json')) {
      fs.unlinkSync('state.json');
      console.log('[TEARDOWN] Removed authentication state file');
    }
  }
}

export default globalTeardown;
