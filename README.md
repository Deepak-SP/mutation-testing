# Mutation Testing — a hands-on guide (Node.js / TypeScript)

A working project that teaches mutation testing by example, using **Vitest**
for unit tests and **StrykerJS** for mutation testing. You built the real
thing: the numbers in this guide came from actually running the tools in this
folder.

---

## 1. The one-paragraph mental model

**Code coverage** asks: *"When my tests run, which lines get executed?"*
**Mutation testing** asks a much harder question: *"If this line were subtly
wrong, would any test actually fail?"*

Coverage measures whether code *ran*. Mutation testing measures whether your
*assertions* are strong enough to catch bugs. You can have 100% coverage and
still catch almost nothing — this project proves it: our first test suite hit
**100% coverage but only 17.86% mutation score**.

---

## 2. What mutation testing is

A mutation testing tool takes your source code and makes thousands of tiny,
deliberate edits — each one a plausible bug. Each edited copy is a **mutant**.
Then it runs your test suite against each mutant:

- If a test **fails** → the mutant is **killed** (good — your tests caught the bug).
- If all tests still **pass** → the mutant **survived** (bad — a real bug here
  would ship undetected).

```
   your code  ──►  mutant #1: change >= to >     ──► run tests ──► pass? SURVIVED  (bug!)
              ──►  mutant #2: change + to -       ──► run tests ──► fail? KILLED   (good)
              ──►  mutant #3: delete a line       ──► run tests ──► fail? KILLED
              ...thousands more...
```

**Mutation score = killed / (total mutants − equivalent)**. Higher is better.

---

## 3. Why it's useful / what problem it solves

Coverage has a blind spot: it rewards *executing* code, not *checking* results.
This test gets 100% line coverage and verifies nothing:

```ts
const total = calculateOrderTotal(items, customer);
expect(total).toBeGreaterThan(0);   // true for almost any broken version
```

Mutation testing is the tool that catches this. It's the difference between
"my tests run the code" and "my tests would notice if the code broke." For
business logic — pricing, eligibility, permissions, tax — where a silent
off-by-one or flipped comparison is a real financial/security bug, that
distinction is the whole game.

---

## 4. Coverage vs mutation score (the numbers from this repo)

| Test suite            | Code coverage | Mutation score |
|-----------------------|---------------|----------------|
| Round 1 (weak)        | **100%**      | **17.86%**     |
| Round 2 (exact)       | 100%          | **96.43%**     |
| Round 2 + annotation  | 100%          | **100.00%**    |

Coverage never moved. Mutation score went from "basically untested" to "fully
tested" — and it's the score that tells the truth.

---

## 5. Mutant result types (from Stryker's report)

| Result        | Meaning                                                                 | What to do |
|---------------|-------------------------------------------------------------------------|------------|
| **Killed**    | A test failed when the mutant was introduced. Your tests caught it.     | Nothing — this is the goal. |
| **Survived**  | All tests passed despite the bug. A real gap in your assertions.        | Add/strengthen a test. |
| **No coverage** | The mutated line is never executed by any test.                       | Write a test that exercises it at all. |
| **Timeout**   | The mutant caused an infinite loop (e.g. `i < n` → `i <= n` off-by-one that never terminates). Counts as killed — the test *would* have caught it. | Usually fine; the mutant is dead. |
| **Runtime/compile error** | The mutant didn't even compile/run. Ignored, not scored. | Nothing. |
| **Equivalent**| The mutant is behaviorally identical to the original, so *no* test can kill it. | Reason about it; document with a `// Stryker disable` comment. |

We hit a real **equivalent mutant**: `discountRate > MAX_DISCOUNT` →
`>= MAX_DISCOUNT`. Since `discountRate` is only ever `0`, `0.1`, or `0.2` and
never exactly `0.15`, both versions behave identically. No test can kill it —
so we documented it instead of chasing it (see `src/pricing.ts:52`).

---

## 6. How it improves test quality — the two habits

Every survived mutant in round 1 died in round 2 by applying two habits:

1. **Assert the exact value.** `expect(total).toBe(41)` kills every arithmetic
   and operator mutant, because flipping `+`→`−` or `×`→`/` changes the number,
   and an exact assertion notices. `toBeGreaterThan(0)` notices nothing.

2. **Test both sides of every boundary.** Relational mutants (`>=` vs `>` vs
   `<`) only differ *at the edge*. To kill them you must assert right at the
   edge and one step past it:
   - loyalty at `loyaltyYears === 3` (discount) **and** `=== 2` (no discount)
   - shipping at `discounted === 50` (free) **and** `=== 49` (charged)

Compare `test/pricing.weak.test.ts` (17.86%) with
`test/pricing.strong.test.ts` (96.43%). Same code under test, same coverage,
wildly different bug-catching power.

---

## 7. Project structure

