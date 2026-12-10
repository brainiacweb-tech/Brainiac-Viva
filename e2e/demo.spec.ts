import { expect, test } from "@playwright/test";

test("guest demo: landing → demo project → mock defense → verdict", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("/");
  await page.getByRole("link", { name: /Try the demo/ }).first().click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByText(/Flood Alerts in Kumasi/i).first()).toBeVisible();

  await page.getByRole("link", { name: /Start the demo defense/ }).or(page.getByRole("button", { name: /Start the demo defense/ })).first().click();
  await expect(page).toHaveURL(/\/demo\/live/);

  const box = page.getByPlaceholder(/Type your answer|Hold the mic/);
  await expect(box).toBeEditable({ timeout: 60_000 });
  await box.fill("I used design science research: I interviewed 12 residents and 2 assembly members, then built and tested the app.");
  await page.getByRole("button", { name: /Send answer/ }).click();
  await expect(box).toBeEditable({ timeout: 60_000 });

  await page.getByRole("button", { name: /End & get verdict/ }).click();
  await expect(page).toHaveURL(/\/demo\/verdict/, { timeout: 60_000 });
  await expect(page.getByText("/100")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByLabel(/^Grade [A-F]$/)).toBeVisible();
});
