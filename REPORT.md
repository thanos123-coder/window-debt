# Window Debt

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Measure which reports actually changed because of late arrivals and prioritize corrections under a rerun budget.**

## Who would open it

A reporting engineer has enough processing time to rerun only one release. Two late events add 7 and subtract 2 for Monday while Tuesday missed 3. Prioritize material net corrections.

## Price each improvement in recovery

A scheduler has a finite rerun budget and sees the best set for today. It cannot say whether giving up one unit has no effect, or what a smaller operating budget costs in corrections. Overlapping windows and credits make ranking the out-of-date reports by raw event count unreliable.

Added every efficient budget step and a minimum-spend tie break when two plans recover the same amount.

Select `frontier` in **Results**. Find the lowest spend that yields your preferred recovered amount. Set the budget to that cost and recalculate to see the reports to rerun. Steps can replace earlier choices.

**Worked example** — At cost 2 the best correction is 3. At cost 3 it rises to 5. A cap of 5 covers both reports for 8.

## Research and comparison

* [Apache Beam · Watermarks and late data](https://beam.apache.org/documentation/programming-guide/) — Event timestamps and observed arrival can diverge. Data arriving after a window’s watermark may require a later output. The rehearsal therefore keeps the two clocks separate.

* [Apache Airflow · Backfill](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/backfill.html) — Backfill distinguishes the treatment of existing runs, including those still in progress. A best-value plan is a shortlist for a scheduler subject to its own run states.

Beam describes when late data becomes visible. Airflow can reprocess runs. The current offline selection maximizes absolute report correction, but a manager still needs to see every point where paying for more work changes the best value.

## Design and verification for version 0.2

Expose the efficient budget frontier up to the supplied cap, including exact spend, additional recovered amount and residual correction at each turning point. Prefer a cheaper equivalent selection for the current plan.

Retain the existing descending 0/1 dynamic program and immutable predecessor chains. Read its final value curve once. Emit the zero-cost point and each strict increase. Recover the chosen set at the first budget achieving the maximum. Preserve separate report corrections even when the same event belongs to multiple windows. Extra work is linear in budget and reports.

**Check this case** — The sample recovers 0 at cost 0, 3 at 2 and 5 at 3. Raising the cap to 5 adds recovery 8. Two equally valuable reports costing 3 and 1 should choose the cheaper one, even if it is listed second. Opposite events cancel within one report.

Amounts are numeric and the objective treats report corrections independently. Steps may replace a previous selection entirely. The curve is not a sequence of incremental jobs to submit.

**Implementation limits** — The objective sums absolute corrections by report. One late event may affect more than one report.

## Follow-up review

Every efficient spending level now shows the corresponding report selection.

Match the cost in frontierChoices to the recovery frontier. A complete row shows all report IDs at that budget.

**Regression case** — At cost 2 the selected report is Tue. At cost 3 it changes to Mon, and at cost 5 both fit.

Long selection previews are marked incomplete after 200 items or a cumulative text budget. Set the exact cost as the budget for a full selection.

## Alternate example · Monday closes one tick later

Move Monday’s cutoff from 12 to 13. The 7 arrives on time, leaving a correction of −2, so Tuesday’s correction of 3 now wins the rerun budget.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `reports` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Check events outside the reporting windows before spending the rerun budget. An event exactly at a window’s end belongs to the next window if one exists.

## Why build a separate tool

Quantify missed events at successive publication cutoffs and compare which corrections fit the available processing time.

Try that task with [SQLMesh/sqlmesh](https://github.com/SQLMesh/sqlmesh) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`late events stars:>=1000`](https://github.com/search?type=repositories&q=late+events+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`late arriving data stars:1..999`](https://github.com/search?type=repositories&q=late+arriving+data+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`reports`** — id names a publication, start and end define event ticks in a half-open range, cutoff is inclusive arrival time, cost is positive rerun units.

* **`events`** — id is unique, at is event tick, arrived is receipt tick and amount is signed.

* **`plan`** — One row gives budget in whole units.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

For each report split matching events by arrival. Preserve late records and net correction. Use integer knapsack over report costs to maximize total absolute correction within budget, retaining the chosen IDs. Bound the number of budget states.

## What to do with the result

Read published and corrected values alongside the late evidence. Send the proposed reruns to the pipeline owner. Try another budget to locate expensive omissions.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`reports`** — `id` (string), `start` (number), `end` (number), `cutoff` (number), `cost` (number)

* **`events`** — `id` (string), `at` (number), `arrived` (number), `amount` (number)

* **`plan`** — `budget` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`summary`** · 1 → 1 rows. `budget`, `spent`, `recovered`, `outsideWindows`.

* **`reports`** · 2 → 2 rows. `id`, `cost`, `published`, `correction`, `corrected`, `rerun`.

* **`late`** · 3 → 2 rows. `report`, `event`, `amount`, `delay`.

* **`frontier`** · 3 → 2 rows. `cost`, `recovered`, `improvement`, `remaining`.

* **`frontierChoices`** · 3 → 2 rows. `cost`, `reportIds`, `complete`.

* **`outsideWindows`** · 0 → 0 rows. Empty in both examples.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Overlapping reports are independently valuable in this model. A rerun sees all supplied records. No inference about future arrivals.

## Acceptance cases

A receipt at cutoff is included. Opposing amounts offset. Two smaller repairs may beat one large repair.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Net corrections and inclusive cutoff
* Expanded capacity
* Zero budget
* The exclusive final boundary is unreported and a shared boundary is counted once
* Efficient correction levels omit flat budget steps
* Prefer less spend on equal recovery even if expensive comes first
* A full cancellation still has a zero baseline
* Frontier agrees with all combinations on a tiny instance
* Equivalent decimal corrections choose the cheaper rerun without a fictitious step
* Frontier substitutions are identified for every affordable recovery point

## Pilot before broader release

Replay a past late-data week and compare recovered absolute error per processing unit with rerunning chronologically.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
