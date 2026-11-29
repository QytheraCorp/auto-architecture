import { afterAll, beforeAll, describe } from "vitest";
import { buildApp } from "../../src/main/app.js";
import { userHttpScenarios } from "../support/user-http-scenarios.js";

let app;

beforeAll(async () => {
  app = await buildApp();
});

afterAll(() => app.close());

/** @type {import("../support/user-http-scenarios.js").Send} */
const send = async (method, url, body, rawBody) => {
  const response = await app.inject({
    method,
    url,
    payload: rawBody ?? body,
    headers: rawBody === undefined ? {} : { "content-type": "application/json" },
  });
  return { status: response.statusCode, body: response.json() };
};

describe("HTTP (Fastify)", () => {
  userHttpScenarios(() => send);
});
