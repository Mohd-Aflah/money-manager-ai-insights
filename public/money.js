// Reads Money Manager exports and works out every figure. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { mask, misfit } from './claims.js';
export function parseCsv(text) {
  const rows = [[]];
  let cell = '',
    quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      rows.at(-1).push(cell);
      cell = '';
    } else if (c === '\n') {
      rows.at(-1).push(cell.replace(/\r$/, ''));
      cell = '';
      rows.push([]);
    } else cell += c;
  }
  rows.at(-1).push(cell);
  return rows.filter((r) => r.some(Boolean));
}
/** Accepts the app's CSV export or JSON backup. */
export function read(text) {
  let list, currency;
  const bad = new Error('That is not a Money Manager export. Choose the CSV export or the JSON backup.');
  if (/^\uFEFF?\s*\{/.test(text)) {
    let d;
    try {
      d = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch {
      throw bad;
    }
    d = d.app === 'money-manager' ? d.data : d;
    if (!Array.isArray(d?.transactions) || !Array.isArray(d.categories)) throw bad;
    currency = d.settings?.currency;
    const names = new Map(d.categories.map((c) => [c.id, c.name]));
    list = d.transactions.map((t) => ({
      date: t.date,
      type: t.type,
      amount: t.amount,
      category: names.get(t.categoryId),
      note: t.note,
    }));
  } else {
    const [head, ...rows] = parseCsv(text),
      col = (n) => head.indexOf(n);
    if (!head || ['Date', 'Type', 'Amount', 'Currency', 'Category', 'Note'].some((n) => col(n) < 0)) throw bad;
    currency = rows[0]?.[col('Currency')];
    list = rows.map((r) => ({
      date: r[col('Date')],
      type: r[col('Type')],
      amount: Number(r[col('Amount')]),
      category: r[col('Category')],
      note: r[col('Note')],
    }));
  }
  list = list
    .filter(
      (t) =>
        /^\d{4}-\d\d-\d\d$/.test(t.date) && Number.isFinite(t.amount) && (t.type === 'income' || t.type === 'expense'),
    )
    .map((t) => ({ ...t, category: t.category || 'No category', note: t.note || '' }));
  if (!list.length) throw new Error('That file has no income or expenses in it.');
  return { currency: /^[A-Z]{3}$/.test(currency) ? currency : 'USD', list };
}
const sum = (a) => Math.round(a.reduce((t, v) => t + v, 0) * 100) / 100;
export const months = (list) => {
  const all = list.map((t) => t.date.slice(0, 7)).sort(),
    out = [];
  let [y, m] = all[0].split('-').map(Number);
  for (;;) {
    const k = `${y}-${String(m).padStart(2, '0')}`;
    out.push(k);
    if (k >= all.at(-1)) return out;
    if (++m > 12) {
      m = 1;
      y++;
    }
  }
};
/** Figures for one month, compared with the average of up to three months before it. */
export function analyse(list, month) {
  const all = months(list),
    i = all.indexOf(month),
    before = all.slice(Math.max(0, i - 3), i),
    of = (m, type, cat) =>
      sum(
        list
          .filter((t) => t.date.startsWith(m) && t.type === type && (cat === undefined || t.category === cat))
          .map((t) => t.amount),
      ),
    usual = (type, cat) =>
      before.length ? Math.round((sum(before.map((m) => of(m, type, cat))) / before.length) * 100) / 100 : null;
  const spent = of(month, 'expense'),
    income = of(month, 'income'),
    window = [...before, month],
    names = [
      ...new Set(
        list.filter((t) => t.type === 'expense' && window.includes(t.date.slice(0, 7))).map((t) => t.category),
      ),
    ],
    categories = names
      .map((name) => ({ name, now: of(month, 'expense', name), usual: usual('expense', name) }))
      .sort((a, b) => b.now - a.now);
  const groups = new Map();
  for (const t of list)
    if (t.type === 'expense' && t.note.trim() && window.includes(t.date.slice(0, 7))) {
      const k = t.note.trim().toLowerCase();
      groups.set(k, [...(groups.get(k) ?? []), t]);
    }
  const repeating =
    before.length < 2
      ? []
      : [...groups.values()]
          .filter((g) => {
            const a = g.map((t) => t.amount),
              per = new Set(g.map((t) => t.date.slice(0, 7)));
            return (
              per.size >= 3 &&
              g.length === per.size &&
              g.some((t) => t.date.startsWith(month)) &&
              Math.max(...a) <= Math.min(...a) * 1.15
            );
          })
          .map((g) => ({
            note: g.at(-1).note.trim(),
            category: g[0].category,
            amount: g.find((t) => t.date.startsWith(month)).amount,
          }))
          .sort((a, b) => b.amount - a.amount);
  return {
    month,
    compared: before.length,
    spent,
    usualSpent: usual('expense'),
    income,
    left: Math.round((income - spent) * 100) / 100,
    categories,
    repeating,
    history: all.slice(Math.max(0, i - 11), i + 1).map((m) => ({ month: m, spent: of(m, 'expense') })),
  };
}
/** The only things sent to the model: totals with a code each. Notes, dates and account names stay in the browser. */
export function facts(a) {
  const out = [],
    add = (label, value, kind = 'money') => {
      if (value !== null && Number.isFinite(value)) out.push({ id: 'f' + (out.length + 1), label, value, kind });
    },
    pct = (n, u) => (u > 0 ? Math.round((Math.abs(n - u) / u) * 100) : null);
  add('Total spent this month', a.spent);
  add('Usual total spending', a.usualSpent);
  if (a.usualSpent)
    add(
      `Total spending ${a.spent >= a.usualSpent ? 'rise above' : 'drop below'} usual`,
      pct(a.spent, a.usualSpent),
      'percent',
    );
  add('Income this month', a.income);
  add(a.left >= 0 ? 'Income left after spending' : 'Spending beyond income', Math.abs(a.left));
  for (const c of a.categories.slice(0, 12)) {
    add(`${c.name}: spent this month`, c.now);
    add(`${c.name}: usual amount`, c.usual);
    if (c.usual) {
      add(
        `${c.name}: amount ${c.now >= c.usual ? 'above' : 'below'} usual`,
        Math.round(Math.abs(c.now - c.usual) * 100) / 100,
      );
      add(`${c.name}: percent ${c.now >= c.usual ? 'above' : 'below'} usual`, pct(c.now, c.usual), 'percent');
    }
  }
  if (a.repeating.length) {
    add('Number of repeating payments', a.repeating.length, 'count');
    add('Repeating payments in total', sum(a.repeating.map((r) => r.amount)));
  }
  return out;
}
export const money = (v, currency) => new Intl.NumberFormat('en', { style: 'currency', currency }).format(v);
export const show = (f, currency) =>
  f.kind === 'percent' ? f.value + '%' : f.kind === 'count' ? String(f.value) : money(f.value, currency);
/** Words that say how much. A plain number is let through before a word such as "months", and a quarter as part of a year. */
const COUNTED =
    '(?:whole |full |last |past |earlier )?(?:days?|weeks?|months?|years?|meals?|evenings?|categories|payments|things|steps|ways)',
  AMOUNT = new RegExp(
    '\\b(?:hundreds?|thousands?|millions?|billions?|lakhs?|crores?|dozens?|(?:one|single|few|several|dozen) (?:percent|per cent)|half|halves|halv(?:ed|ing)|doubl(?:e|ed|es|ing)|twice|thrice|tripl(?:e|ed|es|ing)|quadrupl\\w+|\\w+fold|(?<!\\b(?:this|last|next|per|each|every|the) )quarters?|thirds|(?:a|one) (?:third|fourth|fifth|sixth|tenth|couple|few hundred)|(?:two|three|four|five|six|seven|eight|nine|ten|many|several) times)\\b' +
      '|[%‰]|\\b\\w+-fold\\b|\\bone (?:dollar|euro|pound|dirham|rupee|riyal|cent)' +
      `|\\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\\b(?![ -]${COUNTED}\\b)`,
    'i',
  );
/** Why a comment is thrown away, or null when it may be shown. Only known codes may stand for figures. */
export function refused(comment, list) {
  const ids = new Set(list.map((f) => f.id)),
    used = [...comment.matchAll(/\{(\w+)\}/g)].map((m) => m[1]),
    unknown = used.find((u) => !ids.has(u)),
    rest = comment.replace(/\{\w+\}/g, '');
  if (/\p{N}/u.test(rest.normalize('NFKC'))) return 'It contains a digit that the writer typed.';
  if (/[{}]/.test(rest)) return 'It contains a bracket that is not part of a code.';
  if (unknown) return `There is no figure with the code ${unknown}.`;
  if (!used.length) return 'It uses no figure, so nothing backs it up.';
  const words = mask(rest, list).text;
  if (AMOUNT.test(words)) return 'It states an amount in words.';
  if (/(?!\p{Script=Latin})\p{L}/u.test(words)) return 'It holds words in a script that the check cannot read.';
  // {f1}{f2}, {f1},{f2} and {f1}k would each be shown as one figure that the program never worked out.
  if (/\p{L}\{\w+\}|\{\w+\}\p{L}|\}[^\s\p{L}{}]*\{/u.test(comment))
    return 'It joins a figure to a letter or to another figure.';
  return misfit(comment, list);
}
/** Keeps a tip only if every figure in it is a known code and its words fit the figures, as far as that can be checked. */
export const trusted = (tips, list) => tips.filter((t) => refused(`${t.title}. ${t.text}`, list) === null);
/** Puts the amounts in place of the codes. */
export const fill = (comment, list, currency) =>
  comment.replace(/\{(\w+)\}/g, (_, id) =>
    show(
      list.find((f) => f.id === id),
      currency,
    ),
  );
