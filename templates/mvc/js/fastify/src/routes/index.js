import { HomeController } from "../controllers/home-controller.js";

export const routes = async (app) => {
  const homeController = new HomeController();

  app.get("/", homeController.index);
  app.get("/health", homeController.health);
};
