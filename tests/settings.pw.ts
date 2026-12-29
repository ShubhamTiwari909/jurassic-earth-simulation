import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
async function enter(page: Page, query = "?quality=low&world=heat") {
  await page.goto("/" + query);
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
}
const settings = (page: Page) => page.locator("#options");
const open = async (page: Page) => {
  await page.locator("header .options").click();
  await expect(settings(page)).toBeVisible();
};
const play = <R>(page: Page, f: (g: any) => R) =>
  page.evaluate(`(${f})(window.heat.game)`) as Promise<Awaited<R>>;

test("changes a key, and the game, its prompts and the next visit follow", async ({
  page,
}) => {
  await enter(page);
  await open(page);
  await page.locator('[data-key="KeyW"]').click();
  await page.keyboard.press("i");
  await expect(page.locator('[data-key="KeyW"]')).toContainText("I");
  await page.locator('[data-key="KeyT"]').click();
  await page.keyboard.press("u");
  // The menu key stays where it is.
  await page.locator('[data-key="KeyE"]').click();
  await page.keyboard.press("m");
  await expect(settings(page)).toContainText("That key has a fixed job");
  await page.getByRole("button", { name: "Hard" }).click();
  await page.getByRole("button", { name: "Largest" }).click();
  await page.keyboard.press("Escape");
  await expect(settings(page)).toBeHidden();
  // Escape closed the settings only.
  await expect(page.locator("#go")).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-text", "2");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await page.locator("#go").click();
  await expect(page.locator("#phone")).toHaveText("U · Phone");
  const z = await play(page, (g) => g.player.z);
  await page.keyboard.down("w");
  await page.waitForTimeout(1200);
  await page.keyboard.up("w");
  expect(await play(page, (g) => g.player.z)).toBeCloseTo(z, 1);
  await page.keyboard.down("i");
  await expect
    .poll(() => play(page, (g) => g.player.z), { timeout: 30000 })
    .toBeLessThan(z - 1.5);
  await page.keyboard.up("i");
  await page.keyboard.press("u");
  await expect.poll(() => play(page, (g) => !!g.phone.open)).toBe(true);
});
test("saves to a file, and asks before a file replaces anything", async ({
  page,
}) => {
  await page.goto("/?quality=low");
  await page.evaluate(() => {
    localStorage.setItem("wb-heat", '{"cash":4321}');
    localStorage.setItem("other", "stays");
  });
  await enter(page);
  await open(page);
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Save to a file" }).click(),
  ]);
  const text = readFileSync((await file.path())!, "utf8");
  expect(JSON.parse(text).data["wb-heat"]).toContain("4321");
  expect(text).not.toContain("stays");
  await page.evaluate(() => localStorage.setItem("wb-heat", '{"cash":9}'));
  const input = page.locator('#options input[type="file"]'),
    give = (body: string) =>
      input.setInputFiles({
        name: "saves.json",
        mimeType: "application/json",
        buffer: Buffer.from(body),
      });
  await give('{"hello":1}');
  await expect(settings(page)).toContainText("This is not a save file");
  await give(text);
  await expect(page.locator(".sure")).toContainText("Crosstown Heat");
  await page.getByRole("button", { name: "Keep what I have" }).click();
  expect(await page.evaluate(() => localStorage.getItem("wb-heat"))).toBe(
    '{"cash":9}',
  );
  await give(text);
  await Promise.all([
    page.waitForEvent("load"),
    page.getByRole("button", { name: "Replace my saves" }).click(),
  ]);
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await expect.poll(() => play(page, (g) => g.player.cash)).toBe(4321);
  expect(await page.evaluate(() => localStorage.getItem("other"))).toBe(
    "stays",
  );
  // And the way back, as long as the tab is open.
  await open(page);
  await page.getByRole("button", { name: "Bring back the old ones" }).click();
  await expect(page.locator(".sure")).toBeVisible();
});
test("starts without a connection once it is kept on the device", async ({
  page,
  context,
  request,
}) => {
  // Only a build has the list of files.
  test.skip(!(await request.get("/offline.json")).ok(), "needs a build");
  await enter(page);
  await open(page);
  await page.locator("#keep").click();
  await expect(settings(page)).toContainText("The game is on this device", {
    timeout: 60000,
  });
  await context.setOffline(true);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await enter(page);
  await page.locator("#go").click();
  await expect(page.locator("#vitals")).toBeVisible();
  await enter(page, "?quality=low&world=race");
  await context.setOffline(false);
  await enter(page);
  await open(page);
  await page.getByRole("button", { name: "Remove it from this" }).click();
  await expect(page.locator("#keep")).toBeVisible();
  expect(await page.evaluate(() => caches.keys())).toEqual([]);
  expect(errors).toEqual([]);
});
test("measures the speed without touching the save", async ({ page }) => {
  await page.goto("/?quality=low");
  await page.evaluate(() => localStorage.setItem("wb-heat", '{"cash":77}'));
  await page.goto("/?world=heat&test=speed&fixedQuality&quality=low");
  await expect(page.locator("#bench")).toContainText("Street by day", {
    timeout: 60000,
  });
  await expect(page.locator("#bench")).toContainText("Over the roofs", {
    timeout: 90000,
  });
  await expect(page.locator("#bench pre")).toContainText(/Square.*\d+ FPS/, {
    timeout: 60000,
  });
  expect(await page.evaluate(() => localStorage.getItem("wb-heat"))).toBe(
    '{"cash":77}',
  );
  await page.getByRole("button", { name: "Back to the game" }).click();
  await expect(page).toHaveURL(/\?world=heat$/);
});
