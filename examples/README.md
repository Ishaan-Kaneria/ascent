# Ascent 12

Six sessions. Each pairs a Codeforces problem with a LeetCode problem and a short trading interview question. Start with the first problem, write down the idea you used, then see whether it transfers to the second. Save the follow-up for the end.

[Open the sheet](ascent-12.csv) · [Set up Ascent](../README.md#train-with-your-own-handles) · [Training roadmap](../docs/ROADMAP.md)

After setup, run these commands from the repository root. Use a new sheet name if you already have one called `ascent12`.

```bash
ascent sheet import ascent12 examples/ascent-12.csv
ascent sheet next ascent12 --include-easy
ascent sheet progress ascent12
```

Run `ascent sync` after submitting. Ascent matches the IDs to accepted submissions it has seen. LeetCode only exposes recent accepts.

## 01 · Bounds

[Cardboard for Pictures](https://codeforces.com/problemset/problem/1850/E) · [Minimum Speed to Arrive on Time](https://leetcode.com/problems/minimum-speed-to-arrive-on-time/)

You can buy at most 1,000 shares. A risk check tells you whether a proposed quantity is allowed. Zero is allowed, and if a quantity fails, every larger quantity also fails. How many yes-or-no checks do you need in the worst case to find the largest allowed quantity?

<details>
<summary>Check the lower bound</summary>

**10 checks.** There are 1,001 possible answers, including zero. Nine binary answers distinguish at most 512 possibilities. Ten distinguish up to 1,024. Testing the midpoint of the remaining range and keeping the feasible boundary achieves the bound.

</details>

## 02 · Windows

[Money Trees](https://codeforces.com/problemset/problem/1873/F) · [Maximum Points You Can Obtain from Cards](https://leetcode.com/problems/maximum-points-you-can-obtain-from-cards/)

Over five minutes your signed order flows are +4, −6, +5, +2, −1. What is the largest net buy flow over exactly three consecutive minutes? What must you remember to update the sum as new trades arrive?

<details>
<summary>Compare the three windows</summary>

**6 units.** The three sums are 3, 1 and 6. Keep the previous sum and a queue of the last three values. Subtract the oldest value, then add the incoming one. Negative values are fine for a fixed window.

</details>

## 03 · Pairs

[Pair of Topics](https://codeforces.com/problemset/problem/1324/D) · [Count the Number of Fair Pairs](https://leetcode.com/problems/count-the-number-of-fair-pairs/)

Four equally likely tickets show −3, −1, +2 and +4. Draw two without replacement. What is the probability of a positive combined payoff?

<details>
<summary>Count unordered outcomes</summary>

**2/3.** Four of six pairs win. The +4 ticket wins with each of the other three. Without +4, only (−1, +2) wins. Count each unordered pair once.

</details>

## 04 · Remainders

[Divisible Pairs](https://codeforces.com/problemset/problem/1931/D) · [Subarray Sums Divisible by K](https://leetcode.com/problems/subarray-sums-divisible-by-k/)

Orders arrive in sizes 2, 3, 5 and 1. How many nonempty consecutive batches can you fill using whole lots of five?

<details>
<summary>Use the empty prefix</summary>

**3 batches.** The running totals including the initial zero are 0, 2, 5, 10, 11. The three totals divisible by five give three pairs of matching remainders. The batches are [2, 3], [5] and [2, 3, 5].

</details>

## 05 · Counting

[Colored Rectangles](https://codeforces.com/problemset/problem/1398/D) · [Number of Dice Rolls With Target Sum](https://leetcode.com/problems/number-of-dice-rolls-with-target-sum/)

A contract pays $12 if the sum of two independent fair dice is 8 and zero otherwise. What is its fair price for a risk-neutral buyer, ignoring fees and discounting?

<details>
<summary>Price the payoff</summary>

**5/3 dollars**, about **$1.67**. Five ordered pairs sum to 8, from (2, 6) through (6, 2). Multiply $12 by 5/36. The two coding problems invite a comparison between maximizing a value and counting possible paths through states.

</details>

## 06 · States

[MEX Sequences](https://codeforces.com/problemset/problem/1613/D) · [Dice Roll Simulation](https://leetcode.com/problems/dice-roll-simulation/)

Each tick independently moves up or down with equal probability. You stop at the first pair of consecutive up ticks. Starting with no history, how many ticks should you expect to wait?

<details>
<summary>Write the two equations</summary>

**6 ticks.** Let A be the expected wait with no trailing up tick and B the wait after one up tick. The next tick costs one unit. Then `A = 1 + (A + B)/2` and `B = 1 + A/2`. Solving gives A = 6 and B = 4. A down tick resets the streak in either state.

</details>

## After each session

Record one error in your own words. Was it a missed assumption, a proof gap, a coding slip or a time decision? Explain how you would spot it sooner. On the next attempt, start from a blank editor.
