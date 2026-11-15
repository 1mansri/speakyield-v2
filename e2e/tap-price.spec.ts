import { expect, test, type Page } from "@playwright/test";

/**
 * Tap-path smoke test: a first visit gets the story, then a price by one tap, with no microphone
 * prompt; a price always carries market, date and source, and when there is no real price the app
 * says so. A second visit skips the story. With the microphone refused, the whole flow still works
 * by tapping. Run against a running app with seeded reference data: `pnpm test:e2e` (BASE_URL for a
 * deployed copy).
 */

/** The story is its own chunk, loaded while the welcome screen shows: wait for it, then step through. */
async function skipStory(page: Page) {
  const next = page.getByTestId("story-next");
  await expect(next).toBeVisible({ timeout: 10_000 });
  for (let i = 0; i < 4 && (await next.isVisible().catch(() => false)); i += 1) await next.click();
  await expect(page.getByTestId("story")).toHaveCount(0);
}

async function expectAnswer(page: Page) {
  const answer = page.getByTestId("answer");
  await expect(answer).toBeVisible({ timeout: 15_000 });
  if (await page.getByTestId("price").count()) {
    await expect(page.getByTestId("price")).toHaveAttribute("aria-label", /^₹\d+(\.\d+)? (किलो|क्विंटल)$/);
    const meta = page.getByTestId("price-meta");
    await expect(meta).toContainText("मंडी");
    await expect(meta).toContainText(/कब(आज|कल|\d+ दिन पहले) \(\d{2}\.\d{2}\.\d{4}\)/);
    await expect(meta).toContainText(/स्रोत(सरकारी मंडी रिपोर्ट|टीम द्वारा दर्ज भाव)/);
  } else {
    await expect(page.getByTestId("no-price")).toHaveText("भाव अभी उपलब्ध नहीं");
  }
}

test("first visit: story, then a price by one tap with market, date and source; no microphone prompt", async ({ page, context }) => {
  let micAsked = false;
  await page.exposeFunction("__micAsked", () => {
    micAsked = true;
  });
  await context.addInitScript(() => {
    const original = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
    if (original) navigator.mediaDevices.getUserMedia = (c) => ((window as unknown as { __micAsked: () => void }).__micAsked(), original(c));
  });

  await page.goto("/app?v=malti");
  await page.getByTestId("start").click();
  await expect(page.getByTestId("story")).toBeVisible();
  await skipStory(page);
  await expect(page.getByTestId("message")).toHaveText("किसी फ़सल की फ़ोटो दबाइए.");
  await page.locator("button[data-crop]").first().click();
  await expectAnswer(page);
  expect(micAsked).toBe(false);

  // Second visit: no story, straight to the crops. The big mic on the welcome screen starts the app too.
  await page.reload();
  await page.getByTestId("start-mic").click();
  await expect(page.getByTestId("story")).toHaveCount(0);
  await expect(page.locator("button[data-crop]").first()).toBeVisible();
});

test("microphone refused: tap-only mode, and a crop tap still answers", async ({ page, context }) => {
  test.setTimeout(60_000);
  await context.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("refused", "NotAllowedError"));
  });
  await page.goto("/app");
  await page.getByTestId("start").click();
  await skipStory(page);
  // The mic is disabled, visibly, while the app speaks (docs/03): wait for the prompt to finish.
  await expect(page.getByTestId("mic")).toHaveAttribute("aria-disabled", "false", { timeout: 15_000 });
  await page.getByTestId("mic").click();
  await page.getByTestId("mic-ok").click();
  await expect(page.getByTestId("tap-only")).toBeVisible();
  await expect(page.getByTestId("mic")).toHaveCount(0);
  await page.locator("button[data-crop]").nth(1).click();
  await expectAnswer(page);
});
