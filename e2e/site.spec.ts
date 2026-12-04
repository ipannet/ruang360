import { expect, test } from "@playwright/test";

const DETAIL = "/en/properties/sample-double-storey-terrace";

test.describe("language switching", () => {
  test("keeps the page and query string", async ({ page }) => {
    await page.goto("/en/properties?type=terrace");
    await page.getByRole("button", { name: "Bahasa Malaysia" }).click();
    await expect(page).toHaveURL(/\/ms\/properties\?type=terrace$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hartanah");
  });

  test("root redirects to a locale", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
  });
});

test.describe("listing filters", () => {
  test("filter, chips, remove, reset and empty state", async ({ page }) => {
    await page.goto("/en/properties");
    const cards = page.locator("article");
    await expect(cards).toHaveCount(3);

    await page.getByLabel("Property type").selectOption("condominium");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page).toHaveURL(/type=condominium/);
    await expect(cards).toHaveCount(1);
    await expect(page.getByRole("status")).toHaveText("1 property");

    const chip = page.getByRole("link", { name: /Remove filter: Condominium/ });
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(page).toHaveURL(/\/en\/properties$/);
    await expect(cards).toHaveCount(3);

    await page.getByLabel("Min price (MYR)").fill("99000000");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("No properties match these filters")).toBeVisible();
    await page.getByRole("link", { name: "Reset filters" }).click();
    await expect(cards).toHaveCount(3);
  });

  test("sorts by price", async ({ page }) => {
    await page.goto("/en/properties?sort=price-desc");
    await expect(page.locator("article").first()).toContainText("RM 980,000");
  });
});

