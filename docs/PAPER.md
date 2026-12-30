# No digits allowed: letting a model comment on spending without letting it write numbers

Mohammed Aflah, 2026. Technical report, not peer reviewed.

## Abstract

A language model that comments on somebody's spending can get the amounts wrong. This report describes a tool that takes the numbers away from the model. A program reads an export of a budget app, works out every figure and gives each a code. The model may only write sentences with these codes, and the program puts the amounts in. A comment with a digit of its own, an unknown code or no code is thrown away. The check was tested with comments made by a program about 313 figures from a made-up example. It threw away every comment with a typed digit or an invented code. It let through every comment with an invented amount in words or in Hindi digits, with the code of a different figure, or with "above" and "below" exchanged. The tool also estimates next month's spending with one of two simple methods and gives a range as wide as its largest past miss. On random series this range held the next month in 69% to 74% of cases after six months of data, 88% to 90% after twelve and 95% after twenty-four. No model was run, no real spending was used, and the usefulness of the comments was not measured. Nothing here is financial advice.

## Introduction

People often want to know what changed in their spending this month, and whether next month will be similar. The sums are easy for a program. Putting them into a few readable sentences is easier for a language model. A model that also handles the sums, however, can state an amount that is simply wrong, and it will look the same as a right one.

This report asks:

1. Can the amounts in a generated comment be made right by construction?
2. What can still be wrong in a comment that passes?
3. How far can a simple estimate of next month's spending be trusted, and does its range say so honestly?

The idea of filling amounts into gaps in a text is old. The contribution is a small working version with a strict check, and a measurement of what the check and the estimate do not do.

## Related work

Turning data into text is an old field, and filling fixed gaps is its simplest method. Reiter and Dale describe the classic steps from data to sentences [1]. Later systems learn to write from examples. Wiseman et al. found that such systems write fluent texts with many statements that the data does not support [2]. Thomson and Reiter proposed a careful method in which people mark every wrong number, name and word in a generated text [3].

Another line of work lets the model write a small program and leaves the sums to a computer [4, 5]. The design here goes further in one direction: the model does no sums at all and never sees a reason to.

On the estimate, competitions between forecasting methods have shown that simple methods are hard to beat with short series [6, 7]. Tashman describes how to test a forecast only on later data [8]. Using the size of past errors as a range is close to conformal prediction, which states when such ranges hold their promise [9]. Howard et al. found that people expect to spend less than they do in the end, partly because they forget unusual costs [10]. A figure based on past months can correct a part of this.

## Data

| Material | Size | Origin |
|---|---|---|
| Example export | 188 entries, ten months of 2026 | Made up for the page, in `public/example.csv` |
| Figures from it | 313, from nine months | Worked out by the program |
| Comments | Ten kinds, made by rule | Made by `research/check.mjs` |
| Series for the estimate | Four kinds, three lengths, 5,000 of each | Random numbers with a fixed start |

No real bank or budget data was used. All material is part of the project, under the MIT licence.

## Method

**Figures.** The program reads the CSV export or JSON backup in the browser. For the chosen month it works out the spending, the income and the spending in each category. The usual amount is the average of up to three months before. It also finds repeating payments: the same note once a month for at least three months, with amounts at most 15% apart. Each figure gets a code such as `f3` and a label.

**What the model gets.** It gets the list of codes, labels and values, and the currency. Notes, dates and account names are never sent. The model returns three to five comments in a fixed form and must write a figure only as its code in brackets.

The default is Ministral 3 with 3 billion parameters [11] on the user's computer. Claude, a paid model, can be used instead.

**The number check.** A comment is thrown away when, after its codes are removed, a digit or a bracket is left, when a code does not exist, or when there is no code. The rest is shown, with the amounts put in place of the codes. If no comment is left, the page says so. The check is the same for both models.

