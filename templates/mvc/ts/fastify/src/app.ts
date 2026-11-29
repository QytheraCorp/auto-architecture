import Fastify, { type FastifyInstance } from "fastify";
import fastifyStatic from "@fastify/static";
import fastifyView from "@fastify/view";
import ejs from "ejs";
import { fileURLToPath } from "node:url";
import { registerErrorHandlers } from "./handlers/errors.js";
import { routes } from "./routes/index.js";

// Resolved from the project root, so it works from src/ (dev) and dist/ (build).
const viewsDir = fileURLToPath(new URL("../src/views", import.meta.url));
const publicDir = fileURLToPath(new URL("../src/public", import.meta.url));

export const buildApp = async ({ logger = false } = {}): Promise<FastifyInstance> => {
  const app = Fastify({ logger });

  await app.register(fastifyView, { engine: { ejs }, root: viewsDir, viewExt: "ejs" });
  await app.register(fastifyStatic, { root: publicDir });
  registerErrorHandlers(app);
  await app.register(routes);

  return app;
};
