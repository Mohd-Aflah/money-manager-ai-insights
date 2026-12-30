# Money Manager AI Insights: documentation

## Files

| File | Purpose |
|---|---|
| `public/money.js` | Reads exports, works out figures, checks AI comments |
| `public/claims.js` | Compares the words of a comment with the figures behind its codes |
| `public/forecast.js` | The estimate for next month |
| `public/app.js` | The page |
| `public/example.csv` | Made-up example data |
| `public/kit/` | Shared frame, typeface and icons |
| `src/advise.js` | Asks the model |
| `src/local.js` | Talks to the local model, checks its replies, and chooses between it and Claude |
| `src/server.js` | Local web server |
| `src/files.js` | Hands out the files in `public/` and nothing else |
| `site/` | Menu, address and chapters of the site, and `build.mjs`, which writes the documentation pages |
| `docs/PAPER.md` | The research paper: question, method, data, results, limits and references |
| `standin/` | A stand-in for Ollama, used by the tests |
| `test/` | Tests |
| `research/` | Made-up comments and series, to test the number check and the estimate (`check.mjs`), and the results |

## Getting your export

In Money Manager, open Settings and choose Export transactions (CSV) or Export backup.

## Settings

| Variable | Meaning | Default |
|---|---|---|
| `AI` | `local` or `claude`. Without it, the local model answers when Claude has no key or sign-in and Ollama is running | none |
| `LOCAL_MODEL` | Local model to use, by its name in the [Ollama library](https://ollama.com/library) | `ministral-3:3b` |
| `LOCAL_CONTEXT` | How much text the local model can hold, in tokens (parts of words). More needs more memory | `8192` |
| `ANTHROPIC_API_KEY` | Your API key, if you do not use `ant auth login` | none |
| `MODEL` | Claude model to use | `claude-opus-5-6` |
| `PORT` | Port to listen on | `3000` |

In Bash, write a setting before the command: `AI=local npm start`. In PowerShell, use `$env:AI = 'local'; npm start`.

## The local model

`src/local.js` talks to [Ollama](https://docs.ollama.com/api) at `http://127.0.0.1:11434`, on the same computer. Your figures are sent nowhere else.

- Ollama is given the form that the reply must have. The program checks each reply against that form again, asks once more when it does not fit, and then gives up with a message
- A reply that was cut off, or that stopped before its last line, is not shown as complete
- Text that is too long is refused, not shortened without a word. An older Ollama may not know this setting
- Models that run on Ollama's own servers are refused, because your text would leave the computer
- Stopping or closing the page ends the request to Ollama

These paths were tested only against `standin/ollama.js`, a small stand-in that holds no model. The app has not yet been run with a real Ollama, and the quality of the replies has not been measured.

## Requests

| Address | Send | Get back |
|---|---|---|
| `GET /api/ai` | nothing | `kind` (`local` or `claude`), `model`, and `problem` when something is missing |
| `POST /api/advise` | `facts` and `currency` | `tips`, and `dropped`, the number of comments thrown away |

## How the number check works

1. `facts()` gives each figure a code.
2. The model writes sentences such as "Eating out cost {f12} this month".
3. `refused()` finds, and `trusted()` drops, any comment with an unknown code, no code, a digit of any script, or an amount in English words such as "twice" or "twenty". Numbers before a word such as "months" or "payments" are let through.
4. `misfit()` compares the words with the figures, as listed below.
5. The page replaces the codes with formatted amounts.

The same check runs on the comments of the local model and of Claude.

`misfit()` throws a comment away when

- a figure of a category stands beside another name, or beside none
- the usual amount is shown as this month's, or a change as the whole amount, or the other way round
- a word such as "more", "fell" or "steady" does not fit the figures, or it is not clear what it belongs to
- a category is called the largest and is not
- it speaks of last month or last year, for which the model has no figure

This guarantees that an amount put in for a code is real. It cannot guarantee that every word around it is right. The word lists are English and not complete, and a reason or a promise that the model invents is not noticed. `research/check.mjs` counts what passes.

## How the estimate works

It uses whole months only and leaves out the first month, which an export may start part way through. Two simple methods are tried: repeat the last month, or average the last three. Each one guesses every past month from the months before it, and the method that was closer on average is used. The page shows its typical miss.

The range is made to hold about 8 next months in 10. Its width is the past miss that a new one should stay under with this share. With only three or four past misses even the largest is too small, so it is multiplied by 1.3 or 1.1. These two numbers come from made-up series (`research/calibrate.mjs`). The share is right only when spending goes on as before.

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
