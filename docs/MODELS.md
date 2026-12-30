# How Ascent scores practice

[Home](../README.md) · [Training guide](GUIDE.md) · [Roadmap](ROADMAP.md)

Ascent reads public contest results and your own logs. Official ratings, model
estimates and practice targets serve different purposes. The **Brain** tab
shows how the fitted models performed on held-out data.

## Skill model

[View source](../ascent/skill.py)

Ascent estimates the chance that a contestant rated *R* solves a problem rated
*D* using `1 / (1 + 10^((D - R) / 400))`. Each problem you
attempt becomes one data point:

- **Graded outcome** (`difficulty.Outcome.quality`):

  | Outcome | Credit |
  |---|---|
  | clean solve | 1.0 |
  | 2–4 wrong attempts, or over 45 through 90 min | 0.8 |
  | 5+ wrong attempts, or over 90 min | 0.6 |
  | solved with editorial | 0.25 |
  | not solved | 0 |

- **Practice discount.** A practice solve counts as if the problem were rated
  250 lower (configurable), because no clock means it's easier.
  Live and virtual contest solves count at full rating and with 1.5× weight.
- **Recency.** Old evidence decays with a 90-day half-life.
- **Solve ceiling.** A solve at rating *D* is evidence that you're at least
  about *D* + 200, and nothing more. This fixes the classic flaw where hundreds
  of easy solves with no failures push a logistic estimate upward forever.
- **Prior.** Starts from your official contest rating (±200 after 6 rounds,
  otherwise ±300). The posterior is computed on a grid, so you get a mean and an sd.

Per-topic skill uses the same model on that topic's problems, pulled toward
your overall skill. A model-free check (`skill.frontier`) caps your
"training level" (where recommendations start). The frontier is the highest
100-point band where you've recently solved at least half your attempts cleanly.

## Difficulty

[View source](../ascent/difficulty.py)

- **Official rating** when Codeforces has one.
- **Estimated rating** for unrated problems, from a regression fitted on the
  whole rated catalog. It looks at the contest type (Div. 1/2/3/4, Educational,
  Global) and the problem letter, then adjusts by how many people solved it
  compared with similar problems.
- **Trickiness (0 to 1).** Combines three signals:
  - topics that need a non-obvious idea (constructive, interactive, games, ...)
  - "no named algorithm" problems rated 1400+ (tagged only math, greedy and the like)
  - problems solved by fewer people than their rating predicts
- **Personal difficulty.** How it went *for you*: wrong attempts, minutes,
  editorial, live or practice.

## Recommendations

[View source](../ascent/recommend.py)

Four bands relative to your training level *L*. Inside a band, the list climbs
in 100-point steps.

| Band | Range | Share | Purpose |
|---|---|---|---|
| core | L+100 … L+300 | 50% | regular practice |
| weak | L … L+200 | 20% | your 3 weakest topics |
| tricky | L+100 … L+300 | 15% | trickiness ≥ 0.5 (the OA/quant style) |
| stretch | L+300 … L+500 | 15% | practice beyond your usual range |

- Each topic's priority = (how far it sits below your overall skill) + (a bonus
  if you've barely tried it) × how often it shows up in quant/OA work.
- Each topic unlocks at a rating (`state.TAG_TIERS`), so you aren't sent to
  flows at 1100.
- Excluded: problems you've already solved or attempted, April Fools and
  `*special` problems, more than one problem from the same contest, and contests
  older than #1000 (configurable).

## Readiness gates

[View source](../ascent/readiness.py)

For a target *T* (default 1900), **all seven checks** must pass. Volume and topic coverage count solves with a quality score of at least 0.8.

| Gate | Requirement |
|---|---|
| Contest results | rating ≥ T, or estimated median performance over your last 5 settled rounds ≥ T |
| Volume | ≥ 40 problems rated ≥ T solved cleanly in the last 120 days |
| Ceiling | ≥ 10 problems rated ≥ T+200 solved without the editorial |
| Topic coverage | ≥ 3 clean solves rated ≥ T−200 in **every** topic unlocked at T (24 topics for 1900) |
| Speed | ≥ 8 timed solves rated T±100, median ≤ 50 min (for T = 1900) |
| Skill estimate | conservative estimate (mean − 1 sd) ≥ T |
| Consistency | a T−100 problem solved in-contest in ≥ 3 of your last 5 live or virtual rounds |

`--profile oa` swaps in a quant/OA profile:
- the Codeforces 1600 practice gates (volume, ceiling, topics, speed)
- LeetCode contest rating ≥ 1850
- ≥ 30 LeetCode problems rated ≥ 1900 by zerotrac
- ≥ 4 clean solves rated 1500+ in each of probabilities, combinatorics, math,
  games and number theory

