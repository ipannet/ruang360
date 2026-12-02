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
    for (const path of [
      "/en",
      "/en/properties",
      "/en/properties/sample-double-storey-terrace",
      "/ms/about",
      "/ms/properties/sample-double-storey-terrace/walkthrough",
    ]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });

  test("3D viewer: one-finger orbit and two-finger pinch work; page stays scrollable", async ({ page }) => {
    await page.goto("/en/properties/sample-double-storey-terrace");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 20_000 });
    await page.locator("#model").scrollIntoViewIfNeeded();
    const renders = () => canvas.evaluate((c) => (c as HTMLCanvasElement & { __renderCount?: () => number }).__renderCount?.() ?? -1);
    await page.waitForTimeout(800);

    const box = (await canvas.boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: [number, number][]) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });

    let before = await renders();
    await touch("touchStart", [[cx, cy]]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [[cx + i * 12, cy]]);
    await touch("touchEnd", []);
    await expect.poll(renders).toBeGreaterThan(before);

    await page.waitForTimeout(600);
    before = await renders();
    await touch("touchStart", [[cx - 20, cy], [cx + 20, cy]]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [[cx - 20 - i * 8, cy], [cx + 20 + i * 8, cy]]);
    await touch("touchEnd", []);
    await expect.poll(renders).toBeGreaterThan(before);

    // The viewer never fills the screen, so there is always page area to scroll with a finger.
    const viewport = page.viewportSize()!;
    expect(box.height).toBeLessThan(viewport.height * 0.75);
    const controls = await page.getByRole("button", { name: "Reset camera" }).boundingBox();
    expect(controls!.height).toBeGreaterThanOrEqual(44);
  });

  test("controls meet the 44px touch target", async ({ page }) => {
    await page.goto("/en");
    const box = await page.getByRole("button", { name: "Open menu" }).boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });

  test("walkthrough: joystick walks, a finger drag looks around, controls are touch-sized", async ({ page }) => {
    type Walk = { x: number; z: number; heading: number };
    await page.goto("/en/properties/sample-double-storey-terrace/walkthrough");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Start walking" }).click();
    const walker = () => canvas.evaluate((c) => (c as HTMLCanvasElement & { __walk: () => Walk }).__walk());
    const joystick = page.locator("[data-joystick]");
    await joystick.scrollIntoViewIfNeeded();
    await expect(joystick).toBeVisible();

    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: [number, number][]) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });

    // Push the joystick forwards and hold it.
    const j = (await joystick.boundingBox())!;
    const jx = j.x + j.width / 2;
    const jy = j.y + j.height / 2;
    const before = await walker();
    await touch("touchStart", [[jx, jy]]);
    for (let i = 1; i <= 20; i++) {
      await touch("touchMove", [[jx, jy - Math.min(i * 6, 45)]]);
      await page.waitForTimeout(60);
    }
    await touch("touchEnd", []);
    const walked = await walker();
    expect(walked.z - before.z).toBeGreaterThan(0.5);

    // Drag elsewhere on the view to look around.
    const v = (await canvas.boundingBox())!;
    const vx = v.x + v.width * 0.7;
    const vy = v.y + v.height * 0.4;
    await touch("touchStart", [[vx, vy]]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [[vx + i * 10, vy]]);
    await touch("touchEnd", []);
    await expect.poll(async () => (await walker()).heading).toBeGreaterThan(walked.heading + 0.2);

    for (const name of ["Back to the entrance", "Show help"]) {
      const b = await page.getByRole("button", { name }).boundingBox();
      expect(b!.height, name).toBeGreaterThanOrEqual(44);
    }
  });
});
