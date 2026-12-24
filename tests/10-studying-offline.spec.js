const { test, expect } = require('@playwright/test');
const { openApp, button, rate, expectWord, expectCounters } = require('./helpers');

test.use({ serviceWorkers: 'allow' });

test('after one visit the app opens and works without a network', async ({ page, context }) => {
  await openApp(page, { settings: { newPerDay: 3 } });
  await expectWord(page, 'the');
  await page.evaluate(() => navigator.serviceWorker.ready); // the offline copy is saved

  await context.setOffline(true);
  await page.reload();
  await expectWord(page, 'the');
  await rate(page, 'Good');
  await page.reload();
  await expectWord(page, 'be');
  await expectCounters(page, { New: 2 });

  // A language never opened before is available too.
  await button(page, 'Settings').click();
  await page.getByLabel('Study language').selectOption('Français');
  await button(page, 'Done').click();
  await expectWord(page, 'le');
});
