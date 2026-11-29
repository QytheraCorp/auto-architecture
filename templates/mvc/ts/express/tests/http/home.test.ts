import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../../src/app.js";

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = buildApp().listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe("HTTP", () => {
  it("GET / renders the home page", async () => {
    const response = await fetch(`${baseUrl}/`);

    expect(response.status).toBe(200);
    expect(await response.text()).toContain("MVC + TypeScript");
  });

  it("GET /health returns ok", async () => {
    const response = await fetch(`${baseUrl}/health`);

    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("serves static files", async () => {
    const response = await fetch(`${baseUrl}/styles/style.css`);

    expect(response.status).toBe(200);
  });

  it("renders the error page for unknown routes", async () => {
    const response = await fetch(`${baseUrl}/does-not-exist`);

    expect(response.status).toBe(404);
    expect(await response.text()).toContain("Page not found");
  });
});
