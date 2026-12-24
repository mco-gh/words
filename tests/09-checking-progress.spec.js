const { test, expect } = require('@playwright/test');
const { card, progress, openApp, stat } = require('./helpers');

test('the numbers match the study history', async ({ page }) => {
  await openApp(page, {
    settings: {},
    progress: {
      en: progress(
        {
          0: card(30, 5), // mastered
          1: card(21, 1), // mastered: exactly 3 weeks
          2: card(20, 5), // young
          3: card(10, -4), // young, overdue: counts as due today
          4: card(0, 0), // learning, due today
        },
        // Studied yesterday and the two days before; the gap on day 4 ends the streak.
        { 1: 4, 2: 5, 3: 6, 5: 7 },
      ),
    },
  });
  await page.getByRole('link', { name: 'Progress' }).click();

  await expect(stat(page, 'Day streak')).toHaveText('3');
  await expect(stat(page, 'Words learned')).toHaveText('4');
  await expect(stat(page, 'Mastered')).toHaveText('2');
  await expect(stat(page, 'Total reviews')).toHaveText('22');

  const mastery = page.getByRole('region', { name: 'Mastery' }).getByRole('listitem');
  await expect(mastery).toHaveText(['Mastered2', 'Young2', 'Learning1', 'Not seen2,804']);

  const due = page.getByRole('region', { name: /^Reviews due/ });
  await expect(due.getByRole('listitem')).toHaveCount(14);
  await expect(due.getByRole('listitem', { name: 'Thursday, January 15: 2' })).toBeVisible();
  await expect(due.getByRole('listitem', { name: 'Friday, January 16: 1' })).toBeVisible();
  await expect(due.getByRole('listitem', { name: 'Tuesday, January 20: 2' })).toBeVisible();
});
