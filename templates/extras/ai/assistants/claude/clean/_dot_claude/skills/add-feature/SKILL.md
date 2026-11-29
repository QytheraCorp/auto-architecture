---
name: add-feature
description: Adds a complete feature to this Clean Architecture project (entity, repository, use cases, controller, HTTP routes and tests), layer by layer. Use when the user asks for a new resource, a CRUD or a new business capability.
---

# Add a feature

Build from the inside out, so each layer only depends on what already exists. The steps use `Order` as the example name; use the real name in PascalCase. The `User` feature is the reference implementation for every step.

1. Entity: `__GENERATE__ entity Order`. In `src/domain/entities/order.__EXT__`, model the real properties and enforce the invariants by throwing `ValidationError`. Cover them in `tests/domain/order.test.__EXT__`.
2. Repository: `__GENERATE__ repository Order`. Add the queries the use cases need to the contract (`src/domain/repositories/order-repository.__EXT__`) and to the in-memory implementation (`src/infrastructure/repositories/in-memory-order-repository.__EXT__`).
3. Use cases: one per action, for example `__GENERATE__ usecase CreateOrder`. Each one receives the repository contract through the constructor, throws `NotFoundError` or `ConflictError` when needed and returns a DTO, never the entity. Test them with the in-memory repository, like `tests/application/user-use-cases.test.__EXT__`.
4. Controller: `__GENERATE__ controller Order`. Add one method per use case (arrow functions, so they can be passed as handlers), wrapping each call with `try`/`catch` and `toErrorResponse`.
5. Wiring: create the repository, the use cases and the controller in `src/main/container.__EXT__`.
@@if framework=nest
6. HTTP: create a Nest controller in `src/infrastructure/http/nest/` that forwards each route to the controller with `send`, like `src/infrastructure/http/nest/users.controller.ts`. Register it in `src/main/app.module.ts` (`controllers`, plus a `useValue` provider for the framework-agnostic controller).
@@else
6. HTTP: register the routes in `src/infrastructure/http/routes.__EXT__` with `adaptRoute(...)`, like the `/users` routes.
@@endif
7. HTTP tests: add `tests/http/orders.test.__EXT__`, following `tests/http/users.test.__EXT__` (success, validation error, not found and conflict cases).
8. Follow the `run-checks` skill (it includes `__CHECK__`), then ask the `architecture-reviewer` subagent for a review.
