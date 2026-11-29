import { Router } from "express";
import { HomeController } from "../controllers/home-controller.js";

export const router = Router();
const homeController = new HomeController();

router.get("/", homeController.index);
router.get("/health", homeController.health);
