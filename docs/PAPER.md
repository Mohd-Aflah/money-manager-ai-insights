# No numbers allowed: letting a model comment on spending without letting it write amounts

Mohammed Aflah, 2026. Technical report, not peer reviewed.

## Abstract

A language model that comments on somebody's spending can get the amounts wrong. This report describes a tool that takes the numbers away from the model. A program reads an export of a budget app, works out every figure and gives each a code. The model may only write sentences with these codes, and the program puts the amounts in. The first version threw away a comment with a typed digit, an unknown code or no code. A test showed that amounts in words, digits of other scripts, codes of the wrong figure and exchanged directions all passed. The check was therefore extended and now compares the words with the figures. On new comments, written after the correction, it kept all nine kinds that are right and stopped 14 of 20 kinds with a mistake. The first version stopped none of these. Rare words, vague shares and invented reasons still pass. The tool also estimates next month's spending with a range. Its range was too narrow after six months and too wide after 24, and is now made to hold 8 months in 10. On six new kinds of random series it held between 76% and 86% of next months, except for spending that varies more and more, where it held 57% to 73%. No model was run and no real spending was used. Nothing here is financial advice.

## Introduction

People often want to know what changed in their spending this month, and whether next month will be similar. The sums are easy for a program. Putting them into a few readable sentences is easier for a language model. A model that also handles the sums, however, can state an amount that is simply wrong, and it will look the same as a right one.

This report asks:

1. Can the amounts in a generated comment be made right by construction?
2. What can still be wrong in a comment that passes?
3. How far can a simple estimate of next month's spending be trusted, and does its range say so honestly?

The idea of filling amounts into gaps in a text is old. The contribution is a small working version with a strict check, and a measurement of what the check and the estimate do not do, before and after a correction.

## Related work

Turning data into text is an old field, and filling fixed gaps is its simplest method. Reiter and Dale describe the classic steps from data to sentences [1]. Later systems learn to write from examples. Wiseman et al. found that such systems write fluent texts with many statements that the data does not support [2]. Thomson and Reiter proposed a careful method in which people mark every wrong number, name and word in a generated text [3].

Another line of work lets the model write a small program and leaves the sums to a computer [4, 5]. The design here goes further in one direction: the model does no sums at all and never sees a reason to.

On the estimate, competitions between forecasting methods have shown that simple methods are hard to beat with short series [6, 7]. Tashman describes how to test a forecast only on later data [8]. Using the size of past errors as a range is close to conformal prediction, which states when such ranges hold their promise [9]. Howard et al. found that people expect to spend less than they do in the end, partly because they forget unusual costs [10]. A figure based on past months can correct a part of this.

## Data

| Material | Size | Written |
|---|---|---|
| Example export, in `public/example.csv` | 188 entries, ten months of 2026 | For the page |
| First comments about its 313 figures | Ten kinds, made by rule | Before the first measurement |
| New household, in `research/comments-new.mjs` | Twelve months, other category names | After the correction |
| New comments about 51 cases from it | Nine right kinds and 20 with a mistake | After the correction |
| First random series | Four kinds, three lengths, 5,000 of each | Before the first measurement |
| New random series | Six kinds, seven lengths, 5,000 of each | After the correction |

The first material showed the faults and was used to correct them, so good results on it prove little. The new material was run after the last change to the check and the estimate, and neither was changed because of it. It comes from the same project and is not an independent test.

No real bank or budget data was used. All material is part of the project, under the MIT licence.

## Method

**Figures.** The program reads the CSV export or JSON backup in the browser. For the chosen month it works out the spending, the income and the spending in each category. The usual amount is the average of up to three months before. It also finds repeating payments: the same note once a month for at least three months, with amounts at most 15% apart. Each figure gets a code such as `f3` and a label.

**What the model gets.** It gets the list of codes, labels and values, and the currency. Notes, dates and account names are never sent. The model returns three to five comments in a fixed form and must write a figure only as its code in brackets.

