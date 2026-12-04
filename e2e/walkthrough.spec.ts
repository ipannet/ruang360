import { expect, test, type Page } from "@playwright/test";

const DETAIL = "/en/properties/sample-double-storey-terrace";
const WALK = `${DETAIL}/walkthrough`;

type WalkState = { x: number; y: number; z: number; heading: number; pitch: number };
type DebugCanvas = HTMLCanvasElement & { __walk?: () => WalkState };
const walker = (page: Page) => page.locator("canvas").evaluate((c) => (c as DebugCanvas).__walk!());
const location = (page: Page) => page.locator("[data-walk-location]");

async function openWalk(page: Page, path = WALK) {
  await page.goto(path);
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  // The page attaches __walk after the canvas appears; wait for it rather than calling it too early.
  await expect
    .poll(() => page.locator("canvas").evaluate((c) => typeof (c as DebugCanvas).__walk?.().x))
    .toBe("number");
}

/** Closes the help and leaves keyboard focus on the 3D view. */
async function startWalking(page: Page) {
  await page.getByRole("button", { name: "Start walking" }).click();
  await expect(page.getByRole("application")).toBeFocused();
}

async function hold(page: Page, key: string, ms: number) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

test.describe("walkthrough", () => {
  test("enter from the property page, help, exit back to the model", async ({ page }) => {
    await page.goto(DETAIL);
    await page.getByRole("link", { name: "Walk through the model" }).click();
    await expect(page).toHaveURL(/\/en\/properties\/sample-double-storey-terrace\/walkthrough$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Walk through: Sample Double-Storey Terrace");
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Sample — illustrative model", { exact: true })).toBeVisible();
    await expect(location(page)).toHaveText("Ground floor · Living room");

    const help = page.getByRole("dialog", { name: "How to move around" });
    await expect(help).toBeVisible();
    await startWalking(page);
    await expect(help).toBeHidden();
    const toggle = page.getByRole("button", { name: "Show help" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(help).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide help" })).toHaveAttribute("aria-expanded", "true");

    await page.getByRole("link", { name: "Exit walkthrough" }).click();
    await expect(page).toHaveURL(/\/en\/properties\/sample-double-storey-terrace#model$/);
  });

  test("walks with the keyboard, renders only while moving, and the room label follows", async ({ page }) => {
    await openWalk(page);
    await startWalking(page);
    const renders = () => page.locator("canvas").evaluate((c) => (c as HTMLCanvasElement & { __renderCount: () => number }).__renderCount());
    const before = await walker(page);
    await hold(page, "KeyW", 3500);
    const after = await walker(page);
    expect(after.z - before.z).toBeGreaterThan(3);
    expect(after.x).toBeCloseTo(before.x, 3);
    await expect(location(page)).toHaveText("Ground floor · Dining area");

    // Idle: no more frames.
    await page.waitForTimeout(300);
    const idle = await renders();
    await page.waitForTimeout(500);
    expect(await renders()).toBe(idle);
  });

  test("walls stop the walker", async ({ page }) => {
    await openWalk(page);
    await startWalking(page);
    // Turn right about a quarter (towards -x, the left-hand wall from the front), then walk into the wall.
    await page.keyboard.down("ArrowRight");
    await expect.poll(async () => (await walker(page)).heading, { intervals: [50] }).toBeLessThan(-1.3);
    await page.keyboard.up("ArrowRight");
    await hold(page, "KeyW", 2000);
    const p = await walker(page);
    // The wall's inner face is at x = 0.1 and the walker's radius is 0.25.
    expect(p.x).toBeGreaterThanOrEqual(0.349);
    expect(p.x).toBeLessThan(0.45);
  });

  test("dragging looks around", async ({ page }) => {
    await openWalk(page);
    await startWalking(page);
    const canvas = page.locator("canvas");
    await canvas.hover();
    const box = (await canvas.boundingBox())!;
    const before = await walker(page);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 150, box.y + box.height / 2 + 40, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => (await walker(page)).heading).toBeGreaterThan(before.heading + 0.3);
    // A drag is not a click: the mouse is not captured.
    expect(await page.evaluate(() => document.pointerLockElement)).toBeNull();
  });

  test("Go to room jumps to another floor; Back to the entrance returns", async ({ page }) => {
    await openWalk(page);
    await startWalking(page);
    const select = page.getByLabel("Go to room");
    await select.selectOption({ label: "Bedroom 3" });
    await expect(location(page)).toHaveText("Upper floor · Bedroom 3");
    await expect.poll(async () => (await walker(page)).y).toBe(3);
    await expect(select).toHaveValue("bed-3");

    await page.getByRole("button", { name: "Back to the entrance" }).click();
    await expect(location(page)).toHaveText("Ground floor · Living room");
    await expect.poll(async () => (await walker(page)).z).toBeCloseTo(0.9, 5);
  });

  test("Bahasa Malaysia", async ({ page }) => {
    await openWalk(page, "/ms/properties/sample-double-storey-terrace/walkthrough");
    await expect(page.getByText("Contoh — model ilustrasi", { exact: true })).toBeVisible();
    await expect(location(page)).toHaveText("Tingkat bawah · Ruang tamu");
    await page.getByRole("button", { name: "Mula berjalan" }).click();
    await expect(page.getByRole("link", { name: "Keluar dari jelajah" })).toBeVisible();
  });

  test("without WebGL: fallback links to the photos, and exit still works", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error test override of an overloaded DOM method
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return original.call(this, type, ...args);
      };
    });
    await page.goto(WALK);
    const alert = page.getByRole("alert").filter({ hasText: "cannot be shown" });
    await expect(alert).toBeVisible();
    await expect(alert.getByRole("link", { name: "View photos" })).toHaveAttribute("href", "/en/properties/sample-double-storey-terrace#photos");
    await expect(page.getByLabel("Go to room")).toHaveCount(0);
    await page.getByRole("link", { name: "Exit walkthrough" }).click();
    await expect(page).toHaveURL(/sample-double-storey-terrace#model$/);
  });

  test("properties without a walkable model have no walkthrough", async ({ page }) => {
    await page.goto("/en/properties/sample-condominium-unit");
    await expect(page.getByRole("link", { name: "Walk through the model" })).toHaveCount(0);
    const res = await page.goto("/en/properties/sample-condominium-unit/walkthrough");
    expect(res?.status()).toBe(404);
  });
});

test.describe("walkthrough without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("explains that JavaScript is needed and links back", async ({ page }) => {
    await page.goto(WALK);
    expect(await page.locator("noscript").first().textContent()).toContain("The walkthrough needs JavaScript");
    await expect(page.getByRole("link", { name: "Back to the property" })).toBeVisible();
  });
});
