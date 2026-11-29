import type { Request, RequestHandler, Response } from "express";
import type { HttpRequest, HttpResponse } from "../../interfaces/http/http.js";

type Handler = (request: HttpRequest) => Promise<HttpResponse>;

/** Converts a framework-agnostic controller method into an Express handler. */
export const adaptRoute =
  (handler: Handler): RequestHandler =>
  async (req: Request, res: Response) => {
    const response = await handler({
      params: req.params as Record<string, string>,
      query: req.query as Record<string, unknown>,
      body: req.body,
    });
    res.status(response.statusCode).json(response.body);
  };
