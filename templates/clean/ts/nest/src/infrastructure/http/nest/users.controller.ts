import { Body, Controller, Get, Inject, Param, Post, Res } from "@nestjs/common";
import { UserController } from "../../../interfaces/http/controllers/user-controller.js";
import { send, type RawResponse } from "./send.js";

/**
 * Nest is just a delivery mechanism here: every request is forwarded to the
 * framework-agnostic UserController.
 */
@Controller("users")
export class UsersController {
  // Explicit @Inject keeps DI working with tools that don't emit decorator metadata (tsx, vitest).
  constructor(@Inject(UserController) private readonly users: UserController) {}

  @Post()
  create(@Body() body: unknown, @Res() res: RawResponse) {
    return send(res, this.users.create({ params: {}, query: {}, body }));
  }

  @Get()
  list(@Res() res: RawResponse) {
    return send(res, this.users.list());
  }

  @Get(":id")
  getById(@Param("id") id: string, @Res() res: RawResponse) {
    return send(res, this.users.getById({ params: { id }, query: {}, body: undefined }));
  }
}
