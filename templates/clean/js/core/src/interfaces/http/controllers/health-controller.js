import { ok } from "../http.js";

export class HealthController {
  check = async () => ok({ status: "ok" });
}
