- Vitest. Tests live in `tests/`, mirroring `src/`, and are named `*.test.__EXT__`.
@@if arch=clean
- Unit tests for entities (`tests/domain/`) and use cases (`tests/application/`) use the in-memory repositories: no network, no database, no framework.
- HTTP tests (`tests/http/`) run the shared scenarios in `tests/support/`, which every framework adapter must pass.
@@else
- Unit tests for models live in `tests/models/`; HTTP tests in `tests/http/` cover every page (status code and content).
@@endif
@@if framework=fastify
- HTTP tests call `app.inject(...)` on the app built by `buildApp()`.
@@else
- HTTP tests start the app on a random port (`listen(0)`) and use `fetch`.
@@endif
- Each test is independent: it builds what it needs and never relies on the order of the tests.
- Cover the failure paths (validation errors, not found, conflicts), not only the happy path.
