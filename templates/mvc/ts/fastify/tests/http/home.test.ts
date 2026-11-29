import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../../src/app.js";

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp();
});

afterAll(() => app.close());

describe("HTTP", () => {
  it("GET / renders the home page", async () => {
    const response = await app.inject({ method: "GET", url: "/" });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("MVC + TypeScript");
  });

  it("GET /health returns ok", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.json()).toEqual({ status: "ok" });
  });

  it("serves static files", async () => {
    const response = await app.inject({ method: "GET", url: "/styles/style.css" });

    expect(response.statusCode).toBe(200);
  });

  it("renders the error page for unknown routes", async () => {
    const response = await app.inject({ method: "GET", url: "/does-not-exist" });

    expect(response.statusCode).toBe(404);
    expect(response.body).toContain("Page not found");
  });
});
