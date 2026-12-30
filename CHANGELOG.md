# Changelog

## 1.0.0 · Personal coach

The first packaged release combines the contest trainer with quant interview practice.

- **Daily planning** uses your history, time budget, energy and recent check-ins to schedule practice and retries.
- **Quant practice** generates timed questions in five skills, tracks confident mistakes and gives you a follow-up to explain aloud.
- **Contest goals** track progress toward Codeforces Candidate Master and the Guardian badge reported by LeetCode.
- **Oracle and Brain** explain why a problem was recommended and show how prediction models performed on held-out data.
- **[Ascent 12](examples/README.md)** pairs 12 public problems with six original interview questions. Import the [CSV](examples/ascent-12.csv) to track them locally.

### Existing installations

Your saved goals stay in place. To choose the new 1900 target, run `ascent init --target 1900`, then `ascent sync` and `ascent dashboard`. Browser check-ins stay separate from the CLI journal.

[Setup](README.md#train-with-your-own-handles) · [Training guide](docs/GUIDE.md) · [Hosting](docs/HOSTING.md)
