"use strict";
// All examples are generated and graded locally. Values are in fictional points.
const Trader = (() => {
  const skills = {
    mental: { name: "Mental math", pace: 25, tags: ["math", "number theory"],
      tip: "Break a percentage into 10%, 5% and 1% blocks. Estimate the sign and size first." },
    probability: { name: "Probability", pace: 60, tags: ["probabilities", "combinatorics"],
      tip: "Name the sample space. After each draw, say aloud what changed in the denominator." },
    counting: { name: "Counting", pace: 60, tags: ["combinatorics", "math"],
      tip: "Ask whether order matters. Count ordered choices first, then divide out repeats." },
    ev: { name: "Expected value", pace: 45, tags: ["probabilities", "math"],
      tip: "List every net payoff, including costs. Multiply each by its probability and add." },
    market: { name: "Market making", pace: 45, tags: ["games", "math"],
      tip: "Track cash and inventory separately. A bid buys, an ask sells. Mark the remaining position at fair value." }
  };
  const keys = Object.keys(skills);
  const count = rows => rows.filter(r => r.correct && !r.hint).length;
  const median = xs => {
    const a = [...xs].sort((x, y) => x - y);
    return a.length ? Math.round((a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2) : null;
  };

  function report(history) {
    return keys.map(key => {
      const rows = history.filter(x => x.key === key).slice(-12);
      const clean = count(rows);
      const pace = median(rows.filter(x => x.correct && !x.hint).map(x => x.seconds));
      const confidentMisses = rows.filter(x => x.sure && !x.correct).length;
      const slow = pace > skills[key].pace;
      const level = rows.length >= 4 && clean >= rows.length * 0.75 && !slow ? 2 : 1;
      // Give under-sampled skills a turn. Keep confidence and speed secondary to accuracy.
      const need = rows.length ? (rows.length - clean + 1) / (rows.length + 2) +
        0.15 * confidentMisses / rows.length + (slow ? 0.12 : 0) : 2;
      return { key, attempts: rows.length, clean, pace, confidentMisses, level, need };
    });
  }

  function next(history, focus = "") {
    const stats = report(history);
    if (keys.includes(focus)) return stats.find(x => x.key === focus);
    // Revisit even strong areas after ten other attempts.
    if (history.length >= 10) {
      const overdue = stats.find(x => !history.slice(-10).some(row => row.key === x.key));
      if (overdue) return overdue;
    }
    const recent = history.slice(-2).map(x => x.key);
    return stats.filter(x => !recent.includes(x.key)).sort((a, b) => b.need - a.need)[0];
  }

  function advice(history, focus = "") {
    const { key, attempts, clean, pace, confidentMisses } = next(history, focus);
    const s = skills[key];
    if (!attempts) return "Let’s get a baseline in " + s.name.toLowerCase() +
      ". Think aloud first. Speed comes after accuracy.";
    const detail = confidentMisses ? "You were confident on " + confidentMisses + " missed " +
      (confidentMisses === 1 ? "answer. " : "answers. ") + "Check assumptions before committing."
      : pace > s.pace ? "Your median unaided time is " + pace + "s. Try for " + s.pace + "s once the reasoning feels solid."
      : s.tip;
    return s.name + " · " + clean + "/" + attempts + " correct without hints. " + detail;
  }

  function question(key, level = 1, random = Math.random) {
    const int = (a, b) => a + Math.floor(random() * (b - a + 1));
    const hard = level === 2;
    const make = (prompt, answer, why, follow, hint) => ({ key, level, prompt, answer, why, follow, hint });
    if (random() >= 0.5) {
      if (key === "mental") {
        const value = int(12, 90) * 100, bps = int(2, 35);
        return hard ? make("A position of " + value + " points gains " + bps +
          " basis points. How many points did it gain?", value * bps / 10000,
          "A basis point is 1/10,000. Compute " + value + " × " + bps + " ÷ 10,000.",
          "What would twice the exposure earn?", "100 basis points is 1%.")
          : make("A desk splits " + value + " points equally among 8 people. How many points does each get?",
            value / 8, "Halve three times. " + value / 2 + " → " + value / 4 + " → " + value / 8 + ".",
            "Can you verify it by doubling?", "Eight is two cubed.");
      }
      if (key === "probability") {
        const p = int(1, 5), hit = int(6, 9), falseAlarm = int(1, 4);
        const truePos = p * hit, allPos = truePos + (10 - p) * falseAlarm;
        return hard ? make("A price rises on " + p * 10 + "% of days. A signal fires on " + hit * 10 +
          "% of up days and " + falseAlarm * 10 + "% of other days. Given a signal, what is the probability of a rise?",
          truePos / allPos, "In 100 representative days, expect " + truePos + " true positives out of " +
          allPos + " signals. Divide those counts.", "What happens if the base rate halves?",
          "Draw a table of 100 days. Restrict the denominator to days with a signal.")
          : make("Each of three independent orders fills with probability " + p * 10 +
            "%. What is the probability at least one fills?", 1 - (1 - p / 10) ** 3,
            "No fills has probability (" + (10 - p) + "/10)³. Subtract that from one.",
            "Which step needs independence?", "Start by finding the chance of no fills.");
      }
      if (key === "counting") {
        const n = int(4, 12);
        return hard ? make("A sequence contains three buys and " + (n - 3) +
          " sells. Orders on the same side are identical. How many distinct sequences are possible?",
          n * (n - 1) * (n - 2) / 6, "Choose 3 buy slots out of " + n + ". Compute " +
          n + " × " + (n - 1) + " × " + (n - 2) + " ÷ 6.", "How many start with a buy?")
          : make("From " + n + " distinct assets choose one long and a different one short. How many trades are possible?",
            n * (n - 1), "There are " + n + " choices for the long and " + (n - 1) +
            " left for the short.", "Why does swapping the assets create a different trade?");
      }
      if (key === "ev") {
        const n = int(3, 9), k = int(2, n - 1);
        return hard ? make("Roll a fair " + n + "-sided die numbered 1 to " + n +
          ". You can keep the roll or replace it once with an independent roll you must keep. What is the optimal expected payout?",
          Array.from({length:n}, (_, i) => Math.max(i + 1, (n + 1) / 2)).reduce((a, b) => a + b) / n,
          "A reroll is worth " + (n + 1) / 2 + ". For each possible first roll take the larger of that roll and the reroll value, then average.",
          "How would a fee for rerolling change your policy?", "Work backward from the last decision.")
          : make("A fair die is numbered 1 through " + n + ". It pays " + n * 2 +
            " if the roll is at most " + k + " and zero otherwise. What is its fair entry price for a risk-neutral player?",
            2 * k, "The win chance is " + k + "/" + n + ". Multiply by the payout of " + n * 2 + ".",
            "What price would give the player an edge?");
      }
      if (key === "market") {
        const fair = int(30, 99), half = int(1, 6), p = int(1, 5), jump = int(3, 12);
        return hard ? make("You sell one unit for " + (fair + half) + ". Given this fill, there’s a " + p * 10 +
          "% chance of an informed buyer and a fair value of " + (fair + jump) +
          ". Otherwise fair value is " + fair + ". What is your expected profit?",
          half - p * jump / 10, "Expected value after the fill is " + fair + " + " + p + "/10 × " + jump +
          ". Subtract it from your sale price.", "What ask would break even on average?",
          "Condition on the fill. Your short position loses when the value rises.")
          : make("Your two-sided quote has midpoint " + fair + " and full spread " + 2 * half +
            ". At what price does a client buy from you?", fair + half,
            "The client pays the ask, which is the midpoint plus the half-spread of " + half + ".",
            "Which side would a seller hit?", "The midpoint is halfway between your bid and ask.");
      }
    }

    if (key === "mental") {
      const n = int(6, 48) * (hard ? 10 : 20), pct = hard ? int(11, 29) : 5 * int(2, 9);
      const drop = hard ? int(2, 9) : 0;
      return hard ? make("A value of " + n + " rises " + pct + "% and then falls " + drop + "%. What is the final value?",
        n * (100 + pct) * (100 - drop) / 10000,
        "Apply the second percentage to the new base. Multiply " + n + " × " + (100 + pct) + "/100 × " + (100 - drop) + "/100.",
        "Why would subtracting the two percentages give a different answer?")
        : make("What is " + pct + "% of " + n + "?", n * pct / 100,
          "One 5% block is " + n + " ÷ 20 = " + n / 20 + ". Multiply by " + pct / 5 + ".",
          "Can you get the same result by swapping the percentage and the base?");
    }
    if (key === "probability") {
      const red = int(2, 8), blue = int(2, 8), n = red + blue;
      const stem = "Draw two balls uniformly without replacement from " + red + " red and " + blue + " blue. ";
      return hard ? make(stem + "Given at least one is red, what is the probability both are red?",
        red * (red - 1) / (n * (n - 1) - blue * (blue - 1)),
        "Count ordered pairs. Remove blue-blue pairs from the denominator. The ratio is " +
        red * (red - 1) + " / (" + n * (n - 1) + " − " + blue * (blue - 1) + ").",
        "How would the answer change if you knew the first was red?")
        : make(stem + "What is the probability of one of each color?",
          2 * red * blue / (n * (n - 1)),
          "Red then blue has probability " + red + "/" + n + " × " + blue + "/" + (n - 1) +
          ". The reverse order is equally likely, so double it.", "What changes with replacement?");
    }
    if (key === "counting") {
      const a = int(3, 9), b = int(2, 7), n = a + b;
      return hard ? make("There are " + a + " analysts and " + b +
        " traders. How many distinct committees of three contain exactly one trader?",
        b * a * (a - 1) / 2, "Choose one trader in " + b + " ways and an unordered analyst pair in " +
        a + " × " + (a - 1) + " ÷ 2 ways. Multiply the counts.", "How many committees have at least one trader?")
        : make("From " + n + " distinct assets, how many different two-asset pairs can you form if order doesn’t matter?",
          n * (n - 1) / 2, "There are " + n + " × " + (n - 1) + " ordered choices. Each unordered pair appears twice.",
          "What if the first asset must be long and the second short?");
    }
    if (key === "ev") {
      const p = int(2, 8), win = int(4, 16), loss = int(2, 10), fee = int(1, 3);
      return hard ? make("A trade wins " + win + " or loses " + loss + ". You pay " + fee +
        " either way. What win probability makes expected net profit zero?", (loss + fee) / (win + loss),
        "Set p × " + win + " − (1 − p) × " + loss + " − " + fee + " = 0. Isolate p to get " +
        (loss + fee) + "/" + (win + loss) + ".", "What happens to the break-even probability as fees increase?")
        : make("A game wins " + win + " with probability " + p * 10 + "% and loses " + loss +
          " otherwise. Entry costs " + fee + ". What is the expected net profit per play?",
          (p * win - (10 - p) * loss) / 10 - fee,
          "Weight both outcomes, then subtract the guaranteed fee once. " + p + "/10 × " + win +
          " − " + (10 - p) + "/10 × " + loss + " − " + fee + ".", "Does positive expectation guarantee a profit on one play?");
    }
    if (key === "market") {
      const mid = int(40, 100), half = int(1, 4), bid = mid - half, ask = mid + half;
      const buys = int(2, 8), sells = int(1, buys - 1), mark = mid + int(-6, 6);
      return hard ? make("Start flat. Buy " + buys + " units at " + bid + " and sell " + sells + " at " +
        ask + ". Mark remaining units at " + mark + ". What is total profit or loss, ignoring fees?",
        sells * ask - buys * bid + (buys - sells) * mark,
        "Cash is " + sells + " × " + ask + " − " + buys + " × " + bid + ". Add " +
        (buys - sells) + " remaining units × " + mark + ".", "How much would profit change if the mark fell by one point?")
        : make("You quote " + bid + " bid and " + ask + " ask. A client sells you " + buys +
          " units. You immediately mark each at " + mark + ". What is your profit or loss, ignoring fees?",
          buys * (mark - bid), "You buy at your bid. Mark-to-market profit is " + buys + " × (" + mark + " − " + bid + ").",
          "If the client had bought from you instead, which price and position would you use?");
    }
    throw Error("Unknown skill");
  }

  // Accept common interview notation without evaluating arbitrary expressions.
  function parse(raw) {
    const m = raw.trim().replace(/−/g, "-").match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:\s*\/\s*(\d+)|\s*(%))?$/);
    if (!m) return null;
    const n = Number(m[1]) / (m[3] ? 100 : Number(m[2] ?? 1));
    return Number.isFinite(n) ? n : null;
  }
  const display = x => String(Number(x.toFixed(6)));
  const correct = (n, answer) => n !== null && Math.abs(n - answer) <= (Number.isInteger(answer) ? 1e-9 : 0.005000001);
  return { skills, keys, report, next, question, advice, parse, correct, display, count };
})();
if (typeof module !== "undefined") module.exports = Trader;
