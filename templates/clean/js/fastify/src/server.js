import { env } from "./config/env.js";
import { buildApp } from "./main/app.js";

const app = await buildApp({ logger: true });
await app.listen({ port: env.port, host: "0.0.0.0" });

// Stop accepting connections and let in-flight requests finish (e.g. on `docker stop`).
const shutdown = async () => {
  await app.close();
  process.exit(0);
};
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
