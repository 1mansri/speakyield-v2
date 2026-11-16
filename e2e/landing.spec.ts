import { expect, test } from "@playwright/test";

/**
 * The home page (docs/10, D44) and its fallbacks: without JavaScript every step's words are in the
 * HTML; the language switch works with and without script; the early-access form checks its fields
 * before sending; unknown addresses answer 404 in plain HTML; robots and the sitemap keep the
 * farmer app out of search. Runs against a running app, like the tap-path test. Nothing here sends
 * the form, so no request is saved.
 */

const STEPS = 5;

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("every step and the form are in the HTML, in Hindi first, with nothing sideways", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.locator("h1")).toHaveText("बोलकर बेचें", { useInnerText: true });
    await expect(page.locator(".cap")).toHaveCount(STEPS);
    for (const cap of await page.locator(".cap").all()) await expect(cap).toBeVisible();
    await expect(page.locator("form input[name=name]")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

    await page.goto("/faq");
    await expect(page.locator(".qa").first().locator("dt")).toHaveCount(10);
    await expect(page.locator("#hindi dt")).toHaveCount(10);
  });

  test("the language links work as plain links", async ({ page }) => {
    await page.goto("/?lang=en");
    await expect(page.locator("h1 .t-en")).toBeVisible();
    await expect(page.locator("h1 .t-hi")).toBeHidden();
  });

  test("an unknown address answers 404 with a readable page and a way home", async ({ page }) => {
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page does not exist.");
    await expect(page.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  });
});

test.describe("with JavaScript", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the switch changes every word to English without a reload, and remembers it", async ({ page, context }) => {
    await page.goto("/");
    await page.locator(".nav [data-lang-set=en]").click();
    await expect(page.locator(".gp")).toHaveAttribute("data-lang", "en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".nav .btn")).toHaveText("Get early access", { useInnerText: true });
    expect((await context.cookies()).find((c) => c.name === "sy_lang")?.value).toBe("en");
    await page.reload();
    await expect(page.locator(".gp")).toHaveAttribute("data-lang", "en");
  });

  test("the form names each missing field and sends nothing", async ({ page }) => {
    let posted = false;
    page.on("request", (r) => {
      if (r.url().includes("/api/v1/early-access")) posted = true;
    });
    await page.goto("/?lang=en");
    await page.locator("#early-access").scrollIntoViewIfNeeded();
    await page.locator("#early-access button[type=submit]").click();
    await expect(page.locator("#e-name")).toHaveText("Write your name.", { useInnerText: true });
    await expect(page.locator("#e-contact")).toHaveText("Use a 10 digit mobile number or an email address.", { useInnerText: true });
    await expect(page.locator("#e-role")).toHaveText("Choose who you are.", { useInnerText: true });
    await expect(page.locator("#f-name")).toBeFocused();
    expect(posted).toBe(false);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("each step's words are shown in full when it is reached", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, (document.getElementById("step-3") as HTMLElement).offsetTop + 1));
    await expect(page.locator(".cap[data-step='3']")).toHaveAttribute("data-on", "", { timeout: 10_000 });
    for (const w of await page.locator(".cap[data-step='3'] .t-hi .w").all()) await expect(w).toHaveCSS("opacity", "1");
  });
});

test("the early-access endpoint refuses a malformed body", async ({ request }) => {
  const res = await request.post("/api/v1/early-access", { data: { requestId: "x" } });
  expect(res.status()).toBe(400);
});

test("robots and the sitemap index the public pages and keep the farmer app and the API out", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /app");
  expect(robots).toContain("Disallow: /api/");
  expect(robots).toContain("User-Agent: GPTBot");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>https://www.speakyield.tech/</loc>");
  expect(sitemap).toContain("<loc>https://www.speakyield.tech/faq</loc>");
  expect(sitemap).not.toContain("/app");
});
