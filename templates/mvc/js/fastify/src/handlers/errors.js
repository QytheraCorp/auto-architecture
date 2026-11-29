import { errorView, statusOf } from "./error-view.js";

export const registerErrorHandlers = (app) => {
  app.setNotFoundHandler((_request, reply) => reply.code(404).view("error", errorView(404)));

  app.setErrorHandler((error, request, reply) => {
    const status = statusOf(error);
    if (status >= 500) request.log.error(error);
    return reply.code(status).view("error", errorView(status));
  });
};
