[![Ascent — Contest training and quant interviews](docs/images/ascent.svg)](https://ascent-cp.netlify.app/)

<p align="center">
  <a href="https://ascent-cp.netlify.app/#coach"><strong>Open the coach</strong></a> &nbsp; · &nbsp;
  <a href="https://ascent-cp.netlify.app/#oracle/CF%3A2297C">Try the Oracle</a> &nbsp; · &nbsp;
  <a href="docs/ROADMAP.md">Training roadmap</a> &nbsp; · &nbsp;
  <a href="docs/GUIDE.md">User guide</a>
</p>

# Ascent

**What should I practice in the next hour?** Ascent looks at your Codeforces and LeetCode submissions, the problems you needed help with, and how much energy you have today. It builds a timed session and explains why each problem made the cut.

Built for three goals — **Codeforces Candidate Master**, **LeetCode Guardian** and **quant trader interviews**. The coach, scoring models and interview drills are free to run locally with no API key.

[![Tests](https://github.com/Ishaan-Kaneria/ascent/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ishaan-Kaneria/ascent/actions/workflows/ci.yml)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-5751bc)](pyproject.toml)
[![MIT license](https://img.shields.io/badge/license-MIT-14786d)](LICENSE)

[![A 60-minute session with a quant warm-up, a Codeforces review, a LeetCode problem and coaching after a tough round](docs/images/coach.png)](https://ascent-cp.netlify.app/#coach)

*The [live demo](https://ascent-cp.netlify.app/) follows the maintainer’s public handles. [Use your own handles](#train-with-your-own-handles) to get recommendations from your history.*

## One hour with Ascent

| Time | Practice | How the coach adapts |
|---|---|---|
| 10 min | Warm up with five quant questions. Explain one answer aloud. | A confident mistake gets extra attention in future drills. |
| 20 min | Retry a Codeforces problem you needed help with. | Log **Clean**, **Used hint** or **Stuck**. A hint or a miss makes the problem eligible for another try after 24 hours. |
| 30 min | Tackle a fresh LeetCode problem with the timer running. | Two consecutive clean check-ins on that platform within 14 days raise its next practice target by 100. |

Plans change with your results. Try these requests in **Local guide**.

| Ask | What you get |
|---|---|
| “45 min of CF dp” | A daily budget and a dynamic programming focus |
| “I’m tired, 20 min of LeetCode” | A lighter plan for a short day |
| “Debrief my last round” | A review of the latest contest and a starting point for upsolving |
| “What’s my quant focus?” | A drill recommendation based on recent attempts |

## Try a trading interview question

> You quote a market with a midpoint of **91** and a full spread of **10**. A client wants to buy from you. What price do they pay?

<details>
<summary><strong>Reveal the answer and the follow-up</strong></summary>

The client buys at the **ask of 96**. Half of the spread is 5, so your two-sided quote is 86 bid and 96 ask. A client selling to you would receive **86**.

<img src="docs/images/drill.png" width="460" alt="A market-making drill showing the worked solution and a spoken follow-up">

The adaptive set also covers mental math, probability, counting and expected value. [See how difficulty changes](docs/GUIDE.md#free-quant-trader-practice).

</details>

## Is this problem worth your time?

Paste a problem link into **Oracle**. See how its difficulty compares with your current level, which topics it trains, and how likely you are to solve it cleanly. Each point in the recommendation has a reason.

<details>
<summary><strong>See the score breakdown for CF 2297C · MEX and XOR</strong></summary>

In this snapshot, a 1200-rated problem scores **93/100** for a learner working on bitmasks. The **81%** figure estimates the chance of a clean solve. The two numbers answer different questions.

[![Oracle scoring breakdown and three alternatives for MEX and XOR](docs/images/oracle.png)](https://ascent-cp.netlify.app/#oracle/CF%3A2297C)

[Explore the live example](https://ascent-cp.netlify.app/#oracle/CF%3A2297C) · [Read the model notes](docs/MODELS.md)

</details>

## Train with your own handles

Use Python 3.10 or newer in a virtual environment. Replace both handle placeholders before running the setup.

```bash
git clone https://github.com/Ishaan-Kaneria/ascent.git
cd ascent
python -m pip install -e .
ascent init --cf YOUR_CF_HANDLE --lc YOUR_LC_HANDLE --target 1900 --minutes 120
ascent sync
ascent dashboard
```

Open `~/.ascent/dashboard.html`. Run `ascent sync` and `ascent dashboard` again after practice to refresh your results. LeetCode exposes roughly the latest 20 accepted submissions, so regular syncs help preserve your history.

**Privacy and cost.** The Python runtime uses the standard library and SQLite. Browser check-ins and drills stay on that device. Local guide understands planning commands. Open-ended chat can use an already installed browser model on supported devices. External AI is off by default and can incur provider charges.

## Explore the project

| Guide | Start here if you want to… |
|---|---|
| [Training roadmap](docs/ROADMAP.md) | Plan a week around Candidate Master, Guardian and interview practice |
| [Coach and CLI](docs/GUIDE.md) | Log attempts, review mistakes and import a problem sheet |
| [Scoring and evaluation](docs/MODELS.md) | Inspect the seven readiness checks and the models behind recommendations |
| [Hosting and AI](docs/HOSTING.md) | Publish your own dashboard and understand what leaves your device |

## Development

With Python and Node.js installed, run the offline tests against synthetic contest data.

```bash
python -m pip install -e '.[dev]'
python -m pytest -q
```

[MIT License](LICENSE)
