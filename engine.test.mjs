import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("net corrections and inclusive cutoff", () => {
  const x = structuredClone(example);
  let r = analyze(x);
  assert.equal(r.summary[0].recovered, 5);
  assert.equal(r.reports[0].published, 12);
});
test("expanded capacity", () => {
  const x = structuredClone(example);
  x.plan[0].budget = 5;
  assert.equal(analyze(x).summary[0].recovered, 8);
});
test("zero budget", () => {
  const x = structuredClone(example);
  x.plan[0].budget = 0;
  assert.equal(analyze(x).summary[0].spent, 0);
});

test("The exclusive final boundary is unreported and a shared boundary is counted once", () => {
  const x = structuredClone(example);
  x.events.push({ id: "e", at: 20, arrived: 24, amount: 5 });
  const y = analyze(x);
  assert.deepEqual(
    y.outsideWindows.map((r) => r.id),
    ["e"],
  );
  assert.equal(y.summary[0].outsideWindows, 1);
  assert.deepEqual(
    y.late.filter((r) => r.event === "c").map((r) => r.report),
    ["Tue"],
  );
});

test("efficient correction levels omit flat budget steps", () => {
  const x = structuredClone(example);
  x.plan[0].budget = 5;
  assert.deepEqual(
    analyze(x).frontier.map((r) => [r.cost, r.recovered, r.remaining]),
    [
      [0, 0, 8],
      [2, 3, 5],
      [3, 5, 3],
      [5, 8, 0],
    ],
  );
});
test("prefer less spend on equal recovery even if expensive comes first", () => {
  const x = structuredClone(example);
  x.events[2].amount = 5;
  x.reports[1].cost = 1;
  const y = analyze(x);
  assert.equal(y.summary[0].spent, 1);
  assert.equal(y.reports[1].rerun, true);
});
test("a full cancellation still has a zero baseline", () => {
  const x = structuredClone(example);
  x.events[1].amount = -7;
  x.events[2].amount = 0;
  assert.deepEqual(analyze(x).frontier, [{ cost: 0, recovered: 0, improvement: 0, remaining: 0 }]);
});
test("frontier agrees with all combinations on a tiny instance", () => {
  for (let budget = 0; budget <= 7; budget++) {
    const x = structuredClone(example);
    x.plan[0].budget = budget;
    x.reports.push({ ...x.reports[1], id: "copy", cost: 1 });
    const y = analyze(x);
    let optimum = 0;
    for (let b = 0; b < 8; b++) {
      const picked = y.reports.filter((r, i) => b & (1 << i));
      if (picked.reduce((n, r) => n + r.cost, 0) <= budget)
        optimum = Math.max(
          optimum,
          picked.reduce((n, r) => n + Math.abs(r.correction), 0),
        );
    }
    assert.equal(y.frontier.at(-1).recovered, optimum);
  }
});

test("equivalent decimal corrections choose the cheaper rerun without a fictitious step", () => {
  const x = structuredClone(example);
  x.events[0].amount = 0.1;
  x.events[1].amount = 0.2;
  x.events[2].amount = 0.3;
  const y = analyze(x);
  assert.equal(y.summary[0].spent, 2);
  assert.equal(y.summary[0].recovered, 0.3);
  assert.equal(y.frontier.length, 2);
});
test("frontier substitutions are identified for every affordable recovery point", () => {
  const x = structuredClone(example);
  x.plan[0].budget = 5;
  assert.deepEqual(
    analyze(x).frontierChoices.map((r) => JSON.parse(r.reportIds)),
    [[], ["Tue"], ["Mon"], ["Mon", "Tue"]],
  );
});
