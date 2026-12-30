# The road to Candidate Master and Guardian

[Home](../README.md) · [Open Coach](https://ascent-cp.netlify.app/#coach) · [Training guide](GUIDE.md)

Pick one contest skill and one interview skill to improve this week. At the end of the week, try the problem you missed again with a blank editor. If you still need the key observation, carry it into next week.

## Codeforces · 1900

Run `ascent skill` and choose the next milestone above your current rating. Use `ascent readiness --target 1200` with the corresponding target to see which of the [seven practice checks](MODELS.md#readiness-gates) need work. Codeforces awards the official rank based on contest rating.

| Milestone | Focus | Test yourself after a round |
|---|---|---|
| **1200 · Pupil** | Implementation, sorting, greedy arguments, constructive problems | Can you finish A and B without a preventable wrong answer, then explain the key observation for C? |
| **1400 · Specialist** | Binary search, prefix sums, two pointers, number theory, bitmasks | Can you write the monotonicity argument or invariant before coding? |
| **1600 · Expert** | Dynamic programming, trees, DSU, graph traversal, combinatorics, range queries | Can you derive a state transition or choose a data structure from the constraints? |
| **1900 · Candidate Master** | Mixed 1700–2100 practice, shortest paths, games, probability and divide and conquer | Can you solve an unfamiliar 1800+ under contest pressure and explain why the approach works? |

At the 1900 target, one consistency check looks for an 1800+ solve in at least three of the last five live or virtual rounds. If that check lags, use a virtual round to practice **when to switch problems**. Record the minute you stopped making progress and what you tried next.

## LeetCode · Guardian

Enter a Weekly or Biweekly Contest when you can. Afterward, find the first question where you lost time. Use the cause of the delay to choose your next session.

| What happened | Next practice |
|---|---|
| You knew the solution and lost time debugging | Reimplement it with a smallest case, a boundary case and a case with ties. |
| You found a brute-force solution | State the cost of the slowest step. Replace that step and derive the new complexity. |
| You needed the editorial | Close it, write the key observation in one sentence, then retry tomorrow without notes. |

Use `ascent recommend --lc` for fresh problems. Track contest rank and percentile over several rounds. The dashboard confirms Guardian when LeetCode reports the badge. There is no guaranteed rating cutoff.

## Quant trader interviews

Choose **Quant trader + contests → Adaptive mix**. Answer five questions and explain one decision aloud. Revisit confident mistakes first. For each one, identify the assumption that led you astray.

> **Expected value drill**
> A fair six-sided die pays its face value in dollars. You may reroll once, but must accept the second roll. What is the game worth before the first roll?

<details>
<summary>Show the decision rule and fair value</summary>

A fresh roll has mean 3.5. Reroll a 1, 2 or 3 and keep a 4, 5 or 6. The fair value for a risk-neutral player is **$4.25**, since `(3 × 3.5 + 4 + 5 + 6) / 6 = 4.25`.

**Follow-up** — A reroll now costs $1. Its net value is 2.5, so only reroll 1 or 2. The new fair value is `(2 × 2.5 + 3 + 4 + 5 + 6) / 6 = 23/6`, about **$3.83**.

</details>

For coding practice, try `ascent recommend --tag probabilities`, `--tag combinatorics` or `--tag games` as those topics unlock. The optional `ascent readiness --profile oa` checks online assessment preparation separately from the 1900 goal.

## A sample week

Move the contest days to match the calendar. Keep one day free for rest or catching up.

| Day | Session |
|---|---|
| Monday | Review your last round. Pick one recurring error and retry one missed problem. |
| Tuesday | Run `ascent recommend --mode weak`. Time one attempt and explain the proof. |
| Wednesday | Do the quant warm-up and a timed LeetCode problem. |
| Thursday | Run `ascent review`. Try a due problem before looking at your notes. |
| Friday | Rest, or spend 15 minutes explaining one probability or market-making answer aloud. |
| Saturday | Enter a Codeforces round or run a virtual contest. Mark the first problem to upsolve. |
| Sunday | Enter a LeetCode contest if available. Sync results and decide what to repeat next week. |

Prefer a fixed sequence? [Import your own sheet](GUIDE.md#problem-sheets) and run `ascent sheet next` to skip items below your level.
