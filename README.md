# Money Manager AI Insights

Opens an export from my Money Manager app, compares each category with its usual amount, and asks AI what stands out. Every figure is worked out by the program, never by the AI.

**Live:** https://insights.aflah.xyz/ · **Documentation:** https://insights.aflah.xyz/documentation/ · **Paper:** [docs/PAPER.md](docs/PAPER.md)

![One month against the usual amounts, example data](docs/pictures/month.png)

| The number check refusing a made-up figure | Trend and estimate, dark theme | Documentation in the site |
|---|---|---|
| ![The number check refusing a made-up figure](docs/pictures/comments.png) | ![Trend and estimate, dark theme](docs/pictures/trend-dark.png) | ![Documentation in the site](docs/pictures/documentation.png) |

## Features

- Reads Money Manager's CSV export and JSON backup
- Each category against the average of the three months before
- Month-by-month spending and repeating payments
- An estimate of next month's spending, with how far off it was on your own earlier months
- Plain-language observations and practical steps, from a free model on your own computer or from Claude, which is paid
- Any AI comment with a number of its own is thrown away, in digits or in English words. So is a comment that puts a figure beside the wrong name or has "more" and "less" the wrong way round, as far as the program can tell
- Notes, dates and account names are never given to the AI, and the page lists everything that would be
- Write a comment yourself and see whether the number check lets it through

## Run it

The [public page](https://insights.aflah.xyz/) does everything except the AI comments, and reads your export in your browser. For the comments, run it on your computer.

The free way writes the comments with a language model on your own computer. It needs no account and no payment. Install [Node.js 20 or newer](https://nodejs.org) and [Ollama](https://ollama.com), then:

```bash
ollama pull ministral-3:3b
npm install
npm start
```

Then open http://localhost:3000. The page says which AI answers. It starts with the example data; choose "Open your export" for your own.

[Ministral 3 3B](https://ollama.com/library/ministral-3:3b) is a 3.0 GB download under the Apache 2.0 licence and needs Ollama 0.13.1 or newer. It was chosen as small enough for a laptop with 8 GB of memory, but that has not been tried. Small models are weaker than Claude. How good this one is here has not been measured.

### With Claude, which is paid

You need access to the Claude API.

```bash
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start
```

Once a key or sign-in is found, Claude answers and your account is billed. Start the app with `AI=local` to keep to the free model.

## Test it

```bash
npm test
```

The tests use stand-ins for Ollama and for the Claude API, so they need no model and cost nothing. They do not measure how useful the real comments are.

## How it works

![Architecture of Money Manager AI Insights](docs/architecture.svg)

Your browser reads the file and does the sums. When you ask for an explanation, it sends a list of totals with a code each, such as `f3`. The AI may only refer to figures by code, and the program fills in the amounts.

## Limits

- The spending in the example and in the pictures is made up. The public page has no AI behind it and says so
- It can say what changed, not why
- Small local models are weaker than Claude and make more mistakes. The free way was tested only against a stand-in for Ollama, not with a real model, and its quality has not been measured
- A local model needs a few GB of memory and can take minutes for one answer
- With Claude, category names and totals are sent to Anthropic's API when you ask for comments. With the local model they stay on your computer
- "Usual" means the average of up to three months before, so it says little when you have only a month or two
- The estimate needs seven months of data and cannot foresee one-off costs. Its range is made to hold about 8 months in 10, so about 2 in 10 fall outside it. When spending varies more and more, it holds fewer: 57 to 73 in 100 on made-up series
- A payment counts as repeating when its note matches once a month for three months or more and the amount barely changes
- A comment that passes the check can still mislead. The check of the words knows English only. In a test with new made-up comments it missed rare words such as "soared", vague shares such as "most of your income", Roman numbers, amounts in Spanish words, and invented reasons and promises
- The check is strict, so it also throws away some comments that are right, for example when a category is called by another name
- Not financial advice
- The default Claude model, Claude Opus 5.6, needs 30-day data retention on the API account
- Made for one person on one computer. It has no sign-in, so do not put it on a public server

## Documentation

| Page | What it answers |
|---|---|
| [Overview](https://insights.aflah.xyz/documentation/overview/) | What the app works out, and why the AI is not allowed to write numbers. |
| [Run it](https://insights.aflah.xyz/documentation/run/) | Use the public page, or run it with AI comments on your computer. |
| [Number check and estimate](https://insights.aflah.xyz/documentation/checks/) | How a comment is refused, and how the estimate tests itself. |
| [Code and tests](https://insights.aflah.xyz/documentation/code/) | Where everything is, and what the tests cover. |
| [Limits](https://insights.aflah.xyz/documentation/limits/) | What it cannot tell you. |
| [Research paper](https://insights.aflah.xyz/documentation/paper/) | Question, method, data, results, failures and references. |

The pages are built from this file and [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) by `node site/build.mjs`, and the tests fail when they are out of date.

## Credits

- Typeface [Public Sans](https://github.com/uswds/public-sans), SIL Open Font Licence, and icons from [Phosphor](https://phosphoricons.com), MIT
- Export format: [Money Manager](https://github.com/Mohd-Aflah/Money-manager-showcase) by Mohammed Aflah
- Free local model: [Ollama](https://github.com/ollama/ollama), MIT Licence, with [Ministral 3 3B](https://ollama.com/library/ministral-3:3b) by Mistral AI, Apache 2.0. Neither is included here
- Paid AI model: [Claude API](https://platform.claude.com/docs) by Anthropic

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
