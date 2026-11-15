import { expect, test } from "@playwright/test";

/**
 * Tap-path smoke test (Phase 0): tapping a crop shows a real answer from the database.
 * A price must carry market, date and source; if no real price exists, the app must say so.
 * Run against a running app with seeded reference data: `pnpm test:e2e` (BASE_URL for a deployed copy).
 */
test("tapping a crop shows its price with market, date and source, or says none is available", async ({ page }) => {
  await page.goto("/app");
  const first = page.locator("button[data-crop]").first();
  await expect(first).toBeVisible();
  await first.click();

  const answer = page.getByTestId("answer");
  await expect(answer).not.toHaveText(/भाव देख रहे हैं/, { timeout: 10_000 });

  const card = page.getByTestId("price-card");
  if (await card.count()) {
    await expect(card).toContainText("₹");
    await expect(page.getByTestId("price-meta")).toHaveText(/मंडी · .+ \(\d{4}-\d{2}-\d{2}\) · (सरकारी मंडी रिपोर्ट|टीम द्वारा दर्ज भाव)/);
  } else {
    await expect(answer).toContainText("भाव अभी उपलब्ध नहीं");
  }
});
