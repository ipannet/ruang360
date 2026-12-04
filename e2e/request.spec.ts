import { expect, test, type Page } from "@playwright/test";

const DETAIL = "/en/properties/sample-double-storey-terrace";
const DETAIL_MS = "/ms/properties/sample-double-storey-terrace";

/** A date `days` after today in Malaysia, as YYYY-MM-DD. */
function malaysiaDate(days: number): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date());
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const form = (page: Page) => page.locator("#request");

async function fillValid(page: Page) {
  const f = form(page);
  await f.getByLabel("Your name").fill("Aminah binti Ali");
  await f.getByRole("group", { name: "Choice 1" }).getByLabel("Date").fill(malaysiaDate(2));
  await f.getByRole("group", { name: "Choice 1" }).getByLabel("Time").selectOption("morning");
  await f.getByRole("group", { name: "Choice 2" }).getByLabel("Date").fill(malaysiaDate(3));
  await f.getByRole("group", { name: "Choice 2" }).getByLabel("Time").selectOption("evening");
  await f.getByLabel(/^Message/).fill("Is there parking? 🚗 & more");
  await f.getByLabel(/I agree/).check();
}

function whatsappText(href: string | null): string {
  expect(href).toMatch(/^https:\/\/wa\.me\/60175821684\?text=/);
  return new URL(href!).searchParams.get("text")!;
}

test.describe("viewing request form", () => {
  test("empty submit lists every problem and moves focus to the list", async ({ page }) => {
    await page.goto(DETAIL);
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();
    const summary = form(page).getByRole("alert");
    await expect(summary).toContainText("Please fix 3 problems");
    await expect(summary.getByRole("link", { name: "Enter your name." })).toBeVisible();
    await expect(summary.getByRole("link", { name: "Choose at least one date and time." })).toBeVisible();
    await expect(summary.getByRole("link", { name: "Tick the box to agree before continuing." })).toBeVisible();
    await expect(form(page).getByLabel("Your name")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator(":focus")).toContainText("Please fix 3 problems");
  });

  test("a date outside the booking window is refused", async ({ page }) => {
    await page.goto(DETAIL);
    await fillValid(page);
    await form(page).getByRole("group", { name: "Choice 1" }).getByLabel("Date").fill(malaysiaDate(0));
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();
    await expect(form(page).getByRole("alert")).toContainText("Choose a date from");
  });

  test("a valid request gives a WhatsApp link with the details, and can be edited", async ({ page }) => {
    await page.goto(DETAIL);
    const propertyName = (await page.getByRole("heading", { level: 1 }).textContent())!.trim();
    await fillValid(page);
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();

    await expect(form(page).getByRole("heading", { name: "Almost done" })).toBeFocused();
    const link = form(page).getByRole("link", { name: "Open WhatsApp" });
    const text = whatsappText(await link.getAttribute("href"));
    expect(text).toContain(`Hi UmarAhsan, I would like to view ${propertyName}.`);
    expect(text).toContain("1. ");
    expect(text).toContain("Morning (09:00–12:00)");
    expect(text).toContain("2. ");
    expect(text).toContain("Evening (17:00–20:00)");
    expect(text).toContain("Name: Aminah binti Ali");
    expect(text).toContain("Message: Is there parking? 🚗 & more");
    expect(text).toMatch(/Listing: http.*\/en\/properties\/sample-double-storey-terrace$/);
    await expect(form(page).getByText("No WhatsApp? Call the agent at +60 17-582 1684.")).toBeVisible();

    await form(page).getByText("Edit request").click();
    await expect(form(page).getByLabel("Your name")).toHaveValue("Aminah binti Ali");
    await expect(form(page).getByRole("group", { name: "Choice 2" }).getByLabel("Time")).toHaveValue("evening");

    // Changing the form hides the old link, so the old request cannot be sent by mistake.
    const openLink = form(page).getByRole("link", { name: "Open WhatsApp" });
    await form(page).getByLabel("Your name").fill("Siti Aminah");
    await expect(openLink).toHaveCount(0);

    // The link stays hidden while the change is checked (the server's answer is held back here).
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route(`**${DETAIL}`, async (route) => {
      if (route.request().method() === "POST") await held;
      await route.continue();
    });
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();
    await expect(form(page).getByRole("button", { name: "Checking…" })).toBeVisible();
    await expect(openLink).toHaveCount(0);
    release();
    expect(whatsappText(await openLink.getAttribute("href"))).toContain("Name: Siti Aminah");
  });

  test("an edit that fails the check does not leave the old link usable", async ({ page }) => {
    await page.goto(DETAIL);
    await fillValid(page);
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();
    await expect(form(page).getByRole("link", { name: "Open WhatsApp" })).toBeVisible();
    await form(page).getByText("Edit request").click();
    await form(page).getByLabel("Your name").fill("");
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();
    await expect(form(page).getByRole("alert")).toContainText("Enter your name.");
    await expect(form(page).getByRole("link", { name: "Open WhatsApp" })).toHaveCount(0);
  });

  test("Bahasa Malaysia form writes the WhatsApp message in Malay", async ({ page }) => {
    await page.goto(DETAIL_MS);
    const f = form(page);
    await f.getByLabel("Nama anda").fill("Aminah");
    await f.getByRole("group", { name: "Pilihan 1" }).getByLabel("Tarikh").fill(malaysiaDate(1));
    await f.getByRole("group", { name: "Pilihan 1" }).getByLabel("Masa").selectOption("afternoon");
    await f.getByLabel(/Saya bersetuju/).check();
    await f.getByRole("button", { name: "Teruskan ke WhatsApp" }).click();
    const text = whatsappText(await f.getByRole("link", { name: "Buka WhatsApp" }).getAttribute("href"));
    expect(text).toContain("Hai UmarAhsan, saya ingin meninjau");
    expect(text).toContain("Petang (12:00–17:00)");
    expect(text).toContain("Nama: Aminah");
  });

  test("privacy notice is linked from the form and the footer, in both languages", async ({ page }) => {
    await page.goto(DETAIL);
    await form(page).getByRole("link", { name: "Read the privacy notice" }).click();
    await expect(page).toHaveURL(/\/en\/privacy$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy notice");
    await expect(page.getByText("+60 17-582 1684")).toBeVisible();
    await page.goto("/ms");
    await page.getByRole("contentinfo").getByRole("link", { name: "Notis privasi" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Notis privasi");
  });
});

test.describe("viewing request without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the server checks the form and returns the WhatsApp link", async ({ page }) => {
    await page.goto(DETAIL);
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();
    await expect(form(page).getByRole("alert")).toContainText("Please fix 3 problems");

    await fillValid(page);
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();
    const text = whatsappText(await form(page).getByRole("link", { name: "Open WhatsApp" }).getAttribute("href"));
    expect(text).toContain("Name: Aminah binti Ali");

    // "Edit request" is a native disclosure, so it opens without JavaScript too.
    await form(page).getByText("Edit request").click();
    await form(page).getByLabel("Your name").fill("Siti Aminah");
    await form(page).getByRole("button", { name: "Continue to WhatsApp" }).click();
    // Without JavaScript this is a full page load: wait for the new answer before reading the link.
    await expect(form(page).getByRole("link", { name: "Open WhatsApp" })).toHaveAttribute("href", /Siti%20Aminah/);
  });
});
