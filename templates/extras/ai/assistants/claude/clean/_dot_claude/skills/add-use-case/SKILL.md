---
name: add-use-case
description: Adds a single use case (one business action) to an existing feature of this Clean Architecture project, with its unit test and wiring. Use when the user asks for a new action on an existing resource, such as cancelling an order.
---

# Add a use case

The steps use `CancelOrder` as the example name; name use cases after the action, in PascalCase.

1. Generate it: `__GENERATE__ usecase CancelOrder`. This creates `src/application/use-cases/cancel-order.__EXT__` and `tests/application/cancel-order.test.__EXT__`.
2. Define its input and output, inject the repository contracts it needs through the constructor and implement the rule. Rules that belong to a single entity go in the entity; the use case orchestrates.
3. Throw `NotFoundError` or `ConflictError` (`src/application/errors.__EXT__`) for expected failures and return a DTO, never an entity.
4. Replace the generated test with real cases (success and every failure), using the in-memory repositories.
5. Wire it in `src/main/container.__EXT__`. To expose it over HTTP, follow the `add-endpoint` skill.
6. Follow the `run-checks` skill (it includes `__CHECK__`).
