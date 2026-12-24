const { test, expect } = require('@playwright/test');
const {
  card, progress, openApp, returnAfter, button, showAnswer, rating, rate, expectWord, expectCounters, stat, expectDone,
} = require('./helpers');

test('due words come up, and the rating decides when they come back', async ({ page }) => {
  await openApp(page, {
    settings: { newPerDay: 0 },
    // "the" and "be" are due today; "and" is not due for 40 days.
    progress: { en: progress({ 0: card(10, 0), 1: card(10, 0), 2: card(40, 40) }) },
  });

  await expectCounters(page, { New: 0, Learning: 0, Review: 2 });
  await expectWord(page, 'the');
  await showAnswer(page);
  await expect(rating(page, 'Hard')).toContainText('12 d');
  await expect(rating(page, 'Good')).toContainText('25 d');
  await rating(page, 'Good').click();

  await expectWord(page, 'be');
  await rate(page, 'Hard');
  await expectDone(page);
  await expect(stat(page, 'Studied today')).toHaveText('2');

  await page.reload();
  await expectDone(page);
  await expect(stat(page, 'Studied today')).toHaveText('2');

  // 12 days later only the "Hard" word is due; the "Good" one follows on day 25.
  await returnAfter(page, 11);
  await expectDone(page);
  await returnAfter(page, 12);
  await expectCounters(page, { Review: 1 });
  await expectWord(page, 'be');
  await rate(page, 'Easy');
  await returnAfter(page, 25);
  await expectCounters(page, { Review: 1 });
  await expectWord(page, 'the');
});

test('the daily limits cap new words and reviews', async ({ page }) => {
  const due = Object.fromEntries(Array.from({ length: 12 }, (_, id) => [id, card(10, 0)]));
  await openApp(page, { settings: { newPerDay: 0 }, progress: { en: progress(due) } });
  await expectCounters(page, { New: 0, Review: 12 });

  await button(page, 'Settings').click();
  await page.getByLabel('New words per day').fill('3');
  await page.getByLabel('Maximum reviews per day').fill('10');
  await button(page, 'Done').click();
  await expectCounters(page, { New: 3, Review: 10 });

  // The session opens with a new word, then a review. What was already done
  // today still counts towards both limits after a reload.
  await rate(page, 'Good');
  await rate(page, 'Good');
  await page.reload();
  await expectCounters(page, { New: 2, Review: 9 });
});
