import { test, expect } from '@playwright/test';
import path from 'path';

// Configure video recording
test.use({
  video: {
    mode: 'on',
    size: { width: 1920, height: 1080 },
  },
  viewport: { width: 1920, height: 1080 },
});

test('RAG Evaluation Suite - Complete Demo', async ({ page }) => {
  console.log('🎬 Starting comprehensive demo recording...');

  // Generate unique test email
  const timestamp = Date.now();
  const testEmail = `demo-user-${timestamp}@example.com`;
  const testPassword = 'DemoPass123!';

  // ============================================
  // SECTION 1: HOMEPAGE TOUR (0:00 - 0:20)
  // ============================================
  console.log('📍 Section 1: Homepage Tour');

  await page.goto('https://rag-eval-suite.vercel.app');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2500);

  // Scroll to show features section
  await page.evaluate(() => window.scrollBy(0, 500));
  await page.waitForTimeout(2000);

  // Scroll back up
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1500);

  // ============================================
  // SECTION 2: SIGN UP (0:20 - 0:45)
  // ============================================
  console.log('📝 Section 2: Creating Account...');

  await page.click('a[href="/signup"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);

  // Fill signup form with visible typing effect
  await page.locator('input#email').fill('');
  await page.locator('input#email').type(testEmail, { delay: 50 });
  await page.waitForTimeout(500);

  await page.locator('input#password').fill('');
  await page.locator('input#password').type(testPassword, { delay: 50 });
  await page.waitForTimeout(500);

  await page.locator('input#confirmPassword').fill('');
  await page.locator('input#confirmPassword').type(testPassword, { delay: 50 });
  await page.waitForTimeout(1000);

  // Click Create Account
  await page.click('button[type="submit"]');
  console.log('⏳ Waiting for account creation...');

  // Wait for navigation to dashboard or success state
  await page.waitForTimeout(3000);

  // Check if we're redirected to dashboard or need to login
  const currentUrl = page.url();
  console.log('After signup URL:', currentUrl);

  // If we got a success message, go to login
  if (currentUrl.includes('/signup')) {
    // Check for success message or navigate to login
    await page.goto('https://rag-eval-suite.vercel.app/login');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Login with the created account
    await page.locator('input#email').type(testEmail, { delay: 50 });
    await page.waitForTimeout(300);
    await page.locator('input#password').type(testPassword, { delay: 50 });
    await page.waitForTimeout(500);
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
  }

  // ============================================
  // SECTION 3: DASHBOARD OVERVIEW (0:45 - 1:00)
  // ============================================
  console.log('📊 Section 3: Dashboard Overview');

  // Make sure we're on dashboard
  if (!page.url().includes('/dashboard')) {
    await page.goto('https://rag-eval-suite.vercel.app/dashboard');
    await page.waitForLoadState('networkidle');
  }
  await page.waitForTimeout(2500);

  // ============================================
  // SECTION 4: CREATE TEST SUITE (1:00 - 2:00)
  // ============================================
  console.log('📋 Section 4: Creating Test Suite...');

  // Navigate to Test Suites
  await page.click('a[href="/dashboard/test-suites"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);

  // Click New Test Suite button
  await page.click('a[href="/dashboard/test-suites/new"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);

  // Fill in test suite details
  const nameInput = page.locator('input[name="name"]');
  await nameInput.fill('');
  await nameInput.type('Customer Support QA', { delay: 40 });
  await page.waitForTimeout(500);

  const descInput = page.locator('textarea[name="description"]');
  await descInput.fill('');
  await descInput.type('Comprehensive test suite for evaluating our customer support RAG chatbot. Tests cover return policies, shipping info, product recommendations, and account management.', { delay: 20 });
  await page.waitForTimeout(1000);

  // Submit the form
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2500);

  // ============================================
  // SECTION 5: ADD TEST CASES (2:00 - 3:30)
  // ============================================
  console.log('➕ Section 5: Adding Test Cases...');

  // We should be on the test suite detail page now, or navigate there
  // Look for Add Test Case button
  const addTestCaseBtn = page.locator('button:has-text("Add Test Case"), button:has-text("Add Case"), a:has-text("Add Test Case")').first();

  if (await addTestCaseBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await addTestCaseBtn.click();
    await page.waitForTimeout(1000);

    // Fill first test case
    const queryInput = page.locator('textarea[name="query"], input[name="query"]').first();
    if (await queryInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await queryInput.type('What is your return policy?', { delay: 30 });
      await page.waitForTimeout(500);

      const groundTruthInput = page.locator('textarea[name="expectedAnswer"], textarea[name="ground_truth"], textarea[name="groundTruth"]').first();
      if (await groundTruthInput.isVisible({ timeout: 2000 }).catch(() => false)) {
        await groundTruthInput.type('Items can be returned within 30 days of purchase for a full refund. Items must be in original condition with tags attached. Refunds are processed within 5-7 business days.', { delay: 15 });
        await page.waitForTimeout(500);
      }

      // Save the test case
      const saveBtn = page.locator('button[type="submit"], button:has-text("Save"), button:has-text("Add")').first();
      await saveBtn.click();
      await page.waitForTimeout(2000);
    }

    // Add second test case
    const addAnotherBtn = page.locator('button:has-text("Add Test Case"), button:has-text("Add Case"), button:has-text("Add Another")').first();
    if (await addAnotherBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await addAnotherBtn.click();
      await page.waitForTimeout(1000);

      const queryInput2 = page.locator('textarea[name="query"], input[name="query"]').first();
      if (await queryInput2.isVisible({ timeout: 2000 }).catch(() => false)) {
        await queryInput2.type('How long does shipping take?', { delay: 30 });
        await page.waitForTimeout(500);

        const groundTruthInput2 = page.locator('textarea[name="expectedAnswer"], textarea[name="ground_truth"], textarea[name="groundTruth"]').first();
        if (await groundTruthInput2.isVisible({ timeout: 2000 }).catch(() => false)) {
          await groundTruthInput2.type('Standard shipping takes 5-7 business days. Express shipping takes 2-3 business days. Overnight delivery is available for an additional fee.', { delay: 15 });
          await page.waitForTimeout(500);
        }

        const saveBtn2 = page.locator('button[type="submit"], button:has-text("Save"), button:has-text("Add")').first();
        await saveBtn2.click();
        await page.waitForTimeout(2000);
      }
    }

    // Add third test case
    const addThirdBtn = page.locator('button:has-text("Add Test Case"), button:has-text("Add Case")').first();
    if (await addThirdBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await addThirdBtn.click();
      await page.waitForTimeout(1000);

      const queryInput3 = page.locator('textarea[name="query"], input[name="query"]').first();
      if (await queryInput3.isVisible({ timeout: 2000 }).catch(() => false)) {
        await queryInput3.type('Do you offer international shipping?', { delay: 30 });
        await page.waitForTimeout(500);

        const groundTruthInput3 = page.locator('textarea[name="expectedAnswer"], textarea[name="ground_truth"], textarea[name="groundTruth"]').first();
        if (await groundTruthInput3.isVisible({ timeout: 2000 }).catch(() => false)) {
          await groundTruthInput3.type('Yes, we ship to over 50 countries worldwide. International shipping typically takes 10-14 business days and may be subject to customs duties and taxes.', { delay: 15 });
          await page.waitForTimeout(500);
        }

        const saveBtn3 = page.locator('button[type="submit"], button:has-text("Save"), button:has-text("Add")').first();
        await saveBtn3.click();
        await page.waitForTimeout(2000);
      }
    }
  }

  await page.waitForTimeout(1500);

  // ============================================
  // SECTION 6: IMPORT CSV (3:30 - 4:00)
  // ============================================
  console.log('📥 Section 6: Importing CSV...');

  // Look for import button
  const importBtn = page.locator('button:has-text("Import"), button:has-text("CSV")').first();
  if (await importBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await importBtn.click();
    await page.waitForTimeout(1500);

    // Set the file input
    const csvPath = path.resolve('./demo_video/demo_test_cases.csv');
    const fileInput = page.locator('input[type="file"]');
    if (await fileInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await fileInput.setInputFiles(csvPath);
      await page.waitForTimeout(2000);

      // Confirm import
      const confirmImport = page.locator('button:has-text("Import"), button:has-text("Confirm"), button[type="submit"]').first();
      if (await confirmImport.isVisible({ timeout: 2000 }).catch(() => false)) {
        await confirmImport.click();
        await page.waitForTimeout(2500);
      }
    }
  }

  // Scroll to show all test cases
  await page.evaluate(() => window.scrollBy(0, 300));
  await page.waitForTimeout(2000);

  // ============================================
  // SECTION 7: CREATE CONFIGURATION (4:00 - 4:45)
  // ============================================
  console.log('⚙️ Section 7: Creating RAG Configuration...');

  await page.click('a[href="/dashboard/configurations"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);

  await page.click('a[href="/dashboard/configurations/new"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);

  // Fill configuration form
  const configNameInput = page.locator('input[name="name"]');
  if (await configNameInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await configNameInput.type('Customer Support RAG API', { delay: 40 });
    await page.waitForTimeout(500);
  }

  const configDescInput = page.locator('textarea[name="description"]');
  if (await configDescInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await configDescInput.type('Production RAG endpoint for customer support chatbot', { delay: 20 });
    await page.waitForTimeout(500);
  }

  // Look for endpoint URL field
  const endpointInput = page.locator('input[name="endpoint"], input[name="apiEndpoint"], input[name="url"]').first();
  if (await endpointInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await endpointInput.type('https://api.example.com/rag/query', { delay: 30 });
    await page.waitForTimeout(500);
  }

  await page.waitForTimeout(1000);

  // Submit configuration
  const submitConfigBtn = page.locator('button[type="submit"]');
  if (await submitConfigBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await submitConfigBtn.click();
    await page.waitForTimeout(2500);
  }

  // ============================================
  // SECTION 8: CREATE & RUN EVALUATION (4:45 - 5:30)
  // ============================================
  console.log('🚀 Section 8: Creating Evaluation...');

  await page.click('a[href="/dashboard/evaluations"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);

  await page.click('a[href="/dashboard/evaluations/new"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);

  // Select test suite
  const suiteSelect = page.locator('select[name="testSuiteId"], select[name="testSuite"]').first();
  if (await suiteSelect.isVisible({ timeout: 2000 }).catch(() => false)) {
    await suiteSelect.selectOption({ index: 1 }); // Select first option after placeholder
    await page.waitForTimeout(1000);
  }

  // Select configuration
  const configSelect = page.locator('select[name="configurationId"], select[name="configuration"]').first();
  if (await configSelect.isVisible({ timeout: 2000 }).catch(() => false)) {
    await configSelect.selectOption({ index: 1 });
    await page.waitForTimeout(1000);
  }

  // Fill evaluation name
  const evalNameInput = page.locator('input[name="name"]');
  if (await evalNameInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await evalNameInput.type('January 2026 Evaluation Run', { delay: 40 });
    await page.waitForTimeout(500);
  }

  await page.waitForTimeout(1500);

  // Submit to create evaluation
  const createEvalBtn = page.locator('button[type="submit"]');
  if (await createEvalBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await createEvalBtn.click();
    await page.waitForTimeout(3000);
  }

  // ============================================
  // SECTION 9: VIEW RESULTS (5:30 - 6:15)
  // ============================================
  console.log('📈 Section 9: Viewing Results...');

  // Navigate to evaluations list
  await page.click('a[href="/dashboard/evaluations"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);

  // Click on the first evaluation to view details
  const evalRow = page.locator('table tbody tr, [data-testid="evaluation-row"], .evaluation-item').first();
  if (await evalRow.isVisible({ timeout: 2000 }).catch(() => false)) {
    await evalRow.click();
    await page.waitForTimeout(2500);

    // Scroll to show charts
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(2000);

    // Scroll to show results table
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(2000);
  }

  // ============================================
  // SECTION 10: REPORTS (6:15 - 6:45)
  // ============================================
  console.log('📊 Section 10: Reports Dashboard...');

  await page.click('a[href="/dashboard/reports"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2500);

  // Scroll through reports
  await page.evaluate(() => window.scrollBy(0, 300));
  await page.waitForTimeout(2000);

  // ============================================
  // FINALE: Dashboard Overview (6:45 - 7:00)
  // ============================================
  console.log('🏁 Section 11: Final Dashboard View...');

  await page.click('a[href="/dashboard"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(3000);

  // Final scroll to show everything
  await page.evaluate(() => window.scrollBy(0, 200));
  await page.waitForTimeout(2000);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(2000);

  console.log('✅ Comprehensive demo recording complete!');
  console.log(`📧 Demo account: ${testEmail}`);
});
