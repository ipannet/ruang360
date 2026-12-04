import { expect, test, type Page } from "@playwright/test";

const DETAIL = "/en/properties/sample-double-storey-terrace";

type CountedCanvas = HTMLCanvasElement & { __renderCount?: () => number };
const renders = (page: Page) => page.locator("canvas").evaluate((c) => (c as CountedCanvas).__renderCount?.() ?? -1);

async function openViewer(page: Page) {
  await page.goto(DETAIL);
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await page.locator("#model").scrollIntoViewIfNeeded();
  // Let the first frames (and orbit damping) settle.
  await expect.poll(async () => {
    const a = await renders(page);
    await page.waitForTimeout(300);
    return (await renders(page)) === a && a > 0;
  }).toBe(true);
}

test.describe("3D viewer", () => {
  test("shows the illustrative label and does not render while idle", async ({ page }) => {
    await openViewer(page);
    await expect(page.getByText("Sample — illustrative model", { exact: true })).toBeVisible();
    const before = await renders(page);
    await page.waitForTimeout(1500);
    expect(await renders(page)).toBe(before);
  });

  test("toolbar controls update the view state", async ({ page }) => {
    await openViewer(page);
    const roof = page.getByRole("button", { name: "Hide roof" });
    await expect(roof).toHaveAttribute("aria-pressed", "true");
    let count = await renders(page);
    await roof.click();
    await expect(page.getByRole("button", { name: "Show roof" })).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => renders(page)).toBeGreaterThan(count);

    await page.getByRole("button", { name: "Interior" }).click();
    await expect(page.getByRole("button", { name: "Interior" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Ground floor" })).toHaveAttribute("aria-pressed", "true");
    // The roof cannot show while only the ground floor is visible.
    await expect(page.getByRole("button", { name: "Show roof" })).toBeDisabled();

    await page.getByRole("button", { name: "Upper floor" }).click();
    await expect(page.getByRole("button", { name: "Upper floor" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Show roof" })).toBeEnabled();

    count = await renders(page);
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect.poll(() => renders(page)).toBeGreaterThan(count);
    count = await renders(page);
    await page.getByRole("button", { name: "Reset camera" }).click();
    await expect.poll(() => renders(page)).toBeGreaterThan(count);

    await page.getByRole("button", { name: "Exterior" }).click();
    await expect(page.getByRole("button", { name: "All floors" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Hide roof" })).toHaveAttribute("aria-pressed", "true");
  });

  test("room list selects a room and shows model size as not a measurement", async ({ page }) => {
    await openViewer(page);
    // Scoped to the room list: the floor plan has a button with the same name.
    const master = page.getByRole("group", { name: "Upper floor", exact: true }).getByRole("button", { name: "Master bedroom" });
    await master.click();
    await expect(master).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Upper floor" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("about 6.0 m × 4.5 m")).toBeVisible();
    await expect(page.getByText(/not a measurement of a real room/)).toBeVisible();
    await page.getByRole("button", { name: "Clear selection" }).click();
    await expect(master).toHaveAttribute("aria-pressed", "false");
  });

  test("clicking a floor area in 3D selects that room", async ({ page }) => {
    await openViewer(page);
    await page.getByRole("button", { name: "Interior" }).click();
    // Wait for the camera move to finish before clicking.
    await expect
      .poll(() => page.locator("canvas").evaluate((c) => (c as HTMLCanvasElement & { __camera?: () => { moving: boolean } }).__camera?.().moving))
      .toBe(false);
    // The ground floor camera looks at the middle of the house, which is the dining area.
    // Locator click scrolls the canvas into view and checks nothing (like the sticky header) covers the point.
    const canvas = page.locator("canvas");
    const box = (await canvas.boundingBox())!;
    await canvas.click({ position: { x: box.width / 2, y: box.height / 2 } });
    await expect(page.getByRole("group", { name: "Ground floor", exact: true }).getByRole("button", { name: "Dining area" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("keyboard: the 3D area is named, focusable, arrows rotate and + zooms", async ({ page }) => {
    await openViewer(page);
    const area = page.getByRole("application", { name: "Interactive 3D model of the sample house" });
    await area.focus();
    await expect(area).toBeFocused();
    const before = await renders(page);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => renders(page)).toBeGreaterThan(before);
    const afterRotate = await renders(page);
    await page.keyboard.press("+");
    await expect.poll(() => renders(page)).toBeGreaterThan(afterRotate);
    // Tab moves on to the toolbar; focus is not trapped in the canvas.
    await page.keyboard.press("Tab");
    await expect(area).not.toBeFocused();
  });

  test("quality setting recreates the canvas at the chosen tier", async ({ page }) => {
    await openViewer(page);
    await page.getByLabel("Quality").selectOption("low");
    await expect(page.locator("[data-quality]")).toHaveAttribute("data-quality", "low");
    await expect(page.locator("canvas")).toBeVisible();
  });

  test("without WebGL: fallback with photos link, and retry recovers", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as Window & { __blockWebGL?: boolean };
      w.__blockWebGL = true;
      const original = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error test override of an overloaded DOM method
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (w.__blockWebGL && type.startsWith("webgl")) return null;
        return original.call(this, type, ...args);
      };
    });
    await page.goto(DETAIL);
    const alert = page.getByRole("alert").filter({ hasText: "cannot be shown" });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText("does not support 3D graphics");
    await expect(alert.getByRole("link", { name: "View photos" })).toHaveAttribute("href", "#photos");
    // Everything else on the page is still there.
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

    await page.evaluate(() => ((window as Window & { __blockWebGL?: boolean }).__blockWebGL = false));
    await alert.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  });

  test("lost GPU context shows the fallback, and retry recovers", async ({ page }) => {
    await openViewer(page);
    await page.locator("canvas").evaluate((c) => {
      const gl = (c as HTMLCanvasElement).getContext("webgl2") ?? (c as HTMLCanvasElement).getContext("webgl");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    const alert = page.getByRole("alert").filter({ hasText: "Something went wrong" });
    await expect(alert).toBeVisible();
    await alert.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  });

  test("Bahasa Malaysia controls", async ({ page }) => {
    await page.goto("/ms/properties/sample-double-storey-terrace");
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Contoh — model ilustrasi", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Dalaman" }).click();
    await expect(page.getByRole("button", { name: "Tingkat bawah" })).toHaveAttribute("aria-pressed", "true");
  });

  test("properties without a model keep the static panel", async ({ page }) => {
    await page.goto("/en/properties/sample-condominium-unit");
    await expect(page.getByText("Not available yet")).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
  });
});

test.describe("details page without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("all property information is still present", async ({ page }) => {
    await page.goto(DETAIL);
    for (const name of ["Overview", "Photos", "Room by room", "Ready to see it in person?"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
    // Playwright's no-JS mode does not switch the HTML parser to no-script mode,
    // so <noscript> content is checked as text rather than for visibility.
    expect(await page.locator("noscript").first().textContent()).toContain("The 3D model needs JavaScript");
  });
});
