import { ok, toErrorResponse } from "../http.js";

/** Framework-agnostic controller. Inject the use cases it needs through the constructor. */
export class __Name__Controller {
  /** @param {import("../http.js").HttpRequest} request */
  handle = async (request) => {
    try {
      return ok({ params: request.params });
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}
