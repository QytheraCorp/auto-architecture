import { ok, type HttpResponse } from "../http.js";

export class HealthController {
  check = async (): Promise<HttpResponse> => ok({ status: "ok" });
}
