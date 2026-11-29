import { ConflictError, NotFoundError } from "../../application/errors.js";
import { DomainError } from "../../domain/errors.js";

/**
 * Framework-agnostic request/response used by the controllers.
 * @typedef {{ params: Record<string, string>, query: Record<string, unknown>, body: unknown }} HttpRequest
 * @typedef {{ statusCode: number, body: unknown }} HttpResponse
 */

/** @returns {HttpResponse} */
export const ok = (body) => ({ statusCode: 200, body });

/** @returns {HttpResponse} */
export const created = (body) => ({ statusCode: 201, body });

/** @returns {HttpResponse} */
export const notFound = () => ({ statusCode: 404, body: { error: "Not found." } });

/**
 * Translates application/domain errors into HTTP responses.
 * @returns {HttpResponse}
 */
export const toErrorResponse = (error) => {
  if (error instanceof DomainError) return { statusCode: 400, body: { error: error.message } };
  if (error instanceof NotFoundError) return { statusCode: 404, body: { error: error.message } };
  if (error instanceof ConflictError) return { statusCode: 409, body: { error: error.message } };

  console.error(error);
  return { statusCode: 500, body: { error: "Internal server error." } };
};

/**
 * Errors raised by the framework itself (malformed JSON, payload too large...).
 * Client errors (4xx) keep their message; anything else becomes a 500.
 * @returns {HttpResponse}
 */
export const toFrameworkErrorResponse = (error) => {
  const code = error?.statusCode ?? error?.status;
  if (typeof code === "number" && code >= 400 && code < 500) {
    return code === 404
      ? notFound()
      : { statusCode: code, body: { error: error.message ?? "Bad request." } };
  }
  return toErrorResponse(error);
};
