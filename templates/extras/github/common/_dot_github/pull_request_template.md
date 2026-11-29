## What and why

<!-- What does this change do, and why is it needed? Link the issue it closes, if any. -->

## How to test

<!-- Steps or commands a reviewer can run to see the change working. -->

## Checklist

- [ ] Tests added or updated, and `__PM__ test` passes
- [ ] `__CHECK__` passes (architecture rules)
@@if extra=eslint
- [ ] `__PM_RUN__ lint` and `__PM_RUN__ format:check` pass
@@endif
@@if lang=ts
- [ ] `__PM_RUN__ typecheck` and `__PM_RUN__ build` pass
@@endif
@@if extra=docs
- [ ] Follows the architecture rules in `docs/ARCHITECTURE.md`
- [ ] Architectural decisions recorded in `docs/adr/` (if any)
@@else
@@if extra=ai
- [ ] Follows the architecture rules in `AGENTS.md`
@@else
- [ ] Follows the project's __ARCH_LABEL__ structure
@@endif
@@endif
