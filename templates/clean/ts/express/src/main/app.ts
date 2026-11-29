import express, { type Express } from "express";
import { errorHandler, notFoundHandler } from "../infrastructure/http/error-handlers.js";
import { buildRouter } from "../infrastructure/http/routes.js";
import { makeContainer, type Container } from "./container.js";

export const buildApp = (container: Container = makeContainer()): Express => {
  const app = express();

  app.use(express.json());
  app.use(buildRouter(container));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
