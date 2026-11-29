/** @param {import("../../domain/entities/user.js").User} user */
export const toUserDTO = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt.toISOString(),
});
