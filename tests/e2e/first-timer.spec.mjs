import { test, expect } from '@playwright/test';

// First-time user walkthrough (accessibility-settings tasks 9–10 scope).
// The walkthrough exercises the full happy path with a fresh browser profile:
//   100 -> 101 -> 888 -> 901 (display) -> 901 (confirm ON) -> 902 (display)
//   -> 902 (confirm ON) -> 903 (display) -> 903 (confirm -> Korean) -> 100
//
// Test A (mobile project, tap only): uses only on-screen keypad taps.
// Test B (all projects): uses keyboard digit keys only.
// Settings are reset at the end of every test.

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Clear every Ghost Teletext setting key so the test starts from a blank slate. */
async function clearSettings(page) {
  await page.evaluate(() => {
    localStorage.removeItem('gt-large-text');
    localStorage.removeItem('gt-high-contrast');
    localStorage.removeItem('gt-language');
    localStorage.removeItem('gt-reduced-motion');
  });
}

/** Tap the on-screen keypad buttons for a three-digit page number. */
async function tapDigits(page, digits) {
  for (const d of String(digits)) {
    // Always use nth(0) so we reliably hit the first matching button.
    await page.locator(`.kp-btn[data-digit="${d}"]`).nth(0).click();
  }
}

/** Press keyboard digit keys for a three-digit page number. */
async function typeDigits(page, digits) {
  for (const d of String(digits)) {
    await page.keyboard.press(d);
  }
}

/**
 * Assert that the page is on the expected teletext page, the grid never
 * overflows sideways, and every keypad button is visible and uncovered.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string|number} pageId  Expected header text, e.g. 'P100'.
 * @param {string} label  Human-readable step label for error messages.
 */
async function assertStep(page, pageId, label) {
  const id = String(pageId);

  // 1. The grid header row contains the expected page identifier.
  await expect(page.locator('#grid'), `${label}: grid should show ${id}`).toContainText(id);

  // 2. The grid does not scroll sideways (scrollWidth <= clientWidth).
  const noHScroll = await page.locator('#grid').evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(noHScroll, `${label}: grid must not scroll sideways`).toBe(true);

  // 3. Every keypad button is visible and enabled (user is never stuck).
  const buttons = page.locator('#keypad .kp-btn');
  const count = await buttons.count();
  for (let i = 0; i < count; i++) {
    const btn = buttons.nth(i);
    await expect(btn, `${label}: button ${i} must be visible`).toBeVisible();
    const disabled = await btn.evaluate((el) => el.disabled || el.getAttribute('disabled') !== null);
    expect(disabled, `${label}: button ${i} must not be disabled`).toBe(false);
  }
}

