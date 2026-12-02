import { expect, test, type Page } from "@playwright/test";

const DETAIL = "/en/properties/sample-double-storey-terrace";

type Vec3 = [number, number, number];
type DebugCanvas = HTMLCanvasElement & {
  __renderCount?: () => number;
  __camera?: () => { position: Vec3; target: Vec3; presetPosition?: Vec3; moving: boolean };
};
const camera = (page: Page) => page.locator("canvas").evaluate((c) => (c as DebugCanvas).__camera!());
const near = (a: Vec3, b: Vec3, tol = 0.05) => a.every((v, i) => Math.abs(v - b[i]) < tol);

async function openViewer(page: Page, path = DETAIL) {
  await page.goto(path);
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await page.locator("#model").scrollIntoViewIfNeeded();
  await expect.poll(async () => (await camera(page)).moving, { timeout: 10_000 }).toBe(false);
}

/** Drags across the middle of the 3D view. hover() first scrolls it clear of the sticky header. */
async function drag(page: Page) {
  const canvas = page.locator("canvas");
  await canvas.hover();
  const box = (await canvas.boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 5);
  await page.mouse.up();
}

const viewport3d = (page: Page) => page.getByRole("application");
const roomButton = (page: Page, name: string) => page.getByRole("group", { name: /floor$/i }).getByRole("button", { name, exact: true });

