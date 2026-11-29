import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe } from "vitest";
import { buildApp } from "../../src/main/app.js";
import { fetchSender, userHttpScenarios } from "../support/user-http-scenarios.js";

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = buildApp().listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe("HTTP (Express)", () => {
  const send = fetchSender(() => baseUrl);
  userHttpScenarios(() => send);
});
