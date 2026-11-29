import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe } from "vitest";
import { buildApp } from "../../src/main/app.js";
import { userHttpScenarios, type Send } from "../support/user-http-scenarios.js";

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp();
});

afterAll(() => app.close());

const send: Send = async (method, url, body, rawBody) => {
  const response = await app.inject({
    method: method as "GET",
    url,
    payload: rawBody ?? (body as object),
    headers: rawBody === undefined ? {} : { "content-type": "application/json" },
  });
  return { status: response.statusCode, body: response.json() };
};

describe("HTTP (Fastify)", () => {
  userHttpScenarios(() => send);
});
