const { test, expect } = require('@playwright/test');
const { openApp, button, rate, showAnswer, expectWord } = require('./helpers');

test('the interface and meanings change language while the card stays put', async ({ page }) => {
  await openApp(page, { settings: { newPerDay: 3 } });
  await rate(page, 'Good');
  await expectWord(page, 'be');
  await showAnswer(page);
  await expect(page.getByText('To exist; to be alive')).toBeVisible();

  await button(page, 'Settings').click();
  await page.getByLabel('Explanation language').selectOption('Français');
  await button(page, 'Terminé').click();

  // Same word, still showing its answer, now explained in French.
  await expectWord(page, 'be');
  await expect(page.getByText('Être', { exact: true })).toBeVisible();
  await expect(button(page, /^Facile/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Progrès' })).toBeVisible();

  await page.reload();
  await expectWord(page, 'be');
  await expect(button(page, 'Voir la réponse')).toBeVisible();
});