**The estimate.** Two methods are tried: repeat the last month, or take the average of the last three. Each guesses every past month from the months before it. The one with the smaller average miss is used. The range goes from the estimate minus the largest past miss to the estimate plus the largest past miss, but never below zero. At least six whole months are needed. The first month of an export is left out by the page, because it may be incomplete.

## Experiments

**Number check.** For every figure of nine months in the example, `research/check.mjs` writes ten kinds of comment by rule and runs the real check. Two kinds are right, and eight hold a mistake or no figure. The kinds were chosen by someone who knows the code, so the counts show what the check does with each kind and not how often a model makes the mistake. Without the check all comments would be shown.

**Estimate.** The same script draws random monthly series with a middle value near 5,000. "Noise" means normal random numbers with a spread of 500. It gives all months but the last to the estimate, and looks whether the last month lies in the range. The average miss of the chosen method is compared with that of each method used alone, which are the baselines.

If the misses were like random draws in any order, the next miss would be no larger than the largest of n past ones with a chance of n in n + 1 [9]. With 6, 12 and 24 months there are 3, 9 and 21 past misses, so the expected shares are 75%, 90% and about 95%.

In addition, 36 automatic tests run the program against stand-ins for both models.

## Results

**Number check**

| Comment | Comments | Thrown away | Shown |
|---|---|---|---|
| Right, with its code | 313 | 0 | 313 |
| Right, with a harmless digit ("the 3 months before") | 313 | 313 | 0 |
| Amount typed in digits | 313 | 313 | 0 |
| Code and a typed digit | 313 | 313 | 0 |
| Code that does not exist | 313 | 313 | 0 |
| No figure at all | 313 | 313 | 0 |
| Made-up amount in words | 313 | 0 | 313 |
| Made-up amount in Hindi digits | 313 | 0 | 313 |
| Code of another figure | 313 | 0 | 313 |
| "Above" and "below" exchanged | 135 | 0 | 135 |

**Estimate on random series**

| Series | Months | Range held the next month | Average miss, chosen | Last month | Average of three |
|---|---|---|---|---|---|
| Steady, with noise | 6 | 70.0% | 502 | 569 | 465 |
| Steady, with noise | 12 | 87.9% | 483 | 570 | 468 |
| Steady, with noise | 24 | 94.9% | 468 | 557 | 459 |
| Slow rise, with noise | 6 | 68.6% | 562 | 584 | 528 |
| Slow rise, with noise | 12 | 89.0% | 546 | 581 | 519 |
| Slow rise, with noise | 24 | 95.1% | 531 | 571 | 515 |
| Steps up and down that stay | 6 | 70.2% | 340 | 320 | 398 |
| Steps up and down that stay | 12 | 89.0% | 330 | 316 | 395 |
| Steps up and down that stay | 24 | 95.0% | 328 | 319 | 399 |
| Steady, large cost in one month of ten | 6 | 73.8% | 1,108 | 1,173 | 1,023 |
| Steady, large cost in one month of ten | 12 | 90.3% | 1,062 | 1,160 | 1,002 |
| Steady, large cost in one month of ten | 24 | 95.2% | 1,057 | 1,186 | 1,034 |

On the made-up example, nine months give an estimate of 6,115 with a range from 5,923 to 6,306. It uses the last month, with a middle miss of 87 over six tests.

**Not measured:** whether comments of a real model are right in their words or useful, how many comments a real model loses to the check, and how well the estimate does on real spending.

## Discussion

The check does what it was made for. An amount that was typed in digits cannot reach the page. The amounts that replace the codes come from the program.

This does not make the comments true. The three lower rows about words, codes and direction show how a comment can pass and still mislead. The most likely case in practice may be the wrong code: "Rent cost {f12}" with the code of another category gives a real amount with a wrong name. A check could compare the category named in the sentence with the label of the code. For the direction, the program could add the words "above" and "below" itself. The case of Hindi digits is a plain gap, because the check looks only for 0 to 9. It would be closed by looking for digits of every script. None of these changes has been made yet.

The strictness also has a cost. A harmless phrase such as "the 3 months before" loses the whole comment. For a page about money this is the better error.

