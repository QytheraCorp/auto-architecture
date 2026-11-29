import { errorView, statusOf } from "./error-view.js";

export const notFoundHandler = (_req, res) => {
  res.status(404).render("error", errorView(404));
};

// Express recognizes error handlers by their 4 parameters.
export const errorHandler = (error, _req, res, _next) => {
  const status = statusOf(error);
  if (status >= 500) console.error(error);
  res.status(status).render("error", errorView(status));
};
