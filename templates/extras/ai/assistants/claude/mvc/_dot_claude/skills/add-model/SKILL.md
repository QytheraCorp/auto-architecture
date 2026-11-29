---
name: add-model
description: Adds a model (data and business rules) to this MVC project, with its unit test. Use when a page or route needs data, calculations or validation.
---

# Add a model

The steps use `Product` as the example name; use the real name in PascalCase.

1. Generate it: `__GENERATE__ model Product`. This creates `src/models/product-model.__EXT__` and `tests/models/product-model.test.__EXT__`.
2. Put the data access and the business rules in the model. It must not import __FRAMEWORK_LABEL__ nor know about requests, responses or views.
3. Cover every rule in `tests/models/product-model.test.__EXT__`, including the invalid cases.
4. Use the model from a controller (inject it through the constructor, like `HomeController` does with `HomeModel`).
5. Follow the `run-checks` skill (it includes `__CHECK__`).
