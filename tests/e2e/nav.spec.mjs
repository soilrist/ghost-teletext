import { test, expect } from '@playwright/test';

// Three-digit navigation (Requirement 4.1-4.8, 7.2). Tests keyboard digit entry,
// hash deep-linking, not-found rendering and leading-zero suppression.

test.describe('keyboard navigation', () => {
  test('typing 8,8,8 navigates to page 888', async ({ page }) => {
    await page.goto('/');
    // Wait for the viewer to initialise and render page 100.
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    // Press three digits; the viewer's keydown handler fires route() on the
    // third digit and replaces the grid content.
    await page.keyboard.press('8');
    await page.keyboard.press('8');
    await page.keyboard.press('8');

    // Page 888 header row should contain the page number.
    await expect(page.locator('#grid')).toContainText('P888');
    // The test-page title is on the page.
    await expect(page.locator('#grid')).toContainText('TEST PAGE');
  });

  test('#101 deep link opens page 101', async ({ page }) => {
    // Navigate with a hash fragment so the viewer routes directly to page 101
    // without first loading page 100 (Requirement 4.7, 4.8).
    await page.goto('/#101');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    // The viewer fetches p/en/101.txt and renders it; the header shows P101.
    await expect(page.locator('#grid')).toContainText('P101');
  });

  test('typing 7,7,7 shows PAGE 777 NOT FOUND', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    await page.keyboard.press('7');
    await page.keyboard.press('7');
    await page.keyboard.press('7');

    // No page 777 exists; the viewer renders the not-found screen
    // (Requirement 4.6).
    await expect(page.locator('#grid')).toContainText('PAGE 777 NOT FOUND');
  });

  test('a leading 0 is ignored and does not start the buffer', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    // Press 0 first; entryReducer must silently discard it (Requirement 4.3).
    await page.keyboard.press('0');
    // The buffer is still empty: the header shows page 100, not "P0__".
    await expect(page.locator('#grid')).toContainText('P100');

    // Then type 8,8,8 — that should still navigate to page 888 (not 0888 or
    // any four-digit value).
    await page.keyboard.press('8');
    await page.keyboard.press('8');
    await page.keyboard.press('8');

    // After discarding the 0, three digits 8-8-8 complete a valid route.
    await expect(page.locator('#grid')).toContainText('P888');
    await expect(page.locator('#grid')).toContainText('TEST PAGE');
  });
});