These are Ascent’s training benchmarks. Codeforces awards ranks independently and each employer sets its own hiring criteria.

## The web app and the Oracle

[Dashboard generator](../ascent/dashboard.py) · [Browser code](../ascent/web/)

`ascent dashboard -o site/index.html` builds one self-contained page (also
what Netlify serves). It has six tabs:

| Tab | What's on it |
|---|---|
| **Coach** | adaptive daily plan, practice timer, check-ins and optional AI chat |
| Overview | rating ring, readiness gates, rating chart with rank bands, activity |
| **Oracle** | search any Codeforces problem or contest-rated LeetCode problem |
| Train | today's ladder and reviews due |
| Topics | skill per topic |
| Brain | each model's held-out accuracy |

**Oracle.** Type an ID (`1903C`), a name, or paste a URL. You get:
- a personal **worth-it score** with every point explained
- your **clean-solve chance**, from your own trained model
- three **better alternatives** if a problem isn't worth it

"Deep analysis" takes a pasted statement and highlights each signal word in
context, infers the intended complexity, and re-scores the problem.
It runs entirely in your browser. `ascent/web/brain.js` is a port of
`analyzer.py`, and `tests/test_web.py` checks that both give identical scores.

## Trained models

[View source](../ascent/ml.py)


| Model | What it predicts | How it's evaluated | Compared against |
|---|---|---|---|
| Difficulty (ridge regression) | a problem's rating from contest type, letter, solve count, age and tags | held-out *contests* | the simple group-mean model; used for unrated problems only when it wins |
| Your solve model (logistic regression) | your chance of a clean solve, from your own attempts | time split: trained on your past, graded on your newest 25% | the Elo formula and your base rate (Brier score) |

Both models' measured numbers appear on the **Brain** tab. The worth-it score
itself is a set of transparent rules, because "worth it" has no ground truth.
So no accuracy figure is claimed for it.

## Problem analyzer

[View source](../ascent/analyzer.py)

`ascent analyze 1903C` reads the statement and decides whether it's **worth
your time**:

1. **Signal lexicon.** About 45 patterns ("modulo 998244353", "print any",
   "lexicographically smallest", "play optimally", "flush", "maximize the
   minimum", ...). Each hit is weighted by **where** it appears (story, input,
   output, notes) and printed with its surrounding text. "print any" in the
   *output* section means constructive; the same words in the story count less.
2. **Constraint parser.** Reads `1 ≤ n ≤ 2·10^5`-style bounds, including the
   LaTeX Codeforces uses, and infers the intended complexity:

   | Bound | Intended approach |
   |---|---|
   | n ≤ 20 | 2^n |
   | n ≤ 5000 | n² |
   | n ≤ 2·10^5 | n log n |
   | values up to 1e18 | math, 64-bit, log-time |

3. **Naive Bayes trained on real statements.**
   - `ascent analyze --train 300` downloads 300 real statements and learns which
     words, sections and constraints go with each official tag.
   - `ascent analyze --evaluate` reports held-out precision@3, so you know how
     good the topic predictions actually are.
4. **Verdict (0–100).** Combines:
   - whether the rating is official or estimated
   - solve count compared with what's normal for that contest slot (very low:
     obscure or flawed; very high: easier than rated)
   - the **hidden-idea score**: are the official topics visible in the wording,
     or does the problem hide its idea? Hidden ideas train insight, which is
     what OAs test.
   - trickiness
   - tedium (long statements that are only implementation)
   - how much the topic matters for OAs
   - how far the rating sits from your level
   - whether it covers one of your weak topics

   Output is **TRAIN ON IT / OK / SKIP** with every point itemised.

Run `ascent analyze ID --file statement.txt` to analyze any statement text,
including ones from other judges.

## Honest limitations

- **LeetCode.** Its public API only returns your ~20 most recent accepted
  submissions. Ascent journals every AC it sees, so history builds up from the
  day you start syncing. Older solves can be added with `ascent mark`.
- **LeetCode difficulty.** Comes from zerotrac's contest-based ratings, which
  exist only for problems that appeared in contests.
- **Contest performance** is estimated from rating changes (`old + 4·Δ`) and
  is a rough figure. The first 6 rounds are excluded because of
  new-account bonuses.
- **Time spent in contest** is measured as the time since your previous AC in
  that round. Use the timer for exact numbers.
- **The analyzer** is a heuristic plus a small statistical model. Treat it as
  a well-informed second opinion and check `--evaluate` before trusting topic
  predictions.
