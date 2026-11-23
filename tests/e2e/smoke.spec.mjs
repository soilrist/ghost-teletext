import { test, expect } from '@playwright/test';

// Smoke test (Requirements 4.8 and 3.7): the shell shows page 100 from inline
// content with no additional or cross-origin requests. Runs for both the
// desktop (1280x800) and mobile (360x740) projects.

test.describe('smoke', () => {
  test('opening / shows the text of page 100', async ({ page }) => {
    await page.goto('/');
    const grid = page.locator('#grid');
    await expect(grid).toContainText('INDEX');
    await expect(grid).toContainText('Type 3 digits to open a page.');
    await expect(grid).toContainText('100 Index|101 Help|110 Alert|190 Hold');
  });

  test('makes no cross-origin requests', async ({ page }) => {
    const urls = [];
    page.on('request', (req) => urls.push(req.url()));
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    const sameOrigin = new URL(page.url()).origin;
    const foreign = urls.filter(
      (u) => /^https?:\/\//.test(u) && new URL(u).origin !== sameOrigin
    );
    expect(foreign).toEqual([]);
  });
});
