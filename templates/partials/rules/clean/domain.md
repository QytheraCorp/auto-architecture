- Contains: entities (`src/domain/entities/`), repository contracts (`src/domain/repositories/`) and business errors (`src/domain/errors.__EXT__`).
- May import: nothing from the other layers, and no npm package. Only Node.js built-ins such as `node:crypto`.
- Entities protect their invariants: a static `create(...)` validates the input and throws `ValidationError`; `restore(...)` rebuilds stored data without validating again. State stays private and is exposed through getters.
@@if lang=ts
- Repository contracts are `interface`s written in domain terms (`findByEmail`, `save`), describing only what the use cases need.
@@else
- Repository contracts are base classes whose methods throw "Not implemented"; implementations extend them.
@@endif
- No HTTP, no framework, no database and no `process.env` here.
- Reference: `src/domain/entities/user.__EXT__`.