test.describe("M4 views", () => {
  test("dollhouse shows both floors side by side with labels and no roof", async ({ page }) => {
    await openViewer(page);
    await page.getByRole("button", { name: "Dollhouse" }).click();
    await expect(page.getByRole("button", { name: "Dollhouse" })).toHaveAttribute("aria-pressed", "true");
    await expect(viewport3d(page).getByText("Ground floor", { exact: true })).toBeVisible();
    await expect(viewport3d(page).getByText("Upper floor", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Show roof" })).toBeDisabled();
    await expect(page.getByText("The roof is hidden in the dollhouse view.")).toBeVisible();
  });

  test("cut-away walls toggle", async ({ page }) => {
    await openViewer(page);
    const walls = page.getByRole("button", { name: "Cut-away walls" });
    await expect(walls).toHaveAttribute("aria-pressed", "false");
    const before = await page.locator("canvas").evaluate((c) => (c as DebugCanvas).__renderCount!());
    await walls.click();
    await expect(walls).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => page.locator("canvas").evaluate((c) => (c as DebugCanvas).__renderCount!())).toBeGreaterThan(before);
  });
});

test.describe("hotspots", () => {
  test("open an info panel from 3D, close with Escape; hidden outside and on hidden floors", async ({ page }) => {
    await openViewer(page);
    // Exterior view: no hotspots.
    await expect(page.locator("[data-hotspot]")).toHaveCount(0);

    await roomButton(page, "Kitchen").click();
    const counter = page.locator('[data-hotspot="kitchen-counter"]');
    await expect(counter).toBeVisible();
    // The upper-floor hotspot is not shown while only the ground floor is visible.
    await expect(page.locator('[data-hotspot="wardrobe"]')).toHaveCount(0);

    await counter.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("region", { name: "Kitchen counter" });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Sample note.");
    await expect(counter).toHaveAttribute("aria-pressed", "true");

    await panel.getByRole("button", { name: "Close" }).focus();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });
});

test.describe("floor plan", () => {
  test("plan, room list and 3D share one selection", async ({ page }) => {
    await openViewer(page);
    const planRoom = (id: string) => page.locator(`[data-room="${id}"]`);

    await planRoom("bed-3").click();
    await expect(planRoom("bed-3")).toHaveAttribute("aria-pressed", "true");
    await expect(roomButton(page, "Bedroom 3")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Upper floor" }).first()).toHaveAttribute("aria-pressed", "true");

    await roomButton(page, "Kitchen").click();
    await expect(planRoom("kitchen")).toHaveAttribute("aria-pressed", "true");
    await expect(planRoom("bed-3")).toHaveAttribute("aria-pressed", "false");

    // Keyboard on the plan.
    await planRoom("living").focus();
    await page.keyboard.press("Enter");
    await expect(planRoom("living")).toHaveAttribute("aria-pressed", "true");

    // Clicking a floor in 3D updates the plan (the ground-floor interior camera centres on the dining area).
    await page.getByRole("button", { name: "Interior" }).click();
    await expect.poll(async () => (await camera(page)).moving).toBe(false);
    const canvas = page.locator("canvas");
    const box = (await canvas.boundingBox())!;
    await canvas.click({ position: { x: box.width / 2, y: box.height / 2 } });
    await expect(planRoom("dining")).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("camera transitions", () => {
  test("move smoothly to the preset and end exactly on it", async ({ page }) => {
    await openViewer(page);
    await page.getByRole("button", { name: "Interior" }).click();
    expect((await camera(page)).moving).toBe(true);
    await expect.poll(async () => (await camera(page)).moving).toBe(false);
    const c = await camera(page);
    expect(near(c.position, c.presetPosition!)).toBe(true);
  });

  test("user input cancels a move", async ({ page }) => {
    await openViewer(page);
    await page.getByRole("button", { name: "Dollhouse" }).click();
    await drag(page);
    const c = await camera(page);
    expect(c.moving).toBe(false);
    expect(near(c.position, c.presetPosition!)).toBe(false);
  });

  test("reduced motion makes moves instant", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openViewer(page);
    await page.getByRole("button", { name: "Dollhouse" }).click();
    const c = await camera(page);
    expect(c.moving).toBe(false);
    expect(near(c.position, c.presetPosition!)).toBe(true);
  });
});

test.describe("guided tour", () => {
  test("start, next, previous, pause, play and stop", async ({ page }) => {
    await openViewer(page);
    await page.getByRole("button", { name: "Start Quick tour" }).click();
    await expect(page.getByText(/Step 1 of 5/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();

    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByText(/Step 2 of 5 · The living room/)).toBeVisible();
    await expect(roomButton(page, "Living room")).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "Previous" }).click();
    await expect(page.getByText(/Step 1 of 5/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Exterior" })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "Play" }).click();
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    await page.getByRole("button", { name: "Stop tour" }).click();
    await expect(page.getByRole("button", { name: "Start Quick tour" })).toBeVisible();
    await expect(page.getByText(/Step \d of 5/)).toHaveCount(0);
  });

  test("advances by itself while playing; dragging the view pauses it", async ({ page }) => {
    await openViewer(page);
    await page.getByRole("button", { name: "Start Quick tour" }).click();
    await expect(page.getByText(/Step 2 of 5/)).toBeVisible({ timeout: 10_000 });

    await drag(page);
    await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  });
});

test.describe("GLB adapter", () => {
  test("loads the test GLB and drives the same controls", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    const glb = page.waitForResponse((r) => r.url().endsWith("/models/sample-terrace.glb"));
    await openViewer(page, "/en/model-test");
    expect((await glb).status()).toBe(200);
    await expect(page.getByText("Sample — illustrative model", { exact: true })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    await page.getByRole("button", { name: "Hide roof" }).click();
    await expect(page.getByRole("button", { name: "Show roof" })).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "Dollhouse" }).click();
    await page.getByRole("button", { name: "Cut-away walls" }).click();
    await page.locator('[data-room="master"]').click();
    await expect(roomButton(page, "Master bedroom")).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "Interior" }).click();
    await expect.poll(async () => (await camera(page)).moving).toBe(false);
    const canvas = page.locator("canvas");
    const box = (await canvas.boundingBox())!;
    await canvas.click({ position: { x: box.width / 2, y: box.height / 2 } });
    await expect(page.locator('[data-room="dining"]')).toHaveAttribute("aria-pressed", "true");
    expect(errors).toEqual([]);
  });
});
