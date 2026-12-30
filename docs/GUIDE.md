# Training guide

[Home](../README.md) · [Roadmap](ROADMAP.md) · [How scoring works](MODELS.md) · [Hosting](HOSTING.md)

Use the [public coach](https://ascent-cp.netlify.app/#coach) to explore the controls.
To build plans from your own contest history, follow the [local setup](../README.md#train-with-your-own-handles).
The browser keeps a separate practice log from the command line.

## Your personal coach

Open the generated dashboard on **Coach**. Existing local installations keep
their saved goals. Run `ascent init --target 1900` to update yours, then
run `ascent sync` and `ascent dashboard`. The hosted builds read
`TARGET_RATING` in `netlify.toml`.

- **Local guide** works without credentials. Try “45 min of CF dp”, “I'm tired,
  20 min of LeetCode”, “My progress” or “Debrief my last round”. It understands
  a small set of English planning commands and uses topic-based prompts for hints.
  Use the controls for precise adjustments. The time budget covers the whole day.
- **Start timer** before reading a problem. Log **Clean**, **Used hint** or
  **Stuck** when you finish. Without a timer, the check-in uses planned minutes.
  You can undo the latest check-in. A running timer stays visible through live
  updates and reloads. The timer, energy and time budget reset at local midnight.
- The plan alternates platforms when both have matches, prioritizes CF topics,
  and reserves at most one review each day. After a hint or getting stuck,
  retries become eligible after 24 hours. Two consecutive clean check-ins
  on one platform in the last 14 days raise its next practice target by 100.
  Light energy and recent struggles favor problems near your current level.
- **Oracle → Ask coach** attaches the selected problem’s metadata. Paste your
  approach or constraints into the chat if needed. The statement in Oracle’s
  analysis field stays in your browser.
- **Personalize your coach** stores a name, AI tone and notes. The last 200
  check-ins and preferences live in this browser by handle pair. Use **Forget
  local coaching data** to reset them. They never change your official results,
  CLI journal, or readiness gates. Chat clears on reload.
- Guardian is confirmed only from the contest badge LeetCode reports. The
  percentile is context. No fixed rating guarantees the badge. Rank-zero
  history entries are excluded and an unrated account starts practice at 1500.

### Free quant trader practice

Choose **Quant trader + contests** on Coach and click **Start drills**.
The first five questions in **Adaptive mix** sample mental math, probability,
counting, expected value and market making. You can also focus on a single
skill. Try “What’s my quant focus?” or “Plan 45 min for quant trading”.
No credentials, model download or network calls are needed for the drills.

- The 20 question templates generate new numbers and compute their answers
  locally. Use decimals, percentages or fractions. For example, `0.375`,
  `37.5%` and `3/8` are equivalent. The grader accepts decimals rounded to
  two places. Try the spoken follow-up after each worked solution.
- The skill report uses the latest 12 attempts per skill. Correct answers
  after a hint are logged separately from unaided successes. Marking a wrong
  answer as confident gives that skill extra practice priority. Timing pauses
  when you close the drill or hide the tab.
- At least four attempts, 75% unaided accuracy and a median successful
  time within the practice target unlock level two. Targets are 25 seconds
  for mental math, 60 for probability or counting, and 45 for expected value
  or market making. Light energy keeps questions at level one. These settings control practice difficulty.
- For daily budgets of at least 30 minutes the planner reserves up to 10
  minutes for the five-question set. After the set, only time spent answering
  counts against the budget, rounded up to minutes. **Contests only** hides
  the warm-up. Completed practice still counts toward time spent.
- The next drill skill gives related Codeforces topics a bonus in the
  existing difficulty band. An explicit CF focus overrides that bonus.
  Quiz results never count as contest solves or raise contest ratings.
  The last 500 attempts are stored per handle pair in this browser.
  **Forget local coaching data** clears this history too.

### Free local chat options

**Local guide** uses rules and works offline. **On-device AI** uses a browser's
Prompt API only when an installed model reports that it is available.
Ascent sends the local model a practice summary, your preferences and up to
four recent messages. It never starts a model download or falls back to an
external provider. Availability depends on the device, browser and origin.

For an overview of optional AI providers and what each can see, read [Chat options](HOSTING.md#chat-options).

## Daily loop

```bash
ascent today                       # 1 due review + graded new problems, sized to your time budget
ascent start 1903C                 # start the clock BEFORE reading the statement
# ... solve, submit on Codeforces ...
ascent stop 1903C                  # or: --editorial  /  --gave-up
ascent sync                        # pulls verdicts, wrong attempts, contest results
```

For more accurate practice records, follow these habits.
- Start the timer before reading. Get stuck for 45 minutes, take one hint.
  Only then read the editorial, and **log it** (`--editorial`). An editorial
  solve counts at roughly a quarter of a clean solve.
- Do every rated round you can, plus virtual contests. Live and virtual
  rounds give you an estimate of time spent under contest pressure.
- Re-solve what `ascent review` puts in front of you (after 7, 21 and 60 days).

## Commands

| Command | What it does |
|---|---|
| `init` | handles, target rating, minutes per day |
| `sync [--refresh] [--rebuild]` | pull Codeforces + LeetCode data. `--rebuild` recreates the DB from the APIs + your journal |
| `stats` | 7/30/90-day volume, average rating solved, solve quality |
| `skill` | overall + per-topic skill (with uncertainty and evidence) |
| `recommend [-n N] [--mode core\|weak\|tricky\|stretch] [--tag dp] [--lc]` | problems above your level |
| `today [--minutes M]` | a plan that fits your time budget |
| `start / stop / log / mark` | timers, manual attempts, non-API problems (GfG, CSES, ...) |
| `review [--done ID --clean]` | spaced-repetition queue for problems you struggled with |
| `readiness [--target 1900] [--profile oa]` | [readiness criteria](MODELS.md#readiness-gates) |
| `sheet import\|list\|progress\|next` | track any external sheet (CP31, Striver A2Z, your own) |
| `analyze ID [--file stmt.txt] \| --train N \| --evaluate` | [problem analyzer](MODELS.md#problem-analyzer) |
| `dashboard [-o file.html]` | self-contained HTML dashboard (works offline, light/dark) |

## Problem sheets
ascent **does not ship** other people's curated sheets. Paste the links you
have, one per line or as CSV (see [the sample sheet](../examples/my_sheet.txt)):

```bash
ascent sheet import cp31 cp31.txt
ascent sheet progress cp31
ascent sheet next cp31        # skips items rated below your level; --include-easy to show them
```

Codeforces and LeetCode links are tracked from your real submissions. Other
sites are ticked off with `ascent mark <url>`.

## Data and the journal
State lives in `~/.ascent/` (set `ASCENT_HOME` to change it):
- `config.json`: your settings
- `journal.jsonl`: an append-only, plain-text log of everything an API can't
  give back (timers, editorial flags, sheet imports, LeetCode ACs)
- `ascent.db`: a SQLite cache

`ascent sync --rebuild` recreates the database from the APIs plus the journal.
