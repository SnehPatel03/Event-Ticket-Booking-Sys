import { getDb } from "../../db/client.js";

export async function getHealthStatus(): Promise<{ status: "ok" }> {
  await getDb().$queryRaw`SELECT 1`;
  return { status: "ok" };
}
