import type { FastifyReply, FastifyRequest } from "fastify";
import { HomeModel } from "../models/home-model.js";

export class HomeController {
  constructor(private readonly model: HomeModel = new HomeModel()) {}

  index = (_request: FastifyRequest, reply: FastifyReply) =>
    reply.view("index", this.model.getWelcome());

  health = async () => ({ status: "ok" });
}
