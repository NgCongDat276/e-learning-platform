import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { envConfig } from "./config/env.config";

const connectionString = envConfig.DATABASE_URL;
const isDevelopment = envConfig.NODE_ENV === "development";

const pool = new pg.Pool({
  connectionString,
  ssl: isDevelopment ? undefined : { rejectUnauthorized: false },
});
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
  log: isDevelopment ? ["query", "info", "warn", "error"] : ["warn", "error"],
});

export default prisma;