test.describe("property page", () => {
  test("gallery lightbox: open, arrows, escape, backdrop, focus return", async ({ page }) => {
    await page.goto(DETAIL);
    const first = page.getByRole("button", { name: "Open photo 1 of 6" });
    await first.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Photo 1 of 6")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText("Photo 2 of 6")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(dialog.getByText("Photo 1 of 6")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(first).toBeFocused();

    await first.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4); // backdrop
    await expect(dialog).toBeHidden();

    await first.click();
    await dialog.getByRole("button", { name: "Close photo viewer" }).click();
    await expect(dialog).toBeHidden();
  });

  test("copy link copies the clean property link, and Share is hidden without a share sheet", async ({ page, context, browserName }) => {
    // Without the Web Share API (most desktop browsers) only "Copy link" is shown.
    await page.addInitScript(() => {
      delete (Navigator.prototype as { share?: unknown }).share;
    });
    // Only Chromium lets a test grant clipboard access, so the copied text is read back there only.
    const chromium = browserName === "chromium";
    if (chromium) await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`${DETAIL}?utm_source=test#photos`);
    await expect(page.getByRole("button", { name: "Share" })).toHaveCount(0);
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByText("Link copied")).toBeVisible();
    if (chromium) expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(new RegExp(`${DETAIL}$`));
  });

  test("share opens the device share sheet when there is one", async ({ page }) => {
    await page.addInitScript(() => {
      const calls: unknown[] = [];
      (window as unknown as { shareCalls: unknown[] }).shareCalls = calls;
      Object.defineProperty(Navigator.prototype, "share", {
        configurable: true,
        value: (data: unknown) => {
          calls.push(data);
          return Promise.resolve();
        },
      });
    });
    await page.goto(DETAIL);
    await page.getByRole("button", { name: "Share" }).click();
    const calls = await page.evaluate(() => (window as unknown as { shareCalls: { url: string; title: string }[] }).shareCalls);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toMatch(new RegExp(`${DETAIL}$`));
    await expect(page.getByText("Link copied")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
  });

  test("every WhatsApp button opens the agent's chat about this property", async ({ page }) => {
    await page.goto(DETAIL);
    const name = (await page.getByRole("heading", { level: 1 }).textContent())!.trim();
    const buttons = page.getByRole("link", { name: "Ask on WhatsApp" });
    // Header, 3D section and agent card.
    await expect(buttons).toHaveCount(3);
    for (const href of await buttons.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) {
      expect(href).toMatch(/^https:\/\/wa\.me\/60175821684\?text=/);
      const text = new URL(href!).searchParams.get("text")!;
      expect(text).toMatch(new RegExp(`^Hi UmarAhsan, I am interested in ${name}\\. http.*${DETAIL}$`));
    }
    await expect(buttons.first()).toHaveAttribute("target", "_blank");
    // No form and no personal data fields on the page.
    await expect(page.locator("#request")).toHaveCount(0);
    await expect(page.locator("main form")).toHaveCount(0);
  });

  test("the Malay page writes the WhatsApp message in Malay", async ({ page }) => {
    await page.goto("/ms/properties/sample-double-storey-terrace");
    const href = await page.getByRole("link", { name: "Tanya di WhatsApp" }).first().getAttribute("href");
    expect(new URL(href!).searchParams.get("text")).toMatch(/^Hai UmarAhsan, saya berminat dengan .+ http.*\/ms\/properties\/sample-double-storey-terrace$/);
  });

  test("privacy notice says nothing is collected, in both languages", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("contentinfo").getByRole("link", { name: "Privacy notice" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy notice");
    await expect(page.getByText(/^Nothing\. The website has no forms/)).toBeVisible();
    await expect(page.getByText("+60 17-582 1684")).toBeVisible();
    await page.goto("/ms/privacy");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Notis privasi");
  });

  test("See in 3D on a room card selects that room in the model", async ({ page }) => {
    await page.goto(DETAIL);
    const planKitchen = page.locator('#model [data-room="kitchen"]');
    await expect(planKitchen).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("link", { name: "See in 3D: Kitchen" }).click();
    await expect(page).toHaveURL(/#model$/);
    await expect(planKitchen).toHaveAttribute("aria-pressed", "true");
  });

  test("price, 3D and WhatsApp stay on screen while scrolling", async ({ page }) => {
    await page.goto(DETAIL);
    const bar = page.locator("[data-enquiry-bar]");
    await page.locator("#photos").scrollIntoViewIfNeeded();
    await expect(bar).toBeInViewport();
    await expect(bar).toContainText("RM 650,000");
    await bar.getByRole("link", { name: /^Ruang360 3D/ }).click();
    await expect(page).toHaveURL(/#model$/);
  });

  test("labels sample and unverified content", async ({ page }) => {
    await page.goto(DETAIL);
    await expect(page.getByText("Sample listing. Illustrative content, not a real property.")).toBeVisible();
    await expect(page.getByText("Indicative").first()).toBeVisible();
    await expect(page.getByText("Placeholder agent details")).toHaveCount(0);
    // The viewer is lazy-loaded, so its label can take longer under parallel test load.
    await expect(page.getByText("Sample — illustrative model", { exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test("shows the agency brand and the real agent's contact routes", async ({ page }) => {
    await page.goto(DETAIL);
    await expect(page).toHaveTitle(/\| UmarAhsan Legacy Hartanah$/);
    await expect(page.getByRole("banner").getByRole("link", { name: "UmarAhsan Legacy Hartanah" })).toBeVisible();
    const agentSection = page.locator("#agent");
    await expect(agentSection.getByText("UmarAhsan", { exact: true })).toBeVisible();
    await expect(agentSection.getByRole("link", { name: "Ask on WhatsApp" })).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\/60175821684\?text=/,
    );
    await expect(agentSection.getByRole("link", { name: "Call" })).toHaveAttribute("href", "tel:+60175821684");
    // Primary buttons use the brand yellow (#E8B931) with charcoal text.
    await expect(agentSection.getByRole("link", { name: "Ask on WhatsApp" })).toHaveCSS("background-color", "rgb(232, 185, 49)");
  });
});

test.describe("errors and SEO", () => {
  test("unknown page and property return 404", async ({ page }) => {
    for (const path of ["/en/nope", "/en/properties/missing", "/ms/nope"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });

  test("hreflang alternates, sitemap and robots", async ({ page, request }) => {
    await page.goto(DETAIL);
    await expect(page.locator('link[rel="alternate"][hreflang="ms"]')).toHaveAttribute(
      "href",
      /\/ms\/properties\/sample-double-storey-terrace$/,
    );
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/en\/opengraph-image$/);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/ms/properties/sample-condominium-unit");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Sitemap:");
  });

  test("share image is served", async ({ request }) => {
    const res = await request.get("/en/opengraph-image");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  });
});
