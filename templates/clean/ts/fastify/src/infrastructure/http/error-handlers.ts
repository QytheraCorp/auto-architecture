import type { FastifyError, FastifyInstance } from "fastify";
import { notFound, toFrameworkErrorResponse } from "../../interfaces/http/http.js";

export const registerErrorHandlers = (app: FastifyInstance): void => {
  app.setNotFoundHandler((_request, reply) => {
    const response = notFound();
    return reply.status(response.statusCode).send(response.body);
  });

  app.setErrorHandler((error: FastifyError, _request, reply) => {
    const response = toFrameworkErrorResponse(error);
    return reply.status(response.statusCode).send(response.body);
  });
};
