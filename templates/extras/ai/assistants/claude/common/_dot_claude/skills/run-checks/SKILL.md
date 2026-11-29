---
name: run-checks
description: Runs every check this project requires (tests and the architecture rules, plus lint, formatting, type checking and build when configured) and fixes what fails. Use before saying a task is done, before committing and before opening a pull request.
---

# Run checks

Run each command from the project root, in this order, and fix every failure before moving on:

@@if extra=eslint
1. `__PM_RUN__ format` to format the code, then `__PM_RUN__ lint`.
@@endif
@@if lang=ts
1. `__PM_RUN__ typecheck`.
@@endif
1. `__PM__ test`.
1. `__CHECK__` (architecture rules: layer boundaries, framework leaks, `process.env` outside `src/config/`).
@@if lang=ts
1. `__PM_RUN__ build`.
@@endif

Rules:

- An architecture violation is fixed by moving the code to the right layer or inverting the dependency (a contract in the inner layer, the implementation outside), never by changing the rules.
- Fix the cause, never the symptom: do not delete or skip tests, add `eslint-disable` comments or loosen the configuration to make a check pass.
- If a test fails because the expected behaviour changed on purpose, update the test and say so in your summary.
- Report the result of every command when you finish.
