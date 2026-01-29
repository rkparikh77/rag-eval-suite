/**
 * Autonomous Demo Video Recorder for RAG Evaluation Suite
 * Uses Puppeteer with smart selectors, retry logic, and error recovery
 * Updated with correct selectors matching the actual UI
 */

const puppeteer = require('puppeteer');
const { PuppeteerScreenRecorder } = require('puppeteer-screen-recorder');
const path = require('path');
const fs = require('fs');

// Configuration
const CONFIG = {
  baseUrl: 'https://rag-eval-suite.vercel.app',
  viewport: { width: 1920, height: 1080 },
  timeout: 30000,
  retries: 3,
  screenshotDir: './demo_video/screenshots',
  videoDir: './demo_video',
};

// Test data
const TEST_DATA = {
  email: `demo-${Date.now()}@testuser.com`,
  password: 'DemoPass123!',
  testSuite: {
    name: 'Customer Support QA',
    description: 'Comprehensive test suite for evaluating customer support RAG chatbot accuracy and helpfulness.',
  },
  testCases: [
    {
      query: 'What is your return policy?',
      groundTruth: 'Items can be returned within 30 days of purchase for a full refund. Items must be in original condition with tags attached.',
    },
    {
      query: 'How long does shipping take?',
      groundTruth: 'Standard shipping takes 5-7 business days. Express shipping takes 2-3 business days.',
    },
    {
      query: 'Do you ship internationally?',
      groundTruth: 'Yes, we ship to over 50 countries. International shipping takes 10-14 business days.',
    },
  ],
  configuration: {
    name: 'Customer Support RAG API',
    description: 'Production RAG endpoint for customer support chatbot',
  },
};

// Helper functions
class DemoRecorder {
  constructor() {
    this.browser = null;
    this.page = null;
    this.recorder = null;
    this.screenshotCount = 0;
  }

  async init() {
    console.log('🚀 Initializing browser...');

    // Clean up old screenshots
    if (fs.existsSync(CONFIG.screenshotDir)) {
      const files = fs.readdirSync(CONFIG.screenshotDir);
      for (const file of files) {
        fs.unlinkSync(path.join(CONFIG.screenshotDir, file));
      }
    } else {
      fs.mkdirSync(CONFIG.screenshotDir, { recursive: true });
    }

    if (!fs.existsSync(CONFIG.videoDir)) {
      fs.mkdirSync(CONFIG.videoDir, { recursive: true });
    }

    this.browser = await puppeteer.launch({
      headless: false,
      defaultViewport: CONFIG.viewport,
      args: [
        '--start-maximized',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process',
        `--window-size=${CONFIG.viewport.width},${CONFIG.viewport.height}`,
      ],
    });

    this.page = await this.browser.newPage();
    await this.page.setViewport(CONFIG.viewport);

    // Start recording
    this.recorder = new PuppeteerScreenRecorder(this.page, {
      fps: 30,
      ffmpeg_Path: null,
      videoFrame: {
        width: CONFIG.viewport.width,
        height: CONFIG.viewport.height,
      },
      aspectRatio: '16:9',
    });

    const videoPath = path.join(CONFIG.videoDir, 'demo_recording.mp4');
    await this.recorder.start(videoPath);
    console.log(`📹 Recording started: ${videoPath}`);
  }

  async screenshot(name) {
    this.screenshotCount++;
    const filename = `${String(this.screenshotCount).padStart(2, '0')}_${name}.png`;
    const filepath = path.join(CONFIG.screenshotDir, filename);
    await this.page.screenshot({ path: filepath, fullPage: false });
    console.log(`📸 Screenshot: ${filename}`);
    return filepath;
  }

  async wait(ms) {
    await new Promise(resolve => setTimeout(resolve, ms));
  }

  // Smart click with multiple selector strategies
  async smartClick(description, ...selectors) {
    for (let attempt = 1; attempt <= CONFIG.retries; attempt++) {
      for (const selector of selectors) {
        try {
          // Wait for selector
          await this.page.waitForSelector(selector, { timeout: 3000, visible: true });

          // Scroll into view
          await this.page.evaluate((sel) => {
            const el = document.querySelector(sel);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, selector);
          await this.wait(300);

          // Click
          await this.page.click(selector);
          console.log(`✅ Clicked: ${description}`);
          return true;
        } catch (e) {
          // Try next selector
        }
      }

      // Try XPath text search as fallback
      try {
        const textToFind = description.replace(/ button| link| nav/gi, '');
        const [element] = await this.page.$x(`//*[contains(translate(text(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '${textToFind.toLowerCase()}')]`);
        if (element) {
          await element.click();
          console.log(`✅ Clicked (XPath): ${description}`);
          return true;
        }
      } catch (e) {
        // Continue
      }

      if (attempt < CONFIG.retries) {
        console.log(`⏳ Retry ${attempt}/${CONFIG.retries} for: ${description}`);
        await this.wait(1000);
      }
    }

    console.log(`⚠️ Could not click: ${description}`);
    return false;
  }

  // Smart type with clear and type
  async smartType(description, text, ...selectors) {
    for (let attempt = 1; attempt <= CONFIG.retries; attempt++) {
      for (const selector of selectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 3000, visible: true });

          // Clear existing text
          await this.page.evaluate((sel) => {
            const el = document.querySelector(sel);
            if (el) el.value = '';
          }, selector);

          // Click to focus
          await this.page.click(selector);
          await this.wait(100);

          // Type with realistic delay
          await this.page.type(selector, text, { delay: 40 });
          console.log(`✅ Typed: ${description}`);
          return true;
        } catch (e) {
          // Try next selector
        }
      }

