// Shared helpers: a fixed clock, seeded progress, and ways to find things as a user would.
// Changes to this file need the user's approval (see .claude/hooks).
const { expect } = require('@playwright/test');

const DAY_MS = 864e5;
const NOON = Date.UTC(2026, 0, 15, 12); // Thursday 15 January 2026, 12:00 (tests run in UTC)

/** Day number of the fixed "today", as the app stores it. */
const TODAY = Math.floor(NOON / DAY_MS);

const progressKey = (study) => (study === 'en' ? 'wordspring.progress.v1' : `wordspring.progress.${study}.v1`);

/** A saved card: gap between reviews in days, and when it is due relative to today. */
const card = (gap, dueIn, { ease = 2.5, reviews = 3, lapses = 0 } = {}) => [gap, ease, TODAY + dueIn, reviews, lapses];

/** Saved progress from cards keyed by word position (0 = most common word) and a log keyed by days ago. */
const progress = (cards, answersByDaysAgo = {}) => ({
  v: 1,
  cards,
  daily: { day: -1, new: 0, rev: 0, done: 0, extra: 0 },
  log: Object.fromEntries(Object.entries(answersByDaysAgo).map(([ago, n]) => [TODAY - ago, n])),
});

/**
 * Open the app at the fixed date. Seeds are written once, before the app first
 * starts, so whatever the app saves afterwards survives reloads.
 */
async function openApp(page, { settings, progress: byStudy = {}, at = '/' } = {}) {
  const entries = Object.entries(byStudy).map(([study, p]) => [progressKey(study), p]);
  // Most common first, so tests know which words come up: the, be, and, of, to...
  if (settings) entries.push(['wordspring.settings.v1', { order: 'frequency', ...settings }]);
  await page.addInitScript((seed) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', 'yes');
    for (const [key, value] of seed) localStorage.setItem(key, JSON.stringify(value));
  }, entries);
  await page.clock.setFixedTime(NOON);
  await page.goto(at);
}

/** Come back `days` days after the fixed date. */
async function returnAfter(page, days) {
  await page.clock.setFixedTime(NOON + days * DAY_MS);
  await page.reload();
}

const button = (page, name) => page.getByRole('button', { name });
const showAnswer = (page) => button(page, 'Show answer').click();
/** The rating buttons read like "Good 25 d 3": label, next gap, shortcut key. */
const rating = (page, name) => button(page, new RegExp(`^${name}\\b`));

async function rate(page, name) {
  await showAnswer(page);
  await rating(page, name).click();
}

/** The word on the front of the current card. */
const expectWord = (page, word) =>
  expect(page.getByRole('paragraph').filter({ hasText: new RegExp(`^${word}$`), visible: true }).first()).toBeVisible();

/** The New / Learning / Review counters above the card. */
async function expectCounters(page, counters) {
  for (const [name, n] of Object.entries(counters)) {
    await expect(page.getByRole('listitem').filter({ hasText: new RegExp(`^${n} ${name}$`) })).toBeVisible();
  }
}

/** A labelled number, such as "Day streak". */
const stat = (page, label) => page.locator('dl > div')
  .filter({ has: page.getByRole('term').filter({ hasText: new RegExp(`^${label}$`) }), visible: true })
  .getByRole('definition');

const expectDone = (page) => expect(page.getByRole('heading', { name: 'All done for today' })).toBeVisible();

module.exports = {
  TODAY, card, progress, openApp, returnAfter, button, showAnswer, rating, rate, expectWord, expectCounters, stat, expectDone,
};
