import { HomeModel } from "../models/home-model.js";

export class HomeController {
  constructor(model = new HomeModel()) {
    this.model = model;
  }

  index = (_request, reply) => reply.view("index", this.model.getWelcome());

  health = async () => ({ status: "ok" });
}
