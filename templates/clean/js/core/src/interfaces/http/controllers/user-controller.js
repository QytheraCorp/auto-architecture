import { created, ok, toErrorResponse } from "../http.js";

export class UserController {
  /**
   * @param {import("../../../application/use-cases/create-user.js").CreateUser} createUser
   * @param {import("../../../application/use-cases/list-users.js").ListUsers} listUsers
   * @param {import("../../../application/use-cases/get-user.js").GetUser} getUser
   */
  constructor(createUser, listUsers, getUser) {
    this.createUser = createUser;
    this.listUsers = listUsers;
    this.getUser = getUser;
  }

  /** @param {import("../http.js").HttpRequest} request */
  create = async (request) => {
    try {
      const body = request.body ?? {};
      return created(await this.createUser.execute({ name: body.name, email: body.email }));
    } catch (error) {
      return toErrorResponse(error);
    }
  };

  list = async () => {
    try {
      return ok(await this.listUsers.execute());
    } catch (error) {
      return toErrorResponse(error);
    }
  };

  /** @param {import("../http.js").HttpRequest} request */
  getById = async (request) => {
    try {
      return ok(await this.getUser.execute(request.params.id));
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}
