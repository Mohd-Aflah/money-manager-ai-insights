# Money Manager AI Insights

Opens an export from my Money Manager app, compares each category with its usual amount, and asks AI what stands out. Every figure is worked out by the program, never by the AI.

![Money Manager AI Insights screenshot](docs/screenshot.png)

## Features

- Reads Money Manager's CSV export and JSON backup
- Each category against the average of the three months before
- Month-by-month spending and repeating payments
- An estimate of next month's spending, with how far off it was on your own earlier months
- Plain-language observations and practical steps
- Any AI comment containing a number of its own is thrown away
- Notes, dates and account names are never sent

## Run it

You need [Node.js 20 or newer](https://nodejs.org). The figures and charts work without an AI account. The explanations need access to the Claude API, which is paid.

```bash
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start
```

Then open http://localhost:3000 and choose your export, or try the example data.

## Test it

```bash
npm test
```

The tests use a stand-in for the Claude API, so they cost nothing. They do not measure how useful the real comments are.

## How it works

Your browser reads the file and does the sums. When you ask for an explanation, it sends a list of totals with a code each, such as `f3`. The AI may only refer to figures by code, and the program fills in the amounts.

More detail is in [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).

## Limits

- The comments in the screenshot are examples written by hand, and the spending is made up
- It can say what changed, not why
- Category names and totals are sent to Anthropic's API when you press Explain
- "Usual" means the average of up to three months before, so it says little when you have only a month or two
- The estimate needs seven months of data and cannot foresee one-off costs. Its range is the largest past miss, so a month can still fall outside it
- A payment counts as repeating when its note matches once a month for three months or more and the amount barely changes
- Not financial advice
- The default model, Claude Opus 5.6, needs 30-day data retention on the API account
- Made for one person on one computer. It has no sign-in, so do not put it on a public server

## Credits

- Export format: [Money Manager](https://github.com/Mohd-Aflah/Money-manager-showcase) by Mohammed Aflah
- AI model: [Claude API](https://platform.claude.com/docs) by Anthropic

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
