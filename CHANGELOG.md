# Changelog

All notable changes to this project are listed here. The form follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

The project has no numbered releases yet. Earlier changes are listed by the date of their commit, taken from `git log`.

## [Unreleased]

### Fixed

- Number check: a comment that joins a code to a letter or to another code is thrown away. Before, `{f34}{f34}` was shown as 66 and `{f34}k` as 6k, although the program worked out neither figure. Two codes now need a space or a word between them.

### Added

- Tests for the figures at their limits: the usual amount, months without spending, cents, the twelve largest categories, repeating payments, and rows that are left out of a file.
- Tests for the estimate: the fewest months, the list of methods and the typical miss.
- Tests for a refusal, a cut-off reply and a reply that is not JSON from Claude, for trouble at the model service, for figures in the wrong form, and for requests from another host or another site.
- `CHANGELOG.md`, `CONTRIBUTING.md` and `SECURITY.md`.

## 2026-12-31

### Added

- Comments for free with a local model, behind the same number check (`abc4a69`).
- A research paper about this project, linked from the documentation (`087d725`).

### Changed

- The words of a comment are compared with its figures, and the range is made to hold about 8 months in 10 (`106647d`).
- The project has its own look and new pictures (`29ffe5e`).

## 2026-12-30

### Added

- The app is published as a site with its documentation inside, and visitors can try the number check (`fa0ee12`).

### Changed

- Generated documentation pages are left out of the search for repeated code (`1de6b57`).

## 2026-12-29

### Added

- An estimate of next month that shows how far off it could be (`8a700f3`).
- The tests run on every push (`54f86b2`).

### Changed

- The code is formatted (`54f86b2`).
- Test packages are installed without running their scripts (`cf4037d`).

## 2026-12-28

### Added

- Spending insights for Money Manager exports (`d68b147`).
