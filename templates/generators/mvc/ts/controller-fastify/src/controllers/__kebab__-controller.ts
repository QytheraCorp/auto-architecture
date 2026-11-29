import type { FastifyReply, FastifyRequest } from "fastify";

export class __Name__Controller {
  index = (_request: FastifyRequest, reply: FastifyReply) =>
    reply.view("__kebab__", { title: "__Name__" });
}
