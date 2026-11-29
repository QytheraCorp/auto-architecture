import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import fastifyView from "@fastify/view";
import ejs from "ejs";
import { fileURLToPath } from "node:url";
import { registerErrorHandlers } from "./handlers/errors.js";
import { routes } from "./routes/index.js";

const viewsDir = fileURLToPath(new URL("./views", import.meta.url));
const publicDir = fileURLToPath(new URL("./public", import.meta.url));

export const buildApp = async ({ logger = false } = {}) => {
  const app = Fastify({ logger });

  await app.register(fastifyView, { engine: { ejs }, root: viewsDir, viewExt: "ejs" });
  await app.register(fastifyStatic, { root: publicDir });
  registerErrorHandlers(app);
  await app.register(routes);

  return app;
};
