import type { CreateUser, CreateUserInput } from "../../../application/use-cases/create-user.js";
import type { GetUser } from "../../../application/use-cases/get-user.js";
import type { ListUsers } from "../../../application/use-cases/list-users.js";
import { created, ok, toErrorResponse, type HttpRequest, type HttpResponse } from "../http.js";

export class UserController {
  constructor(
    private readonly createUser: CreateUser,
    private readonly listUsers: ListUsers,
    private readonly getUser: GetUser,
  ) {}

  create = async (request: HttpRequest): Promise<HttpResponse> => {
    try {
      const body = (request.body ?? {}) as CreateUserInput;
      return created(await this.createUser.execute({ name: body.name, email: body.email }));
    } catch (error) {
      return toErrorResponse(error);
    }
  };

  list = async (): Promise<HttpResponse> => {
    try {
      return ok(await this.listUsers.execute());
    } catch (error) {
      return toErrorResponse(error);
    }
  };

  getById = async (request: HttpRequest): Promise<HttpResponse> => {
    try {
      return ok(await this.getUser.execute(request.params.id));
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}