The estimate is honest only with enough months. With six months, the smallest allowed number, the range misses the next month about three times in ten. This is slightly worse than the 75% expected for three past misses. A likely reason is that the method is chosen on the same few misses that set the range. The page calls it the largest past miss and does not promise a share, which is right. It would help to say that a short history makes the range too narrow.

Choosing between the two methods did not beat the better one of them in any of the twelve cases. It avoided the worse one, which is all that can be hoped for with so few tests.

## Limits

- The comments were made by rule. A real model makes other mistakes, and several at once.
- The random series are simple. Real spending has seasons, holidays and yearly bills, and the estimate knows none of them.
- "Usual" means the average of up to three months, so it says little early on.
- A payment counts as repeating only when its note is the same each month.
- The tool can say what changed, but not why.
- Neither model path was used with a real model in this work. They were run only against stand-ins.

## Ethics and safe use

This is not financial advice. The prompt forbids advice on investments, loans and tax, but no check makes sure of it. An estimate must not be used to decide whether a bill can be paid.

Spending data shows a lot about a person. The file is read in the browser. With the local model nothing leaves the computer. With the paid model, category names and totals are sent to that service, and the page lists all of them beforehand. A category name typed by the user can itself be private.

All spending shown on the public page is made up.

## Reproducing this work

With Node.js 22 or newer, and without a model or network:

```
npm install
npm test
node research/check.mjs
```

The last command takes a few seconds and writes `research/results.json`, which holds every count and share above. The random numbers start from a fixed value, so each run gives the same file. A useful next study would collect comments from a real model on made-up months and let people mark each wrong word, as in [3].

## References

1. E. Reiter, R. Dale. Building applied natural language generation systems. Natural Language Engineering 3(1), 57-87, 1997. https://doi.org/10.1017/S1351324997001502
2. S. Wiseman, S. M. Shieber, A. M. Rush. Challenges in Data-to-Document Generation. 2017. https://arxiv.org/abs/1707.08052
3. C. Thomson, E. Reiter. A Gold Standard Methodology for Evaluating Accuracy in Data-To-Text Systems. 2020. https://arxiv.org/abs/2011.03992
4. L. Gao, A. Madaan, S. Zhou, and others. PAL: Program-aided Language Models. 2022. https://arxiv.org/abs/2211.10435
5. W. Chen, X. Ma, X. Wang, W. W. Cohen. Program of Thoughts Prompting: Disentangling Computation from Reasoning for Numerical Reasoning Tasks. 2022. https://arxiv.org/abs/2211.12588
6. S. Makridakis, A. Andersen, R. Carbone, and others. The accuracy of extrapolation (time series) methods: Results of a forecasting competition. Journal of Forecasting 1(2), 111-153, 1982. https://doi.org/10.1002/for.3980010202
7. S. Makridakis, E. Spiliotis, V. Assimakopoulos. The M4 Competition: 100,000 time series and 61 forecasting methods. International Journal of Forecasting 36(1), 54-74, 2020. https://doi.org/10.1016/j.ijforecast.2019.04.014
8. L. J. Tashman. Out-of-sample tests of forecasting accuracy: an analysis and review. International Journal of Forecasting 16(4), 437-450, 2000. https://doi.org/10.1016/S0169-2070(00)00065-0
9. A. N. Angelopoulos, S. Bates. A Gentle Introduction to Conformal Prediction and Distribution-Free Uncertainty Quantification. 2021. https://arxiv.org/abs/2107.07511
10. R. C. Howard, D. J. Hardisty, A. B. Sussman, M. F. Lukas. Understanding and Neutralizing the Expense Prediction Bias: The Role of Accessibility, Typicality, and Skewness. Journal of Marketing Research 59(2), 435-452, 2022. https://doi.org/10.1177/00222437211068025
11. A. H. Liu, K. Khandelwal, S. Subramanian, and others. Ministral 3. 2026. https://arxiv.org/abs/2601.08584
