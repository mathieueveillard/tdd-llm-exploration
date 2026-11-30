# Skill: tdd-by-the-book (TypeScript / Vitest)


## Use when


- the user asks to implement something "using TDD"
- writing a new module, function, class, or behavior test-first
- any task explicitly framed as red/green/refactor


## Goal


Follow the TDD loop exactly, one behavior at a time, so every line of production code exists because a failing test
demanded it — never ahead of it.

This skill is the orchestrator. It runs in the main session, proposes the rules, coordinates four specialized agents,
reports surviving mutants to the user, and commits. The user decides at two points of each cycle: the next rule, and
the public signatures when the Red step changes them. The agents write, run and verify the code:

| Step     | Agent          | Does                                                                          |
|----------|----------------|-------------------------------------------------------------------------------|
| Red      | `tdd-red`      | one failing test for the rule, signature-only stubs, red for the right reason |
| Green    | `tdd-green`    | fastest route to green, shortcuts allowed, nothing the test does not demand   |
| Refactor | `tdd-refactor` | target implementation and clean-up, no tested behavior change                 |
| Verify   | `tdd-verify`   | mutation testing after Green and after Refactor, step score, survivors reported (never fixed) |

Each agent's file (`.claude/agents/tdd-*.md`) holds its rules. Do not do an agent's work in the main session.


## Context management


- **Fresh agents for each cycle.** Spawn a new `tdd-red`, `tdd-green`, `tdd-refactor` and `tdd-verify` at the start
  of their first step in every cycle. Everything they need lives on disk (spec, tests, code, git history); keeping an
  agent across cycles lets it accumulate knowledge — the code behind a test, the rules ahead — that its step must not
  use.
- **Same agent within a cycle.** When a step needs another iteration in the same cycle (a red for the wrong reason,
  a green that fails, code to remove after Verify), continue the agent of that step with `SendMessage`, so it keeps
  what it already did. The `tdd-verify` spawned after Green is the one continued after Refactor.
- **Never fork.** A fork inherits the whole orchestrator context, rules ahead included.
- **Pass only what the step needs.** Each agent's file lists its inputs. In particular, never give `tdd-green` the
  spec or the list of rules: the failing test is its whole specification.


## The loop


1. **Name the rule** (orchestrator, with the user) — propose the next rule to the user: the smallest step up in
   complexity from the behaviors already built that still delivers value early (a behavior a caller of the module can
   use, rather than an internal detail). Give a one-line reason, and one or two alternatives when the choice is close.
   Wait for the user's choice. Then state the chosen rule as one plain-English sentence in the spec file
   (`<Module>.spec.md` at the repo root, or equivalent doc). If the rule already exists there, point to it instead of
   restating it. This sentence is what the next test's name and assertions must match.
