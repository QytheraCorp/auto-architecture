/**
 * Converts a framework-agnostic controller method into a Fastify handler.
 * @param {(request: import("../../interfaces/http/http.js").HttpRequest) => Promise<import("../../interfaces/http/http.js").HttpResponse>} handler
 */
export const adaptRoute = (handler) => async (request, reply) => {
  const response = await handler({
    params: request.params,
    query: request.query,
    body: request.body,
  });
  return reply.status(response.statusCode).send(response.body);
};
