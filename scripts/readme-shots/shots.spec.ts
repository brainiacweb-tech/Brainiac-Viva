import { expect, test, type Page } from "@playwright/test";

/** Regenerates the README screenshots (docs/screenshots). Run: npx playwright test -c scripts/readme-shots */
const out = (n: string) => `docs/screenshots/${n}.png`;

async function settle(page: Page) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => {});
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(800);
}

test("desktop pages", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: "dark", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  await settle(page);
  await page.screenshot({ path: out("landing-desktop") });
  await page.goto("/demo");
  await settle(page);
  await page.screenshot({ path: out("demo-desktop") });
  await page.goto("/guide");
  await settle(page);
  await page.screenshot({ path: out("guide-desktop") });
  await ctx.close();
});

test("phone defense flow", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.accept());
  await page.goto("/");
  await settle(page);
  await page.screenshot({ path: out("landing-phone") });
  await page.goto("/demo");
  await settle(page);
  await page.getByRole("link", { name: /Start the demo defense/ }).or(page.getByRole("button", { name: /Start the demo defense/ })).first().click();
  await expect(page).toHaveURL(/\/demo\/live/);
  const box = page.getByPlaceholder(/Type your answer|Hold the mic/);
  await expect(box).toBeEditable({ timeout: 60_000 });
  await settle(page);
  await page.screenshot({ path: out("defense-phone") });
  await box.fill("I used design science research: I interviewed 12 residents and 2 assembly members, then built and tested the app.");
  await page.getByRole("button", { name: /Send answer/ }).click();
  await expect(box).toBeEditable({ timeout: 60_000 });
  await page.getByRole("button", { name: /End & get verdict/ }).click();
  await expect(page).toHaveURL(/\/demo\/verdict/, { timeout: 60_000 });
  await expect(page.getByText("/100")).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(2500);
  await settle(page);
  await page.screenshot({ path: out("verdict-phone") });
  await ctx.close();
});