// ---------------------------------------------------------------------------
// Test A — mobile only, on-screen keypad taps
// ---------------------------------------------------------------------------
test.describe('Test A: first-timer walkthrough (mobile tap only)', () => {
  test.beforeEach(async ({}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Test A runs in the mobile project only');
  });

  test('full walkthrough via on-screen keypad taps', async ({ page }) => {
    // Fresh profile: clear any stored settings before loading the page.
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');

    // --- Step 1: start on page 100 (index) --------------------------------
    await assertStep(page, 'P100', 'step 1 (start at P100)');
    await page.screenshot({ path: 'captures/first-timer/A-01-p100.png', fullPage: true });

    // --- Step 2: navigate to page 101 (help) ------------------------------
    await tapDigits(page, '101');
    await expect(page.locator('#grid')).toContainText('P101');
    await assertStep(page, 'P101', 'step 2 (P101)');
    await page.screenshot({ path: 'captures/first-timer/A-02-p101.png', fullPage: true });

    // --- Step 3: navigate to page 888 (test page) -------------------------
    await tapDigits(page, '888');
    await expect(page.locator('#grid')).toContainText('P888');
    await assertStep(page, 'P888', 'step 3 (P888)');
    await page.screenshot({ path: 'captures/first-timer/A-03-p888.png', fullPage: true });

    // --- Step 4: first visit to 901 (display only, no toggle) -------------
    await tapDigits(page, '901');
    await expect(page.locator('#grid')).toContainText('P901');
    // First visit must NOT toggle large-text.
    await expect(page.locator('html')).not.toHaveClass(/large-text/);
    await assertStep(page, 'P901', 'step 4 (P901 first visit)');
    await page.screenshot({ path: 'captures/first-timer/A-04-p901-display.png', fullPage: true });

    // --- Step 5: second visit to 901 (confirm-toggle -> large-text ON) ----
    await tapDigits(page, '901');
    await page.waitForTimeout(500);
    // Confirm-toggle must enable large-text.
    await expect(page.locator('html')).toHaveClass(/large-text/);
    // Grid must still show P901, now with 'ON'.
    await expect(page.locator('#grid')).toContainText('P901');
    const grid901Text = await page.locator('#grid').innerText();
    expect(grid901Text, 'step 5: grid should contain ON').toContain('ON');
    await assertStep(page, 'P901', 'step 5 (P901 confirm ON)');
    await page.screenshot({ path: 'captures/first-timer/A-05-p901-on.png', fullPage: true });

    // --- Step 6: first visit to 902 (display only, high-contrast OFF) -----
    await tapDigits(page, '902');
    await expect(page.locator('#grid')).toContainText('P902');
    await expect(page.locator('html')).not.toHaveClass(/high-contrast/);
    await assertStep(page, 'P902', 'step 6 (P902 first visit)');
    await page.screenshot({ path: 'captures/first-timer/A-06-p902-display.png', fullPage: true });

    // --- Step 7: second visit to 902 (confirm-toggle -> high-contrast ON) -
    await tapDigits(page, '902');
    await page.waitForTimeout(500);
    await expect(page.locator('html')).toHaveClass(/high-contrast/);
    await expect(page.locator('#grid')).toContainText('P902');
    await assertStep(page, 'P902', 'step 7 (P902 confirm ON)');
    await page.screenshot({ path: 'captures/first-timer/A-07-p902-on.png', fullPage: true });

    // --- Step 8: first visit to 903 (display only, language still EN) -----
    await tapDigits(page, '903');
    await expect(page.locator('#grid')).toContainText('P903');
    await assertStep(page, 'P903', 'step 8 (P903 first visit)');
    await page.screenshot({ path: 'captures/first-timer/A-08-p903-display.png', fullPage: true });

    // --- Step 9: second visit to 903 (confirm-toggle -> switch to Korean) -
    await tapDigits(page, '903');
    await page.waitForTimeout(500);
    // After the language toggle the app reloads 903 in Korean; the page id
    // must still be visible in the header row (P903).
    await expect(page.locator('#grid')).toContainText('P903');
    await assertStep(page, 'P903', 'step 9 (P903 confirm -> Korean)');
    await page.screenshot({ path: 'captures/first-timer/A-09-p903-ko.png', fullPage: true });

    // --- Step 10: return to page 100 via the red colour key (index) --------
    // Page 903 (both languages) assigns the red key to page 100.
    // Wait for the colour key label to show 100 before clicking.
    await expect(page.locator('#kp-r')).toContainText('100', { timeout: 5000 });
    await page.locator('#kp-r').click();
    await expect(page.locator('#grid')).toContainText('P100');
    await assertStep(page, 'P100', 'step 10 (back to P100 via red key)');
    await page.screenshot({ path: 'captures/first-timer/A-10-p100-return.png', fullPage: true });

    // --- Cleanup: reset settings ------------------------------------------
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
  });
});

