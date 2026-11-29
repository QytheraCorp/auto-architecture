import dotenv from "dotenv";

// Loads variables from .env (if present) into process.env.
dotenv.config({ quiet: true });

export const env = {
  port: Number(process.env.PORT ?? 3333),
  nodeEnv: process.env.NODE_ENV ?? "development",
};
