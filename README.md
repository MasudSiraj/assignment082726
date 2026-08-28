# QA Assessment - Playwright Test Automation

You're establishing quality practices and test automation for a young project.  This codebase represents a first-pass attempt Typescript- and Playwright-based test automation framework that we would like you to get more production ready.


## Instructions

**This is a code review and design exercise.**

The codebase is not connected to a live application, so you won't be able to run tests. Focus on
static analysis, code quality, and architectural design.

You will be provided with a zip file containing several files (including this README) representing a test automation environment.


**Submitting Your Work**
Once completed, email the files you changed to the recruiter you are working with.

Be sure to include:
- All modified files (TC002, any page objects, new utilities, etc.)
- Your summary documentation
- Any new files you created


## The Assessment

**Your job: Make TC002 production-ready AND set up the framework for scale.**

1. Refactor TC002 as a model test.
   - Refactor logic into proper framework patterns
   - Fix flakiness and brittleness
   - Make this test a model for future tests
   - Document your changes with inline comments explaining why you made the change
2. Build up the framework
   - Identify the 2-3 most critical abstractions missing in the existing code
   - Implement or propose these patterns with code examples
   - Focus on what future tests will need – make it easier to write TC100 a few months from now
   - Document what you would build next if you had more time
3. Design and implement test data strategy
   - Propose how tests should create, use and clean up test data
   - Ensure your approach gracefully handles parallel test execution
   - Show your design through code or pseudocode
   - Explain tradeoffs in your approach


**Time allocation**
You should spend roughly 3 hours on this project.

We suggest spending about 90 minutes working with TC002, 60 minutes on framework considerations and test data strategy, and 30 minutes on documentation.


**Documentation Requirements:**
- Add inline comments explaining your changes and WHY you made them
- Include a summary document, README_SOLUTION.md, covering:
  - Your overall approach and key decisions
  - What you'd build if you had more time
  - Any assumptions you made


### What We're Evaluating

**TC002**: Did you refactor using reusable patterns, not just fix bugs?
**Framework / Test Data**: Can you identify what's missing and propose pragmatic solutions?
**Overall**: Can you clearly articulate tradeoffs and reasoning?

We're not expecting perfection in 3 hours. We want to see how you think about
building test infrastructure from scratch.


## Existing Project Structure

\`\`\`
/tests/
├── config/
│   ├── environments.ts    # Environment-specific settings
│   └── users.ts          # User management configuration
├── pages/
│   ├── BasePage.ts       # Base page class with common functionality
│   └── HomePage.ts       # Home page object model
├── specs/
│   ├── TC001-landing-page.spec.ts  # Example working test
│   ├── TC002-create-project.spec.ts # Test to review and fix
│   └── example.spec.ts   # Example test (can be removed)
├── support/
│   ├── global-setup.ts   # Global test setup (authentication)
│   └── global-teardown.ts # Global test cleanup
└── utils/
    ├── helpers.ts        # Helper utilities
    └── testData.ts      # Test data generation utilities
\`\`\`

## Architecture Overview

### Multi-Environment Support
The project supports three environments with different base URLs.

### Global Setup/Teardown
- **Automatic authentication** before test execution (handled in global-setup.ts)
- **Session state management** with persistent login
- **Cleanup** after test completion (handled in global-teardown.ts)

## Additional Resources

- [Playwright Documentation](https://playwright.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

20251211
