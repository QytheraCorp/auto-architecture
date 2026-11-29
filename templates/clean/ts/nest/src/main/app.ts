import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { INestApplication, LogLevel } from "@nestjs/common";
import { HttpErrorFilter } from "../infrastructure/http/nest/http-error.filter.js";
import { AppModule } from "./app.module.js";
import { makeContainer, type Container } from "./container.js";

export const buildApp = async ({
  container = makeContainer(),
  logger = ["error", "warn"],
}: { container?: Container; logger?: LogLevel[] | false } = {}): Promise<INestApplication> => {
  const app = await NestFactory.create(AppModule.register(container), { logger });

  app.useGlobalFilters(new HttpErrorFilter());

  return app;
};
