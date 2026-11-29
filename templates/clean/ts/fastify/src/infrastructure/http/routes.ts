import type { FastifyInstance } from "fastify";
import type { Container } from "../../main/container.js";
import { adaptRoute } from "./fastify-adapter.js";

export const buildRoutes =
  ({ userController, healthController }: Container) =>
  async (app: FastifyInstance): Promise<void> => {
    app.get("/health", adaptRoute(healthController.check));
    app.post("/users", adaptRoute(userController.create));
    app.get("/users", adaptRoute(userController.list));
    app.get("/users/:id", adaptRoute(userController.getById));
  };
