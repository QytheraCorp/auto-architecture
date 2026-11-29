- Contains: the composition root. `src/main/container.__EXT__` creates every concrete class and injects the dependencies; `src/main/app.__EXT__` builds the HTTP application.
@@if framework=nest
- `src/main/app.module.ts` exposes the container to Nest through `useValue` providers.
@@endif
- The only place allowed to import from every layer. It holds no business logic.
