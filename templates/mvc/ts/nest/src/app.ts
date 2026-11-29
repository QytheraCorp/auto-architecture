import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { LogLevel } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { fileURLToPath } from "node:url";
import { AppModule } from "./app.module.js";
import { ErrorPageFilter } from "./filters/error-page.filter.js";

// Resolved from the project root, so it works from src/ (dev) and dist/ (build).
const viewsDir = fileURLToPath(new URL("../src/views", import.meta.url));
const publicDir = fileURLToPath(new URL("../src/public", import.meta.url));

export const buildApp = async ({
  logger = ["error", "warn"] as LogLevel[] | false,
} = {}): Promise<NestExpressApplication> => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger });

  app.useStaticAssets(publicDir);
  app.setBaseViewsDir(viewsDir);
  app.setViewEngine("ejs");
  app.useGlobalFilters(new ErrorPageFilter());

  return app;
};
