@@if framework=nest
- Routes are declared with decorators on the controllers, and every controller is listed in `src/app.module.ts`.
- Errors are rendered by the exception filter in `src/filters/`.
@@else
- Every route is registered in `src/routes/index.__EXT__`, pointing to a controller method.
- Not found and error handling live in `src/handlers/` and are registered after the routes in `src/app.__EXT__`.
@@endif
