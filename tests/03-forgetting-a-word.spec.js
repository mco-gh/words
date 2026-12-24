const { test, expect } = require('@playwright/test');
const { card, progress, openApp, rate, expectWord, expectCounters, stat, expectDone } = require('./helpers');

test('a forgotten word returns in the same session until it is remembered', async ({ page }) => {
  await openApp(page, {
    settings: { newPerDay: 0 },
    progress: { en: progress({ 0: card(30, 0), 1: card(10, 0), 2: card(10, 0) }) },
  });

  await expectWord(page, 'the');
  await rate(page, 'Again');
  await expectCounters(page, { Learning: 1, Review: 2 });

  // It no longer counts as learned or mastered.
  await page.getByRole('link', { name: 'Progress' }).click();
  await expect(stat(page, 'Words learned')).toHaveText('2');
  await expect(stat(page, 'Mastered')).toHaveText('0');
  await page.getByRole('link', { name: 'Study' }).click();

  await expectWord(page, 'be');
  await rate(page, 'Good');
  await expectWord(page, 'and');
  await rate(page, 'Good');

  await expectWord(page, 'the');
  await rate(page, 'Again');
  await expectWord(page, 'the');
  await rate(page, 'Good');
  await expectDone(page);
  await expect(stat(page, 'Studied today')).toHaveText('3');
});
