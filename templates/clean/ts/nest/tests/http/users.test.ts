import type { INestApplication } from "@nestjs/common";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe } from "vitest";
import { buildApp } from "../../src/main/app.js";
import { fetchSender, userHttpScenarios } from "../support/user-http-scenarios.js";

let app: INestApplication;
let baseUrl: string;

beforeAll(async () => {
  app = await buildApp({ logger: false });
  await app.listen(0);
  baseUrl = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
});

afterAll(() => app.close());

describe("HTTP (NestJS)", () => {
  const send = fetchSender(() => baseUrl);
  userHttpScenarios(() => send);
});
