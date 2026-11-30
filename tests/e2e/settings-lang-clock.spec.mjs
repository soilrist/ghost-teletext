import { test, expect } from '@playwright/test';

// Tasks 7 and 8 E2E — language routing + fallback; header clock + reduced-motion.
// Requirements: 4.1-4.5, 5.1, 5.4.

async function clearSettings(page) {
  await page.evaluate(() => {
    localStorage.removeItem('gt-large-text');
    localStorage.removeItem('gt-high-contrast');
    localStorage.removeItem('gt-language');
    localStorage.removeItem('gt-reduced-motion');
  });
}

async function typeDigits(page, digits) {
  for (const d of String(digits)) {
    await page.keyboard.press(d);
  }
}

// ---------------------------------------------------------------------------
// Task 7 — Language routing and fallback
// ---------------------------------------------------------------------------
test.describe('Task 7: language routing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
  });

  test('default language is English; page 100 shown in English', async ({ page }) => {
    // Page 100 is embedded inline in English. No fetch needed.
    const gridText = await page.locator('#grid').innerText();
    // Pages en/100.txt contains English words; ko/100.txt would have Korean.
    // Just confirm there is no lang-ko class.
    await expect(page.locator('html')).not.toHaveClass(/lang-ko/);
    expect(gridText.length).toBeGreaterThan(0);
  });

  test('switching to Korean loads Korean page when available', async ({ page }) => {
    // Visit 903 to see it, then confirm-toggle to switch to Korean.
    await typeDigits(page, '903');
    await expect(page).toHaveURL(/#903/);
    await page.waitForTimeout(300);

    // Confirm-toggle: switches to Korean and reloads 903 in Korean.
    await typeDigits(page, '903');
    await page.waitForTimeout(500);

    // lang-ko class should be on <html>.
    await expect(page.locator('html')).toHaveClass(/lang-ko/);

    // Page 903 in Korean should contain Korean characters in the grid.
    const gridText = await page.locator('#grid').innerText();
    // Korean text in ko/903.txt contains Korean characters.
    expect(gridText).toMatch(/[\uAC00-\uD7A3]/);
  });

  test('English-only page shows EN ONLY in status row when language is Korean', async ({ page }) => {
    // Switch to Korean first.
    await page.evaluate(() => localStorage.setItem('gt-language', 'ko'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
    await expect(page.locator('html')).toHaveClass(/lang-ko/);

    // Navigate to page 201, which only exists in English.
    await typeDigits(page, '201');
    await expect(page).toHaveURL(/#201/);
    await page.waitForTimeout(500);

    // The grid should show the English content (page 201 exists in English).
    const gridText = await page.locator('#grid').innerText();
    expect(gridText.length).toBeGreaterThan(0);

    // The status row (last row but one before colour keys; row index 22 in the
    // 24-row grid) should contain 'EN ONLY'.
    // We check the full innerText of the grid for 'EN ONLY'.
    expect(gridText).toContain('EN ONLY');
  });

  test('after language toggle, navigating to a bilingual page shows Korean', async ({ page }) => {
    // Switch to Korean via localStorage and reload.
    await page.evaluate(() => localStorage.setItem('gt-language', 'ko'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // Navigate to 901 which has a Korean version.
    await typeDigits(page, '901');
    await expect(page).toHaveURL(/#901/);
    await page.waitForTimeout(500);

    const gridText = await page.locator('#grid').innerText();
    // Korean 901 page title contains Korean characters.
    expect(gridText).toMatch(/[\uAC00-\uD7A3]/);
    // Status row should NOT say EN ONLY (Korean version exists).
    expect(gridText).not.toContain('EN ONLY');
  });
});

// ---------------------------------------------------------------------------
// Task 8 — Header clock and reduced-motion
// ---------------------------------------------------------------------------
test.describe('Task 8: header clock', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
  });

  test('with reduced-motion OFF, header row contains time with seconds (HH:MM:SS)', async ({ page }) => {
    // Ensure reduced-motion is off.
    await page.evaluate(() => localStorage.setItem('gt-reduced-motion', '0'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // Wait up to 2 s for the clock to tick at least once.
    await page.waitForTimeout(1500);

    // The first row of the grid is the header row.
    const headerRow = page.locator('#grid .row').first();
    const headerText = await headerRow.innerText();

    // Should match HH:MM:SS pattern.
    expect(headerText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('with reduced-motion ON, header row shows time without seconds (HH:MM only)', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('gt-reduced-motion', '1'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // Wait briefly for the clock to have been set.
    await page.waitForTimeout(500);

    const headerRow = page.locator('#grid .row').first();
    const headerText = await headerRow.innerText();

    // Should match HH:MM but NOT HH:MM:SS.
    expect(headerText).toMatch(/\d{2}:\d{2}/);
    expect(headerText).not.toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('after toggling reduced-motion ON, next clock tick omits seconds', async ({ page }) => {
    // Start with reduced-motion off.
    await page.evaluate(() => localStorage.setItem('gt-reduced-motion', '0'));
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // Confirm seconds are shown.
    await page.waitForTimeout(1500);
    let headerText = await page.locator('#grid .row').first().innerText();
    expect(headerText).toMatch(/\d{2}:\d{2}:\d{2}/);

    // Now toggle reduced-motion on (visit 904 then confirm).
    await typeDigits(page, '904');
    await expect(page).toHaveURL(/#904/);
    await typeDigits(page, '904');
    await page.waitForTimeout(500);

    // reduced-motion class should be present.
    await expect(page.locator('html')).toHaveClass(/reduced-motion/);

    // Navigate back to page 100 so there is a grid header with the clock.
    await typeDigits(page, '100');
    await expect(page).toHaveURL(/#100/);
    // Wait for the next clock tick (up to 2s for the 1s interval to fire once more).
    await page.waitForTimeout(1500);

    headerText = await page.locator('#grid .row').first().innerText();
    // After reduced-motion is ON, seconds should be absent.
    expect(headerText).not.toMatch(/\d{2}:\d{2}:\d{2}/);
    expect(headerText).toMatch(/\d{2}:\d{2}/);
  });
});