      if (attempt < CONFIG.retries) {
        console.log(`⏳ Retry ${attempt}/${CONFIG.retries} for typing: ${description}`);
        await this.wait(1000);
      }
    }

    console.log(`⚠️ Could not type: ${description}`);
    return false;
  }

  async navigate(url, description) {
    console.log(`🌐 Navigating: ${description}`);
    try {
      await this.page.goto(url, { waitUntil: 'networkidle2', timeout: CONFIG.timeout });
    } catch (e) {
      console.log(`⚠️ Navigation timeout, continuing...`);
    }
    await this.wait(2000);
    await this.screenshot(description.replace(/\s+/g, '_'));
  }

  async cleanup() {
    if (this.recorder) {
      await this.recorder.stop();
      console.log('📹 Recording stopped');
    }
    if (this.browser) {
      await this.browser.close();
      console.log('🔒 Browser closed');
    }
  }
}

// Main demo script
async function runDemo() {
  const demo = new DemoRecorder();

  try {
    await demo.init();

    // ============================================
    // SECTION 1: HOMEPAGE
    // ============================================
    console.log('\n📍 SECTION 1: Homepage Tour\n');

    await demo.navigate(CONFIG.baseUrl, 'homepage');
    await demo.wait(2000);

    // Scroll to show features
    await demo.page.evaluate(() => window.scrollBy(0, 500));
    await demo.wait(1500);
    await demo.screenshot('homepage_features');

    // Scroll back
    await demo.page.evaluate(() => window.scrollTo(0, 0));
    await demo.wait(1000);

    // ============================================
    // SECTION 2: SIGN UP
    // ============================================
    console.log('\n📝 SECTION 2: Creating Account\n');

    // Click Get Started button on homepage
    const clickedGetStarted = await demo.smartClick('Get Started',
      'a[href="/signup"]',
      'button:has-text("Get Started")',
      '.bg-blue-500',
      'a:has-text("Get Started")'
    );

    if (!clickedGetStarted) {
      // Navigate directly
      await demo.navigate(`${CONFIG.baseUrl}/signup`, 'signup_page');
    } else {
      await demo.wait(2000);
      await demo.screenshot('signup_page');
    }

    // Fill signup form
    await demo.smartType('Email', TEST_DATA.email,
      'input#email',
      'input[type="email"]',
      'input[placeholder*="example"]'
    );
    await demo.wait(500);

    await demo.smartType('Password', TEST_DATA.password,
      'input#password',
      'input[type="password"]:nth-of-type(1)',
      'input[placeholder*="•"]'
    );
    await demo.wait(500);

    await demo.smartType('Confirm Password', TEST_DATA.password,
      'input#confirmPassword',
      'input[type="password"]:nth-of-type(2)',
      'input[type="password"]:last-of-type'
    );
    await demo.wait(1000);

    await demo.screenshot('signup_filled');

    // Submit signup
    await demo.smartClick('Create Account',
      'button[type="submit"]',
      'button:has-text("Create")',
      'button.bg-blue-500',
      'button:has-text("Sign")'
    );

    await demo.wait(4000);
    await demo.screenshot('after_signup');

    // Check current URL
    const currentUrl = demo.page.url();
    console.log(`Current URL: ${currentUrl}`);

    // If still on signup or redirected to login, try to login
    if (currentUrl.includes('/signup')) {
      console.log('📝 Signup might need email confirmation or failed, trying login...');

      // Go to login
      await demo.navigate(`${CONFIG.baseUrl}/login`, 'login_page');

      await demo.smartType('Email', TEST_DATA.email,
        'input#email',
        'input[type="email"]'
      );
      await demo.wait(500);

      await demo.smartType('Password', TEST_DATA.password,
        'input#password',
        'input[type="password"]'
      );
      await demo.wait(500);

      await demo.screenshot('login_filled');

      await demo.smartClick('Sign In',
        'button[type="submit"]',
        'button:has-text("Sign In")'
      );

      await demo.wait(4000);
      await demo.screenshot('after_login');
    }

    // ============================================
    // SECTION 3: DASHBOARD
    // ============================================
    console.log('\n📊 SECTION 3: Dashboard\n');

    // Check if we're authenticated by looking at URL
    const dashboardUrl = demo.page.url();
    if (dashboardUrl.includes('/login')) {
      console.log('ℹ️ Not authenticated - showing login page as dashboard placeholder');
    }

    await demo.wait(2000);
    await demo.screenshot('dashboard_or_login');

    // ============================================
    // SECTION 4: TEST SUITES (via direct URL)
    // ============================================
    console.log('\n📋 SECTION 4: Test Suites\n');

    await demo.navigate(`${CONFIG.baseUrl}/dashboard/test-suites`, 'test_suites');
    await demo.wait(2000);

    // Try to click Create New if available
    await demo.smartClick('Create New Test Suite',
      'a[href="/dashboard/test-suites/new"]',
      'button:has-text("Create")',
      'button:has-text("New")',
      'a:has-text("New")'
    );
    await demo.wait(1500);

    // Navigate to new test suite form directly
    await demo.navigate(`${CONFIG.baseUrl}/dashboard/test-suites/new`, 'new_test_suite');
    await demo.wait(2000);

    // Try to fill form if visible
    await demo.smartType('Test Suite Name', TEST_DATA.testSuite.name,
      'input[name="name"]',
      'input#name',
      'input[placeholder*="name"]'
    );
    await demo.wait(500);

    await demo.smartType('Description', TEST_DATA.testSuite.description,
      'textarea[name="description"]',
      'textarea#description',
      'textarea'
    );
    await demo.wait(1000);

    await demo.screenshot('test_suite_form_filled');

    // Submit
    await demo.smartClick('Create Test Suite',
      'button[type="submit"]',
      'button:has-text("Create")',
      'button:has-text("Save")'
    );
    await demo.wait(3000);
    await demo.screenshot('test_suite_created');

    // ============================================
    // SECTION 5: CONFIGURATIONS
    // ============================================
    console.log('\n⚙️ SECTION 5: Configurations\n');

    await demo.navigate(`${CONFIG.baseUrl}/dashboard/configurations`, 'configurations');
    await demo.wait(2000);

    await demo.navigate(`${CONFIG.baseUrl}/dashboard/configurations/new`, 'new_configuration');
    await demo.wait(2000);

    await demo.smartType('Config Name', TEST_DATA.configuration.name,
      'input[name="name"]',
      'input#name'
    );
    await demo.wait(500);

    await demo.smartType('Config Description', TEST_DATA.configuration.description,
      'textarea[name="description"]',
      'textarea'
    );
    await demo.wait(1000);

    await demo.screenshot('configuration_form_filled');

    await demo.smartClick('Save Configuration',
      'button[type="submit"]',
      'button:has-text("Create")',
      'button:has-text("Save")'
    );
    await demo.wait(3000);
    await demo.screenshot('configuration_created');

    // ============================================
    // SECTION 6: EVALUATIONS
    // ============================================
    console.log('\n🚀 SECTION 6: Evaluations\n');

    await demo.navigate(`${CONFIG.baseUrl}/dashboard/evaluations`, 'evaluations');
    await demo.wait(2000);

    await demo.navigate(`${CONFIG.baseUrl}/dashboard/evaluations/new`, 'new_evaluation');
    await demo.wait(2000);

    await demo.smartType('Evaluation Name', 'January 2026 Evaluation',
      'input[name="name"]',
      'input#name'
    );
    await demo.wait(500);

    await demo.screenshot('evaluation_form_filled');

    await demo.smartClick('Create Evaluation',
      'button[type="submit"]',
      'button:has-text("Create")',
      'button:has-text("Start")'
    );
    await demo.wait(3000);
    await demo.screenshot('evaluation_created');

    // ============================================
    // SECTION 7: REPORTS
    // ============================================
    console.log('\n📊 SECTION 7: Reports\n');

    await demo.navigate(`${CONFIG.baseUrl}/dashboard/reports`, 'reports');
    await demo.wait(2000);

    await demo.page.evaluate(() => window.scrollBy(0, 300));
    await demo.wait(1500);
    await demo.screenshot('reports_scrolled');

    // ============================================
    // SECTION 8: FINAL DASHBOARD VIEW
    // ============================================
    console.log('\n🏁 SECTION 8: Final View\n');

    await demo.navigate(`${CONFIG.baseUrl}/dashboard`, 'final_dashboard');
    await demo.wait(2000);

    await demo.page.evaluate(() => window.scrollBy(0, 200));
    await demo.wait(1500);
    await demo.screenshot('final_scrolled');

    await demo.page.evaluate(() => window.scrollTo(0, 0));
    await demo.wait(1500);
    await demo.screenshot('final_top');

    // Return to homepage for closing shot
    await demo.navigate(CONFIG.baseUrl, 'final_homepage');
    await demo.wait(3000);
    await demo.screenshot('closing_shot');

    console.log('\n✅ Demo recording complete!');
    console.log(`📧 Test account: ${TEST_DATA.email}`);
    console.log(`📸 Screenshots: ${demo.screenshotCount}`);

  } catch (error) {
    console.error('❌ Error during demo:', error.message);
    await demo.screenshot('error_state');
  } finally {
    await demo.wait(2000);
    await demo.cleanup();
  }
}

// Run the demo
console.log('🎬 RAG Evaluation Suite - Autonomous Demo Recorder');
console.log('================================================\n');

runDemo()
  .then(() => {
    console.log('\n================================================');
    console.log('🎉 Demo video saved to: demo_video/demo_recording.mp4');
    console.log('📸 Screenshots saved to: demo_video/screenshots/');
    console.log('================================================');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
