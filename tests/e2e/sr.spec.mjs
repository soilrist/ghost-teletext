import { test, expect } from '@playwright/test';

// Screen-reader mirror (Requirement 6.1-6.3).
// After navigating to page 888:
//   - #sr live region text starts with 'Page 888. ' and contains no '{'
//   - #grid has aria-hidden="true"
//   - all buttons have accessible names

test.describe('screen-reader mirror', () => {
  test('live region, aria-hidden grid, and button accessible names', async ({ page }) => {
    await page.goto('/');
    // Wait for the viewer to boot and render page 100.
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.parsePage);

    // Navigate to page 888 by typing the three digits on the keyboard.
    await page.keyboard.press('8');
    await page.keyboard.press('8');
    await page.keyboard.press('8');

    // Wait for the page to load: title 'TEST PAGE' should appear in the grid.
    const grid = page.locator('#grid');
    await expect(grid).toContainText('TEST PAGE', { timeout: 5000 });

    // Requirement 6.1: grid must be hidden from the accessibility tree.
    await expect(grid).toHaveAttribute('aria-hidden', 'true');

    // Requirement 6.2: live region reflects the page as plain text.
    const sr = page.locator('#sr');
    const srText = await sr.textContent({ timeout: 5000 });
    expect(srText, 'live region should start with "Page 888. "').toMatch(/^Page 888\. /);
    expect(srText, 'live region should not contain "{"').not.toContain('{');

    // Requirement 6.3: every <button> in the keypad must have an accessible name.
    const buttons = page.locator('#keypad button');
    const count = await buttons.count();
    expect(count, 'keypad must have at least one button').toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const btn = buttons.nth(i);
      const ariaLabel = await btn.getAttribute('aria-label');
      const textContent = await btn.textContent();
      const name = (ariaLabel || textContent || '').trim();
      expect(name, `button ${i} must have an accessible name`).not.toBe('');
    }
  });
});
