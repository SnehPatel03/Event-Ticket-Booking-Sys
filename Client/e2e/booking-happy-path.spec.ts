import { expect, test } from "@playwright/test";

test("login, pick an event, hold 2 seats and see the ticket", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill("fan@example.com");
  await page.getByLabel(/password/i).fill("password123");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/events/);

  await page.getByRole("link", { name: /VenuX Arena Night/i }).first().click();
  await page.getByRole("button", { name: /book tickets/i }).click();

  await page.getByLabel(/ticket quantity/i).fill("2");
  await page.getByRole("button", { name: /continue/i }).click();

  const available = page.getByRole("button", { name: /row a, seat/i });
  await available.nth(0).click();
  await available.nth(1).click();
  await page.getByRole("button", { name: /hold 2 seats/i }).click();
  await page.getByRole("button", { name: /confirm booking/i }).click();

  await expect(page.getByText(/you’re going|confirmed/i)).toBeVisible();
});
