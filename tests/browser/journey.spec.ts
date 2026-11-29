import { expect, test } from "@playwright/test";

test("onboarding to plan to local impact ledger", async ({ page }) => {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Next" }).press("Enter");
  await page.getByLabel("Purifier").selectOption("hepa");
  await page.getByRole("button", { name: "Next" }).press("Enter");
  await page.getByRole("button", { name: "Save profile" }).press("Enter");
  await expect(page.getByRole("status")).toHaveText("Profile saved on this device.");
  await page.getByRole("link", { name: "Open plan" }).click();
  await page.getByRole("button", { name: "Generate plan" }).click();
  await expect(page.getByText("Demo data · deterministic plan")).toBeVisible();
  await page.getByRole("button", { name: "Mark done" }).first().click();
  await expect(page.getByRole("button", { name: "Recorded" })).toBeDisabled();
  await page.getByRole("link", { name: "Impact", exact: true }).click();
  await expect(page.getByText("Last 7 days")).toBeVisible();
  await page.getByRole("combobox", { name: "Commute mode" }).selectOption("metro");
  await expect(page.getByRole("row", { name: /Trip emissions/ })).toContainText(
    "1.04 kg CO₂e less",
  );
});

test("SSE answer is cited, persisted and can be cleared", async ({ page }) => {
  await page.goto("/ask");
  await page.getByRole("button", { name: "What is the AQI now?" }).click();
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText("Demo answer")).toBeVisible();
  await expect(page.getByRole("link", { name: "How this was computed" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "What is the AQI now?" })).toBeVisible();
  await page.getByRole("button", { name: "Clear history" }).click();
  await expect(page.getByRole("heading", { name: "What is the AQI now?" })).toHaveCount(0);
});

test("Hindi changes the interface and keeps the AQI; offline status is announced", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const reading = await page.locator(".breath strong").innerText();
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("आज आपकी हवा।");
  await expect(page.locator(".breath strong")).toHaveText(reading);
  await page.getByRole("button", { name: "English" }).click();
  await context.setOffline(true);
  await expect(page.getByText("You’re offline.", { exact: false })).toBeVisible();
});

test("plan changes hide the previous result until the new settings are submitted", async ({
  page,
}) => {
  await page.goto("/plan");
  await page.getByRole("button", { name: "Generate plan" }).click();
  await expect(page.getByText("Demo data · deterministic plan")).toBeVisible();
  await page.getByRole("combobox", { name: "City" }).selectOption("mumbai");
  await expect(page.getByRole("button", { name: "Mark done" })).toHaveCount(0);
  await page.getByRole("button", { name: "Generate plan" }).click();
  await expect(page.getByText("Demo data · deterministic plan")).toBeVisible();
});
