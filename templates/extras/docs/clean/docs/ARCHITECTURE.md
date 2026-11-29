# Architecture

__PROJECT_NAME__ follows **Clean Architecture**, written in __LANG_LABEL__ with __FRAMEWORK_LABEL__.

## The dependency rule

Code is organized in layers, and dependencies only point inward: an inner layer never knows about an outer one. The business rules in the center do not depend on __FRAMEWORK_LABEL__, on the database or on any other detail.

```mermaid
flowchart LR
  Infrastructure["Infrastructure<br/>(__FRAMEWORK_LABEL__, repositories)"] --> Interfaces["Interfaces<br/>(HTTP controllers)"]
  Interfaces --> Application["Application<br/>(use cases)"]
  Application --> Domain["Domain<br/>(entities, contracts)"]
  Main["Main<br/>(composition root)"] -. wires .-> Infrastructure
```

## Layers

- **Domain** (`src/domain/`): entities with their invariants (`src/domain/entities/`), repository contracts (`src/domain/repositories/`) and business errors. Depends on nothing.
- **Application** (`src/application/`): one use case per business action (`src/application/use-cases/`). Use cases orchestrate entities through the repository contracts and return DTOs (`src/application/dtos/`).
- **Interfaces** (`src/interfaces/http/`): framework-agnostic controllers that turn an `HttpRequest` into a use case call and the result into an `HttpResponse`. Errors are mapped to status codes in `src/interfaces/http/http.__EXT__`.
- **Infrastructure** (`src/infrastructure/`): the details. Repository implementations (`src/infrastructure/repositories/`, in memory for now) and the __FRAMEWORK_LABEL__ adapter (`src/infrastructure/http/`).
- **Main** (`src/main/`): the composition root. `src/main/container.__EXT__` creates every concrete class and injects the dependencies; it is the only place that knows them all.

## Request flow

```mermaid
sequenceDiagram
  participant Client
  participant Adapter as __FRAMEWORK_LABEL__ adapter
  participant Controller
  participant UseCase as Use case
  participant Repository
  Client->>Adapter: POST /users
  Adapter->>Controller: HttpRequest
  Controller->>UseCase: execute(input)
  UseCase->>Repository: findByEmail / save
  Repository-->>UseCase: entity
  UseCase-->>Controller: DTO
  Controller-->>Adapter: HttpResponse (201)
  Adapter-->>Client: JSON
```

## Enforcement

The dependency rules are checked by `__CHECK__` (also in CI when the GitHub extra is used). It reads every import in `src/` and reports, with file and line, layer boundary violations, framework code in the inner layers and `process.env` read outside `src/config/`.

## Errors

- `ValidationError` (domain) becomes **400**, `NotFoundError` **404** and `ConflictError` **409** (application).
- Unknown routes answer **404**, malformed JSON **400** and unexpected errors **500**.
- Every error response has the same shape: `{ "error": "message" }`.

## Project structure

- `src/server.__EXT__`: starts the HTTP server and shuts it down gracefully on `SIGTERM`/`SIGINT`.
- `src/main/app.__EXT__`: builds the HTTP application; tests import it directly.
@@if framework=nest
- `src/main/app.module.ts`: exposes the container to Nest's dependency injection.
- `src/infrastructure/http/nest/`: Nest controllers, which only forward requests to the framework-agnostic controllers.
@@else
- `src/infrastructure/http/routes.__EXT__`: registers the routes.
@@endif
- `src/config/env.__EXT__`: configuration read from environment variables (`PORT`, `NODE_ENV`).
- `tests/`: unit tests (`tests/domain/`, `tests/application/`) and HTTP tests (`tests/http/`). The HTTP scenarios in `tests/support/` describe the expected API behaviour.

## Replacing a detail

- **Database**: implement the repository contract (for example a PostgreSQL user repository) in `src/infrastructure/repositories/` and use it in `src/main/container.__EXT__`. Nothing else changes.
- **Framework**: write a new adapter in `src/infrastructure/http/`; controllers, use cases and entities stay the same.

## Adding a feature

Build from the inside out: entity, repository, use cases, controller, wiring and routes. The generators create each piece: `__GENERATE__ <entity|repository|usecase|controller> <Name>`.
