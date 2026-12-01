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
    // First visit: service worker installs and pre-caches the bundle.
    await page.goto('/', { waitUntil: 'networkidle' });

    // Wait until the SW is active and has cached both bundles.  On a fresh
    // context the SW install runs alongside viewer.js, so we must confirm the
    // cache is populated before reloading; that way loadBundle() on the second
    // visit is guaranteed to read from cache (fromCache = true).
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(async () => {
      if (!('caches' in window)) return false;
      const c = await caches.open('gt-v1');
      return !!(await c.match('/bundle.en.txt'));
    }, null, { timeout: 15000 });

    // Second visit: loadBundle now reads from the SW cache (fromCache = true).
    await page.reload({ waitUntil: 'networkidle' });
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

  // Task 8: full session without network.
  // Load the app once online so the SW installs and caches the shell + bundles.
  // Then go offline and navigate to pages 110 and 150; assert both render from
  // cache (grid non-empty, status row contains SAVED) with zero network errors.
  // Also asserts no cross-origin requests were made throughout the session.
  test('Task 8: full offline session — pages 110 and 150 render from cache with SAVED', async ({ page, context }) => {
    const ORIGIN = 'http://localhost:4173';
    const crossOriginRequests = [];
    const networkErrors = [];

    // Track all requests throughout the session for the cross-origin assertion.
    page.on('request', (req) => {
      const url = req.url();
      if (/^https?:\/\//.test(url) && !url.startsWith(ORIGIN)) {
        crossOriginRequests.push(url);
      }
    });

    // Track any network-error events fired during the session.
    page.on('requestfailed', (req) => {
      networkErrors.push({ url: req.url(), failure: req.failure()?.errorText });
    });

    // --- Online phase: load the app so the SW installs and caches the bundle ---
    // First visit: SW installs and fills the cache.
    await page.goto('/', { waitUntil: 'networkidle' });

    // Wait for the SW to become active and for both bundles to be pre-cached.
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    // Confirm both bundles are in the SW cache (installed during SW install event).
    await page.waitForFunction(async () => {
      if (!('caches' in window)) return false;
      const c = await caches.open('gt-v1');
      const en = await c.match('/bundle.en.txt');
      const ko = await c.match('/bundle.ko.txt');
      return !!(en && ko);
    }, null, { timeout: 15000 });

    // Second visit: loadBundle now reads the bundle from cache (fromCache = true),
    // ensuring SAVED will appear in the status row for every bundle-served page.
    await page.reload({ waitUntil: 'networkidle' });

    // Also wait for the viewer to have loaded and parsed the bundle in memory.
    await page.waitForFunction(() => window.__GT_BUNDLE__ === true, { timeout: 10000 });

    // --- Offline phase -------------------------------------------------------
    await context.setOffline(true);

    // Clear prior requestfailed events captured during the online phase
    // (SW install fetches may show up); we only care about failures after going offline.
    networkErrors.length = 0;

    // Navigate to page 110 (Alerts) by typing digits.
    await page.keyboard.press('1');
    await page.keyboard.press('1');
    await page.keyboard.press('0');

    // Wait for the grid to render page 110.
    await page.waitForFunction(
      () => {
        const header = document.querySelector('#grid .row:first-child');
        return header && header.textContent.includes('110');
      },
      { timeout: 8000 }
    );

    // Assert grid is non-empty: all 24 rows are present.
    const rows110 = page.locator('#grid .row');
    await expect(rows110).toHaveCount(24);

    // Status row (row 22, 23rd child 1-indexed) must contain SAVED.
    const statusRow110 = page.locator('#grid .row:nth-child(23)');
    await expect(statusRow110).toContainText('SAVED');

    // Navigate to page 150 (Shelters) by typing digits.
    await page.keyboard.press('1');
    await page.keyboard.press('5');
    await page.keyboard.press('0');

    // Wait for the grid to render page 150.
    await page.waitForFunction(
      () => {
        const header = document.querySelector('#grid .row:first-child');
        return header && header.textContent.includes('150');
      },
      { timeout: 8000 }
    );

    // Assert grid is non-empty: all 24 rows present.
    const rows150 = page.locator('#grid .row');
    await expect(rows150).toHaveCount(24);

    // Status row must contain SAVED.
    const statusRow150 = page.locator('#grid .row:nth-child(23)');
    await expect(statusRow150).toContainText('SAVED');

    // Assert no network errors occurred during offline navigation.
    // (Failed requests to localhost while offline would show up here.)
    const offlineErrors = networkErrors.filter((e) => e.url.startsWith(ORIGIN));
    expect(offlineErrors, 'no network errors during offline navigation').toEqual([]);

    // Assert no cross-origin requests throughout the full session.
    expect(crossOriginRequests, 'no cross-origin requests').toEqual([]);

    // Restore online state for cleanup.
    await context.setOffline(false);
  });

  // Task 10: saved-copy failure state.
  // Load page 101 online so it is stored in the in-memory page cache.
  // Then go offline (and evict service worker + caches) and navigate 101 again.
  // The viewer must show the saved copy with status 'NO SIGNAL - showing saved copy'.
  test('Task 10: previously visited page shows saved copy with NO SIGNAL status when offline', async ({ page, context }) => {
    // Keep the bundle out of memory so route() must fetch the page file
    // itself (the in-memory bundle would otherwise serve page 101 with 0
    // requests and the network-error path would never run).
    await context.route('**/bundle.*.txt', (route) => route.abort());

    await page.goto('/', { waitUntil: 'networkidle' });

    // Navigate to page 101 while online — this populates the in-memory cache.
    await page.keyboard.press('1');
    await page.keyboard.press('0');
    await page.keyboard.press('1');
    await page.waitForFunction(
      () => {
        const header = document.querySelector('#grid .row:first-child');
        return header && header.textContent.includes('101');
      },
      { timeout: 5000 }
    );
    // The page was fetched (not served from a bundle), so the in-memory
    // page cache now holds en/101. Confirm the fetch-based status row.
    const statusOnline = page.locator('#grid .row:nth-child(23)');
    await expect(statusOnline).not.toContainText('NO SIGNAL');

    // Also block the page file itself so the browser's HTTP cache cannot
    // satisfy the second request while offline (an aborted fetch rejects
    // with a TypeError, exactly like a network failure).
    await context.route('**/p/**/101.txt', (route) => route.abort());

    // Disable the network and evict the service worker + all caches so that
    // the next fetch goes through the network path and throws a TypeError.
    await context.setOffline(true);
    await page.evaluate(async () => {
      // Unregister all service workers.
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) await reg.unregister();
      }
      // Delete all caches so the bundle path cannot serve the page either.
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const k of keys) await caches.delete(k);
      }
    });

    // Navigate to 101 again via digit keys — route() will hit the network,
    // get a TypeError (offline), find the cached text and show it.
    await page.keyboard.press('1');
    await page.keyboard.press('0');
    await page.keyboard.press('1');

    // Wait for the grid to still show page 101.
    await page.waitForFunction(
      () => {
        const header = document.querySelector('#grid .row:first-child');
        return header && header.textContent.includes('101');
      },
      { timeout: 5000 }
    );

    // Row 22 (0-indexed) is the status row — the 23rd child (1-indexed).
    const statusRow = page.locator('#grid .row:nth-child(23)');
    await expect(statusRow).toContainText('NO SIGNAL - showing saved copy');

    // Restore network state.
    await context.setOffline(false);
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

    // Second reload: now loadBundle('en') reads from cache (fromCache = true).
    await page.reload({ waitUntil: 'networkidle' });

    // Wait for the English bundle to be loaded by viewer.js.
    await page.waitForFunction(() => window.__GT_BUNDLE__ === true, { timeout: 15000 });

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
