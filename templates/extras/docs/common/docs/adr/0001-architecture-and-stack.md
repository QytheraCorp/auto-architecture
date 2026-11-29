# 0001: Architecture and stack

- Status: Accepted

## Context

The project needs a structure that keeps the code easy to change and to test as it grows, and that every contributor (people and AI agents) can follow without guessing where code belongs.

## Decision

@@if arch=mvc
We use **MVC**: models hold data and business rules, controllers handle HTTP and views render the pages. It is the simplest structure that still separates business rules from HTTP, and it fits a server-rendered application well.
@@else
We use **Clean Architecture**: business rules live in the domain and application layers, which do not depend on the framework or on the database. Infrastructure plugs into them through contracts (ports) and is wired in a single composition root.
@@endif

@@if lang=ts
The code is written in **TypeScript** in strict mode, so type errors are caught before the code runs.
@@else
The code is written in **JavaScript** (ES modules), keeping the toolchain minimal: no build step is needed.
@@endif

@@if framework=express
The HTTP framework is **Express**, the most widely used Node.js framework, with a large ecosystem of middleware.
@@endif
@@if framework=fastify
The HTTP framework is **Fastify**, chosen for its performance, its plugin system and its built-in request injection for tests.
@@endif
@@if framework=nest
The HTTP framework is **NestJS**, which provides modules, dependency injection and decorators for structuring larger applications.
@@endif

Tests use **Vitest**.

## Consequences

@@if arch=mvc
- New pages follow the same path: route, controller, model and view.
- If the business rules grow complex, models can be split into services, or the project can evolve to Clean Architecture.
@@else
- The business rules can be tested without HTTP or a database, using in-memory repositories.
- The framework or the database can be replaced by writing new adapters, without touching the domain.
- There is more code per feature (entity, repository, use case and controller) than in simpler structures.
@@endif
- The structure is described in `docs/ARCHITECTURE.md` and must be kept in sync with the code.
