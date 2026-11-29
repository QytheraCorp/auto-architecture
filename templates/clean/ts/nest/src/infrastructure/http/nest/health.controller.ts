import { Controller, Get, Inject, Res } from "@nestjs/common";
import { HealthController as Health } from "../../../interfaces/http/controllers/health-controller.js";
import { send, type RawResponse } from "./send.js";

@Controller("health")
export class HealthController {
  constructor(@Inject(Health) private readonly health: Health) {}

  @Get()
  check(@Res() res: RawResponse) {
    return send(res, this.health.check());
  }
}