The default is Ministral 3 with 3 billion parameters [11] on the user's computer. Claude, a paid model, can be used instead.

**The number check.** A comment is thrown away when, after its codes are removed, a digit or a bracket is left, when a code does not exist, or when there is no code. Digits of every script count, and so do English words for amounts, such as "twice", "half" or "twenty". A number before a harmless word, such as "four payments", is let through. If letters of a script other than Latin are left outside the names of categories, the comment is refused, because the program cannot read them.

**The check of the words.** Each code belongs to a known figure, so the program can compare. It splits the comment into sentences and parts of sentences and refuses it when

- a figure of a category stands beside another name, or no category is named
- this month's amount, the usual amount and the change are taken for each other
- a word for more, less or the same does not fit the two amounts of the category, or it is not clear which category it belongs to
- a category is called the largest and is not
- the comment speaks of another time, for which there is no figure

When a sentence can be read in two ways, the comment is refused. Everyday advice without a code is let through. If no comment is left, the page says so. The check is the same for both models. The prompt names the main rules.

**The estimate.** Two methods are tried: repeat the last month, or take the average of the last three. Each guesses every past month from the months before it. The one with the smaller average miss is used. At least six whole months are needed. The first month of an export is left out by the page, because it may be incomplete.

**The range.** The first version went as far as the largest past miss. The present one aims at a fixed share of 80%. With n past misses in order of size, it uses the one at place 0.8 (n + 1), rounded up, which follows from the idea of conformal prediction [9]. With three misses the largest one is multiplied by 1.3, and with four by 1.1. These factors were measured on the first random series only, with `research/calibrate.mjs`. The range never goes below zero.

## Experiments

**Comments.** `research/check.mjs` writes each kind of comment by rule and runs the real check. The first ten kinds are about every figure of nine months in the example. The new kinds are full sentences about each category of the new household whose spending differs from the usual amount by more than 5%. The kinds were chosen by someone who knows the code, so the counts show what the check does with each kind and not how often a model makes the mistake. Without the check all comments would be shown.

**Estimate.** The same script draws random monthly series with a middle value near 5,000. It gives all months but the last to the estimate, and looks whether the last month lies in the range. The average miss of the chosen method is compared with that of each method used alone, which are the baselines.

Both parts were run with the present program and with the first version, which is commit 087d725 of the repository. In addition, 64 automatic tests run the program against stand-ins for both models.

## Results

**First comments**

| Comment | Comments | Shown, first version | Shown, present version |
|---|---|---|---|
| Right, with its code | 313 | 313 | 313 |
| Right, with a harmless digit ("the 3 months before") | 313 | 0 | 0 |
| Amount in digits, code and digit, unknown code, or no figure | 313 each | 0 | 0 |
| Made-up amount in words | 313 | 313 | 0 |
| Made-up amount in Hindi digits | 313 | 313 | 0 |
| Code of another figure | 313 | 313 | 63 |
| "Above" and "below" exchanged | 135 | 135 | 36 |

The 63 comments that are still shown give the same change in percent instead of an amount, which is true. The 36 are about a change of zero, which is neither above nor below.

**New comments, 51 of each kind**

| Kind | Shown, first version | Shown, present version |
|---|---|---|
| All nine kinds that are right | 51 of 51 each | 51 of 51 each |
| Wrong direction in three common forms | 51 each | 0 |
| Said to be unchanged | 51 | 0 |
| Code of another category, or two codes exchanged | 51 each | 0 |
| Usual and present amount exchanged | 51 | 0 |
| Change given as the amount, or the reverse | 51 each | 0 |
| Category given as the total, or the reverse | 51 each | 0 |
| Amount or share in words | 51 each | 0 |
| Number in Arabic digits | 51 | 0 |
| Wrong direction in a rare word ("soared", "eased off") | 51 | 51 |
| Share in vague words ("most of your income") | 51 | 51 |
| Roman number | 51 | 51 |
| Amount in Spanish words | 51 | 51 |
| Made-up reason | 51 | 51 |
| Made-up promise about next month | 51 | 51 |

