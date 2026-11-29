import { env } from "./config/env.js";
import { buildApp } from "./main/app.js";

const app = await buildApp({ logger: ["log", "error", "warn"] });

// Closes the app gracefully on SIGTERM/SIGINT (e.g. on `docker stop`).
app.enableShutdownHooks();

await app.listen(env.port);
console.log(`Server is running on http://localhost:${env.port}`);
