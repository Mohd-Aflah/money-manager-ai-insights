// Compares the words of a comment with the figures behind its codes. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
// It knows English only. Where a sentence can be read in two ways, the comment is refused.
const USUAL = /\b(?:usual|usually|normal|normally|average|typical|typically)\b/i,
  UP =
    /\b(?:above|more|higher|greater|beyond|exceed(?:s|ed)?|extra|r[io]se(?:s|n)?|rising|increas(?:e|es|ed|ing)|gr[eo]w(?:s|n|ing)?|growth|jump(?:s|ed)?|climb(?:s|ed)?|went up|gone up|up|over(?= (?:(?:your|the|its) )?(?:usual|normal|average|income)))\b/i,
  DOWN =
    /\b(?:below|less|lower|fewer|f[ae]ll(?:s|en|ing)?|decreas(?:e|es|ed|ing)|drop(?:s|ped|ping)?|declin(?:e|es|ed|ing)|reduc(?:ed|tion)|shr[aiu]nk|cheaper|sank|went down|gone down|down|under(?= (?:(?:your|the|its) )?(?:usual|normal|average)))\b/i,
  SAME =
    /\b(?:(?:same|much) as (?:usual|before|normal)|as usual|stayed the same|unchanged|no change|steady|stable|on par)\b/i,
  /** Other times. The figures know only this month and the usual amount. */
  ELSEWHEN = /\b(?:used to|previously|(?:last|previous) (?:month|year|week))\b/i,
  NOT = /\b(?:not|no|never|neither|nor|hardly|barely|without|instead of)\b|n[’']t\b/i,
  MOST = /\b(?:largest|biggest|highest|greatest|top)\b/i,
  LEAST = /\b(?:smallest|lowest|least)\b/i,
  MOVE = /\b(?:rise|increase|growth|jump|drop|fall|decrease|change|difference)\b/i,
  /** Everyday advice makes no claim about the figures, unless it also says what has happened. */
  ADVICE = /\b(?:could|can|may|might|would|try|consider|if|plan|set|check|keep|cook|compare|look|worth)\b/i,
  HAPPENED =
    /\b(?:rose|risen|fell|fallen|grew|grown|dropped|increased|decreased|jumped|climbed|declined|went|was|were|has|have|is|are)\b/i,
  /** What a comment has to say about a figure that belongs to no category. */
  NEEDS = {
    total: /\b(?:total|overall|altogether|spending|spent|all|costs?)\b/i,
    income: /\b(?:income|earned|earnings|came in|received)\b/i,
    left: /\b(?:left|remain\w*|after|spare|surplus|saved)\b/i,
    beyond: /\b(?:beyond|exceed\w*|over|more than|short)\b/i,
    repeat: /\b(?:repeat\w*|regular\w*|recurring|subscriptions?|every month|each month)\b/i,
  };
const ENDS = [
  [/^(.*): spent this month$/, 'now'],
  [/^(.*): usual amount$/, 'usual'],
  [/^(.*): (?:amount|percent) (?:above|below) usual$/, 'gap'],
];
/** What each label stands for: whose figure it is, and which of its figures. */
function sort(label) {
  for (const [end, part] of ENDS) {
    const m = end.exec(label);
    if (m) return { group: 'category', name: m[1], part };
  }
  if (label === 'Total spent this month') return { group: 'total', part: 'now' };
  if (label === 'Usual total spending') return { group: 'total', part: 'usual' };
  if (/^Total spending (?:rise above|drop below) usual$/.test(label)) return { group: 'total', part: 'gap' };
  if (label === 'Income this month') return { group: 'income', part: 'now' };
  if (label === 'Income left after spending') return { group: 'balance', part: 'left' };
  if (label === 'Spending beyond income') return { group: 'balance', part: 'beyond' };
  if (label === 'Number of repeating payments') return { group: 'repeat', part: 'count' };
  if (label === 'Repeating payments in total') return { group: 'repeat', part: 'sum' };
  return { group: 'other' };
}
const key = (s) => (s.group === 'category' ? `category ${s.name}` : s.group),
  escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Puts one private character in place of every category name, so that "Food and drink" stays in one piece. */
export function mask(text, list) {
  const names = [
      ...new Set(
        list
          .map((f) => sort(f.label))
          .filter((s) => s.name)
          .map((s) => s.name),
      ),
    ],
    order = names.toSorted((a, b) => b.length - a.length);
  let out = text;
  for (const n of order)
    out = out.replace(
      new RegExp(`(?<![\\p{L}\\p{N}])${escape(n)}(?![\\p{L}\\p{N}])`, 'giu'),
      String.fromCodePoint(0xf0000 + names.indexOf(n)),
    );
  return { text: out, names };
}
const NAME = /[\u{f0000}-\u{f00ff}]/gu,
  CODE = /\{(\w+)\}/g;

/** Why the words do not fit the figures, or null when nothing was found. `text` still holds its codes. */
export function misfit(text, list) {
  const { text: masked, names } = mask(text, list),
    facts = new Map(list.map((f) => [f.id, { ...f, ...sort(f.label) }])),
    subjects = new Map();
  for (const f of facts.values()) {
    const s = subjects.get(key(f)) ?? {};
    if (f.part === 'now' || f.part === 'usual') s[f.part] = f.value;
    subjects.set(key(f), s);
  }
  /** 1 above usual, -1 below, 0 the same, null when it cannot be known. */
  const sign = (k) => {
      const s = subjects.get(k);
      return s?.now === undefined || s.usual === undefined ? null : Math.sign(s.now - s.usual);
    },
    share = (k) => Math.abs(subjects.get(k).now - subjects.get(k).usual) / (subjects.get(k).usual || 1),
    called = (c) => `category ${names[c.codePointAt(0) - 0xf0000]}`,
    used = [...new Set([...masked.matchAll(CODE)].map((m) => key(facts.get(m[1]))))].filter((k) => sign(k) !== null);
  let last = null;
  for (const sentence of masked.split(/(?<=[.!?;])\s+|\n+/)) {
    const hasCode = /\{\w+\}/.test(sentence);
    for (const part of sentence.split(/,|[()–—]| - |\b(?:and|but|while|whereas|though|although)\b/i)) {
      const codes = [...part.matchAll(CODE)].map((m) => ({
          ...facts.get(m[1]),
          at: m.index,
          end: m.index + m[0].length,
        })),
        said = [...part.matchAll(NAME)].map((m) => ({ k: called(m[0]), at: m.index }));
      let from = 0;
      for (const c of codes) {
        const before = part.slice(from, c.at),
          after = part.slice(c.end),
          near = said.filter((s) => s.at < c.at).at(-1) ?? said.find((s) => s.at > c.at);
        from = c.end;
        if (c.group === 'category') {
          const whose = near?.k ?? last;
          if (!whose) return `It shows a figure of ${c.name} without naming it.`;
          if (whose !== key(c)) return `It shows a figure of ${c.name} beside another name.`;
        } else if (c.group !== 'other') {
          if (near && !(c.group === 'total' && /\b(?:total|overall|altogether)\b/i.test(part)))
            return `It shows "${c.label}" beside the name of a category.`;
          if (!(NEEDS[c.part] ?? NEEDS[c.group]).test(sentence) || (c.group !== 'repeat' && NEEDS.repeat.test(part)))
            return `It shows "${c.label}" without saying so.`;
        }
        const usualBefore = USUAL.test(
          before.replace(
            /\b(?:than|above|below|over|under) (?:(?:your|the|its|is) )*(?:usual|normal|average)\b(?! *$)/gi,
            '',
          ),
        );
        if (c.part === 'now' && usualBefore) return 'It calls the amount of this month the usual one.';
        if (ELSEWHEN.test(part)) return 'It speaks of another time, for which there is no figure.';
        if (c.part === 'usual' && !USUAL.test(part)) return 'It shows the usual amount without saying so.';
        if ((c.part === 'now' || c.part === 'usual') && /\bby (?:about |around |almost |nearly )?$/i.test(before))
          return 'It shows a whole amount as if it were the change.';
        if (
          (c.part === 'now' || c.part === 'usual') &&
          /^ (?:above|below|more|less|higher|lower|over|under)\b/i.test(after)
        )
          return 'It shows a whole amount as if it were the change.';
        if (
          c.part === 'gap' &&
          (/\bto (?:about |around |almost |nearly )?$/i.test(before) ||
            !(UP.test(part) || DOWN.test(part) || MOVE.test(part)))
        )
          return 'It shows a change as if it were the whole amount.';
        if (c.part === 'count' && /\b(?:total|cost|amount|sum|add)\b/i.test(part))
          return 'It shows a count as an amount.';
        if (
          c.part === 'sum' &&
          (/\bnumber of\b/i.test(part) || /^ (?:repeating |regular |recurring )?payments\b/i.test(after))
        )
          return 'It shows an amount as a count.';
        if (c.part === 'left' && (/\b(?:beyond|exceed\w*|over)\b/i.test(part) || UP.test(part)))
          return 'Income was not exceeded.';
        if (c.part === 'beyond' && (/\b(?:left|remain\w*|saved|surplus|spare)\b/i.test(part) || DOWN.test(part)))
          return 'No income was left.';
      }
      const up = UP.test(part),
        down = DOWN.test(part),
        same = SAME.test(part),
        most = MOST.test(part) || LEAST.test(part);
      const balance = codes.length > 0 && codes.every((c) => c.group === 'balance');
      if (
        (up || down || same || most) &&
        !balance &&
        !(!hasCode && ADVICE.test(sentence) && !HAPPENED.test(sentence))
      ) {
        const own = codes.map(key),
          about = own.length
            ? [...new Set(own)]
            : said.length
              ? [...new Set(said.map((s) => s.k))]
              : /\b(?:total|overall)\b/i.test(part)
                ? ['total']
                : used,
          signs = [...new Set(about.map(sign))];
        if (LEAST.test(part)) return 'It names a smallest amount, which is not checked.';
        if (MOST.test(part)) {
          const size = (k) =>
              MOVE.test(part) ? Math.abs(subjects.get(k).now - (subjects.get(k).usual ?? NaN)) : subjects.get(k).now,
            all = [...subjects.keys()].filter((k) => k.startsWith('category '));
          if (about.length !== 1 || !about[0].startsWith('category ') || !all.every((k) => !(size(k) > size(about[0]))))
            return 'It calls an amount the largest, and it is not.';
        }
        if (up || down || same) {
          if (ELSEWHEN.test(sentence)) return 'It speaks of another time, for which there is no figure.';
          if (/\bthan (?!(?:(?:your|the|its|is|in|it) )*(?:usual|normal|average|before|earlier|\{))/i.test(part))
            return 'It compares with something other than the usual amount.';
          if (NOT.test(part) || (up && down) || !about.length || signs.length !== 1 || signs[0] === null)
            return 'It is not clear what its "more" or "less" belongs to.';
          if (same && !(up || down) && about.some((k) => share(k) > 0.05))
            return 'It says that nothing changed, and that is not so.';
          if ((up && signs[0] < 0) || (down && signs[0] > 0)) return 'It has "more" and "less" the wrong way round.';
          if ((up || down) && signs[0] === 0 && !codes.some((c) => c.part === 'gap'))
            return 'It speaks of a change where there is none.';
        }
      }
      if (said.length) last = said.at(-1).k;
    }
  }
  return null;
}
