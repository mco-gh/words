const { test, expect } = require('@playwright/test');
const { card, progress, openApp } = require('./helpers');

test('words can be found by spelling, by meaning and by status', async ({ page }) => {
  await openApp(page, {
    settings: {},
    progress: { en: progress({ 0: card(30, 10), 1: card(10, 3), 2: card(0, 0) }) },
  });
  await page.getByRole('link', { name: 'List' }).click();
  const search = page.getByRole('searchbox', { name: 'Search words' });
  const filter = page.getByLabel('Filter by status');
  const results = page.getByRole('listitem').filter({ hasText: /^#\d/ });
  await expect(page.getByText('2,809 words')).toBeVisible();

  // "tour" is found through its meaning, "A journey to visit several places".
  await search.fill('journey');
  await expect(results).toHaveCount(2);
  await expect(results.filter({ hasText: '#1621' })).toContainText('Traveling from one place to another');
  await expect(results.filter({ hasText: '#1089' })).toContainText('tour');

  await search.fill('zzzz');
  await expect(page.getByText('No words match.')).toBeVisible();
  await expect(results).toHaveCount(0);

  await search.fill('');
  for (const [status, word] of [['Mastered', 'the'], ['Young', 'be'], ['Learning', 'and']]) {
    await filter.selectOption(status);
    await expect(results).toHaveCount(1);
    await expect(results.getByText(word, { exact: true })).toBeVisible();
  }
  await filter.selectOption('Not seen');
  await expect(page.getByText('2,806 words')).toBeVisible();
});
