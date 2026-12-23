import { test, expect, type BrowserContext } from "@playwright/test";
import path from "node:path";

const origin = "http://localhost:3000";
async function login(context: BrowserContext, role: string) {
  const response = await context.request.post(`${origin}/api/auth/login`, {
    headers: { Origin: origin },
    data: { email: `${role}@courtly.local`, password: "CourtlyDemo123!" },
  });
  expect(response.ok()).toBeTruthy();
}

test("owner uploads a persistent photo and receives a player's booking live", async ({
  page,
  context,
  browser,
}) => {
  await login(context, "owner");
  await page.goto("/dashboard/owner?view=courts");
  await expect(
    page.getByRole("status", { name: "Live update connection" }),
  ).toContainText("Live updates on");
  await page.getByRole("button", { name: "Add a court" }).click();
  const name = `Bonus Browser Court ${Date.now()}`;
  await page.getByLabel("Court name", { exact: true }).fill(name);
  await page.getByLabel("Neighborhood", { exact: true }).fill("Banani");
  await page.getByLabel("Street address").fill("Road 10, Banani, Dhaka");
  await page
    .getByLabel("About this court")
    .fill(
      "A welcoming tennis court created to verify uploads, notifications and live availability.",
    );
  await page
    .getByLabel("Upload court photo")
    .setInputFiles(path.resolve("public/images/tennis.jpg"));
  await expect(
    page.getByText("Uploaded photo ready.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Publish court" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const cards = (
    await (await context.request.get(`${origin}/api/courts/mine`)).json()
  ).courts;
  const court = cards.find((c: { name: string }) => c.name === name);
  expect(court.image).toMatch(/^\/api\/images\//);
  await page.reload();
  const card = page.locator(".owner-court").filter({ hasText: name });
  await expect
    .poll(() =>
      card
        .locator("img")
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(
    await card
      .locator("img")
      .evaluate((image) => (image as HTMLImageElement).naturalWidth),
  ).toBeLessThanOrEqual(1600);
  await page.getByRole("link", { name: /^Notifications/ }).click();
  const player = await browser.newContext();
  const publicContext = await browser.newContext();
  const visitor = await publicContext.newPage();
  let bookingId: string | undefined;
  try {
    await login(player, "player");
    await visitor.goto(`${origin}/courts/${court.id}`);
    const date = await visitor.locator('input[type="date"]').inputValue();
    const slot = visitor.getByRole("button", { name: "10:00 AM", exact: true });
    await expect(slot).toBeEnabled();
    const reservation = await player.request.post(`${origin}/api/bookings`, {
      headers: { Origin: origin },
      data: { court_id: court.id, play_date: date, hour: 10 },
    });
    expect(reservation.status()).toBe(201);
    bookingId = (await reservation.json()).booking.id;
    const notification = page
      .locator(".notification-card")
      .filter({ hasText: name })
      .first();
    // This is shorter than the 30s polling fallback, so it verifies SSE through Next.
    await expect(notification).toContainText("Reservation saved", {
      timeout: 10000,
    });
    await expect(slot).toBeDisabled({ timeout: 10000 });
    await notification.getByRole("button", { name: "Mark as read" }).click();
    await expect(
      notification.getByRole("button", { name: "Mark as read" }),
    ).toHaveCount(0);
    const preference = page.getByLabel("Email me booking updates");
    await preference.uncheck();
    await expect(preference).not.toBeChecked();
    await page.reload();
    await expect(preference).not.toBeChecked();
    await preference.check();
    await expect(preference).toBeChecked();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: "test-results/bonus-notifications-mobile.png",
      fullPage: true,
    });
    const cancellation = await player.request.patch(
      `${origin}/api/bookings/${bookingId}/status`,
      {
        headers: { Origin: origin },
        data: { status: "cancelled" },
      },
    );
    expect(cancellation.ok()).toBeTruthy();
    await expect(slot).toBeEnabled({ timeout: 10000 });
    await expect(
      page.locator(".notification-card").filter({ hasText: name }).first(),
    ).toContainText("Booking cancelled", { timeout: 10000 });
  } finally {
    if (bookingId)
      await player.request.patch(`${origin}/api/bookings/${bookingId}/status`, {
        headers: { Origin: origin },
        data: { status: "cancelled" },
      });
    await context.request.delete(`${origin}/api/courts/${court.id}`, {
      headers: { Origin: origin },
      data: {},
    });
    await player.close();
    await publicContext.close();
  }
});
