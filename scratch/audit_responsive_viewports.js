const { chromium } = require('playwright');

const VIEWPORTS = [
  { width: 320, height: 640, name: 'Mobile XS (320x640)' },
  { width: 375, height: 812, name: 'Mobile S (375x812)' },
  { width: 430, height: 932, name: 'Mobile M (430x932)' },
  { width: 768, height: 1024, name: 'Tablet Port (768x1024)' },
  { width: 1024, height: 768, name: 'Tablet Land (1024x768)' },
  { width: 1366, height: 768, name: 'Laptop (1366x768)' },
  { width: 1440, height: 900, name: 'Desktop (1440x900)' },
  { width: 1920, height: 1080, name: 'FHD Monitor (1920x1080)' },
];

async function runResponsiveAudit() {
  console.log('====================================================');
  console.log('RESPONSIVE VIEWPORT AUDIT ACROSS 8 EXACT RESOLUTIONS');
  console.log('====================================================\n');

  const browser = await chromium.launch({ headless: true });

  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();

    // Login first
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'pandeyrohan130@gmail.com');
    await page.fill('input[type="password"]', 'FamilyHealth@2026');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    await page.waitForTimeout(2000);

    const audit = await page.evaluate(() => {
      const docW = document.documentElement.scrollWidth;
      const winW = window.innerWidth;
      const hasOverflow = docW > winW;
      
      const overflowingElements = [];
      const allEls = document.querySelectorAll('*');
      allEls.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.right > winW + 1) {
          overflowingElements.push({
            tag: el.tagName,
            id: el.id,
            className: (el.className || '').toString().slice(0, 80),
            right: Math.round(rect.right),
            excess: Math.round(rect.right - winW)
          });
        }
      });

      return {
        winW,
        docW,
        hasOverflow,
        overflowPixels: docW - winW,
        overflowingElements: overflowingElements.slice(0, 5)
      };
    });

    const status = audit.hasOverflow ? 'FAIL (OVERFLOW)' : 'PASS (NO OVERFLOW)';
    console.log(`[${vp.name}] -> ${status}`);
    console.log(`  Viewport: ${audit.winW}px | Document ScrollWidth: ${audit.docW}px | Overflow: ${audit.overflowPixels}px`);
    if (audit.overflowingElements.length > 0) {
      console.log('  Top overflowing culprits:');
      audit.overflowingElements.forEach(culprit => {
        console.log(`    - <${culprit.tag} class="${culprit.className}"> extends by +${culprit.excess}px`);
      });
    }
    console.log('');

    await context.close();
  }

  await browser.close();
}

runResponsiveAudit().catch(err => {
  console.error('Audit failed with error:', err);
  process.exit(1);
});
