# Architecture

__PROJECT_NAME__ follows the **MVC** (Model-View-Controller) pattern, written in __LANG_LABEL__ with __FRAMEWORK_LABEL__.

## Layers

- **Model** (`src/models/`): the data and the business rules. Models do not know about HTTP, views or __FRAMEWORK_LABEL__, so they can be tested on their own.
- **View** (`src/views/`): EJS templates that turn data into HTML. Shared pieces live in `src/views/partials/`.
- **Controller** (`src/controllers/`): receives the request, asks the models for data and chooses the view to render. Controllers hold no business rules.

## Request flow

```mermaid
flowchart LR
  Browser -->|HTTP request| Router
@@if framework=nest
  Router["Nest router (decorators)"] --> Controller
@@else
  Router["src/routes"] --> Controller
@@endif
  Controller -->|asks for data| Model
  Model -->|data| Controller
  Controller -->|data| View["View (EJS)"]
  View -->|HTML| Browser
```

1. __FRAMEWORK_LABEL__ matches the URL to a controller method.
2. The controller reads the input and calls one or more models.
3. The controller renders a view with the data the models returned.
4. Unknown URLs and errors are handled in one place and render `src/views/error.ejs` with the right status code.

## Project structure

- `src/app.__EXT__`: builds the application (views, static files, routes and error handling). Tests import it directly.
- `src/server.__EXT__`: starts the HTTP server and shuts it down gracefully on `SIGTERM`/`SIGINT`.
- `src/config/env.__EXT__`: configuration read from environment variables (`PORT`, `NODE_ENV`).
@@if framework=nest
- `src/app.module.ts`: the Nest module that registers controllers and models.
- `src/filters/`: the exception filter that renders the error page.
@@else
- `src/routes/`: maps URLs to controller methods.
@@endif
- `src/handlers/`: not found and error handling.
- `src/public/`: static files (styles and images).
- `tests/`: unit tests for models (`tests/models/`) and HTTP tests (`tests/http/`).

## Enforcement

The dependency rules are checked by `__CHECK__` (also in CI when the GitHub extra is used). It reads every import in `src/` and reports, with file and line, layer boundary violations, framework code in the inner layers and `process.env` read outside `src/config/`.

## Rules

- Controllers stay thin; business rules belong in models.
- Models never import __FRAMEWORK_LABEL__ nor receive request or response objects.
- Only `src/config/env.__EXT__` reads `process.env`.
- Every page has an HTTP test and every model a unit test.

## Adding a page

1. `__GENERATE__ controller Product` and `__GENERATE__ view Product`.
2. Create a model if the page needs data: `__GENERATE__ model Product`.
@@if framework=nest
3. Add the controller to `src/app.module.ts`.
@@else
3. Register the route in `src/routes/index.__EXT__`.
@@endif
4. Add an HTTP test in `tests/http/`.
