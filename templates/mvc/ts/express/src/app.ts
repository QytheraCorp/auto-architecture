import express, { type Express } from "express";
import { fileURLToPath } from "node:url";
import { errorHandler, notFoundHandler } from "./handlers/errors.js";
import { router } from "./routes/index.js";

// Resolved from the project root, so it works from src/ (dev) and dist/ (build).
const viewsDir = fileURLToPath(new URL("../src/views", import.meta.url));
const publicDir = fileURLToPath(new URL("../src/public", import.meta.url));

export const buildApp = (): Express => {
  const app = express();

  app.set("view engine", "ejs");
  app.set("views", viewsDir);

  app.use(express.json());
  app.use(express.static(publicDir));
  app.use(router);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