// ---------------------------------------------------------------------------
// Test B — all projects, keyboard digit keys only
// ---------------------------------------------------------------------------
test.describe('Test B: first-timer walkthrough (keyboard digits)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
  });

  test.afterEach(async ({ page }) => {
    // Reset settings so later tests start clean.
    await clearSettings(page);
    await page.reload();
    await page.waitForFunction(() => typeof window.GhostTeletext !== 'undefined');
  });

  test('full walkthrough via keyboard digit keys', async ({ page }, testInfo) => {
    const proj = testInfo.project.name;

    // --- Step 1: start on page 100 ----------------------------------------
    await assertStep(page, 'P100', `${proj} step 1 (start at P100)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-01-p100.png`, fullPage: true });

    // --- Step 2: navigate to page 101 -------------------------------------
    await typeDigits(page, '101');
    await expect(page.locator('#grid')).toContainText('P101');
    await assertStep(page, 'P101', `${proj} step 2 (P101)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-02-p101.png`, fullPage: true });

    // --- Step 3: navigate to page 888 -------------------------------------
    await typeDigits(page, '888');
    await expect(page.locator('#grid')).toContainText('P888');
    await assertStep(page, 'P888', `${proj} step 3 (P888)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-03-p888.png`, fullPage: true });

    // --- Step 4: first visit to 901 (display only, no toggle) -------------
    await typeDigits(page, '901');
    await expect(page.locator('#grid')).toContainText('P901');
    await expect(page.locator('html')).not.toHaveClass(/large-text/);
    await assertStep(page, 'P901', `${proj} step 4 (P901 first visit)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-04-p901-display.png`, fullPage: true });

    // --- Step 5: second visit to 901 (confirm-toggle -> large-text ON) ----
    await typeDigits(page, '901');
    await page.waitForTimeout(500);
    await expect(page.locator('html')).toHaveClass(/large-text/);
    await expect(page.locator('#grid')).toContainText('P901');
    const grid901TextB = await page.locator('#grid').innerText();
    expect(grid901TextB, `${proj} step 5: grid should contain ON`).toContain('ON');
    await assertStep(page, 'P901', `${proj} step 5 (P901 confirm ON)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-05-p901-on.png`, fullPage: true });

    // --- Step 6: first visit to 902 (display only, no toggle) -------------
    await typeDigits(page, '902');
    await expect(page.locator('#grid')).toContainText('P902');
    await expect(page.locator('html')).not.toHaveClass(/high-contrast/);
    await assertStep(page, 'P902', `${proj} step 6 (P902 first visit)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-06-p902-display.png`, fullPage: true });

    // --- Step 7: second visit to 902 (confirm-toggle -> high-contrast ON) -
    await typeDigits(page, '902');
    await page.waitForTimeout(500);
    await expect(page.locator('html')).toHaveClass(/high-contrast/);
    await expect(page.locator('#grid')).toContainText('P902');
    await assertStep(page, 'P902', `${proj} step 7 (P902 confirm ON)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-07-p902-on.png`, fullPage: true });

    // --- Step 8: first visit to 903 (display only, language still EN) -----
    await typeDigits(page, '903');
    await expect(page.locator('#grid')).toContainText('P903');
    await assertStep(page, 'P903', `${proj} step 8 (P903 first visit)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-08-p903-display.png`, fullPage: true });

    // --- Step 9: second visit to 903 (confirm-toggle -> switch to Korean) -
    await typeDigits(page, '903');
    await page.waitForTimeout(500);
    await expect(page.locator('#grid')).toContainText('P903');
    await assertStep(page, 'P903', `${proj} step 9 (P903 confirm -> Korean)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-09-p903-ko.png`, fullPage: true });

    // --- Step 10: return to page 100 via keyboard digits ------------------
    await typeDigits(page, '100');
    await expect(page.locator('#grid')).toContainText('P100');
    await assertStep(page, 'P100', `${proj} step 10 (back to P100 via digits)`);
    await page.screenshot({ path: `captures/first-timer/B-${proj}-10-p100-return.png`, fullPage: true });
  });
});
