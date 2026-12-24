const { test, expect } = require('@playwright/test');
const { card, progress, openApp, button, rate, expectWord, expectCounters } = require('./helpers');

async function study(page, language) {
  await button(page, 'Settings').click();
  await page.getByLabel('Study language').selectOption(language);
  await button(page, 'Done').click();
}

test('each study language has its own words and keeps its own progress', async ({ page }) => {
  await openApp(page, {
    settings: { newPerDay: 2 },
    progress: { en: progress({ 0: card(10, 0), 1: card(10, 5) }) },
  });
  await expectWord(page, 'and'); // the next unseen word
  await expectCounters(page, { New: 2, Review: 1 });

  await study(page, 'Français');
  await expectWord(page, 'le');
  await expectCounters(page, { New: 2, Review: 0 });
  await rate(page, 'Good');
  await expectWord(page, 'de');

  await study(page, 'English');
  await expectWord(page, 'and');
  await expectCounters(page, { New: 2, Review: 1 });

  // French remembers the word already studied, and the choice survives a reload.
  await study(page, 'Français');
  await expectWord(page, 'de');
  await page.reload();
  await expectWord(page, 'de');
  await expectCounters(page, { New: 1, Review: 0 });
});
