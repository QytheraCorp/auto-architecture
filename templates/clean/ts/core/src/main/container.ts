import { CreateUser } from "../application/use-cases/create-user.js";
import { GetUser } from "../application/use-cases/get-user.js";
import { ListUsers } from "../application/use-cases/list-users.js";
import { InMemoryUserRepository } from "../infrastructure/repositories/in-memory-user-repository.js";
import { HealthController } from "../interfaces/http/controllers/health-controller.js";
import { UserController } from "../interfaces/http/controllers/user-controller.js";

/** Composition root: the only place that knows every concrete implementation. */
export const makeContainer = () => {
  const userRepository = new InMemoryUserRepository();

  return {
    userRepository,
    healthController: new HealthController(),
    userController: new UserController(
      new CreateUser(userRepository),
      new ListUsers(userRepository),
      new GetUser(userRepository),
    ),
  };
};

export type Container = ReturnType<typeof makeContainer>;
