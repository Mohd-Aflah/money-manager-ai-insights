// The page. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { read, months, analyse, facts, fill, money, refused, show } from './money.js';
import { forecast } from './forecast.js';
const $ = (id) => document.getElementById(id),
  el = (t, c, ...k) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    e.append(...k);
    return e;
  },
  row = (name, ...cells) =>
    el('tr', '', Object.assign(el('th', '', name), { scope: 'row' }), ...cells.map((c) => el('td', '', c))),
  label = (m, o = { month: 'long', year: 'numeric' }) =>
    new Date(m + '-01T00:00Z').toLocaleDateString('en', { ...o, timeZone: 'UTC' }),
  /** The model is asked by the local server, so the public page has none. */
  LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
let data = null,
  now = null,
  turn = 0;
const round = (v) =>
  new Intl.NumberFormat('en', { style: 'currency', currency: data.currency, maximumFractionDigits: 0 }).format(v);

/** The estimate uses whole months only. The first month is left out, since an export may start part way through it. */
function showForecast() {
  const whole = months(data.list)
      .slice(1)
      .filter((m) => m < thisMonth()),
    f = forecast(whole.map((m) => analyse(data.list, m).spent));
  if (!f) {
    $('next').textContent = 'An estimate for next month needs at least seven months of data.';
    $('tested').replaceChildren();
    return;
  }
  $('next').textContent =
    `The month after ${label(whole.at(-1))} may cost about ${round(f.amount)}, going by ${f.name}. Tested on ${f.tests} earlier months, this was typically ${round(f.typicalMiss)} off. The range ${round(f.low)} to ${round(f.high)} is made to hold the month about ${f.share * 10} times in 10, if your spending goes on as before.`;
  $('tested').replaceChildren(
    el(
      'table',
      '',
      el(
        'thead',
        '',
        el(
          'tr',
          '',
          ...['Way of guessing', 'Average miss', 'Largest miss', ''].map((t) =>
            Object.assign(el('th', '', t), { scope: 'col' }),
          ),
        ),
      ),
      el(
        'tbody',
        '',
        ...f.tried.map((t, i) =>
          row(t.name[0].toUpperCase() + t.name.slice(1), round(t.average), round(t.worst), i ? '' : 'Used'),
        ),
      ),
    ),
  );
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
  $('chosen').replaceChildren(
    ...all.toReversed().map((m) => {
      const o = el('option', '', label(m) + (m === current ? ' (so far)' : ''));
      o.value = m;
      return o;
    }),
  );
  $('chosen').value = whole.at(-1) ?? all.at(-1);
  $('msg').textContent = `Showing ${name}.`;
  draw();
  showForecast();
}
const fact = (name, value, detail) =>
  el('div', '', el('dt', '', name), el('dd', '', value, ' ', el('small', '', detail)));
function draw() {
  turn++;
  const a = (now = analyse(data.list, $('chosen').value)),
    m = (v) => money(v, data.currency),
    gap = a.usualSpent === null ? 0 : a.spent - a.usualSpent;
  $('sum').replaceChildren(
    fact(
      'Spent',
      m(a.spent),
      a.usualSpent === null
        ? 'no earlier month to compare with'
        : Math.abs(gap) < 1
          ? 'about the same as usual'
          : `${m(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than usual`,
    ),
    fact('Income', m(a.income), ''),
    a.left >= 0 ? fact('Left over', m(a.left), '') : fact('More than income', m(-a.left), ''),
  );
  $('keyusual').textContent = a.compared
    ? `Usual, the average of the ${a.compared === 1 ? 'month' : a.compared + ' months'} before`
    : 'Usual (needs an earlier month)';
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
      return el(
        'div',
        'cat',
        el('span', '', c.name),
        track,
        el('span', '', m(c.now), ' ', el('small', '', c.usual === null ? '' : `usually ${m(c.usual)}`)),
      );
    }),
  );
  const high = Math.max(1, ...a.history.map((h) => h.spent));
  $('hist').replaceChildren(
    ...a.history.map((h) => {
      const b = el('i');
      b.style.height = (Math.max(0, h.spent) / high) * 78 + '%';
      return el(
        'div',
        'mon' + (h.month === a.month ? ' on' : ''),
        el('small', '', round(h.spent)),
        b,
        label(h.month, { month: 'short' }),
      );
    }),
  );
  $('repeat').replaceChildren(
    ...(a.repeating.length
      ? a.repeating.map((r) => row(r.note, r.category, m(r.amount), m(r.amount * 12)))
      : [row('None found', '', '', '')]),
  );
  drawComments();
}

