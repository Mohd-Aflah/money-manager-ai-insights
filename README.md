# Money Manager AI Insights

Opens an export from my Money Manager app, compares each category with its usual amount, and asks AI what stands out. Every figure is worked out by the program, never by the AI.

**Live:** https://insights.aflah.xyz/ · **Documentation:** https://insights.aflah.xyz/documentation/

![One month against the usual amounts, example data](docs/pictures/month.png)

| The number check refusing a made-up figure | Trend and estimate, dark theme | Documentation in the site |
|---|---|---|
| ![The number check refusing a made-up figure](docs/pictures/comments.png) | ![Trend and estimate, dark theme](docs/pictures/trend-dark.png) | ![Documentation in the site](docs/pictures/documentation.png) |

## Features

- Reads Money Manager's CSV export and JSON backup
- Each category against the average of the three months before
- Month-by-month spending and repeating payments
- An estimate of next month's spending, with how far off it was on your own earlier months
- Plain-language observations and practical steps
- Any AI comment containing a number of its own is thrown away
- Notes, dates and account names are never sent, and the page lists everything that would be
- Write a comment yourself and see whether the number check lets it through

## Run it

The [public page](https://insights.aflah.xyz/) does everything except the AI comments, and reads your export in your browser.

For the comments, run it on your computer. You need [Node.js 20 or newer](https://nodejs.org) and access to the Claude API, which is paid.

```bash
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start
```

Then open http://localhost:3000. It starts with the example data; choose "Open your export" for your own.

## Test it

```bash
npm test
```

The tests use a stand-in for the Claude API, so they cost nothing. They do not measure how useful the real comments are.

## How it works

![Architecture of Money Manager AI Insights](docs/architecture.svg)

Your browser reads the file and does the sums. When you ask for an explanation, it sends a list of totals with a code each, such as `f3`. The AI may only refer to figures by code, and the program fills in the amounts.

## Limits

- The spending in the example and in the pictures is made up. The public page has no AI behind it and says so
- It can say what changed, not why
- Category names and totals are sent to Anthropic's API when you press Explain
- "Usual" means the average of up to three months before, so it says little when you have only a month or two
- The estimate needs seven months of data and cannot foresee one-off costs. Its range is the largest past miss, so a month can still fall outside it
- A payment counts as repeating when its note matches once a month for three months or more and the amount barely changes
- Not financial advice
- The default model, Claude Opus 5.6, needs 30-day data retention on the API account
- Made for one person on one computer. It has no sign-in, so do not put it on a public server

## Documentation

| Page | What it answers |
|---|---|
| [Overview](https://insights.aflah.xyz/documentation/overview/) | What the app works out, and why the AI is not allowed to write numbers. |
| [Run it](https://insights.aflah.xyz/documentation/run/) | Use the public page, or run it with AI comments on your computer. |
| [Number check and estimate](https://insights.aflah.xyz/documentation/checks/) | How a comment is refused, and how the estimate tests itself. |
| [Code and tests](https://insights.aflah.xyz/documentation/code/) | Where everything is, and what the tests cover. |
| [Limits](https://insights.aflah.xyz/documentation/limits/) | What it cannot tell you. |

The pages are built from this file and [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) by `node site/build.mjs`, and the tests fail when they are out of date.

## Credits

- Typeface [Public Sans](https://github.com/uswds/public-sans), SIL Open Font Licence, and icons from [Phosphor](https://phosphoricons.com), MIT
- Export format: [Money Manager](https://github.com/Mohd-Aflah/Money-manager-showcase) by Mohammed Aflah
- AI model: [Claude API](https://platform.claude.com/docs) by Anthropic

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
