import type { FastifyReply, FastifyRequest } from "fastify";
import type { HttpRequest, HttpResponse } from "../../interfaces/http/http.js";

type Handler = (request: HttpRequest) => Promise<HttpResponse>;

/** Converts a framework-agnostic controller method into a Fastify handler. */
export const adaptRoute =
  (handler: Handler) => async (request: FastifyRequest, reply: FastifyReply) => {
    const response = await handler({
      params: request.params as Record<string, string>,
      query: request.query as Record<string, unknown>,
      body: request.body,
    });
    return reply.status(response.statusCode).send(response.body);
  };
