import { env } from "./config/env.js";
import { buildApp } from "./main/app.js";

const server = buildApp().listen(env.port, () => {
  console.log(`Server is running on http://localhost:${env.port}`);
});

// Stop accepting connections and let in-flight requests finish (e.g. on `docker stop`).
const shutdown = () => server.close(() => process.exit(0));
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
