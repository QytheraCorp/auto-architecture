import express from "express";
import { fileURLToPath } from "node:url";
import { errorHandler, notFoundHandler } from "./handlers/errors.js";
import { router } from "./routes/index.js";

const viewsDir = fileURLToPath(new URL("./views", import.meta.url));
const publicDir = fileURLToPath(new URL("./public", import.meta.url));

export const buildApp = () => {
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
