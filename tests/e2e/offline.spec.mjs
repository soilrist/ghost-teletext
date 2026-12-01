import { test, expect } from '@playwright/test';

// Offline-cache E2E (Task 4, Requirement 1.2–1.4):
// Before any user interaction, exactly one HTTP request is fired — the document
// itself. The service worker, once registered, may fire further requests for
// caching, but those happen after DOMContentLoaded and after the first screen is
// rendered; they do not count as "before user interaction".

test.describe('offline-cache', () => {
  test('first screen loads in exactly 1 request', async ({ page }) => {
    const requests = [];
    page.on('request', (req) => {
      // Only count requests that occur before the page becomes interactive.
      // We track them all, but assert the count at DOMContentLoaded.
      requests.push(req.url());
    });

    // Navigate and wait until DOMContentLoaded — at that point the viewer
    // script has not yet run any fetch() for pages or bundles, so the only
    // request is the document itself.
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Snapshot the request count right at DOMContentLoaded.  Service-worker
    // install fetches happen in a separate context and are not surfaced here.
    const countAtDCL = requests.length;

    expect(countAtDCL).toBe(1);
    expect(requests[0]).toMatch(/http:\/\/localhost:4173\/?$/);
  });

  test('status row contains SAVED after bundle is cached and page 101 loaded', async ({ page }) => {
    // Load the app once so the service worker installs and caches the bundle.
    await page.goto('/', { waitUntil: 'networkidle' });

    // Wait for the bundle to be loaded from the cache (set by loadBundle in viewer.js).
    await page.waitForFunction(() => window.__GT_BUNDLE__ === true, { timeout: 10000 });

    // Navigate to page 101 (exists in the bundle) by typing digits.
    await page.keyboard.press('1');
    await page.keyboard.press('0');
    await page.keyboard.press('1');

    // Wait for the grid to render page 101.
    await page.waitForFunction(
      () => {
        const header = document.querySelector('#grid .row:first-child');
        return header && header.textContent.includes('101');
      },
      { timeout: 5000 }
    );

    // Row 22 (0-indexed) is the status row — the 23rd child (1-indexed).
    const statusRow = page.locator('#grid .row:nth-child(23)');
    await expect(statusRow).toContainText('SAVED');
  });

  test('no cross-origin requests before user interaction', async ({ page }) => {
    const origin = 'http://localhost:4173';
    const foreign = [];

    page.on('request', (req) => {
      const url = req.url();
      if (/^https?:\/\//.test(url) && !url.startsWith(origin)) {
        foreign.push(url);
      }
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    expect(foreign).toEqual([]);
  });

  // Task 7: language-switch bundle loading.
  // Load the app in English → SW installs and pre-caches both bundles.
  // Switch to Korean → loadBundle('ko') awaited before route().
  // Navigate to a bilingual page → Korean text shown; status row contains SAVED.
  test('Task 7: language switch to Korean shows Korean text with SAVED indicator', async ({ page }) => {
    // Clear any saved language setting so we start in English.
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.removeItem('gt-language');
    });
    await page.reload({ waitUntil: 'networkidle' });

    // Wait for the English bundle to be loaded by viewer.js.
    await page.waitForFunction(() => window.__GT_BUNDLE__ === true, { timeout: 15000 });

    // Ensure the service worker is active and its install has pre-cached the
    // Korean bundle in the gt-v1 cache, so loadBundle('ko') reads it from
    // the cache (fromCache = true → SAVED in the status row).
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await page.waitForFunction(async () => {
      if (!('caches' in window)) return false;
      const c = await caches.open('gt-v1');
      return !!(await c.match('/bundle.ko.txt'));
    }, null, { timeout: 15000 });

    // Visit page 903 (language setting) — first visit shows the page.
    await page.keyboard.press('9');
    await page.keyboard.press('0');
    await page.keyboard.press('3');
    await page.waitForURL(/#903/, { timeout: 5000 });

    // Confirm-toggle: second visit to 903 switches language to Korean and
    // calls loadBundle('ko') before re-routing.
    await page.keyboard.press('9');
    await page.keyboard.press('0');
    await page.keyboard.press('3');

    // Wait for the lang-ko class to appear on <html>.
    await expect(page.locator('html')).toHaveClass(/lang-ko/, { timeout: 5000 });

    // Wait for the Korean bundle to be held in memory (window.__GT_BUNDLE_LANGS__.ko).
    await page.waitForFunction(
      () => window.__GT_BUNDLE_LANGS__ && window.__GT_BUNDLE_LANGS__['ko'] === true,
      { timeout: 10000 }
    );

    // Navigate to page 101 which exists in both English and Korean.
    await page.keyboard.press('1');
    await page.keyboard.press('0');
    await page.keyboard.press('1');
    await page.waitForURL(/#101/, { timeout: 5000 });

    // The grid should contain Korean text (page ko/101.txt uses Korean).
    const gridText = await page.locator('#grid').innerText();
    expect(gridText).toMatch(/[\uAC00-\uD7A3]/);

    // The status row (row index 22, 23rd child) should contain SAVED because
    // the bundle was cached by the SW during install.
    const statusRow = page.locator('#grid .row:nth-child(23)');
    await expect(statusRow).toContainText('SAVED');
  });
});
