import fs from "node:fs";
import { defineConfig } from "drizzle-kit";

if (typeof process.loadEnvFile === "function") {
  if (!process.env.DATABASE_URL && fs.existsSync(".env.local")) {
    process.loadEnvFile(".env.local");
  }
  if (!process.env.DATABASE_URL && fs.existsSync(".env")) {
    process.loadEnvFile(".env");
  }
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
