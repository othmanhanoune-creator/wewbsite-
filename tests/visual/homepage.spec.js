const { test, expect } = require("@playwright/test");

test("homepage screenshot", async ({ page }) => {
  test.skip(!process.env.VISUAL_TEST_URL, "Set VISUAL_TEST_URL to a local or deployed page.");
  const response = await page.goto(process.env.VISUAL_TEST_URL, { waitUntil: "networkidle" });
  expect(response && response.ok(), "The visual test URL should return a successful HTTP response").toBeTruthy();
  await expect(page).toHaveScreenshot("homepage.png", {
    fullPage: true,
    animations: "disabled",
  });
});
