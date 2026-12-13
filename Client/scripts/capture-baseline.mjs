import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const baseURL = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const outputDir = new URL("../screenshots/baseline/", import.meta.url);
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const capture = (name) => page.screenshot({ path: new URL(name, outputDir).pathname, fullPage: true });

try {
  await page.goto(`${baseURL}/login`);
  await capture("login.png");
  await page.goto(`${baseURL}/register`);
  await capture("register.png");

  await page.goto(`${baseURL}/login`);
  await page.getByLabel(/email/i).fill("fan@example.com");
  await page.getByLabel(/password/i).fill("password123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/events/);
  await capture("events.png");

  await page.getByRole("link", { name: /View VenuX Arena Show/i }).click();
  await page.waitForURL(/events\/event-1$/);
  await page.waitForTimeout(1200);
  await capture("event-detail.png");
  await page.getByRole("button", { name: /Book tickets/i }).click();
  await page.waitForURL(/events\/event-1\/book/);
  await capture("booking-details.png");

  await page.getByLabel(/full name/i).fill("Aarav Sharma");
  await page.getByLabel(/email/i).fill("aarav@example.com");
  await page.getByLabel(/phone/i).fill("+91 98200 00000");
  await page.getByRole("button", { name: /increase quantity/i }).click();
  await page.getByRole("button", { name: /choose seats in 3d/i }).click();
  await capture("seat-overview.png");
  await page.getByTestId("section-picker").getByRole("button").first().click();
  const switchTo2d = page.getByRole("button", { name: "2D map" });
  if (await switchTo2d.count()) await switchTo2d.click();
  await page.getByRole("group", { name: /Seat map for/i }).waitFor();
  await capture("seat-selection.png");

  const availableSeats = page.getByRole("button", { name: /row [a-z]+ seat \d+.*available/i });
  await availableSeats.nth(0).click();
  await availableSeats.nth(1).click();
  await page.getByRole("button", { name: /hold 2 seats/i }).click();
  await page.getByRole("button", { name: /continue to confirmation/i }).waitFor();
  await capture("review.png");
  await page.getByRole("button", { name: /continue to confirmation/i }).click();
  await page.getByRole("button", { name: /pay .* & confirm/i }).click();
  await page.getByTestId("confirmed-page").waitFor();
  await capture("confirmed.png");

  await page.goto(`${baseURL}/bookings`);
  await page.getByTestId("my-bookings").waitFor();
  await capture("my-bookings.png");

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Logout" }).click();
  await page.getByLabel(/email/i).fill("admin@example.com");
  await page.getByLabel(/password/i).fill("password123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/events/);
  await page.goto(`${baseURL}/admin`);
  await page.getByTestId("admin-page").waitFor();
  await page.waitForTimeout(1200);
  await capture("admin.png");

  await page.goto(`${baseURL}/dev/venue`);
  await page.getByText(/VenuX scene lab/).waitFor();
  await page.getByRole("button", { name: /STADIUM/i }).first().click();
  await page.waitForTimeout(1800);
  await capture("dev-stadium.png");
  await page.getByRole("button", { name: /AUDITORIUM/i }).first().click();
  await page.waitForTimeout(1200);
  await capture("dev-auditorium.png");
  await page.getByRole("button", { name: /THEATRE/i }).first().click();
  await page.waitForTimeout(1200);
  await capture("dev-theatre.png");
} finally {
  await context.close();
  await browser.close();
}

console.log(`Baseline screenshots saved in ${outputDir.pathname}`);
