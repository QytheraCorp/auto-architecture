import { notFound, toFrameworkErrorResponse } from "../../interfaces/http/http.js";

export const notFoundHandler = (_req, res) => {
  const response = notFound();
  res.status(response.statusCode).json(response.body);
};

// Express recognizes error handlers by their 4 parameters.
export const errorHandler = (error, _req, res, _next) => {
  const response = toFrameworkErrorResponse(error);
  res.status(response.statusCode).json(response.body);
};
