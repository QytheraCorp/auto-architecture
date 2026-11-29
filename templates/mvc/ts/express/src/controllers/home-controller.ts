import type { Request, Response } from "express";
import { HomeModel } from "../models/home-model.js";

export class HomeController {
  constructor(private readonly model: HomeModel = new HomeModel()) {}

  index = (_req: Request, res: Response): void => {
    res.render("index", this.model.getWelcome());
  };

  health = (_req: Request, res: Response): void => {
    res.json({ status: "ok" });
  };
}
