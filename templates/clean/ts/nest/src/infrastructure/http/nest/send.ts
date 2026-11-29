import type { HttpResponse } from "../../../interfaces/http/http.js";

/** Minimal view of the underlying (Express) response used by the Nest controllers. */
export interface RawResponse {
  status(code: number): { json(body: unknown): unknown };
}

export const send = async (res: RawResponse, response: Promise<HttpResponse>): Promise<void> => {
  const { statusCode, body } = await response;
  res.status(statusCode).json(body);
};
