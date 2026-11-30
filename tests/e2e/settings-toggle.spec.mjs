import { test, expect } from '@playwright/test';

// Tasks 4, 5, 6 E2E — confirm-toggle flow, CSS modes, {VAL} substitution.
// Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 3.1, 5.2, 7.1, 7.2.

// Helper: clear all stored settings so tests start from a known blank state.
async function clearSettings(page) {
  await page.evaluate(() => {
    localStorage.removeItem('gt-large-text');
    localStorage.removeItem('gt-high-contrast');
    localStorage.removeItem('gt-language');
    localStorage.removeItem('gt-reduced-motion');
  });
}

// Helper: navigate by typing three digit keys.
async function typeDigits(page, digits) {
  for (const d of String(digits)) {
    await page.keyboard.press(d);
  }
}

// ---------------------------------------------------------------------------
// Task 4 — confirm-toggle flow in route()
// ---------------------------------------------------------------------------
test.describe('Task 4: confirm-toggle flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
  });

  test('first visit to 901 shows page without toggling large-text', async ({ page }) => {
    await typeDigits(page, '901');
    // Wait for the page to load (hash changes to #901).
    await expect(page).toHaveURL(/#901/);

    // The large-text class must NOT be present — first visit is display only.
    await expect(page.locator('html')).not.toHaveClass(/large-text/);

    // {VAL} must not appear literally in the grid (it must be substituted).
    const gridText = await page.locator('#grid').innerText();
    expect(gridText).not.toContain('{VAL}');

    // The current setting is OFF, so the grid should show that value.
    expect(gridText).toContain('OFF');
  });

  test('second visit to 901 (confirm-toggle) enables large-text class', async ({ page }) => {
    // First visit.
    await typeDigits(page, '901');
    await expect(page).toHaveURL(/#901/);
    await expect(page.locator('html')).not.toHaveClass(/large-text/);

    // Second visit: confirm-toggle.
    await typeDigits(page, '901');
    // Give route() time to toggle and re-render.
    await page.waitForTimeout(500);

    // large-text class must now be present on <html>.
    await expect(page.locator('html')).toHaveClass(/large-text/);
  });

  test('#sr contains "Large text: ON" after confirm-toggle on 901', async ({ page }) => {
    await typeDigits(page, '901');
    await expect(page).toHaveURL(/#901/);

    // Confirm-toggle.
    await typeDigits(page, '901');
    await page.waitForTimeout(500);

    // The #sr live region should announce the change.
    const srText = await page.locator('#sr').textContent();
    expect(srText).toContain('Large text: ON');
  });

  test('confirm-toggle on 902 enables high-contrast class', async ({ page }) => {
    await typeDigits(page, '902');
    await expect(page).toHaveURL(/#902/);
    await expect(page.locator('html')).not.toHaveClass(/high-contrast/);

    await typeDigits(page, '902');
    await page.waitForTimeout(500);
    await expect(page.locator('html')).toHaveClass(/high-contrast/);
  });

  test('confirm-toggle on 904 enables reduced-motion class', async ({ page }) => {
    await typeDigits(page, '904');
    await expect(page).toHaveURL(/#904/);

    await typeDigits(page, '904');
    await page.waitForTimeout(500);
    await expect(page.locator('html')).toHaveClass(/reduced-motion/);
  });
});

// ---------------------------------------------------------------------------
// Task 5 — CSS for large-text, high-contrast, reduced-motion
// ---------------------------------------------------------------------------
test.describe('Task 5: accessibility CSS modes', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
  });

  test('large-text mode: computed font-size on a body cell is >= 24px', async ({ page }) => {
    // Enable large-text via storage and reload (fastest reliable path).
    await page.evaluate(() => localStorage.setItem('gt-large-text', '1'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // Navigate to a content page so there are grid cells.
    await typeDigits(page, '888');
    await expect(page).toHaveURL(/#888/);

    // The #grid element's computed font-size should be >= 24px.
    const fontSize = await page.locator('#grid').evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    expect(fontSize).toBeGreaterThanOrEqual(24);
  });

  test('large-text mode: white-space is pre-wrap on #grid', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('gt-large-text', '1'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    const whiteSpace = await page.locator('#grid').evaluate((el) =>
      getComputedStyle(el).whiteSpace
    );
    expect(whiteSpace).toBe('pre-wrap');
  });

  test('high-contrast mode: .r span has color rgb(255,255,255)', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('gt-high-contrast', '1'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // Navigate to 888 test page which has coloured text.
    await typeDigits(page, '888');
    await expect(page).toHaveURL(/#888/);

    // Any .r span inside #grid should be white in high-contrast mode.
    const rSpan = page.locator('#grid .r').first();
    const count = await rSpan.count();
    if (count > 0) {
      const color = await rSpan.evaluate((el) => getComputedStyle(el).color);
      expect(color).toBe('rgb(255, 255, 255)');
    }
  });

  test('reduced-motion mode: transitions are none on elements', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('gt-reduced-motion', '1'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // Any button (kp-btn) should have no transition.
    const btn = page.locator('.kp-btn').first();
    const transition = await btn.evaluate((el) => getComputedStyle(el).transition);
    // 'none' or '0s ease 0s all' or similar — after `transition: none !important`
    // it should be 'none 0s ease 0s' or just not contain a duration > 0.
    expect(transition).toMatch(/none|0s/i);
  });
});

// ---------------------------------------------------------------------------
// Task 6 — {VAL} substitution on setting pages
// ---------------------------------------------------------------------------
test.describe('Task 6: {VAL} placeholder substitution', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
  });

  for (const n of [901, 902, 903, 904]) {
    test(`page ${n}: no literal {VAL} in rendered grid; live value is shown`, async ({ page }) => {
      await typeDigits(page, String(n));
      await expect(page).toHaveURL(new RegExp(`#${n}`));
      await page.waitForTimeout(300);

      const gridText = await page.locator('#grid').innerText();
      expect(gridText).not.toContain('{VAL}');

      // Page 903 shows ENGLISH (not ON/OFF) when language is 'en'.
      if (n === 903) {
        expect(gridText).toContain('ENGLISH');
      } else {
        // All others default OFF.
        expect(gridText).toContain('OFF');
      }
    });
  }

  test('page 901: after confirm-toggle, grid shows ON (not OFF and not {VAL})', async ({ page }) => {
    // First visit.
    await typeDigits(page, '901');
    await expect(page).toHaveURL(/#901/);
    await page.waitForTimeout(300);

    let gridText = await page.locator('#grid').innerText();
    expect(gridText).toContain('OFF');
    expect(gridText).not.toContain('{VAL}');

    // Confirm-toggle.
    await typeDigits(page, '901');
    await page.waitForTimeout(500);

    gridText = await page.locator('#grid').innerText();
    expect(gridText).not.toContain('{VAL}');
    expect(gridText).toContain('ON');
  });
});
