/**
 * Converts a framework-agnostic controller method into an Express handler.
 * @param {(request: import("../../interfaces/http/http.js").HttpRequest) => Promise<import("../../interfaces/http/http.js").HttpResponse>} handler
 */
export const adaptRoute = (handler) => async (req, res) => {
  const response = await handler({ params: req.params, query: req.query, body: req.body });
  res.status(response.statusCode).json(response.body);
};
