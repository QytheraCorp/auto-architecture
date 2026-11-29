import { Controller, Get, Inject, Render } from "@nestjs/common";
import { HomeModel, type Welcome } from "../models/home-model.js";

@Controller()
export class HomeController {
  // Explicit @Inject keeps DI working with tools that don't emit decorator metadata (tsx, vitest).
  constructor(@Inject(HomeModel) private readonly model: HomeModel) {}

  @Get()
  @Render("index")
  index(): Welcome {
    return this.model.getWelcome();
  }

  @Get("health")
  health() {
    return { status: "ok" };
  }
}
