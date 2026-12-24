const { test, expect } = require('@playwright/test');
const { openApp, button, rate, rating, expectWord, expectCounters, stat, expectDone } = require('./helpers');

test('a new learner studies the day\'s words and finishes', async ({ page }) => {
  await openApp(page); // nothing saved: a genuine first visit with default settings
  await expectCounters(page, { New: 10, Learning: 0, Review: 0 });
  await expect(page.getByText('New word', { exact: true })).toBeVisible();
  await expect(rating(page, 'Good')).toBeHidden();

  await rate(page, 'Easy'); // back in 4 days, so not due tomorrow
  await expectCounters(page, { New: 9 });
  for (let i = 0; i < 9; i++) await rate(page, 'Good');

  await expectDone(page);
  await expect(stat(page, 'Studied today')).toHaveText('10');
  await expect(stat(page, 'Day streak')).toHaveText('1');
  await expect(stat(page, 'Due tomorrow')).toHaveText('19'); // 9 reviews + 10 new words

  await button(page, 'Learn 10 more new words').click();
  await expectCounters(page, { New: 10 });
});

test('a session can be done with the keyboard alone', async ({ page }) => {
  await openApp(page, { settings: { newPerDay: 3 } });
  for (const [word, meaning, key] of [
    ['the', 'Used to refer to something already mentioned', '3'],
    ['be', 'To exist; to be alive', '2'],
    ['and', 'Used to join two or more things', '4'],
  ]) {
    await expectWord(page, word);
    await page.keyboard.press('Space');
    await expect(page.getByText(meaning)).toBeVisible();
    await expect(rating(page, 'Good')).toBeVisible();
    await page.keyboard.press(key);
  }
  await expectDone(page);
  await expect(stat(page, 'Studied today')).toHaveText('3');
});
