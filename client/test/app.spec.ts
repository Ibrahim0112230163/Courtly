import { test, expect } from "@playwright/test";

test("home, server-side search, pagination, and mobile layout", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /A good day/ })).toBeVisible();
  await expect(page.locator(".court-card")).toHaveCount(3);
  await page.screenshot({
    path: "test-results/home-desktop.png",
    fullPage: true,
  });
  await page.goto("/courts");
  await expect(page.locator(".court-card")).toHaveCount(6);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator(".court-card")).toHaveCount(3);
  await page.getByLabel("Search courts", { exact: true }).fill("Greenline");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.locator(".court-card")).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /A good day/ })).toBeVisible();
  await page.screenshot({
    path: "test-results/home-mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(
    page.getByRole("navigation", { name: "Main navigation" }),
  ).toBeVisible();
});

test("intended page redirect, booking, editing, cancellation, and private reload", async ({
  page,
}) => {
  await page.goto("/dashboard/player?view=bookings");
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel("Email address").fill("player@courtly.local");
  await page.getByLabel("Password", { exact: true }).fill("CourtlyDemo123!");
  await page.getByRole("button", { name: "Let’s play", exact: true }).click();
  await expect(page).toHaveURL("/dashboard/player?view=bookings");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "My bookings", exact: true }),
  ).toBeVisible();
  await page.goto("/courts?search=Greenline");
  await page.locator(".court-card").first().click();
  await expect(
    page.getByRole("heading", { name: "The Greenline Club" }),
  ).toBeVisible();
  const slots = page.locator(".time-slot:not([disabled])");
  await slots.first().click();
  await page
    .getByRole("button", { name: "Reserve this court", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard\/player\?reserved=1/);
  await expect(
    page.locator("tr").filter({ hasText: "The Greenline Club" }).first(),
  ).toBeVisible();
  const row = page
    .locator("tbody tr")
    .filter({ hasText: "The Greenline Club" })
    .first();
  await row.getByRole("button", { name: "Edit", exact: true }).click();
  await page
    .getByLabel("Note", { exact: true })
    .fill("Bringing my own racket.");
  await page.getByRole("button", { name: "Save new time" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  page.on("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(row.locator(".status")).toHaveText("cancelled");
  await row.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.locator(".success-box")).toContainText("All set");
});

test("owner can create, edit and delete a court", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "owner", exact: true }).click();
  await page.getByRole("button", { name: "Let’s play", exact: true }).click();
  await expect(page).toHaveURL("/dashboard/owner");
  await page.getByRole("link", { name: "My courts", exact: true }).click();
  await page.getByRole("button", { name: "Add a court" }).click();
  await page
    .getByLabel("Court name", { exact: true })
    .fill("Browser Test Court");
  await page.getByLabel("Neighborhood", { exact: true }).fill("Gulshan");
  await page.getByLabel("Street address").fill("Road 20, Gulshan, Dhaka");
  await page
    .getByLabel("About this court")
    .fill(
      "A court created by the browser integration test to check the complete owner workflow.",
    );
  await page.getByRole("button", { name: "Publish court" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const court = page
    .locator(".owner-court")
    .filter({ hasText: "Browser Test Court" });
  await expect(court).toBeVisible();
  await court.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Hourly price (USD)").fill("25");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(court).toContainText("$25");
  page.on("dialog", (dialog) => dialog.accept());
  await court.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(court).toHaveCount(0);
});

test("admin dashboard displays users and payment empty state", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "admin", exact: true }).click();
  await page.getByRole("button", { name: "Let’s play", exact: true }).click();
  await expect(page).toHaveURL("/dashboard/admin");
  await page.getByRole("link", { name: "People & roles" }).click();
  await expect(
    page.getByText("player@courtly.local", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/admin-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Payments", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No payments just yet" }),
  ).toBeVisible();
  await page.goto("/dashboard/player");
  await expect(page).toHaveURL("/dashboard/admin");
});
