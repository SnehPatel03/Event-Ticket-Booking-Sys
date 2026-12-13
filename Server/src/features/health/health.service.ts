export async function getHealth(
  repository: () => Promise<{ status: "ok" }>,
): Promise<{ status: "ok" }> {
  return repository();
}
