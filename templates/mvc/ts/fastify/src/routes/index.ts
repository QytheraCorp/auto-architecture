import type { FastifyInstance } from "fastify";
import { HomeController } from "../controllers/home-controller.js";

export const routes = async (app: FastifyInstance): Promise<void> => {
  const homeController = new HomeController();

  app.get("/", homeController.index);
  app.get("/health", homeController.health);
};
