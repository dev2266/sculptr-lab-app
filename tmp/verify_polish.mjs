import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/usr/local/share/bun-global/node_modules/playwright/index.mjs';

const BASE_URL = 'http://localhost:3000';
const SHOTS_DIR = '/tmp/polish_shots';
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];

const NAV_TABS = [
  { key: 'home', label: 'Home' },
  { key: 'train', label: 'Train' },
  { key: 'progress', label: 'Progress' },
  { key: 'library', label: 'Library' },
  { key: 'body', label: 'Body' },
  { key: 'logs', label: 'Logs' },
  { key: 'vault', label: 'Vault' },
];

async function dismissIntroIfPresent(page) {
  // Check if welcome/onboarding overlay appears and skip/complete cleanly
  const skipBtn = page.locator('button:has-text("Skip setup"), button:has-text("Get Started"), button:has-text("Continue")').first();
  if (await skipBtn.isVisible({ timeout: 1200 }).catch(() => false)) {
    await skipBtn.click();
    await page.waitForTimeout(300);
  }
}

async function auditCurrentView(page, screenName, vpName) {
  // Wait for initial reveals to settle
  await page.waitForTimeout(550);

  // Scroll the main Layout scroll container (or modal body) top -> bottom -> top
  const scrollMetrics = await page.evaluate(async () => {
    const scroller =
      document.querySelector('[role="dialog"] .overflow-y-auto') ||
      document.querySelector('.h-\\[100dvh\\].overflow-y-auto') ||
      document.scrollingElement;

    const results = {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      nestedBlurCount: 0,
      maxBlurPx: 0,
      stuckHiddenCount: 0,
      lingeringWillChangeCount: 0,
      scrolledToBottom: false,
      redPrimaryButtons: 0,
      hasSilhouetteGradient: false,
    };

    if (scroller && scroller.scrollHeight > scroller.clientHeight + 20) {
      const steps = 4;
      for (let i = 1; i <= steps; i++) {
        scroller.scrollTop = Math.round((scroller.scrollHeight - scroller.clientHeight) * (i / steps));
        await new Promise((r) => setTimeout(r, 150));
      }
      results.scrolledToBottom = true;
      await new Promise((r) => setTimeout(r, 450));
      scroller.scrollTop = 0;
      await new Promise((r) => setTimeout(r, 250));
    }

    // Check Reveal / visible opacity & lingering willChange
    const allEls = Array.from(document.querySelectorAll('*'));
    for (const el of allEls) {
      const style = window.getComputedStyle(el);
      const bf = style.backdropFilter || style.webkitBackdropFilter || 'none';
      if (bf && bf !== 'none') {
        const m = bf.match(/blur\((\d+(?:\.\d+)?)px\)/);
        if (m) {
          const px = parseFloat(m[1]);
          if (px > results.maxBlurPx) results.maxBlurPx = px;
        }
        // Check ancestor for backdrop-filter
        let parent = el.parentElement;
        while (parent) {
          const pStyle = window.getComputedStyle(parent);
          const pbf = pStyle.backdropFilter || pStyle.webkitBackdropFilter || 'none';
          if (pbf && pbf !== 'none') {
            results.nestedBlurCount++;
            break;
          }
          parent = parent.parentElement;
        }
      }

      if (style.willChange && style.willChange.includes('transform') && style.opacity === '1') {
        // Note: Layout header has intentional will-change-transform; ignore sticky header/nav
        const tag = el.tagName.toLowerCase();
        if (tag !== 'header' && tag !== 'nav' && !el.closest('svg')) {
          results.lingeringWillChangeCount++;
        }
      }
    }

    // Check if any non-decorative element is stuck invisible (opacity === 0 and height > 20 and visible layout)
    const reveals = Array.from(document.querySelectorAll('section, article, main, [class*="glass-card"]'));
    for (const el of reveals) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 20) {
        const op = parseFloat(window.getComputedStyle(el).opacity);
        if (op < 0.9) results.stuckHiddenCount++;
      }
    }

    // Check for any remaining flat #FF6B6B rgb(255, 107, 107) buttons
    const buttons = Array.from(document.querySelectorAll('button'));
    for (const b of buttons) {
      const bg = window.getComputedStyle(b).backgroundColor;
      if (bg === 'rgb(255, 107, 107)') {
        results.redPrimaryButtons++;
      }
    }

    if (document.querySelector('#hero-silhouette-rim-grad-front, #hero-silhouette-rim-grad-back')) {
      results.hasSilhouetteGradient = true;
    }

    return results;
  });

  const shotPath = path.join(SHOTS_DIR, `${vpName}_${screenName}.png`);
  await page.screenshot({ path: shotPath, fullPage: false });
  return { vpName, screenName, shotPath, ...scrollMetrics };
}

const report = [];
const errors = [];

const browser = await chromium.launch({
  executablePath: '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

try {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`[${vp.name}] console.error: ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      errors.push(`[${vp.name}] pageerror: ${err.message}`);
    });

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);

    // Handle LoginScreen ("Continue as guest")
    const guestBtn = page.locator('button:has-text("Continue as guest")').first();
    if (await guestBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await guestBtn.click();
      await page.waitForTimeout(600);
    }

    // Handle OnboardingFlow ("Skip" / "Skip setup")
    const skipOnboardingBtn = page.locator('button:has-text("Skip")').first();
    if (await skipOnboardingBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await skipOnboardingBtn.click();
      await page.waitForTimeout(500);
    }

    await page.waitForSelector('nav', { timeout: 15000 });
    await page.waitForTimeout(600);

    // 1..7: Visit Home -> Vault via bottom nav
    for (const tab of NAV_TABS) {
      const navBtn = page.locator(`nav button:has-text("${tab.label}")`).first();
      await navBtn.click();
      await page.waitForTimeout(450);
      report.push(await auditCurrentView(page, tab.key, vp.name));
    }

    // 8: Visit Settings via header button (switch away from Home so sticky header is visible)
    await page.locator('nav button:has-text("Train")').first().click();
    await page.waitForTimeout(350);
    await page.locator('button[aria-label="Open settings"]').click();
    await page.waitForTimeout(450);
    report.push(await auditCurrentView(page, 'settings', vp.name));

    // Close settings
    const closeSettingsBtn = page.locator('button[aria-label="Close settings"], button:has-text("Done")').first();
    if (await closeSettingsBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await closeSettingsBtn.click();
      await page.waitForTimeout(300);
    }

    // 9: Visit Log Food modal from Home
    await page.locator('nav button:has-text("Home")').first().click();
    await page.waitForTimeout(450);
    const logFoodBtn = page.locator('button:has-text("Log food")').first();
    await logFoodBtn.scrollIntoViewIfNeeded();
    await logFoodBtn.click();
    await page.waitForTimeout(500);
    report.push(await auditCurrentView(page, 'log_food', vp.name));

    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ errors, report }, null, 2));
