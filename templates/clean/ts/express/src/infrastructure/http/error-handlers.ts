import type { ErrorRequestHandler, RequestHandler } from "express";
import { notFound, toFrameworkErrorResponse } from "../../interfaces/http/http.js";

export const notFoundHandler: RequestHandler = (_req, res) => {
  const response = notFound();
  res.status(response.statusCode).json(response.body);
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const response = toFrameworkErrorResponse(error);
  res.status(response.statusCode).json(response.body);
};
