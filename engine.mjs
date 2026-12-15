function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(rows, k) {
  let m = new Map();
  for (const r of rows) {
    let id = r[k];
    check((typeof id !== "string" || id.trim()) && !m.has(id), "Blank or duplicate " + k + " " + id);
    m.set(id, r);
  }
  return m;
}
function nat(x, min = 0, max = 1e7) {
  check(
    Number.isSafeInteger(x) && x >= min && x <= max,
    "Expected integer between " + min + " and " + max + ", got " + x,
  );
  return x;
}
function single(a) {
  check(a.length === 1, "Supply exactly one settings row");
  return a[0];
}
function sum(a, f) {
  return a.reduce((s, x) => s + f(x), 0);
}
export const example = {
  reports: [
    { id: "Mon", start: 0, end: 10, cutoff: 12, cost: 3 },
    { id: "Tue", start: 10, end: 20, cutoff: 21, cost: 2 },
  ],
  events: [
    { id: "a", at: 1, arrived: 13, amount: 7 },
    { id: "b", at: 2, arrived: 14, amount: -2 },
    { id: "c", at: 10, arrived: 22, amount: 3 },
    { id: "d", at: 3, arrived: 12, amount: 12 },
  ],
  plan: [{ budget: 3 }],
};
// Work in integer units of the finest input decimal. Only round when returning table values.
function decimalScale(values) {
  function parts(value) {
    const [digits, power = "0"] = String(value).split("e");
    const fraction = digits.split(".")[1] || "";
    return [digits.replace(".", ""), Number(power) - fraction.length];
  }
  let scale = 0;
  for (const v of values) scale = Math.max(scale, -parts(v)[1]);
  return {
    units(value) {
      const [digits, power] = parts(value);
      return BigInt(digits) * 10n ** BigInt(power + scale);
    },
    number(value) {
      const result = Number(String(value) + "e-" + scale);
      check(Number.isFinite(result), "Result too large. Rescale the input units.");
      return result;
    },
  };
}
export function analyze({ reports, events, plan }) {
  unique(reports, "id");
  unique(events, "id");
  let budget = nat(single(plan).budget, 0, 50000);
  check(reports.length * (budget + events.length) <= 1e6, "Reduce budget or records");
  const { units, number } = decimalScale(events.map((e) => e.amount));
  const amounts = new Map(events.map((e) => [e.id, units(e.amount)]));
  let total = 0n;
  let dp = Array(budget + 1).fill({ value: 0n, prev: null }),
    covered = new Set(),
    late = [],
    ledger = [];
  for (let { id, start, end, cutoff, cost } of reports) {
    nat(cost, 1);
    check(start < end, "Invalid event window");
    let published = 0n,
      correction = 0n;
    for (let e of events)
      if (e.at >= start && e.at < end) {
        covered.add(e.id);
        if (e.arrived <= cutoff) published += amounts.get(e.id);
        else {
          correction += amounts.get(e.id);
          late.push({
            report: id,
            event: e.id,
            amount: e.amount,
            delay: e.arrived - cutoff,
          });
        }
      }
    ledger.push({
      id,
      cost,
      published: number(published),
      correction: number(correction),
      corrected: number(published + correction),
    });
    const worth = correction < 0n ? -correction : correction;
    total += worth;
    for (let b = budget; b >= cost; b--) {
      let prev = dp[b - cost],
        value = prev.value + worth;
      if (value > dp[b].value) dp[b] = { id, value, prev };
    }
  }

  const frontier = [];
  let previous = 0n,
    marks = 0;
  const frontierChoices = [];
  for (let cost = 0; cost <= budget; cost++) {
    const recovered = dp[cost].value;
    if (cost && recovered <= previous) continue;
    frontier.push({
      cost,
      recovered: number(recovered),
      improvement: number(recovered - previous),
      remaining: number(total - recovered),
    });
    const ids = [];
    let truncated = false;
    for (let node = dp[cost]; node.prev; node = node.prev) {
      marks += node.id.length + 5;
      if (marks > 1000000 || ids.length === 200) {
        truncated = true;
        break;
      }
      ids.push(node.id);
    }
    frontierChoices.push({ cost, reportIds: JSON.stringify(ids.reverse()), complete: !truncated });
    previous = recovered;
  }
  let ids = new Set();
  for (let p = dp[frontier.at(-1).cost]; p.prev; p = p.prev) ids.add(p.id);
  return {
    summary: [
      {
        budget,
        spent: sum(ledger, (r) => (ids.has(r.id) ? r.cost : 0)),
        recovered: number(dp[budget].value),
        outsideWindows: events.length - covered.size,
      },
    ],
    reports: ledger.map((r) => ({ ...r, rerun: ids.has(r.id) })),
    late,
    frontier,
    frontierChoices,
    outsideWindows: events.filter((r) => !covered.has(r.id)),
  };
}
