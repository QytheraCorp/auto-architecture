import { notFound, toFrameworkErrorResponse } from "../../interfaces/http/http.js";

export const registerErrorHandlers = (app) => {
  app.setNotFoundHandler((_request, reply) => {
    const response = notFound();
    return reply.status(response.statusCode).send(response.body);
  });

  app.setErrorHandler((error, _request, reply) => {
    const response = toFrameworkErrorResponse(error);
    return reply.status(response.statusCode).send(response.body);
  });
};