/** Comments to try: one that is fine, and some ways in which a model could go wrong. */
function attempts(list) {
  const up = [...now.categories].sort((a, b) => b.now - (b.usual ?? b.now) - (a.now - (a.usual ?? a.now)))[0],
    code = (end) => list.find((f) => f.label.startsWith(`${up.name}: ${end}`))?.id,
    spent = code('spent'),
    more = code('amount'),
    [side, other] = up.now >= (up.usual ?? 0) ? ['above', 'below'] : ['below', 'above'];
  return [
    [
      'A correct comment',
      more
        ? `${up.name} cost {${spent}} this month, {${more}} ${side} the usual amount.`
        : `${up.name} cost {${spent}} this month.`,
    ],
    ['A made-up number', `${up.name} cost {${spent}}, so you could save 200 a month.`],
    ['A code that does not exist', `${up.name} cost {${spent}} and may reach {f99} next month.`],
    ['A number in words', `${up.name} cost {${spent}}, twice as much as in most homes.`],
    ...(more ? [['The wrong direction', `${up.name} was {${more}} ${other} the usual amount.`]] : []),
    ['No figure at all', `You spend far too much on ${up.name}.`],
  ];
}
function judge() {
  const list = facts(now),
    why = refused($('own').value, list);
  $('judged').className = 'note ' + (why ? 'bad' : 'good');
  $('judged').replaceChildren(
    el('strong', '', why ? 'Thrown away' : 'Shown to you as'),
    why ?? fill($('own').value, list, data.currency),
  );
}
/** Who answers on this computer: a free local model or Claude. */
let ai = { kind: 'none' };
async function meet() {
  try {
    ai = await (await fetch('api/ai')).json();
  } catch {
    ai = { kind: 'none', problem: 'The app is not responding. Check that it is still running.' };
  }
  say();
}
/** Says where the figures go before anything is sent. */
function say() {
  $('note').textContent = !LOCAL
    ? 'This public page has no AI account behind it, so nothing is sent. Run the app on your computer to get comments. The check beside this works here.'
    : (ai.problem ??
      (ai.kind === 'local'
        ? `A free model on this computer (${ai.model}) reads the figures below. Nothing leaves this computer. Small models make more mistakes, and it can take some minutes.`
        : "Claude reads the figures below, which are sent to Anthropic's API. This costs a little on your API account."));
}
function drawComments() {
  const list = facts(now),
    examples = attempts(list);
  $('tips').replaceChildren();
  $('ask').disabled = !LOCAL;
  $('ask').textContent = `Explain ${label(now.month)}`;
  say();
  $('seen').replaceChildren(
    ...list
      .map((f) => row(f.label, show(f, data.currency)))
      .map((tr, i) => {
        tr.prepend(el('td', '', el('code', '', list[i].id)));
        return tr;
      }),
  );
  $('tries').replaceChildren(
    ...examples.map(([name, text]) => {
      const b = Object.assign(el('button', '', name), { type: 'button' });
      b.onclick = () => {
        $('own').value = text;
        judge();
      };
      return b;
    }),
  );
  $('own').value = examples[0][1];
  judge();
}
$('own').oninput = judge;
$('ask').onclick = async () => {
  const f = facts(now),
    id = ++turn,
    name = $('ask').textContent;
  $('ask').disabled = true;
  $('ask').textContent = 'Reading the figures';
  try {
    await meet();
    const r = await fetch('/api/advise', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ currency: data.currency, facts: f }),
      }),
      j = await r.json();
    if (id !== turn) return;
    if (!r.ok) throw new Error(j.error);
    $('tips').replaceChildren(
      ...j.tips.map((t) =>
        el('li', '', el('strong', '', fill(t.title, f, data.currency)), fill(t.text, f, data.currency)),
      ),
      ...(j.dropped ? [el('p', 'quiet small', `Thrown away by the check: ${j.dropped}.`)] : []),
    );
  } catch (e) {
    if (id !== turn) return;
    $('tips').replaceChildren(
      el('p', '', e instanceof TypeError ? 'The app is not responding. Check that it is still running.' : e.message),
    );
  }
  $('ask').disabled = false;
  $('ask').textContent = name;
};
$('chosen').onchange = draw;
$('file').onchange = async (e) => {
  const f = e.target.files[0];
  if (f) open(await f.text(), f.name);
  e.target.value = '';
};
const example = async () => {
  try {
    const r = await fetch('example.csv');
    if (!r.ok) throw 0;
    open(await r.text(), 'example data, which is made up');
  } catch {
    $('msg').textContent = 'The example could not be loaded.';
  }
};
$('example').onclick = example;
if (LOCAL) await meet();
await example();
