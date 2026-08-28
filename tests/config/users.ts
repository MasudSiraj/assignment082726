/**
 * User Configuration
 * Manages test user credentials and selection
 */

export interface TestUser {
  id: string;
  name: string;
  emailVar: string;
  passwordVar: string;
  description: string;
}

export const testUsers: Record<string, TestUser> = {
  user1: {
    id: 'user1',
    name: 'Test User 1',
    emailVar: 'TEST_USER1_EMAIL',
    passwordVar: 'TEST_USER1_PASSWORD', 
    description: 'Primary automated test account (testuser1@example.com)'
  },
  user2: {
    id: 'user2',
    name: 'Test User 2',
    emailVar: 'TEST_USER2_EMAIL',
    passwordVar: 'TEST_USER2_PASSWORD',
    description: 'Secondary automated test account (testuser2@example.com)'
  },
  default: {
    id: 'default',
    name: 'Legacy User',
    emailVar: 'TEST_EMAIL',
    passwordVar: 'TEST_PASSWORD',
    description: 'Legacy single-user configuration for backward compatibility'
  }
};

export const getUserCredentials = (userId: string = 'user1'): { email: string; password: string; user: TestUser } => {
  const user = testUsers[userId];
  if (!user) {
    throw new Error(`Invalid user ID: ${userId}. Must be one of: ${Object.keys(testUsers).join(', ')}`);
  }

  const email = process.env[user.emailVar];
  const password = process.env[user.passwordVar];

  if (!email || !password) {
    throw new Error(`${user.emailVar} and ${user.passwordVar} environment variables are required for user: ${userId}`);
  }

  return { email, password, user };
};