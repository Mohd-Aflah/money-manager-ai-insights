# Money Manager AI Insights: documentation

## Files

| File | Purpose |
|---|---|
| `public/money.js` | Reads exports, works out figures, checks AI comments |
| `public/app.js` | The page |
| `src/advise.js` | Asks the model |
| `src/server.js` | Local web server |
| `examples/example.csv` | Made-up example data |
| `test/insights.test.js` | Tests |

## Getting your export

In Money Manager, open Settings and choose Export transactions (CSV) or Export backup.

## Settings

| Variable | Meaning | Default |
|---|---|---|
| `ANTHROPIC_API_KEY` | Your API key, if you do not use `ant auth login` | none |
| `MODEL` | Model to use | `claude-opus-5-6` |
| `PORT` | Port to listen on | `3000` |

## How the number check works

1. `facts()` gives each figure a code.
2. The model writes sentences such as "Eating out cost {f12} this month".
3. `trusted()` drops any comment with an unknown code, no code, or a digit the model typed itself.
4. The page replaces the codes with formatted amounts.

This guarantees the amounts are real. It cannot guarantee that the words around them are right.

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
