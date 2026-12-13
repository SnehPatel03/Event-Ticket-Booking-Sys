import "dotenv/config";

import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  ADMIN_EMAIL: z.email().optional(),
  ADMIN_PASSWORD: z.string().min(8).optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(values: NodeJS.ProcessEnv): Env {
  return envSchema.parse(values);
}

export function validateAdminEnv(values: NodeJS.ProcessEnv): {
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
} {
  return z
    .object({
      ADMIN_EMAIL: z.email(),
      ADMIN_PASSWORD: z.string().min(8),
    })
    .parse(values);
}
