import { expect, test, type Page } from "@playwright/test";

/**
 * The first-visit story, the layouts and the keyboard path (docs/03 "Story rules", "Responsiveness",
 * D40). Like the tap-path test, these run against a running app with seeded reference data; they
 * never ask for the microphone.
 */

const pipsDone = (page: Page) => page.locator('.fa-pips i[data-done="true"]');
const scene = (page: Page, n: number) => page.locator(".fa-scene").nth(n);

async function fits(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const screen = document.querySelector(".fa-screen");
    return { sideways: doc.scrollWidth > doc.clientWidth, overflow: screen ? screen.scrollHeight - screen.clientHeight : 0 };
  });
}

test.describe("the story, with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("plays by itself: each line appears in its speaker's bubble and the road moves on to the next scene", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/app?v=malti");
    await page.getByTestId("start").click();
    await expect(page.getByTestId("story")).toBeVisible();
    await expect(scene(page, 0).locator('.fa-bubble[data-shown="true"] span[data-on="true"]')).toHaveText("नमस्ते. यह बोलकर बेचें है.");
    // Without a touch, the narration brings the second scene, where the farmer asks aloud.
    await expect(pipsDone(page)).toHaveCount(2, { timeout: 15_000 });
    await expect(scene(page, 1).locator('.fa-bubble[data-who="farmer"][data-shown="true"]')).toHaveText("आज परवल का भाव क्या है?", { timeout: 8_000 });
  });

  test("a hand scroll moves the narration to the scene it lands on", async ({ page }) => {
    await page.goto("/app");
    await page.getByTestId("start").click();
    const road = page.locator(".fa-story-road");
    await expect(road).toBeVisible();
    await road.evaluate((el) => el.scrollTo({ top: el.clientHeight * 2 }));
    await expect(pipsDone(page)).toHaveCount(3, { timeout: 5_000 });
    await expect(scene(page, 2).locator('.fa-bubble[data-shown="true"] span[data-on="true"]')).toHaveText(/मंडी का भाव बताएगा/);
  });
});

test("reduced motion: the scenes stay still and change by cross-fade; आगे still moves on", async ({ page }) => {
  await page.goto("/app");
  await page.getByTestId("start").click();
  await expect(page.getByTestId("story")).toHaveAttribute("data-still", "true");
  await page.getByTestId("story-next").click();
  await expect(pipsDone(page)).toHaveCount(2);
  expect(await page.locator(".fa-story-road").evaluate((el) => el.scrollTop)).toBe(0);
  await expect(scene(page, 1)).toHaveAttribute("data-current", "true");
});

test("the smallest phone: every screen fits 320 × 568 with nothing sideways", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/app");
  expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
  await page.getByTestId("start").click();
  expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
  for (let i = 0; i < 4; i += 1) await page.getByTestId("story-next").click();
  await page.locator("button[data-crop]").first().waitFor();
  expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
  await page.locator("button[data-crop]").first().click();
  await expect(page.getByTestId("answer")).toBeVisible({ timeout: 15_000 });
  expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
});

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

  test("two panes: the frieze on the left, the app on the right; Space presses the mic and opens the explainer first", async ({ page, context }) => {
    test.setTimeout(60_000);
    let micAsked = false;
    await page.exposeFunction("__micAsked", () => {
      micAsked = true;
    });
    await context.addInitScript(() => {
      const original = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
      if (original) navigator.mediaDevices.getUserMedia = (c) => ((window as unknown as { __micAsked: () => void }).__micAsked(), original(c));
    });
    await page.goto("/app");
    await expect(page.locator(".fa-pane .fa-pane-svg")).toBeVisible();
    expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
    await page.getByTestId("start").click();
    for (let i = 0; i < 4; i += 1) await page.getByTestId("story-next").click();
    await expect(page.getByTestId("mic")).toHaveAttribute("aria-disabled", "false", { timeout: 15_000 });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Space");
    await expect(page.getByTestId("mic-ok")).toBeVisible();
    expect(micAsked).toBe(false);
  });
});
