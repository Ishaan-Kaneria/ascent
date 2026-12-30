# Contributing to Ascent

Start with one reproducible training decision. For example, if the planner recommends a problem that was just solved, show the smallest sequence of check-ins that triggers it. Use fictional handles and a public problem ID.

[Report a bug or suggest a drill](https://github.com/Ishaan-Kaneria/ascent/issues/new/choose) · [Community guidelines](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

## Run the project

Use Python 3.10+ and a current Node.js LTS release. From the repository root, create a virtual environment and run the offline test suite.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -e '.[dev]'
python -m pytest -q
```

In Windows PowerShell, activate with `.venv\Scripts\Activate.ps1`. Node runs the browser and function tests. No API keys or real accounts are needed for the tests.

## Find the relevant code

| Change | Start here | Focused test |
|---|---|---|
| Scheduling and local coaching | [Planner](ascent/web/coach.js) and [controls](ascent/web/coach-ui.js) | `tests/test_coach.py` |
| Question generation and grading | [Quant engine](ascent/web/trader.js) | `tests/test_trader.py` |
| Skill estimates and milestones | [Skill](ascent/skill.py) and [readiness](ascent/readiness.py) | `tests/test_skill.py` and `tests/test_end_to_end.py` |
| Problem analysis | [Python analyzer](ascent/analyzer.py) and [browser model](ascent/web/brain.js) | `tests/test_analyzer.py` and `tests/test_web.py` |
| Sync and hosting | [Sources](ascent/sources/) and [functions](netlify/functions/) | `tests/test_functions.py` and `tests/test_end_to_end.py` |

Run an individual file with `python -m pytest -q tests/test_trader.py`. For a visual change, follow the [dashboard setup](README.md#train-with-your-own-handles) and regenerate the HTML after editing the web files.

## What makes a good contribution?

- **Drills** should use original wording. Give a worked answer, an edge case and a follow-up the learner can explain aloud. Check units, rounding and equivalent fractions.
- **Scoring changes** should include an example that improves and a case where the result should stay the same. Label estimates clearly.
- **Browser changes** should work at phone width and with the keyboard. Check that a refresh preserves unfinished work.
- **Practice sheets** should link to public problems. Test the import with a fresh `ASCENT_HOME` so your own journal stays separate.

Submit a focused pull request with a short before-and-after example. Keep the default training path free and disclose any optional external services. Never include your generated dashboard, access codes or database in a patch.
