import { Module } from "@nestjs/common";
import { HomeController } from "./controllers/home.controller.js";
import { HomeModel } from "./models/home-model.js";

@Module({
  controllers: [HomeController],
  providers: [HomeModel],
})
export class AppModule {}
