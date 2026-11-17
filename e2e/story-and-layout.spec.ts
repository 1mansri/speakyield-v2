import { expect, test, type Page } from "@playwright/test";

/**
 * The first-visit story, the layouts, the button words and the keyboard path (docs/13, D47; docs/03
 * "Responsiveness"). Like the tap-path test, these run against a running app with seeded reference
 * data; they never ask for the microphone.
 */

const STORY_SCENES = 5;
const pipsDone = (page: Page) => page.locator('.fa-pips i[data-done="true"]');
const scene = (page: Page, n: number) => page.locator(".fa-scene").nth(n);
const activeCard = (page: Page, n: number) => scene(page, n).locator('.fa-said[data-shown="true"][data-on="true"] .fa-said-text');

async function fits(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const screen = document.querySelector(".fa-screen");
    return { sideways: doc.scrollWidth > doc.clientWidth, overflow: screen ? screen.scrollHeight - screen.clientHeight : 0 };
  });
}

/** Button words (docs/13 "Button words"): one line each, never wider than the button they sit in. */
async function wordsThatDoNotFit(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".fa-side-word, .fa-micword, .fa-chip-name, .fa-headbtn, .fa-btn")]
      .filter((e) => {
        const box = e.closest(".fa-side, .fa-chip, .fa-ctl-mid") ?? e;
        const lineHeight = parseFloat(getComputedStyle(e).lineHeight) || 20;
        const oneLine = e.matches(".fa-btn, .fa-headbtn") || e.getBoundingClientRect().height <= lineHeight * 1.6;
        return e.scrollWidth > e.clientWidth + 1 || !oneLine || e.getBoundingClientRect().width > box.getBoundingClientRect().width + 1;
      })
      .map((e) => e.textContent?.trim()),
  );
}

async function skipStory(page: Page) {
  for (let i = 0; i < STORY_SCENES; i += 1) await page.getByTestId("story-next").click();
}

test.describe("the story, with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("plays by itself: each line appears as its speaker's card and the road moves on to the next scene", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/app?v=malti");
    await page.getByTestId("start").click();
    await expect(page.getByTestId("story")).toBeVisible();
    await expect(activeCard(page, 0)).toHaveText("नमस्ते! मैं आपकी AI एजेंट हूँ। बोलकर पूछिए।");
    // Without a touch, the narration brings the second scene, where the farmer asks aloud.
    await expect(pipsDone(page)).toHaveCount(2, { timeout: 15_000 });
    await expect(scene(page, 1).locator('.fa-said[data-who="you"][data-shown="true"] .fa-said-text')).toHaveText("आज फूलगोभी का भाव क्या है?", { timeout: 8_000 });
  });

  test("a hand scroll moves the narration to the scene it lands on", async ({ page }) => {
    await page.goto("/app");
    await page.getByTestId("start").click();
    const road = page.locator(".fa-story-road");
    await expect(road).toBeVisible();
    await road.evaluate((el) => el.scrollTo({ top: el.clientHeight * 2 }));
    await expect(pipsDone(page)).toHaveCount(3, { timeout: 5_000 });
    await expect(activeCard(page, 2)).toHaveText(/ख़रीदार से भी यहीं बात करा देती हूँ/);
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

test("the last scene says what works today and hands over to the crops", async ({ page }) => {
  await page.goto("/app");
  await page.getByTestId("start").click();
  for (let i = 0; i < STORY_SCENES - 1; i += 1) await page.getByTestId("story-next").click();
  await expect(page.getByTestId("story-next")).toHaveText("भाव पूछिए ▶");
  await page.getByTestId("story-next").click();
  await expect(page.locator("button[data-crop]").first()).toBeVisible();
});

for (const size of [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
]) {
  test(`${size.width} × ${size.height}: every screen fits, nothing sideways, every button word on one line inside its button`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/app");
    expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
    expect(await wordsThatDoNotFit(page)).toEqual([]);
    await page.getByTestId("start").click();
    expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
    await skipStory(page);
    await page.locator("button[data-crop]").first().waitFor();
    expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
    expect(await wordsThatDoNotFit(page)).toEqual([]);
    await page.locator("button[data-crop]").first().click();
    await expect(page.getByTestId("answer")).toBeVisible({ timeout: 15_000 });
    expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
    expect(await wordsThatDoNotFit(page)).toEqual([]);
  });
}

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

  test("two panes: the agent on the left, the app on the right; Space presses the mic and opens the explainer first", async ({ page, context }) => {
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
    await expect(page.locator(".fa-pane .fa-pane-name")).toBeVisible();
    expect(await fits(page)).toEqual({ sideways: false, overflow: 0 });
    await page.getByTestId("start").click();
    await skipStory(page);
    await expect(page.getByTestId("mic")).toHaveAttribute("aria-disabled", "false", { timeout: 15_000 });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Space");
    await expect(page.getByTestId("mic-ok")).toBeVisible();
    expect(micAsked).toBe(false);
  });
});
