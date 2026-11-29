import { ok, toErrorResponse, type HttpRequest, type HttpResponse } from "../http.js";

/** Framework-agnostic controller. Inject the use cases it needs through the constructor. */
export class __Name__Controller {
  handle = async (request: HttpRequest): Promise<HttpResponse> => {
    try {
      return ok({ params: request.params });
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}