```
mutation-testing/
├── package.json            # scripts: test, coverage, mutation
├── tsconfig.json
├── vitest.config.ts        # coverage config (v8, src/**/*.ts only)
├── stryker.config.json     # mutation config (vitest runner)
├── src/
│   └── pricing.ts          # the business logic under test
├── test/
│   ├── pricing.weak.test.ts    # ROUND 1: high coverage, weak assertions
│   └── pricing.strong.test.ts  # ROUND 2: exact + boundary assertions
└── reports/mutation/mutation.html   # generated interactive report
```

---

## 8. Commands

```bash
npm install            # one-time setup

npm test               # run unit tests
npm run coverage       # unit tests + coverage report (text + html)
npm run mutation       # run StrykerJS mutation testing
```

After `npm run mutation`, open `reports/mutation/mutation.html` in a browser.
It's an interactive, line-by-line view: click any file, see each mutant, its
status, and the exact before/after. The survivors are highlighted — that's
your to-do list.

---

## 9. Reading the Stryker report (the summary table)

```
File        |  total | covered | # killed | # timeout | # survived | # no cov | # errors |
 pricing.ts | 100.00 |  100.00 |       26 |         0 |          0 |        0 |        0 |
```

- **total** — mutation score over all non-equivalent mutants.
- **covered** — score over only the mutants on lines your tests execute. If
  `total` << `covered`, you have untested code paths (no-coverage mutants).
- **# killed / survived / no cov / timeout / errors** — the raw counts.

Rule of thumb when reading: **survived** = weak assertion, fix the test.
**no coverage** = missing test entirely, write one.

---

## 10. Common beginner mistakes

1. **Chasing 100% blindly.** Some survivors are equivalent mutants — no test
   can kill them. Reason about each; don't add meaningless tests just to move
   the number.
2. **Treating high coverage as "done."** Round 1 here: 100% coverage, 17.86%
   mutation score. Coverage is necessary, not sufficient.
3. **Weak assertions.** `toBeTruthy()`, `toBeGreaterThan(0)`, `toBeDefined()`
   on a numeric result. Assert the actual value.
4. **Running Stryker on the whole repo every time.** Slow. Scope it to changed
   files (see §12).
5. **Mutating the wrong things.** Don't mutate generated code, config, or
   trivial DTOs. Point `mutate` at real business logic.
6. **Setting `break` threshold too high on day one.** Start with reporting
   only; ratchet the threshold up as you improve.

---

## 11. When to add it to CI/CD

- **Not on every commit for the whole codebase** — too slow.
- **Good pattern: incremental / diff-based in PRs.** Stryker supports
  `--incremental` (caches results) and `--since <branch>` to mutate only code
  changed in the PR. Fast, and it gates exactly the new/changed logic.
- **Set a `break` threshold** in `stryker.config.json` (e.g. `"break": 80`) so
  the build fails if mutation score on changed code drops below the bar.
- **Nightly full run** on the whole codebase to catch drift, reported to a
  dashboard rather than blocking.

```jsonc
// stryker.config.json — CI-friendly bits
{
  "incremental": true,
  "thresholds": { "high": 90, "low": 70, "break": 80 }
}
```

```bash
# In a PR pipeline: only mutate what changed vs main
npx stryker run --incremental --since main
```

---

## 12. Keeping it fast on large projects

Mutation testing is expensive (it runs your suite once per mutant). Tactics:

1. **Scope `mutate`** to the module you care about, not `**/*.ts`.
2. **`--since <branch>` / `--incremental`** — only mutate changed code, cache
   the rest.
3. **`coverageAnalysis: "perTest"`** (already set here) — Stryker runs only the
   tests that actually cover each mutant, not the whole suite. Big speedup.
4. **Run per-service / per-package** rather than the whole monorepo at once.
5. **Parallelism** — Stryker uses multiple workers by default (`concurrency`).
6. **Fast unit tests** — mutation testing amplifies slow tests brutally. Keep
   the mutated tests pure and I/O-free.

---

## 13. Applying this to a real backend

The pricing function here is a stand-in for the code most worth mutation
testing in a backend:

- **Services / business rules** — pricing, billing, tax, eligibility, quotas,
  state machines. High value: bugs here are silent and expensive. Mutation-test
  aggressively.
- **Validators** — boundary-heavy by nature (min/max length, ranges, regex).
  The "both sides of the boundary" habit maps directly.
- **Permission / auth checks** — a flipped `&&`/`||` or `===`/`!==` is a
  security hole. A survived `LogicalOperator` mutant on an auth check is a
  finding, not a nitpick.
- **API handlers** — mutation-test the *pure logic* they call; skip the HTTP
  framework glue and DB drivers (mock/exclude them). Point `mutate` at the
  service layer, not the controllers full of framework boilerplate.
- **What to skip** — generated code, DTOs with no logic, thin repository
  wrappers, config. Mutating them produces noise, not signal.

**Practical rollout:** don't turn it on for the whole repo at once. Pick your
highest-risk module (the one where a silent bug costs money or leaks data),
get it to a good mutation score, wire `--since main` into PRs for that path,
then expand outward.
