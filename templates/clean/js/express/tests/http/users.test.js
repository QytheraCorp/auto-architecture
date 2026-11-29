import { once } from "node:events";
import { afterAll, beforeAll, describe } from "vitest";
import { buildApp } from "../../src/main/app.js";
import { fetchSender, userHttpScenarios } from "../support/user-http-scenarios.js";

let server;
let baseUrl;

beforeAll(async () => {
  server = buildApp().listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

describe("HTTP (Express)", () => {
  const send = fetchSender(() => baseUrl);
  userHttpScenarios(() => send);
});
