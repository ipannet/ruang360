import { expect, test } from "@playwright/test";

test.describe("mobile menu (375px)", () => {
  test("opens, closes with Escape and returns focus", async ({ page }) => {
    await page.goto("/en");
    const toggle = page.getByRole("button", { name: "Open menu" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await toggle.click();
    const nav = page.locator("#mobile-nav");
    await expect(nav).toBeVisible();
    await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  });

  test("a link navigates and closes the menu", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.locator("#mobile-nav").getByRole("link", { name: "Properties" }).click();
    await expect(page).toHaveURL(/\/en\/properties$/);
    await expect(page.locator("#mobile-nav")).toBeHidden();
  });

  test("page does not scroll sideways", async ({ page }) => {
    for (const path of ["/en", "/en/properties", "/en/properties/sample-double-storey-terrace", "/ms/about"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });

  test("controls meet the 44px touch target", async ({ page }) => {
    await page.goto("/en");
    const box = await page.getByRole("button", { name: "Open menu" }).boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });
});
