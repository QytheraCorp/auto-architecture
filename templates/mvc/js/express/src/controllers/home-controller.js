import { HomeModel } from "../models/home-model.js";

export class HomeController {
  constructor(model = new HomeModel()) {
    this.model = model;
  }

  index = (_req, res) => {
    res.render("index", this.model.getWelcome());
  };

  health = (_req, res) => {
    res.json({ status: "ok" });
  };
}
