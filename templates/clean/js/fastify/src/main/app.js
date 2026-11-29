import Fastify from "fastify";
import { registerErrorHandlers } from "../infrastructure/http/error-handlers.js";
import { buildRoutes } from "../infrastructure/http/routes.js";
import { makeContainer } from "./container.js";

export const buildApp = async ({ container = makeContainer(), logger = false } = {}) => {
  const app = Fastify({ logger });

  registerErrorHandlers(app);
  await app.register(buildRoutes(container));

  return app;
};
