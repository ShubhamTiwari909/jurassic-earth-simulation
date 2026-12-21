import { test, expect, type Page } from "@playwright/test";

async function controls(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    let q: FrameRequestCallback[] = [],
      now = 0;
    window.requestAnimationFrame = (f) => q.push(f);
    Object.assign(window, {
      advance() {
        now = Math.max(now + 190, performance.now() + 190);
        const curr = q;
        q = [];
        curr.forEach((f) => f(now));
      },
    });
  });
  const ready = () =>
    page.waitForFunction(() => !!(window as any).diagnostics, undefined, {
      polling: 100,
    });
  const info = () => page.evaluate(() => (window as any).diagnostics());
  const run = async (n: number, key?: string) => {
    if (key) {
      await page.keyboard.down("Shift");
      await page.keyboard.down(key);
    }
    for (let i = 0; i < n; i++)
      await page.evaluate(() => (window as any).advance());
    if (key) {
      await page.keyboard.up(key);
      await page.keyboard.up("Shift");
    }
  };
  return { run, ready, info, errors };
}

test("follows a pedestrian into the aquarium and resumes their elevator ride", async ({
  page,
}, testInfo) => {
  const { run, ready, info, errors } = await controls(page);
  await page.goto("/?world=city&quality=low");
  await ready();
  await page.locator("#go").evaluate((el: HTMLElement) => el.click());
  await page.keyboard.press("m");
  await page
    .getByRole("button", { name: "Coral Aquarium", exact: true })
    .evaluate((el: HTMLElement) => el.click());
  const outside = await info();
  expect(outside.guests).toHaveLength(2);
  const rider = outside.guests[0];
  expect(rider.z).toBeGreaterThan(-23);
  await run(27, "w");
  const lobby = await info();
  expect(lobby.visit.key).toBe("reef");
  expect(lobby.elevation).toBeCloseTo(0, 2);
  expect(lobby.guests[0].id).toBe(rider.id);
  expect(lobby.guests[0].z).toBeLessThan(-23);
  await run(23);
  await page.screenshot({ path: testInfo.outputPath("reef-visit.jpg") });
  await run(9, "w");
  await run(24);
  const boarding = await info();
  expect(boarding.guests[0].stage).toBe("board");
  await page.screenshot({ path: testInfo.outputPath("boarding.jpg") });
  await run(22);
  expect((await info()).lift.to).toBe(0);
  await expect(page.getByText(/Lift held/)).toBeVisible();
  await run(3, "s");
  await run(9);
  const trip = await info();
  expect(trip.guests[0].y).toBeGreaterThan(0);
  expect(trip.guests[0].y).toBeLessThan(5.1);
  expect(trip.lift.to).toBe(1);
  expect(trip.elevation).toBeCloseTo(0, 2);
  await page.reload();
  await ready();
  expect((await info()).guests[0].y).toBeCloseTo(trip.guests[0].y, 4);
  await run(30);
  const upstairs = await info();
  expect(upstairs.guests[0].floor).toBe(1);
  expect(upstairs.guests[0].z).toBeGreaterThan(-39);
  expect(upstairs.guests[0].id).toBe(rider.id);
  expect(errors).toEqual([]);
});

test("a café visitor takes the stairs and continues the climb after refresh", async ({
  page,
}, testInfo) => {
  const { run, ready, info, errors } = await controls(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("wb-city"))
      localStorage.setItem(
        "wb-city",
        JSON.stringify({
          version: 1,
          p: {
            x: -25.65,
            z: -25.2,
            elevation: 0,
            time: 12,
            yaw: -0.42,
            pitch: 0.18,
          },
        }),
      );
  });
  await page.goto("/?world=city&quality=low");
  await ready();
  await page.locator("#go").evaluate((el: HTMLElement) => el.click());
  for (let i = 0; i < 26; i++) {
    await run(5);
    if ((await info()).guests[1].y > 1.65) break;
  }
  const mid = (await info()).guests[1];
  expect(mid.stage).toBe("ascend");
  expect(mid.y).toBeGreaterThan(1.65);
  expect(mid.y).toBeLessThan(2.3);
  await page.screenshot({ path: testInfo.outputPath("stair-visitor.jpg") });
  await page.reload();
  await ready();
  expect((await info()).guests[1].y).toBeCloseTo(mid.y, 4);
  await run(55);
  const finish = await info();
  expect(finish.guests[1].id).toBe(mid.id);
  expect(finish.guests[1].floor).toBe(1);
  expect(finish.guests[1].y).toBeCloseTo(5.1, 2);
  expect(finish.elevation).toBeCloseTo(0, 2);
  expect(errors).toEqual([]);
});
