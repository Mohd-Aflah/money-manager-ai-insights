// The page. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { read, months, analyse, facts, money, show } from './money.js';
import { forecast } from './forecast.js';
const $ = (id) => document.getElementById(id),
  el = (t, c, ...k) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    e.append(...k);
    return e;
  },
  label = (m, o = { month: 'long', year: 'numeric' }) =>
    new Date(m + '-01T00:00Z').toLocaleDateString('en', { ...o, timeZone: 'UTC' });
const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
let data = null,
  now = null,
  turn = 0;
/** The estimate uses whole months only. The first month is left out, since an export may start part way through it. */
function showForecast() {
  const whole = months(data.list)
      .slice(1)
      .filter((m) => m < thisMonth()),
    f = forecast(whole.map((m) => analyse(data.list, m).spent)),
    m = (v) =>
      new Intl.NumberFormat('en', { style: 'currency', currency: data.currency, maximumFractionDigits: 0 }).format(v);
  $('next').textContent = f
    ? `The month after ${label(whole.at(-1))} may cost about ${m(f.amount)}, going by ${f.name}. Tested on ${f.tests} earlier months, this was typically ${m(f.typicalMiss)} off, so allow for ${m(f.low)} to ${m(f.high)}.`
    : 'An estimate for next month needs at least seven months of data.';
}
export function open(text, name) {
  try {
    data = read(text);
  } catch (e) {
    $('msg').textContent = e.message;
    return;
  }
  const all = months(data.list),
    current = thisMonth(),
    whole = all.filter((m) => m < current);
  $('month').replaceChildren(
    ...all.toReversed().map((m) => {
      const o = el('option', '', label(m) + (m === current ? ' (so far)' : ''));
      o.value = m;
      return o;
    }),
  );
  $('month').value = whole.at(-1) ?? all.at(-1);
  $('pick').hidden = false;
  $('msg').textContent = `Showing ${name}.`;
  draw();
  showForecast();
}
function draw() {
  turn++;
  const a = (now = analyse(data.list, $('month').value)),
    m = (v) => money(v, data.currency);
  document.querySelector('main').hidden = false;
  $('tips').replaceChildren();
  $('ask').disabled = false;
  $('ask').textContent = 'Explain this month';
  $('total').textContent = `${m(a.spent)} spent`;
  const gap = a.usualSpent === null ? 0 : a.spent - a.usualSpent;
  $('vs').textContent =
    a.usualSpent === null
      ? 'No earlier month to compare with'
      : Math.abs(gap) < 1
        ? 'About the same as usual'
        : `${m(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than usual`;
  $('left').textContent = a.left >= 0 ? `${m(a.left)} of income left` : `${m(-a.left)} more than income`;
  $('keyusual').textContent = a.compared
    ? `usual, the average of the ${a.compared === 1 ? 'month' : a.compared + ' months'} before`
    : 'usual (needs an earlier month)';
  const top = Math.max(1, ...a.categories.flatMap((c) => [c.now, c.usual ?? 0]));
  $('cats').replaceChildren(
    ...a.categories.map((c) => {
      const bar = el('i'),
        track = el('div', 'track', bar);
      bar.style.width = (Math.max(0, c.now) / top) * 100 + '%';
      if (c.usual !== null) {
        const t = el('b');
        t.style.left = (c.usual / top) * 100 + '%';
        track.append(t);
      }
      const r = el(
        'div',
        'cat',
        el('span', '', c.name),
        track,
        el('span', '', m(c.now)),
        el('span', 'tip', c.usual === null ? m(c.now) : `${m(c.now)}, usually ${m(c.usual)}`),
      );
      r.tabIndex = 0;
      return r;
    }),
  );
  const high = Math.max(1, ...a.history.map((h) => h.spent));
  $('hist').replaceChildren(
    ...a.history.map((h) => {
      const b = el('i'),
        r = el(
          'div',
          'mon' + (h.month === a.month ? ' on' : ''),
          el('span', 'tip', `${label(h.month)}: ${m(h.spent)}`),
          b,
          label(h.month, { month: 'short' }),
        );
      b.style.height = (Math.max(0, h.spent) / high) * 78 + '%';
      r.tabIndex = 0;
      return r;
    }),
  );
  $('rep').hidden = !a.repeating.length;
  $('repeat').replaceChildren(
    ...a.repeating.map((r) => el('li', '', el('span', '', r.note), el('span', '', m(r.amount)))),
  );
}
export const tips = (list, f) =>
  $('tips').replaceChildren(
    ...list.map((t) => {
      const fill = (s) =>
        s.replace(/\{(\w+)\}/g, (_, id) =>
          show(
            f.find((x) => x.id === id),
            data.currency,
          ),
        );
      return el('li', '', el('strong', '', fill(t.title)), fill(t.text));
    }),
  );
$('ask').onclick = async () => {
  const f = facts(now),
    id = ++turn;
  $('ask').disabled = true;
  $('ask').textContent = 'Reading the figures';
  $('msg').textContent = '';
  try {
    const r = await fetch('/api/advise', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ currency: data.currency, facts: f }),
      }),
      j = await r.json();
    if (id !== turn) return;
    if (!r.ok) throw new Error(j.error);
    tips(j.tips, f);
  } catch (e) {
    if (id !== turn) return;
    $('tips').replaceChildren(
      el('p', '', e instanceof TypeError ? 'The app is not responding. Check that it is still running.' : e.message),
    );
  }
  $('ask').disabled = false;
  $('ask').textContent = 'Explain again';
};
$('month').onchange = draw;
$('file').onchange = async (e) => {
  const f = e.target.files[0];
  if (f) open(await f.text(), f.name);
  e.target.value = '';
};
$('example').onclick = async () => {
  try {
    open(await (await fetch('/example.csv')).text(), 'made-up example data');
  } catch {
    $('msg').textContent = 'The example could not be loaded.';
  }
};
