import { Router } from "express";
import type { Container } from "../../main/container.js";
import { adaptRoute } from "./express-adapter.js";

export const buildRouter = ({ userController, healthController }: Container): Router => {
  const router = Router();

  router.get("/health", adaptRoute(healthController.check));
  router.post("/users", adaptRoute(userController.create));
  router.get("/users", adaptRoute(userController.list));
  router.get("/users/:id", adaptRoute(userController.getById));

  return router;
};
