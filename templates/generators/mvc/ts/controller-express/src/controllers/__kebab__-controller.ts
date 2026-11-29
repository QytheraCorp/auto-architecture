import type { Request, Response } from "express";

export class __Name__Controller {
  index = (_req: Request, res: Response): void => {
    res.render("__kebab__", { title: "__Name__" });
  };
}
