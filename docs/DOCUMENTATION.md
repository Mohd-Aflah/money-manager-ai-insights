# Money Manager AI Insights: documentation

## Files

| File | Purpose |
|---|---|
| `public/money.js` | Reads exports, works out figures, checks AI comments |
| `public/forecast.js` | The estimate for next month |
| `public/app.js` | The page |
| `public/example.csv` | Made-up example data |
| `public/kit/` | Shared frame, typeface and icons |
| `src/advise.js` | Asks the model |
| `src/server.js` | Local web server |
| `src/files.js` | Hands out the files in `public/` and nothing else |
| `site/` | Menu, address and chapters of the site, and `build.mjs`, which writes the documentation pages |
| `test/` | Tests |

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
3. `refused()` finds, and `trusted()` drops, any comment with an unknown code, no code, or a digit the model typed itself.
4. The page replaces the codes with formatted amounts.

This guarantees the amounts are real. It cannot guarantee that the words around them are right.

## How the estimate works

It uses whole months only and leaves out the first month, which an export may start part way through. Two simple methods are tried: repeat the last month, or average the last three. Each one guesses every past month from the months before it, and the method that was closer on average is used. The page shows its typical miss, and a range as wide as its largest miss.

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
