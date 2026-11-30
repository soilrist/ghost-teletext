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
});
