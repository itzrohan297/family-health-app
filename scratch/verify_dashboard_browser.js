const { chromium } = require('playwright');

async function verifyDashboard() {
  console.log('--- Launching Headless Chromium to test /login -> /dashboard ---');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const consoleLogs = [];
  const errors = [];

  page.on('console', msg => {
    const text = msg.text();
    consoleLogs.push(`[${msg.type()}] ${text}`);
    if (msg.type() === 'error') {
      errors.push(text);
    }
  });

  page.on('pageerror', err => {
    console.error('Page runtime error:', err);
    errors.push(err.message);
  });

  console.log('Navigating to http://localhost:3000/login...');
  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });

  console.log('Filling credentials...');
  await page.fill('input[type="email"]', 'pandeyrohan130@gmail.com');
  await page.fill('input[type="password"]', 'FamilyHealth@2026');

  console.log('Clicking Sign In...');
  await page.click('button[type="submit"]');

  console.log('Waiting for URL to change to /dashboard...');
  await page.waitForURL('**/dashboard', { timeout: 15000 });
  console.log('Current URL:', page.url());

  console.log('Waiting 3 seconds for dashboard initialization...');
  await page.waitForTimeout(3000);

  // Check if error banner is displayed
  const errorBanner = await page.$('.bg-red-50, .border-red-200, [role="alert"]');
  if (errorBanner) {
    const errorText = await errorBanner.innerText();
    console.log('Alert banner found on page:', errorText);
  }

  // Check for the reported error in logs
  const reportedErrorFound = errors.some(e => e.includes('Error fetching family members for reports'));
  if (reportedErrorFound) {
    console.error('[FAIL] Found reported error in console logs!');
    process.exit(1);
  }

  console.log('Console Errors count:', errors.length);
  if (errors.length > 0) {
    console.log('Errors:', errors);
  }

  console.log('\n[PASS] Dashboard successfully loaded without the runtime error!');
  await browser.close();
}

verifyDashboard().catch(err => {
  console.error('[BROWSER TEST ERROR]:', err);
  process.exit(1);
});
