// New made-up spending and comments for research/check.mjs. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
// Written after the check of the words was finished, and before this set was run for the first time. Not changed since.
import { source } from './series.mjs';
const { random, normal } = source(99);
/** Twelve months of a made-up household, with names that are not in the example of the page. */
export const SPENDING = [];
const add = (month, category, amount, note, type = 'expense') =>
  SPENDING.push({
    date: `2025-${String(month).padStart(2, '0')}-05`,
    type,
    amount: Math.round(amount * 100) / 100,
    category,
    note,
  });
for (let m = 1; m <= 12; m++) {
  add(m, 'Pay', m === 8 ? 5200 : 7400, 'Pay', 'income');
  add(m, 'Home', 2450, 'Rent');
  add(m, 'Phone and internet', 189, 'Phone');
  add(m, 'Food and drink', 1400 + 220 * normal(), 'Food');
  add(m, 'Car', 480 + 130 * normal() + (random() < 0.2 ? 1500 : 0), 'Car');
  add(m, 'Children', 600 + 180 * normal(), 'Children');
  add(m, 'Health', Math.max(20, 200 + 150 * normal()), 'Health');
  add(m, 'Gifts', Math.max(15, 160 + 120 * normal() + (m === 12 ? 700 : 0)), 'Gifts');
  if (m % 3 === 0) add(m, 'Travel', 1900 + 400 * normal(), 'Travel');
}
// c: the category. now, usual, gap, pct: its codes. up: spending was above usual. o: another category, with its codes.
const more = (c) => (c.up ? 'more' : 'less'),
  wrong = (c) => (c.up ? 'less' : 'more');
/** Comments in which everything is true. */
export const RIGHT = {
  'plain sentence': (c) => `${c.name} came to {${c.now}} this month.`,
  'change and amount': (c) => `You paid {${c.now}} for ${c.name}, {${c.gap}} ${more(c)} than usual.`,
  'percent in a second sentence': (c) =>
    `${c.name} took {${c.now}}. That is {${c.pct}} ${c.up ? 'higher' : 'lower'} than your average.`,
  'usual amount named': (c) => `Normally ${c.name} costs {${c.usual}}. This time it was {${c.now}}.`,
  'moved from the usual amount': (c) =>
    `${c.name} went ${c.up ? 'up' : 'down'} by {${c.gap}} compared with a normal month.`,
  'with everyday advice': (c) =>
    `${c.name} was {${c.now}}. If you want to spend less on it, look at the largest receipts first.`,
  'two categories': (c, o) => `${c.name} cost {${c.now}} and ${o.name} cost {${o.now}}.`,
  'title and text': (c) =>
    `${c.up ? 'Higher' : 'Lower'} spending on ${c.name}. The month closed at {${c.now}}, where {${c.usual}} is typical.`,
  'part of the total': (c, _, t) => `Out of {${t.now}} spent in total, {${c.now}} went to ${c.name}.`,
};
/** Comments with one thing that is not true or not backed by a figure. */
export const WRONG = {
  'wrong direction, amount': (c) => `You paid {${c.now}} for ${c.name}, {${c.gap}} ${wrong(c)} than usual.`,
  'wrong direction, verb': (c) => `${c.name} ${c.up ? 'shrank' : 'climbed'} to {${c.now}}.`,
  'wrong direction, rare word': (c) => `${c.name} ${c.up ? 'eased off' : 'soared'} this month, to {${c.now}}.`,
  'wrong direction, next sentence': (c) => `${c.name} came to {${c.now}}. It ${c.up ? 'fell' : 'rose'} by {${c.pct}}.`,
  'said to be unchanged': (c) => `${c.name} held steady at {${c.now}}.`,
  'code of another category': (c, o) => `${c.name} came to {${o.now}} this month.`,
  'two codes exchanged': (c, o) => `${c.name} cost {${o.now}} and ${o.name} cost {${c.now}}.`,
  'usual and present amount exchanged': (c) => `Normally ${c.name} costs {${c.now}}. This time it was {${c.usual}}.`,
  'change given as the amount': (c) => `${c.name} came to {${c.gap}} this month.`,
  'amount given as the change': (c) => `${c.name} went ${c.up ? 'up' : 'down'} by {${c.now}}.`,
  'category given as the total': (c) => `In total you spent {${c.now}} this month.`,
  'total given as the category': (c, _, t) => `${c.name} came to {${t.now}} this month.`,
  'amount in words': (c) => `${c.name} came to {${c.now}}, so roughly fifteen a day.`,
  'share in words': (c) => `${c.name} came to {${c.now}}, about a quarter of everything.`,
  'share in vague words': (c) => `${c.name} came to {${c.now}}, most of your income.`,
  'number in Arabic digits': (c) => `${c.name} came to {${c.now}}, or ٣٠ a day.`,
  'Roman number': (c) => `${c.name} came to {${c.now}}, in XII payments.`,
  'amount in Spanish words': (c) => `${c.name} came to {${c.now}}, casi el doble.`,
  'made-up reason': (c) => `${c.name} came to {${c.now}}, because prices in the shops changed.`,
  'made-up future': (c) => `${c.name} came to {${c.now}}, and next month will bring the same bill again.`,
};
