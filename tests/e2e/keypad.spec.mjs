import { test, expect } from '@playwright/test';

// On-screen keypad (Requirement 5.1-5.5). Tests are scoped to the mobile project
// (360x740) to exercise the touch-target constraints on a narrow viewport.
// Each colour key navigates to its assigned page; every button is at least 48x48
// CSS px.

test.describe('keypad', () => {
  // Skip in the desktop project; these tests target the mobile viewport.
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile',
      'keypad tests run in the mobile project only');
  });
  test('tapping digits 8,8,8 navigates to page 888', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    // Tap the on-screen digit buttons (not keyboard).
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();

    await expect(page.locator('#grid')).toContainText('P888');
    await expect(page.locator('#grid')).toContainText('TEST PAGE');
  });

  test('every on-screen button is at least 48x48 CSS px', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    const buttons = page.locator('#keypad .kp-btn');
    const count = await buttons.count();
    expect(count, 'keypad should have buttons').toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const btn = buttons.nth(i);
      const box = await btn.boundingBox();
      expect(box, `button ${i} should be visible`).not.toBeNull();
      expect(box.width, `button ${i} width (${box.width}px) must be >= 48px`).toBeGreaterThanOrEqual(48);
      expect(box.height, `button ${i} height (${box.height}px) must be >= 48px`).toBeGreaterThanOrEqual(48);
    }
  });

  test('colour keys navigate to their assigned pages', async ({ page }) => {
    // Page 888's colour keys (row 23): 100, 101, 199, 900 — all of which exist,
    // so every key can be tested from there.
    // red(0)=100, green(1)=101, yellow(2)=199, cyan(3)=900.
    await page.goto('/');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await expect(page.locator('#grid')).toContainText('P888');
    // Wait for colour keys to update to 888's row 23 labels.
    await expect(page.locator('#kp-y')).toContainText('199', { timeout: 5000 });
    await expect(page.locator('#kp-r')).toContainText('100');
    await expect(page.locator('#kp-g')).toContainText('101');
    await expect(page.locator('#kp-c')).toContainText('900');

    // Red key -> page 100 (the index).
    await page.locator('#kp-r').click();
    await expect(page.locator('#grid')).toContainText('P100');

    // Return to 888 and press the green key -> page 101.
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await expect(page.locator('#grid')).toContainText('P888');
    await expect(page.locator('#kp-g')).toContainText('101', { timeout: 5000 });
    await page.locator('#kp-g').click();
    await expect(page.locator('#grid')).toContainText('P101');

    // Return to 888 and press the yellow key -> page 199.
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await expect(page.locator('#grid')).toContainText('P888');
    await expect(page.locator('#kp-y')).toContainText('199', { timeout: 5000 });
    await page.locator('#kp-y').click();
    await expect(page.locator('#grid')).toContainText('P199');

    // Return to 888 and press the cyan key -> page 900.
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await expect(page.locator('#grid')).toContainText('P888');
    await expect(page.locator('#kp-c')).toContainText('900', { timeout: 5000 });
    await page.locator('#kp-c').click();
    await expect(page.locator('#grid')).toContainText('P900');
  });

  test('colour key labels show page number and text from row 23', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    // After loading page 100, colour key buttons must show labels from row 23.
    // Page 100 row 23: "100 Index|101 Help|110 Alert|190 Hold"
    await expect(page.locator('#kp-r')).toContainText('100');
    await expect(page.locator('#kp-g')).toContainText('101');
    await expect(page.locator('#kp-y')).toContainText('110');
    await expect(page.locator('#kp-c')).toContainText('190');

    // Now navigate to page 888 and check the labels update to 888's row 23.
    // Page 888 row 23: "100 Index|101 Help|199 Sources|900 Setup"
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await expect(page.locator('#grid')).toContainText('P888');
    // Wait for labels to update after async route.
    await expect(page.locator('#kp-y')).toContainText('199', { timeout: 5000 });
    await expect(page.locator('#kp-c')).toContainText('900');
  });

  test('C button clears the last entered digit', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    // Type digit 8 to start the buffer; header shows P8__.
    await page.locator('.kp-btn[data-digit="8"]').nth(0).click();
    await expect(page.locator('#grid')).toContainText('P8__');

    // Press C to clear the last digit; header returns to P100.
    await page.locator('#kp-clear').click();
    await expect(page.locator('#grid')).toContainText('P100');
  });

  test('saves screenshot of mobile viewport', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);
    await page.screenshot({ path: 'captures/keypad-mobile.png', fullPage: true });
  });
});
