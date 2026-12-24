import { test, expect } from "@playwright/test";

for (const role of ["player", "owner", "admin"] as const) {
  test(`${role} dashboard survives reload and fits mobile, tablet and desktop`, async ({
    page,
    context,
  }) => {
    const response = await context.request.post("/api/auth/login", {
      headers: { Origin: "http://localhost:3000" },
      data: { email: `${role}@courtly.local`, password: "CourtlyDemo123!" },
    });
    expect(response.ok()).toBeTruthy();
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`/dashboard/${role}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Hey,");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Hey,");
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page).toHaveURL(`/dashboard/${role}`);
      const navigation = page.getByRole("navigation", {
        name: "Dashboard navigation",
      });
      await expect(navigation).toBeVisible();
      await expect(page.locator(".metric")).toHaveCount(4);
      await expect(page.locator(".error-box")).toHaveCount(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      await expect(
        navigation.getByRole("link", { name: "People & roles" }),
      ).toHaveCount(role === "admin" ? 1 : 0);
      await expect(
        navigation.getByRole("link", { name: "My courts", exact: true }),
      ).toHaveCount(role === "owner" ? 1 : 0);
    }
  });
}