**How often the range held the next month.** The aim is 80%. On the first series, the first version held 68.6% to 73.8% after six months, 87.9% to 90.3% after twelve and 94.9% to 95.2% after 24. The present one held 77.4% to 81.6% over all of these. The new series gave:

| Series | 6 months, before / now | 12 months, before / now | 24 months, before / now | 36 months, before / now |
|---|---|---|---|---|
| Seasons, with noise | 71.7% / 81.4% | 90.6% / 79.1% | 95.3% / 80.7% | 97.1% / 81.8% |
| Many small months, a few very large | 71.9% / 81.0% | 88.8% / 77.7% | 95.2% / 81.6% | 97.0% / 82.5% |
| Months that resemble the one before | 70.8% / 80.8% | 88.5% / 77.2% | 94.8% / 79.8% | 97.1% / 81.5% |
| A yearly bill of 3,000 | 73.4% / 80.5% | 89.9% / 76.4% | 95.8% / 80.7% | 96.8% / 82.2% |
| Spending that varies more each month | 62.9% / 73.4% | 75.9% / 59.8% | 84.6% / 58.2% | 87.8% / 56.8% |
| One jump to a new level | 70.7% / 79.8% | 88.8% / 76.8% | 94.6% / 79.4% | 99.3% / 85.9% |

The results for 7, 9 and 18 months are in `research/results.json`. Over all lengths the range held 76.4% to 85.9% in the five kinds other than the growing one.

The chosen method never had a smaller average miss than the better of the two methods, in all 54 cases of both sets, and never a larger one than the worse. On the made-up example, nine months give an estimate of 6,115 with a range from 5,923 to 6,306. It uses the last month, with a middle miss of 87 over six tests.

**Not measured:** whether comments of a real model are right in their words or useful, how many comments a real model loses to the check, and how well the estimate does on real spending.

## Discussion

An amount in digits cannot reach the page unless it comes from the program. This was so from the start. The first version went no further, and a comment could give a real amount with the wrong name or the wrong direction.

The program knows what each code means, so such a mistake can be found without another model. This worked for the common ways of writing. It is still a matter of words. "Soared" is not on the list, so "soared" passes where "rose" is stopped. A stricter way would be to let the program write the whole phrase, for example "300 more than usual", for a single code.

Invented reasons and promises are a different case. "Because prices changed" holds no number and no direction. Only the prompt asks the model not to write this, and a prompt cannot promise it.

The strictness has a cost. A harmless phrase such as "the 3 months before" loses the whole comment, and so does a category called by another name. No right comment was lost among the nine new kinds, but these are tidy sentences. A real model will lose more. For a page about money this is the better error.

The first range was named honestly, as the largest past miss, but its meaning changed with the length of the history: about 7 in 10 after six months and more than 9 in 10 after 24. The new one stays near its aim of 8 in 10 in most cases. With 12 months it holds slightly less, 76% to 79% in the usual kinds. It fails when the spread of the spending grows, because old and small misses then say too little about the next one. The old range was wider there with a long history and held more. A share of 80% also means that two months in ten fall outside, by design.

Choosing between the two methods did not beat the better one of them. It avoided the worse one, which is all that can be hoped for with so few tests.

## Limits

- The comments were made by rule. A real model makes other mistakes, and several at once.
- The check of the words knows English only, and its lists are not complete.
- The range holds its share only when the future is like the past.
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

The last command takes some seconds and writes `research/results.json`, which holds the counts and shares of the present version. Those of the first version are in `research/results-before.json`, and the measured factors in `research/calibration.json`. The random numbers start from a fixed value, so each run gives the same file. A useful next study would collect comments from a real model on made-up months and let people mark each wrong word, as in [3].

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
