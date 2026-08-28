/**
 * Environment Configuration
 * Centralizes all environment-specific settings for the Playwright test suite
 */

export interface Environment {
  name: string;
  baseURL: string;
  description: string;
}

export const environments: Record<string, Environment> = {
  dev: {
    name: 'Development',
    baseURL: 'https://dev-app.techcorp.com',
    description: 'Development environment for testing new features'
  },
  staging: {
    name: 'Staging', 
    baseURL: 'https://staging-app.techcorp.com',
    description: 'Staging environment with dedicated test accounts - recommended for automated testing'
  },
  prod: {
    name: 'Production',
    baseURL: 'https://app.techcorp.com',
    description: 'Production environment - use with extreme caution'
  }
};

export const getEnvironment = (env: string): Environment => {
  const environment = environments[env];
  if (!environment) {
    throw new Error(`Invalid environment: ${env}. Must be one of: ${Object.keys(environments).join(', ')}`);
  }
  return environment;
};

export const getBaseURL = (env: string): string => {
  return getEnvironment(env).baseURL;
};