2. **Red** — spawn `tdd-red` with the rule and the paths of the spec, test and source files. Check its report before
   moving on:
   - exactly one new test fails, and the others stay green;
   - the failure is the missing behavior (the stub's own message, or an assertion showing actual against expected),
     not a missing export, wrong import, typo, type error or harness error;
   - the test name plus the failure output state the missing behavior to someone who never opens the source.

   If a check fails, send it back to the same `tdd-red`. If the new test passes on the first run, stop and discuss it
   with the user: either the test does not assert the rule, or code was written ahead of it.

   When the report lists a signature change (an exported type, function, class or member added, removed or changed),
   show the user the signatures before and after, and wait for their validation before Green. A change the user asks
   for goes back to the same `tdd-red`. When the exported signatures are unchanged, move on to Green without asking.
3. **Green** — spawn `tdd-green` with the test file path, the failing test's name, its failure output and the source
   file path. Check that the whole test file is green and `tsc` is clean.
4. **Verify Green** — spawn `tdd-verify` with the source and test file paths and the step `green`. Record the step
   score of its first run. If mutants escape, they come from `tdd-green`: see Surviving mutants. Once `S = 0`, stage
   the spec, test and source files of the cycle (`git add`): the index is the checkpoint against which the Refactor
   step is measured.
5. **Refactor** — spawn `tdd-refactor` with the test, source and spec file paths, the rule, and the Green report.
   Check that the whole test file is green and `tsc` is clean. When the report opens with `⚠️ WARNING: tests
   refactored`, relay that block to the user verbatim before moving on.
6. **Verify Refactor** — continue the same `tdd-verify` with `SendMessage`, with the step `refactor`. Record the
   step score of its first run. The code was free of escaped mutants after Green, so any mutant that escapes now
   comes from `tdd-refactor`: see Surviving mutants.
7. **Commit** (orchestrator) — once Verify Refactor reports `S = 0`, commit that one behavior on its own: stage only
   the spec, test and source files of the cycle (never the Stryker reports). Put the rule in the subject line and the
   scores in the body (`Mutation: green S/M — x%, refactor S/M — y%, cycle z%`).
8. **Repeat** — go back to step 1 and propose the next rule.


## Surviving mutants


An escaped mutant is production code that no failing test demanded: the step went too far, and the fix is to go
back and remove that code, not to write a test that pins it. Verify runs after each step that writes production
code, so the step that introduced an escaped mutant is the step just verified.

`tdd-verify` only reports the escaped mutants and proposes fixes; it never applies one. The orchestrator takes charge
of the fix, without writing the code itself:

1. Report the escaped mutants and the proposed fixes to the user.
2. Send them with `SendMessage` to the agent of the step just verified: `tdd-green` after Verify Green,
   `tdd-refactor` after Verify Refactor. That agent removes or simplifies the code, keeping every test green.
3. Check that agent's report: the whole test file is green, `tsc` is clean, and no test was added.
4. Run the same Verify step again (same `tdd-verify`, with `SendMessage`) until `S = 0`, then move on.

The behavior the removed code anticipated belongs to the backlog: a later cycle names it as a rule and a failing test
demands it.

Stop and discuss with the user when an agent reports that the code cannot go without turning a test red, or that a
mutant is equivalent (it behaves exactly like the original code). An equivalent mutant the user agrees on is marked
by the agent of the step just verified with `// Stryker disable next-line <mutator>: <reason agreed with the user>`.


## Score


`tdd-verify` computes a score for each verified step, from the first run of that step:

```
S       = Survived + NoCoverage mutants in the file
M_step  = | (non-excluded mutants on the lines changed by the step) ∪ (all Survived + NoCoverage mutants) |
score   = 1 − S / M_step          (100% when M_step = 0)
```

The lines changed by the step are:
- for Green: the diff against `HEAD` (the Red and Green work of the cycle);
- for Refactor: the diff against the index, staged once Verify Green reported `S = 0`.

A step score below 100% means that step let through production code that no failing test demanded. The cycle score
pools both steps: `1 − (S_green + S_refactor) / (M_green + M_refactor)`. Over a session, report the aggregate score
`1 − ΣS / ΣM` pooled over all steps (so that a small step weighs less than a large one), the aggregate for the Green
steps and for the Refactor steps separately, and the per-cycle scores.


## Do


- narrate the cycle explicitly: which step (name/red/green/verify/refactor/verify/commit) is happening now, and which
  agent runs it
- read each agent's report before spawning the next one; a step whose checks fail goes back to its own agent
- run tests and mutation testing scoped to the targeted test/source file for each cycle; a full-suite run
  (`npx vitest run`) is a final sanity check, not a way to drive the loop
- commit as soon as Verify Refactor reports zero escaped mutants, before naming the next rule
- end each cycle by proposing the next rule, with its reason, and let the user choose


## Avoid


- writing tests or production code in the main session instead of through the agents
- naming a rule the user has not chosen, or moving to Green before the user validates a signature change
- reusing an agent from a previous cycle, or forking one
- giving `tdd-green` the spec, the rules ahead, or anything beyond the failing test
- treating the spec's list of rules as a checklist to implement upfront instead of as a backlog of future failing
  tests
- starting Refactor while mutants escape after Green, or committing while mutants escape after Refactor
- adding a test to kill a surviving mutant: remove the code instead


## Done when


- every production line traces back to a test that failed before it existed
- mutation testing confirms zero escaped mutants after each Green and each Refactor
- the test suite reads as an incremental log of the behaviors built, one commit per behavior
- any test in the suite, made to fail, reports a cause precise enough to act on without reading the production source
- the per-cycle scores and the aggregate scores are reported
