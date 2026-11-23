import { test, expect } from '@playwright/test';

// Grid rendering (Requirement 3.1-3.7). Loads page 888 in the browser via fetch,
// renders it with the exposed window.GhostTeletext API, and checks that each
// colour word is drawn in its colour, that the 40-column grid never scrolls
// sideways (at 360px in particular), and captures a screenshot per project for
// human visual review.

// Word -> (colour class, expected CSS hex). src/viewer.css sets these colours.
const COLOUR_WORDS = [
  { word: 'RED', cls: 'r', hex: '#ff4040' },
  { word: 'GREEN', cls: 'g', hex: '#40ff40' },
  { word: 'YELLOW', cls: 'y', hex: '#ffff40' },
  { word: 'MAGENTA', cls: 'm', hex: '#ff40ff' },
  { word: 'CYAN', cls: 'c', hex: '#40ffff' },
  { word: 'WHITE', cls: 'w', hex: '#ffffff' },
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

test.describe('grid rendering', () => {
  test('page 888 draws each colour word in its colour and fits the viewport', async ({ page }, testInfo) => {
    await page.goto('/');
    // The inlined viewer exposes its API once the classic script has run.
    await page.waitForFunction(() => window.GhostTeletext && window.GhostTeletext.renderPage);

    // Load page 888 in the browser and render it into the grid (Requirement 3.1).
    await page.evaluate(async () => {
      const res = await fetch('/p/en/888.txt');
      const text = await res.text();
      const pageObj = window.GhostTeletext.parsePage(text);
      window.GhostTeletext.renderPage(pageObj, document.getElementById('grid'));
    });

    // The 888 page is shown: its title and generated header are in the grid.
    await expect(page.locator('#grid')).toContainText('TEST PAGE');
    await expect(page.locator('#grid')).toContainText('P888');

    // Each colour word is in a span whose computed colour matches (Requirement 3.2).
    for (const { word, cls, hex } of COLOUR_WORDS) {
      const span = page.locator('#grid .' + cls).filter({ hasText: word }).first();
      await expect(span, word + ' span should be rendered').toBeVisible();
      const color = await span.evaluate((el) => getComputedStyle(el).color);
      const rgb = color.match(/\d+/g).map(Number);
      expect(rgb, word + ' computed ' + color + ' should equal ' + hex).toEqual(hexToRgb(hex));
    }

    // No horizontal scroll: 40 columns fit the viewport width (Requirement 3.6).
    const dims = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(dims.scrollWidth, 'scrollWidth should not exceed innerWidth').toBeLessThanOrEqual(
      dims.innerWidth
    );

    // Screenshot per project for human visual review.
    await page.screenshot({ path: 'captures/viewer-' + testInfo.project.name + '.png' });
  });
});
