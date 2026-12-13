import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaClient } from "@prisma/client";
import ws from "ws";

import { validateEnv } from "../config/env.js";

let db: PrismaClient | undefined;

export function getDb(): PrismaClient {
  if (!db) {
    const env = validateEnv(process.env);
    neonConfig.webSocketConstructor = ws;
    const adapter = new PrismaNeon({
      connectionString: env.DATABASE_URL,
    });
    db = new PrismaClient({ adapter });
  }
  return db;
}
