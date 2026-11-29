import type { ErrorRequestHandler, RequestHandler } from "express";
import { errorView, statusOf } from "./error-view.js";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).render("error", errorView(404));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = statusOf(error);
  if (status >= 500) console.error(error);
  res.status(status).render("error", errorView(status));
};
