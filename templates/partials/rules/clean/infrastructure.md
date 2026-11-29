- Contains: implementations of the domain contracts (`src/infrastructure/repositories/`) and the __FRAMEWORK_LABEL__ adapter (`src/infrastructure/http/`).
- May import: every inner layer, `src/config/` and any library. It is the only layer that knows __FRAMEWORK_LABEL__ and the database.
@@if framework=nest
- Nest controllers in `src/infrastructure/http/nest/` only forward each route to a framework-agnostic controller with `send(...)`; they hold no logic.
@@else
- Routes are registered in `src/infrastructure/http/routes.__EXT__` with `adaptRoute(controller.method)`; the adapter translates the framework request and response.
@@endif
- Repositories are in memory for now (`src/infrastructure/repositories/in-memory-user-repository.__EXT__`). A real database means a new class implementing the same contract, wired in `src/main/container.__EXT__`; nothing else changes.
