import { test, expect } from '@playwright/test';

// Task 3 E2E — settings wired into viewer startup (Requirement 1.6, 6.1-6.4).
// After setting localStorage['gt-large-text'] = '1' and reloading, the <html>
// element must have class `large-text` before any interaction.

test.describe('settings startup', () => {
  test('large-text class applied before interaction when stored setting is on', async ({ page }) => {
    // Load the page once so the origin is established, then inject the setting.
    await page.goto('/');
    await page.waitForFunction(() =>
      typeof window.GhostTeletext !== 'undefined'
    );

    // Write the setting directly to localStorage.
    await page.evaluate(() => {
      localStorage.setItem('gt-large-text', '1');
    });

    // Reload — the viewer should read the stored setting on DOMContentLoaded
    // and apply the class before any user interaction.
    await page.reload();

    // Check the class is present on <html> immediately after load.
    const htmlEl = page.locator('html');
    await expect(htmlEl).toHaveClass(/large-text/);
  });

  test('high-contrast class applied on reload when stored setting is on', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    await page.evaluate(() => {
      localStorage.setItem('gt-high-contrast', '1');
    });
    await page.reload();

    await expect(page.locator('html')).toHaveClass(/high-contrast/);
  });

  test('lang-ko class applied on reload when language is ko', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    await page.evaluate(() => {
      localStorage.setItem('gt-language', 'ko');
    });
    await page.reload();

    await expect(page.locator('html')).toHaveClass(/lang-ko/);
  });

  test('no setting classes present when localStorage is empty', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // Clear any previously stored settings.
    await page.evaluate(() => {
      localStorage.removeItem('gt-large-text');
      localStorage.removeItem('gt-high-contrast');
      localStorage.removeItem('gt-language');
      localStorage.removeItem('gt-reduced-motion');
    });
    await page.reload();

    const htmlEl = page.locator('html');
    // With no stored settings and no prefers-reduced-motion, no setting class
    // should be present (reduced-motion may appear in some CI environments but
    // not in a standard headless Chromium viewport).
    await expect(htmlEl).not.toHaveClass(/large-text/);
    await expect(htmlEl).not.toHaveClass(/high-contrast/);
    await expect(htmlEl).not.toHaveClass(/lang-ko/);
  });
});
