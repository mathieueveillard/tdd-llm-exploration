# tdd-llm-exploration

An exploration of agentic TDD: can coding agents follow the red/green/refactor loop strictly, one behavior at a time,
with every line of production code demanded by a failing test?

The experiment runs on the **Talking Stick** kata (see [PROBLEM_STATEMENT.md](PROBLEM_STATEMENT.md)), in Node,
TypeScript and Vitest.

## How it works

- The [`tdd-by-the-book`](.claude/skills/tdd-by-the-book/SKILL.md) skill orchestrates each TDD cycle from the main
  Claude Code session: it proposes the next rule, coordinates the agents, reports the results and commits.
- Four subagents ([`.claude/agents/`](.claude/agents/)) each handle one step:
  - `tdd-red`: writes one failing test for one rule;
  - `tdd-green`: makes it pass as fast as possible;
  - `tdd-refactor`: turns the shortcuts into the target implementation, without changing tested behavior;
  - `tdd-verify`: runs mutation testing after Green and after Refactor, and scores each step.

## Getting started

- Clone the repository
- Install dependencies (`npm install`)
- Run the tests (`npm test`)
- In Claude Code, ask to implement the kata "using TDD" to start the `tdd-by-the-book` loop
