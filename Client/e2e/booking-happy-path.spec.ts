import { expect, test } from "@playwright/test";

test("login, pick an event, hold 2 seats and see the ticket", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill("fan@example.com");
  await page.getByLabel(/password/i).fill("password123");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/events/);

  await page.getByRole("link", { name: /View VenuX Arena Show/i }).click();
  await page.getByRole("button", { name: /book tickets/i }).click();

  await page.getByLabel(/full name/i).fill("Aarav Sharma");
  await page.getByLabel(/email/i).fill("aarav@example.com");
  await page.getByLabel(/phone/i).fill("+91 98200 00000");
  await page.getByRole("button", { name: /increase quantity/i }).click();
  await page.getByRole("button", { name: /choose seats in 3d/i }).click();

  await page.getByTestId("section-picker").getByRole("button").first().click();
  const switchTo2d = page.getByRole("button", { name: "2D map" });
  if (await switchTo2d.count()) await switchTo2d.click();

  const available = page.getByRole("button", { name: /row [a-z]+ seat \d+.*available/i });
  await available.nth(0).click();
  await available.nth(1).click();
  await page.getByRole("button", { name: /hold 2 seats/i }).click();
  await page.getByRole("button", { name: /continue to confirmation/i }).click();
  await page.getByRole("button", { name: /pay .* & confirm/i }).click();

  await expect(page.getByText(/you're going/i)).toBeVisible();
});
