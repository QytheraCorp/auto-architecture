- Contains: request handlers (`src/controllers/`).
- May import: models and `src/config/`.
- Keep them thin: read the input, call a model, then render a view or return JSON. Business rules belong in a model.
@@if framework=express
- Handler shape: `(req, res) => res.render("view", data)`, declared as arrow function methods so routes can use them directly.
@@endif
@@if framework=fastify
- Handler shape: `(request, reply) => reply.view("view", data)` (or return an object for JSON), declared as arrow function methods.
@@endif
@@if framework=nest
- Nest controllers use `@Controller("path")`, `@Get()` and `@Render("view")`, returning the data for the view; models are injected with an explicit `@Inject(Model)`.
@@endif
- Reference: the home page controller in `src/controllers/`.
