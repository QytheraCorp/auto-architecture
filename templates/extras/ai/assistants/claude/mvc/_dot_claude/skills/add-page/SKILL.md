---
name: add-page
description: Adds a new page to this MVC project (controller, EJS view, route registration and HTTP test). Use when the user asks for a new page, screen or server-rendered route.
---

# Add a page

The steps use `Product` as the example name; use the real name in PascalCase.

1. Generate the controller and the view:
   - `__GENERATE__ controller Product`
   - `__GENERATE__ view Product`
2. If the page needs data or business rules, create a model with the `add-model` skill. The controller calls the model; it never holds business rules itself.
3. Write the view in `src/views/product.ejs`. Reuse `src/views/partials/head.ejs` and the styles in `src/public/styles/`.
@@if framework=nest
4. Add `ProductController` to the `controllers` of `src/app.module.ts`. The `@Controller("product")` decorator sets the URL.
@@else
4. Register the route in `src/routes/index.__EXT__`, following the existing `HomeController` routes.
@@endif
5. Add an HTTP test in `tests/http/`, following `tests/http/home.test.__EXT__`: the page answers 200 and shows its content.
6. Follow the `run-checks` skill (it includes `__CHECK__`).

Reference implementation: the home page (`src/controllers/`, `src/models/home-model.__EXT__` and `src/views/index.ejs`).
