import { Controller, Get, Render } from "@nestjs/common";

@Controller("__kebab__")
export class __Name__Controller {
  @Get()
  @Render("__kebab__")
  index() {
    return { title: "__Name__" };
  }
}
