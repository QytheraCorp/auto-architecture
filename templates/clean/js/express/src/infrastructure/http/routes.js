import { Router } from "express";
import { adaptRoute } from "./express-adapter.js";

export const buildRouter = ({ userController, healthController }) => {
  const router = Router();

  router.get("/health", adaptRoute(healthController.check));
  router.post("/users", adaptRoute(userController.create));
  router.get("/users", adaptRoute(userController.list));
  router.get("/users/:id", adaptRoute(userController.getById));

  return router;
};
