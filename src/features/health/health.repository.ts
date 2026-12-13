export async function getHealthStatus(): Promise<{ status: "ok" }> {
  return { status: "ok" };
}
