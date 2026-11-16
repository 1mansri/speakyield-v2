import { expect, test } from "@playwright/test";

/**
 * The landing page (docs/10, D41, D42) and its fallbacks: without JavaScript and under reduced
 * motion every stop of the road is there as a plain list; with motion the road can be travelled by
 * keyboard alone; unknown addresses answer 404 in plain HTML; robots and the sitemap keep the farmer
 * app out of search. Runs against a running app, like the tap-path test.
 */

const STOPS = 7;

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the whole page is in the HTML: the vision, all seven stops, the figures and the FAQ, nothing sideways", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("A voice agent that farmers will reach with an ordinary phone call.");
    await expect(page.locator(".lp-stop")).toHaveCount(STOPS);
    for (const stop of await page.locator(".lp-stop").all()) await expect(stop).toBeVisible();
    await expect(page.locator(".lp-ctrl")).toBeHidden();
    await expect(page.locator("#problem .lp-fig")).toHaveCount(4);
    await expect(page.locator("#how .lp-step")).toHaveCount(6);
    for (const step of await page.locator("#how .lp-step").all()) await expect(step).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

    await page.goto("/faq");
    await expect(page.locator(".lp-qa").first().locator("dt")).toHaveCount(10);
    await expect(page.locator("#hindi dt")).toHaveCount(10);
  });

  test("an unknown address answers 404 with a readable page and a way home", async ({ page }) => {
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page does not exist.");
    await expect(page.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the road stays a list of all seven stops and the call steps are all shown", async ({ page }) => {
    await page.goto("/");
    await page.locator("#road").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    await expect(page.locator("#road")).not.toHaveAttribute("data-on", /.*/);
    for (const stop of await page.locator(".lp-stop").all()) await expect(stop).toBeVisible();
    await page.locator("#how").scrollIntoViewIfNeeded();
    for (const step of await page.locator("#how .lp-step").all()) await expect(step).toHaveCSS("opacity", "1");
  });
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference", viewport: { width: 1440, height: 900 } });

  test("the road can be travelled to its end with the arrow keys alone", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/");
    await page.locator("#road").scrollIntoViewIfNeeded();
    await expect(page.locator("#road")).toHaveAttribute("data-on", "1", { timeout: 15_000 });
    for (let i = 0; i < STOPS - 1; i++) {
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(700);
    }
    await expect(page.locator(".lp-stop.is-on h2")).toHaveText("Fold the road.", { timeout: 10_000 });
  });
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
