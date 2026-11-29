---
name: add-endpoint
description: Exposes an existing use case over HTTP in this Clean Architecture project (controller method, route and HTTP test). Use when the user asks for a new API route or endpoint.
---

# Add an endpoint

1. Pick the controller in `src/interfaces/http/controllers/` for the resource, or create one with `__GENERATE__ controller <Name>`.
2. Add a method that reads `params`, `query` or `body` from the `HttpRequest`, calls the use case and returns `ok(...)` or `created(...)` (`src/interfaces/http/http.__EXT__`), with `try`/`catch` and `toErrorResponse`. Never call a repository directly from a controller.
3. Inject the use case into the controller in `src/main/container.__EXT__`.
@@if framework=nest
4. Add the route to the Nest controller of the resource in `src/infrastructure/http/nest/`, forwarding to the method with `send` (see `src/infrastructure/http/nest/users.controller.ts`).
@@else
4. Register the route in `src/infrastructure/http/routes.__EXT__` with `adaptRoute(controller.method)`.
@@endif
5. Add HTTP tests in `tests/http/` for the success case and for each error status the endpoint can return.
6. Follow the `run-checks` skill (it includes `__CHECK__`).
