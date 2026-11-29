import { Module, type DynamicModule } from "@nestjs/common";
import { HealthController } from "../infrastructure/http/nest/health.controller.js";
import { UsersController } from "../infrastructure/http/nest/users.controller.js";
import { HealthController as Health } from "../interfaces/http/controllers/health-controller.js";
import { UserController } from "../interfaces/http/controllers/user-controller.js";
import type { Container } from "./container.js";

/** Exposes the composition root (container) to Nest's dependency injection. */
@Module({})
export class AppModule {
  static register(container: Container): DynamicModule {
    return {
      module: AppModule,
      controllers: [UsersController, HealthController],
      providers: [
        { provide: UserController, useValue: container.userController },
        { provide: Health, useValue: container.healthController },
      ],
    };
  }
}
