import { adaptRoute } from "./fastify-adapter.js";

export const buildRoutes =
  ({ userController, healthController }) =>
  async (app) => {
    app.get("/health", adaptRoute(healthController.check));
    app.post("/users", adaptRoute(userController.create));
    app.get("/users", adaptRoute(userController.list));
    app.get("/users/:id", adaptRoute(userController.getById));
  };
