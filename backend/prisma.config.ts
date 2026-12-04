import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile("../.env");
} catch {
  // Inside Docker the variables come from the environment instead.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});