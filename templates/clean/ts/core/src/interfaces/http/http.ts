import { ConflictError, NotFoundError } from "../../application/errors.js";
import { DomainError } from "../../domain/errors.js";

/** Framework-agnostic request/response used by the controllers. */
export interface HttpRequest {
  params: Record<string, string>;
  query: Record<string, unknown>;
  body: unknown;
}

export interface HttpResponse {
  statusCode: number;
  body: unknown;
}

export const ok = (body: unknown): HttpResponse => ({ statusCode: 200, body });
export const created = (body: unknown): HttpResponse => ({ statusCode: 201, body });
export const notFound = (): HttpResponse => ({ statusCode: 404, body: { error: "Not found." } });

/** Translates application/domain errors into HTTP responses. */
export const toErrorResponse = (error: unknown): HttpResponse => {
  if (error instanceof DomainError) return { statusCode: 400, body: { error: error.message } };
  if (error instanceof NotFoundError) return { statusCode: 404, body: { error: error.message } };
  if (error instanceof ConflictError) return { statusCode: 409, body: { error: error.message } };

  console.error(error);
  return { statusCode: 500, body: { error: "Internal server error." } };
};

/**
 * Errors raised by the framework itself (malformed JSON, payload too large...).
 * Client errors (4xx) keep their message; anything else becomes a 500.
 */
export const toFrameworkErrorResponse = (error: unknown): HttpResponse => {
  const { status, statusCode, message } = (error ?? {}) as {
    status?: number;
    statusCode?: number;
    message?: string;
  };
  const code = statusCode ?? status;
  if (typeof code === "number" && code >= 400 && code < 500) {
    return code === 404
      ? notFound()
      : { statusCode: code, body: { error: message ?? "Bad request." } };
  }
  return toErrorResponse(error);
};
