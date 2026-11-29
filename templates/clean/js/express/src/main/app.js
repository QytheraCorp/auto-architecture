import express from "express";
import { errorHandler, notFoundHandler } from "../infrastructure/http/error-handlers.js";
import { buildRouter } from "../infrastructure/http/routes.js";
import { makeContainer } from "./container.js";

export const buildApp = (container = makeContainer()) => {
  const app = express();

  app.use(express.json());
  app.use(buildRouter(container));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
