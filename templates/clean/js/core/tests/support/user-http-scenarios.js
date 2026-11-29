import { expect, it } from "vitest";

/**
 * @typedef {{ status: number, body: any }} TestResponse
 * `rawBody` is sent as is (with a JSON content type), to test malformed payloads.
 * @typedef {(method: string, url: string, body?: unknown, rawBody?: string) => Promise<TestResponse>} Send
 */

/**
 * Same HTTP behaviour is expected from every framework adapter.
 * @param {() => Send} send
 */
export const userHttpScenarios = (send) => {
  it("GET /health returns ok", async () => {
    const response = await send()("GET", "/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("POST /users creates a user and GET /users/:id returns it", async () => {
    const created = await send()("POST", "/users", { name: "Ada", email: "ada@example.com" });
    expect(created.status).toBe(201);

    const found = await send()("GET", `/users/${created.body.id}`);
    expect(found.status).toBe(200);
    expect(found.body).toEqual(created.body);
  });

  it("GET /users lists users", async () => {
    const response = await send()("GET", "/users");

    expect(response.status).toBe(200);
    expect(response.body.length).toBeGreaterThanOrEqual(1);
  });

  it("POST /users rejects invalid data with 400", async () => {
    const response = await send()("POST", "/users", { name: "", email: "x" });

    expect(response.status).toBe(400);
  });

  it("POST /users rejects a duplicated email with 409", async () => {
    await send()("POST", "/users", { name: "Grace", email: "grace@example.com" });
    const response = await send()("POST", "/users", { name: "Grace", email: "grace@example.com" });

    expect(response.status).toBe(409);
  });

  it("GET /users/:id returns 404 for an unknown user", async () => {
    const response = await send()("GET", "/users/unknown");

    expect(response.status).toBe(404);
  });
  it("unknown routes return 404 JSON", async () => {
    const response = await send()("GET", "/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Not found." });
  });

  it("malformed JSON returns 400 JSON", async () => {
    const response = await send()("POST", "/users", undefined, "{not json");

    expect(response.status).toBe(400);
    expect(typeof response.body.error).toBe("string");
  });
};

/**
 * `Send` implementation for frameworks tested through a real HTTP server.
 * @param {() => string} baseUrl
 * @returns {Send}
 */
export const fetchSender = (baseUrl) => async (method, url, body, rawBody) => {
  const payload = rawBody ?? (body === undefined ? undefined : JSON.stringify(body));
  const response = await fetch(`${baseUrl()}${url}`, {
    method,
    headers: payload === undefined ? {} : { "content-type": "application/json" },
    body: payload,
  });
  return { status: response.status, body: await response.json() };
};
