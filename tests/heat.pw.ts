import { test, expect, type Page } from "@playwright/test";
async function open(page: Page, save?: object) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Shader Error|WebGLProgram/.test(m.text())) errors.push(m.text());
  });
  if (save)
    await page.addInitScript((s) => {
      // Only before the first visit. A reload keeps what the game saved.
      if (!sessionStorage.getItem("set")) localStorage.setItem("wb-heat", s);
      sessionStorage.setItem("set", "1");
    }, JSON.stringify(save));
  await page.goto("/?quality=low&world=heat");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await page.locator("#go").click();
  await expect(page.locator("#vitals")).toBeVisible();
  return errors;
}
// Runs in the page with the game at hand.
const play = <R>(page: Page, f: (g: any, view: any) => R) =>
  page.evaluate(`(${f})(window.heat.game, window.heat.view)`) as Promise<
    Awaited<R>
  >;

test("opens from the front page, walks and starts the first job", async ({
  page,
}) => {
  await page.goto("/?quality=low");
  await page.locator('#worlds [data-mode="heat"]').click();
  await expect(page).toHaveURL(/world=heat/);
  const errors = await open(page);
  await expect(page.locator("#goal")).toContainText("Next job: Fresh Paint");
  const z = await play(page, (g) => g.player.z);
  await page.keyboard.down("w");
  await expect
    .poll(() => play(page, (g) => g.player.z), { timeout: 30000 })
    .toBeLessThan(z - 2);
  await page.keyboard.up("w");
  await play(page, (g) => g.place(-111.5, 88.5));
  await expect(page.locator("#ride")).toHaveText("E · Start “Fresh Paint”");
  await page.keyboard.press("e");
  await expect(page.locator("#headline")).toContainText("Fresh Paint");
  await expect(page.locator("#goal")).toContainText(/Take the yellow Zephyr/);
  await page.keyboard.press("Escape");
  await expect(page.locator("#abandon")).toBeVisible();
  await page.locator("#abandon").click();
  await expect(page.locator("#headline")).toContainText("Job failed");
  expect(errors).toEqual([]);
});
test("takes a car, gets chased and loses the police in a paint shop", async ({
  page,
}) => {
  const errors = await open(page, { cash: 500 });
  await play(page, (g) => {
    g.place(-133, 64.4);
    g.make({ model: 0, x: -131, z: 64.4 });
  });
  await expect(page.locator("#ride")).toContainText("Take the Solstice GT");
  await page.keyboard.press("e");
  await expect
    .poll(() => play(page, (g) => g.car?.model), { timeout: 20000 })
    .toBe(0);
  await play(page, (g) => g.law.raise(3, 0, 0));
  await expect(page.locator("#stars")).toHaveAttribute(
    "aria-label",
    "Wanted level 3 of 5",
  );
  await expect
    .poll(
      () => play(page, (g) => g.cars.some((c: any) => c.driver === "police")),
      { timeout: 40000 },
    )
    .toBe(true);
  await play(page, (g) => {
    for (const c of g.cars) if (c.driver === "police") c.x += 900;
    g.people.length = 0;
    g.place(-133, 64.4);
  });
  await expect(page.locator("#ride")).toContainText("Repair and respray");
  await page.keyboard.press("e");
  await expect(page.locator("#stars")).toHaveAttribute(
    "aria-label",
    "Not wanted",
  );
  expect(await play(page, (g) => g.player.cash)).toBe(350);
  expect(errors).toEqual([]);
});
test("buys a gun, shoots and keeps both after a reload", async ({ page }) => {
  const errors = await open(page, { cash: 1500, done: 2 });
  await play(page, (g) => g.place(-233, 84));
  await expect(page.locator("#shop")).toBeVisible();
  await page.keyboard.press("3");
  await expect(page.locator("#vitals")).toContainText("Carbine 30 / 150");
  await play(page, (g, view) => {
    g.place(100, -240);
    view(0, 0);
    g.person("crew", 100, -252, { hp: 9000, state: "post", post: undefined });
  });
  await expect(page.locator("#shop")).toBeHidden();
  await page.keyboard.down("f");
  await expect
    .poll(() => play(page, (g) => g.mag[1]), { timeout: 30000 })
    .toBeLessThan(28);
  await page.keyboard.up("f");
  await page.keyboard.press("Escape");
  await expect(page.locator("#record")).toContainText("Jobs 2 / 20");
  await page.reload();
  await expect(page.locator("#go")).toHaveText("Continue", { timeout: 60000 });
  expect(
    await play(page, (g) => [g.owned.has(1), g.player.cash, g.progress]),
  ).toEqual([true, 300, 2]);
  await page.goto("/?quality=low");
  await expect(page.locator('#worlds [data-mode="heat"] em')).toHaveText(
    "Jobs 2 of 20",
  );
  expect(errors).toEqual([]);
});
test("guards of the base sound the alarm, and the arrest ends at the station", async ({
  page,
}) => {
  const errors = await open(page);
  await play(page, (g) => g.place(446, 326));
  await expect(page.locator("#stars")).toHaveAttribute(
    "aria-label",
    /Wanted level [45]/,
    { timeout: 40000 },
  );
  await play(page, (g) => {
    g.player.hp = 1;
  });
  await expect(page.locator("#headline")).toContainText("Knocked out", {
    timeout: 60000,
  });
  await expect
    .poll(() => play(page, (g) => [g.player.x, g.law.stars]), {
      timeout: 60000,
    })
    .toEqual([211.5, 0]);
  expect(errors).toEqual([]);
});
test("steals the tank and flies the helicopter", async ({ page }) => {
  const errors = await open(page);
  await play(page, (g) => {
    g.place(103.4, -240);
    g.make({ kind: "tank", x: 100, z: -240 });
  });
  await expect(page.locator("#ride")).toContainText("Take the tank");
  await page.keyboard.press("e");
  await expect(page.locator("#vitals")).toContainText("Cannon");
  await page.keyboard.down("w");
  await expect
    .poll(() => play(page, (g) => g.car.z), { timeout: 40000 })
    .toBeLessThan(-243);
  await page.keyboard.up("w");
  await play(page, (g) => {
    g.car.v.speed = 0;
    g.action().run();
    g.place(103, 178);
    g.make({ kind: "heli", x: 100, z: 178 });
  });
  await expect(page.locator("#ride")).toContainText("Take the helicopter");
  await page.keyboard.press("e");
  await page.keyboard.down("Space");
  await expect
    .poll(() => play(page, (g) => g.car?.y ?? 0), { timeout: 40000 })
    .toBeGreaterThan(4);
  await page.keyboard.up("Space");
  expect(errors).toEqual([]);
});
test("plays with fingers", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
      baseURL,
      hasTouch: true,
      isMobile: true,
      viewport: { width: 740, height: 360 },
    }),
    page = await context.newPage(),
    errors = await open(page);
  for (const id of ["walk", "shoot", "jump", "duck", "sights", "reload"])
    await expect(page.locator("#" + id)).toBeVisible();
  // Nothing covers anything else.
  await play(page, (g) => g.law.raise(1, 0, 0));
  for (const viewport of [
    { width: 390, height: 780 },
    { width: 740, height: 360 },
  ]) {
    await page.setViewportSize(viewport);
    await play(page, (g) => {
      g.place(-111.5, 88.5);
      g.people.length = 0;
    });
    await expect(page.locator("#ride")).toBeVisible();
    await page.waitForTimeout(500);
    const boxes = await page.evaluate(() =>
      "walk shoot jump duck sights reload ride goal stars vitals meters"
        .split(" ")
        .map((id) => {
          const { x, y, right, bottom } = document
            .getElementById(id)!
            .getBoundingClientRect();
          return { id, x, y, right, bottom };
        }),
    );
    for (const a of boxes)
      for (const b of boxes)
        if (a.id < b.id)
          expect(
            a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom,
            a.id + " over " + b.id + " at " + viewport.width,
          ).toBe(false);
  }
  await page.locator("#duck").tap();
  await expect
    .poll(() => play(page, (g) => g.player.crouch), { timeout: 20000 })
    .toBe(true);
  await play(page, (g) => {
    g.place(100, 178);
    g.make({ kind: "heli", x: 97, z: 178 });
  });
  await expect(page.locator("#ride")).toHaveText("Take the helicopter");
  await page.locator("#ride").tap();
  await expect(page.locator("#jump")).toHaveText("Up");
  await expect(page.locator("#duck")).toHaveText("Down");
  await expect(page.locator("#sights")).toBeHidden();
  const box = (await page.locator("#jump").boundingBox())!,
    finger = await context.newCDPSession(page);
  await finger.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await expect
    .poll(() => play(page, (g) => g.car.y), { timeout: 40000 })
    .toBeGreaterThan(2);
  expect(errors).toEqual([]);
  await context.close();
});
test("shows whose streets these are and pays respect to a gang", async ({
  page,
}) => {
  const errors = await open(page, { cash: 300 });
  await expect(page.locator("#hood")).toBeHidden();
  // The ring of Rust Street, away from the court.
  await play(page, (g) => g.place(-258, -151));
  await expect(page.locator("#hood")).toContainText("Rust Street");
  await expect(page.locator("#hood")).toContainText("neutral");
  await expect(page.locator("#ride")).toContainText("Pay respect to");
  await page.keyboard.press("e");
  await expect.poll(() => play(page, (g) => g.player.cash)).toBe(50);
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("wb-heat")!).standing?.[0],
      ),
    )
    .toBe(10);
  // Into the sea, where no gun works.
  await play(page, (g) => g.place(-740, 60));
  await expect
    .poll(() => play(page, (g) => g.player.swim), { timeout: 30000 })
    .toBe(true);
  expect(errors).toEqual([]);
});
test("starts a war for a hood, takes it and collects its money", async ({
  page,
}) => {
  const errors = await open(page, { cash: 0 });
  await play(page, (g) => {
    g.place(-258, -151);
    g.turf.start(0, 0, false);
  });
  await expect(page.locator("#headline")).toContainText("War for Rust Street");
  await expect(page.locator("#goal")).toContainText("Wave 1 of 3");
  // Beats everybody until the hood changes hands.
  await expect
    .poll(
      () =>
        play(page, (g) => {
          g.player.hp = 100;
          for (const q of g.people.slice())
            if (q.gang === 0 && q.state !== "down")
              g.blast(q.x, q.y + 1, q.z, 200, 1, true);
          return g.turf.owner[0];
        }),
      { timeout: 90000 },
    )
    .toBe(4);
  await expect(page.locator("#hood")).toContainText("Your crew");
  await play(page, (g) => {
    g.player.hp = 100;
    g.turf.till[0] = 120;
    g.place(-258, -151);
  });
  await expect(page.locator("#ride")).toContainText("Collect");
  await page.keyboard.press("e");
  await expect
    .poll(() => play(page, (g) => g.player.cash))
    .toBeGreaterThanOrEqual(720);
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("wb-heat")!).turf?.owner[0],
      ),
    )
    .toBe(4);
  expect(errors).toEqual([]);
});
test("a tap between two slow frames still fires", async ({ page }) => {
  await open(page);
  const before = await play(page, (g) => g.mag[0]);
  // Down and up again within one task, so that no frame can lie between.
  await page.evaluate(() => {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { code: "KeyF" }));
  });
  await expect.poll(() => play(page, (g) => g.mag[0])).toBe(before - 1);
});
test("recruits a friend who follows an order and is there again later", async ({
  page,
}) => {
  const errors = await open(page, {
    cash: 80,
    squad: { respect: 12, names: [] },
  });
  await expect(page.locator("#crew")).toBeHidden();
  // Two people wait at the safe house.
  await play(page, (g) => {
    const q = g.people.find((q: { tag?: string }) => q.tag === "home");
    g.place(q.x, q.z + 1.2);
  });
  await expect(page.locator("#ride")).toContainText("Recruit");
  await page.keyboard.press("e");
  await expect(page.locator("#crew")).toContainText("Follow");
  await page.keyboard.press("x");
  await expect(page.locator("#crew")).toContainText("Hold");
  await page.keyboard.press("Escape");
  await expect(page.locator("#go")).toBeVisible();
  const name = await play(page, (g) => g.squad.mates[0].mate);
  await page.reload();
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#crew")).toContainText("Follow");
  expect(await play(page, (g) => g.squad.mates[0].mate)).toBe(name);
  expect(errors).toEqual([]);
});
test("turns the page of the counter, looks through the scope and rolls", async ({
  page,
}) => {
  const errors = await open(page, {
    cash: 1000,
    guns: [3],
    reserve: [0, 0, 0, 30],
  });
  await play(page, (g) => g.place(-233, 84));
  await expect(page.locator("#shop")).toContainText("SMG");
  await page.keyboard.press("8");
  await expect(page.locator("#shop")).toContainText("Sticky bombs");
  await page.keyboard.press("4");
  await expect(page.locator("#vitals")).toContainText("Sticky bombs 5");
  await play(page, (g, view) => {
    g.place(100, -240);
    view(0, -0.6);
  });
  await expect(page.locator("#shop")).toBeHidden();
  // A bomb waits on the road until the key.
  await page.keyboard.press("f");
  await expect(page.locator("#trigger")).toBeVisible({ timeout: 30000 });
  await play(page, (g) => g.place(100, -200));
  await page.keyboard.press("g");
  await expect(page.locator("#trigger")).toBeHidden();
  await page.keyboard.press("5");
  await expect(page.locator("#vitals")).toContainText("Marksman");
  await expect(page.locator("#scope")).toBeHidden();
  await page.mouse.down({ button: "right" });
  await expect(page.locator("#scope")).toBeVisible();
  await page.mouse.up({ button: "right" });
  await expect(page.locator("#scope")).toBeHidden();
  const z = await play(page, (g) => g.player.z);
  await page.keyboard.press("v");
  await expect
    .poll(() => play(page, (g) => g.player.z), { timeout: 30000 })
    .toBeLessThan(z - 2);
  expect(errors).toEqual([]);
});

test("a hunt: road block, badge, new clothes and a skipped job", async ({
  page,
}) => {
  const errors = await open(page, { cash: 200 });
  const stars = page.locator("#stars");
  await play(page, (g) => {
    g.place(-188.5, 108);
    g.law.raise(4, 0, 0);
    // A block with spikes, a van and the light of a helicopter at night.
    g.hunters.blocks.push({
      x: -196,
      z: 90,
      vertical: true,
      w: 5,
      dir: -1,
      along: 90,
      age: 0,
      passed: false,
    });
    g.make({ x: -201, z: 90, model: 8, driver: "police", hold: true, hp: 90 });
    g.make({ x: -204, z: 104, model: 1, van: true, driver: "police" });
    g.make({ kind: "heli", driver: "police", crew: 1, x: -180, y: 34, z: 80 });
    (window as any).heat.clock = 530;
  });
  await expect(stars).toHaveAttribute("aria-label", "Wanted level 4 of 5");
  await page.screenshot({ path: "test-results/hunt.png" });
  // Keeps everybody away for the rest.
  await play(page, (g) => {
    g.people.length = g.cars.length = 0;
    g.law.clear();
    g.law.raise(1, 0, 0);
    g.place(-188.5, 111.5);
  });
  await expect(stars).toHaveAttribute("aria-label", "Not wanted");
  await play(page, (g) => g.place(-67, 84));
  await expect(page.locator("#ride")).toHaveText("E · New clothes · 60");
  await page.keyboard.press("e");
  await expect(page.locator("output")).toContainText("Palm shirt");
  expect(await play(page, (g) => g.outfit)).toBe(1);
  await play(page, (g) => {
    for (let i = 0; i < 3; i++) {
      g.begin();
      g.abandon();
    }
  });
  await page.keyboard.press("Escape");
  await page.locator("#skip").click();
  await expect(page.locator("#skip")).toBeHidden();
  await expect(page.locator("#record")).toContainText("Jobs 1 /");
  expect(errors).toEqual([]);
});

test("air and sea: a boat, a plane, a ring and a missile", async ({ page }) => {
  const errors = await open(page, {});
  const vitals = page.locator("#vitals");
  // From the pier into a boat and out to sea.
  await play(page, (g) => g.place(-784, 168.6));
  await expect(page.locator("#ride")).toHaveText(
    "E · Take the Riptide speedboat",
  );
  await page.keyboard.press("e");
  await page.keyboard.down("w");
  await expect
    .poll(() => play(page, (g) => g.car?.v.speed ?? 0))
    .toBeGreaterThan(6);
  await page.screenshot({ path: "test-results/boat.png" });
  await page.keyboard.up("w");
  // A plane over the island, straight through the first ring.
  await play(page, (g) => {
    g.action()!.run();
    g.place(-1450, -360, 34);
    const c = g.make({
      kind: "plane",
      craft: "prop",
      x: -1450,
      z: -360,
      y: 34,
    });
    g.action()!.run();
    c.v.speed = 40;
    (window as any).heat.view(0, 0);
  });
  await expect(vitals).toContainText("Machine gun");
  await expect(vitals).toContainText("m up");
  await expect(page.locator("#goal")).toContainText("Island circuit · ring", {
    timeout: 60000,
  });
  await expect(page.locator(".unlock")).toContainText("Wheels up");
  // A jet locks on to another one and is warned of a missile.
  await play(page, (g) => {
    g.action()!.run();
    g.place(-1000, 300, 120);
    g.cars.length = 0;
    const c = g.make({
      kind: "plane",
      craft: "jet",
      x: -1000,
      z: 300,
      y: 120,
      hp: 9e4,
    });
    g.action()!.run();
    c.v.speed = 60;
    g.law.raise(4, -1000, 300);
    const foe = g.make({
      kind: "plane",
      craft: "jet",
      driver: "army",
      crew: 1,
      x: -1000,
      y: 125,
      z: 140,
      hp: 9e4,
    });
    foe.v.speed = 70;
    g.shells.push({
      x: -1000,
      y: 120,
      z: 400,
      vx: 0,
      vy: 0,
      vz: -70,
      kind: "rocket",
      fuse: 9,
      mine: false,
      prey: c,
    });
  });
  await expect(page.locator("#lock")).toBeVisible();
  await expect(page.locator("#outbreak")).toHaveClass(/chased/);
  await expect(vitals).toContainText("Missiles · locked");
  await page.screenshot({ path: "test-results/jet.png" });
  await page.keyboard.press("g");
  await expect.poll(() => play(page, (g) => g.sky.flares)).toBe(2);
  expect(errors).toEqual([]);
});
test("plans a heist, watches the talk and slips into the bank", async ({
  page,
}) => {
  const errors = await open(page, {
    done: 3,
    heists: 2,
    guns: [1],
    reserve: [0, 60],
  });
  // The table shows up once three jobs are done.
  await play(page, (g) => g.place(-111.5, 111.5));
  await expect(page.locator("#ride")).toHaveText("E · Start “Harbour Mutual”");
  const rows = page.locator("#shop button:visible");
  await expect(rows).toHaveCount(4);
  await page.keyboard.press("1");
  await expect(rows.first()).toContainText("Loud");
  await page.keyboard.press("1");
  await expect(rows.first()).toContainText("Quiet");
  await page.keyboard.press("2");
  await expect(rows.nth(1)).toHaveClass(/picked/);
  await page.keyboard.press("e");
  await expect(page.locator("#headline")).toContainText("Tomas is in");
  await play(page, (g) => g.place(50, -117));
  const talk = page.locator("#scene");
  await expect(talk).toBeVisible();
  const line = await talk.textContent();
  await page.screenshot({ path: "test-results/heist.png" });
  await page.keyboard.press("e");
  await expect(talk).not.toHaveText(line!);
  await page.keyboard.press("Enter");
  await expect(talk).toBeHidden();
  await expect(page.locator("#goal")).toContainText("Slip in through the back");
  // Somebody inside turns round: the plan is off.
  await play(page, (g) => g.place(50, -139));
  await expect.poll(() => play(page, (g) => g.job.loud)).toBe(true);
  await expect(page.locator("#stars")).toBeVisible();
  expect(errors).toEqual([]);
});

test("buys the cab firm, takes its money and drives a passenger", async ({
  page,
}) => {
  const errors = await open(page, { cash: 3100 });
  const label = page.locator("#ride"),
    rows = page.locator("#shop button:visible");
  await play(page, (g) => g.place(273.2, 122));
  await expect(label).toHaveText("E · Buy Magpie Cabs · 3,000");
  await expect(rows).toHaveCount(0);
  await page.keyboard.press("e");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText("Late for Life");
  // It earns while the game runs.
  await expect(label).toHaveText(/Collect \d+ credits/, { timeout: 20000 });
  await page.keyboard.press("1");
  await expect
    .poll(() => play(page, (g) => g.player.cash))
    .toBeGreaterThan(100);
  await page.keyboard.press("3");
  await expect(page.locator("#goal")).toContainText("Take one of the cabs");
  await play(page, (g) => g.place(257.4, 117));
  await expect(label).toHaveText("E · Take the City cab");
  await page.keyboard.press("e");
  await expect(page.locator("#goal")).toContainText("Pick up");
  await play(page, (g) => {
    const { pick } = g.stage();
    g.place(pick.x - 6.7, pick.z);
    g.car.v.speed = 0;
  });
  await expect(page.locator("#goal")).toContainText("to the marker", {
    timeout: 20000,
  });
  await page.screenshot({ path: "test-results/cab.png" });
  // The firm is still there after a reload.
  await page.reload();
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  expect(await play(page, (g) => [...g.estate.owned])).toEqual(["cabs"]);
  expect(errors).toEqual([]);
});

test("sets a mark on the phone map, takes a photo and calls a cab", async ({
  page,
}) => {
  const errors = await open(page, { cash: 500 });
  const rows = page.locator("#shop button:visible"),
    map = page.locator("#cityMap");
  await play(page, (g) => g.place(-188.5, 40));
  await page.keyboard.press("t");
  await expect(rows).toHaveCount(8);
  await page.keyboard.press("1");
  await expect(map).toBeVisible();
  // The city waits while the map is open.
  const time = await play(page, (g) => g.time);
  await page.waitForTimeout(400);
  expect(await play(page, (g) => g.time)).toBe(time);
  await expect(map.locator("li").first()).toHaveText(/Story jobs0 \/ 20/);
  const box = (await map.locator("canvas").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.2);
  await expect(map.locator("p")).toHaveText(/Mark set · \d/);
  await page.screenshot({ path: "test-results/city-map.png" });
  await page.keyboard.press("Escape");
  await expect(map).toBeHidden();
  await expect(page.locator("main")).toBeHidden();
  await expect(page.locator("#goal")).toContainText("Your mark");
  await page.keyboard.press("t");
  await page.keyboard.press("2");
  const photo = page.locator("#photo");
  await expect(photo).toBeVisible();
  await expect(page.locator("#vitals")).toBeHidden();
  const [saved] = await Promise.all([
    page.waitForEvent("download"),
    photo.getByRole("button", { name: "Take photo" }).click(),
  ]);
  expect(saved.suggestedFilename()).toMatch(/\.(png|jpe?g)$/);
  await page.keyboard.press("Escape");
  await expect(photo).toBeHidden();
  await expect(page.locator("#vitals")).toBeVisible();
  // The cab drives to the mark.
  await page.keyboard.press("t");
  await page.keyboard.press("3");
  await expect(rows.first()).toContainText("Odile");
  await page.keyboard.press("1");
  await expect
    .poll(() => play(page, (g) => g.player.x), { timeout: 20000 })
    .toBeGreaterThan(100);
  expect(errors).toEqual([]);
});

test("starts the fire calls and puts a fire out", async ({ page }) => {
  const errors = await open(page, { cash: 500 });
  await play(page, (g) => {
    g.place(249, -166);
  });
  await expect(page.locator("#ride")).toHaveText(/E · .*[Ff]ire engine/);
  await page.keyboard.press("e");
  const row = page.locator("#shop button:visible").first();
  await expect(row).toContainText("Start: Fire calls");
  await page.keyboard.press("1");
  await expect(page.locator("#goal")).toContainText("Put out the fire");
  await play(page, (g, view) => {
    const q = g.stage().douse[0];
    g.place(q.x - 9, q.z + 9);
    g.car.v.speed = 0;
    view(-0.78, -0.2);
  });
  await page.keyboard.down("f");
  await expect
    .poll(() => play(page, (g) => g.job.heat[0]), { timeout: 20000 })
    .toBeLessThanOrEqual(0);
  await page.screenshot({ path: "test-results/fire.png" });
  await page.keyboard.up("f");
  expect(errors).toEqual([]);
});

test("draws rain and night without a broken shader", async ({ page }) => {
  const errors = await open(page, { done: 1 });
  for (const time of [345, 530]) {
    await page.evaluate(`window.heat.clock = ${time}`);
    await page.waitForTimeout(2500);
  }
  expect(errors).toEqual([]);
});
test("goes on from a checkpoint, and plays the car radio", async ({ page }) => {
  const errors = await open(page, { done: 2, step: 2 });
  await play(page, (g) => g.place(-88.5, -88.5));
  await expect(page.locator("#ride")).toHaveText("E · Start “Loud Neighbours”");
  await page.keyboard.press("e");
  await expect(page.locator("#goal")).toContainText("Pick up the flight case");
  // Somewhere without a marker of its own.
  await play(page, (g) => g.place(-20, -88.5));
  await page.keyboard.press("Escape");
  await page.locator("#abandon").click();
  await expect(page.locator("#ride")).toContainText(
    "Try “Loud Neighbours” again",
  );
  const dial = page.locator("#dial");
  await expect(dial).toBeHidden();
  await play(page, (g) => {
    g.make({ x: g.player.x + 2, z: g.player.z, model: 0, yaw: 0 });
    g.action().run();
  });
  await expect(dial).toHaveText("B · Radio: Pulsar FM");
  await page.keyboard.press("b");
  await expect(dial).toHaveText("B · Radio: Neon Coast");
  expect(errors).toEqual([]);
});

test("shows the skills on the phone and celebrates a level", async ({
  page,
}) => {
  const errors = await open(page, { skills: [29.9, 0, 0, 0, 0] });
  await page.keyboard.press("t");
  await page.keyboard.press("5");
  await expect(page.locator("#shop")).toContainText("Level 0 · 99 %");
  await page.keyboard.press("t");
  await play(page, (g) => g.skill.grow(0, 1));
  await expect(page.locator("#headline")).toContainText("Driving · level 1");
  await play(page, (g) => g.place(-632, 40));
  await expect(page.locator("#ride")).toHaveText("E · Work out");
  expect(errors).toEqual([]);
});

test("tunes a car at Quick coat and races it on the strip", async ({
  page,
}) => {
  const errors = await open(page, { cash: 3000 });
  await play(page, (g) => {
    g.cars.length = 0;
    g.place(-133, 61.2);
    g.make({ x: -133, z: 64.4, model: 0 });
  });
  await page.keyboard.press("e");
  const rows = page.locator("#shop button:visible");
  await expect(rows.first()).toContainText("Engine");
  await page.keyboard.press("1");
  await expect(rows.first()).toContainText("1 of 3");
  await page.keyboard.press("6");
  await expect(rows.nth(1)).toContainText("Cyan glow");
  await page.keyboard.press("2");
  await expect(rows.nth(1)).toContainText("On the car");
  await page.waitForTimeout(300);
  await play(page, (g) => g.place(-195, 205));
  await expect(page.locator("#ride")).toHaveText(/Drag: Pilar’s cousin · 50/);
  await page.keyboard.press("e");
  await expect(page.locator("#goal")).toContainText("Pilar’s cousin");
  expect(await play(page, (g) => g.player.cash)).toBe(3000 - 400 - 300 - 50);
  expect(errors).toEqual([]);
});

test("asks for a decision in the story and plays a job once more", async ({
  page,
}) => {
  const errors = await open(page, { done: 15, cash: 0, medals: [3, 2] });
  await play(page, (g) => {
    g.place(-388.5, 211.5);
    g.begin();
    g.film.next(true);
  });
  await expect(page.locator("#goal")).toContainText("Stop the car");
  await play(page, (g) => {
    for (const c of g.cars) if (c.tag === "book") c.burning = 0.1;
  });
  const rows = page.locator("#shop button:visible");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("Give it to Ines");
  await page.keyboard.press("2");
  await expect(rows).toHaveCount(0);
  expect(await play(page, (g) => [g.player.cash, g.paths.ledger])).toEqual([
    3000, 1,
  ]);
  await play(page, (g) => g.abandon());
  await page.keyboard.press("t");
  await expect(rows.nth(5)).toContainText("15 of 20");
  await page.keyboard.press("6");
  await expect(rows).toHaveCount(6);
  await page.keyboard.press("1");
  await expect(rows.first()).toContainText("Gold · gold:");
  await page.keyboard.press("1");
  await expect(rows).toHaveCount(0);
  expect(await play(page, (g) => [g.job!.replay, g.progress])).toEqual([0, 15]);
  expect(errors).toEqual([]);
});

test("meets a stranger, opens the old map and photographs a sight", async ({
  page,
}) => {
  const errors = await open(page, { cash: 0 });
  await play(page, (g) => g.place(-211.5, 290.2));
  await expect(page.locator("#ride")).toHaveText(/Talk to Quill/);
  await page.keyboard.press("e");
  await expect(page.locator("#scene")).toContainText("I count the parrots");
  await page.keyboard.press("Enter");
  await expect(page.locator("#goal")).toContainText("five green feathers");
  await play(page, (g) => g.abandon());
  const rows = page.locator("#shop button:visible"),
    map = page.locator("#cityMap");
  await page.keyboard.press("t");
  await page.keyboard.press("7");
  await expect(rows).toHaveCount(5);
  await page.keyboard.press("2");
  await expect(map.locator("h2")).toHaveText("Treasure map 1 of 6");
  await expect(map.locator("li")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(map).toBeHidden();
  // The photo looks where the player looks.
  await play(page, (g) => g.place(-133, 96));
  await page.evaluate(() =>
    (
      window as unknown as { heat: { view(y: number, p: number): void } }
    ).heat.view(0, 0),
  );
  await page.waitForTimeout(900);
  await page.keyboard.press("t");
  await page.keyboard.press("2");
  await Promise.all([
    page.waitForEvent("download"),
    page.locator("#photo").getByRole("button", { name: "Take photo" }).click(),
  ]);
  await expect(page.locator("#photo [role=status]")).toHaveText(
    "Quick coat · +150",
  );
  expect(errors).toEqual([]);
});
test("solves a case at the police desk and closes a road on patrol", async ({
  page,
}) => {
  const errors = await open(page, { cash: 0 });
  await play(page, (g) => g.place(-211.5, -76));
  const rows = page.locator("#shop button:visible");
  await expect(rows).toHaveCount(7);
  await expect(rows.nth(1)).toContainText("Sealed file");
  await page.keyboard.press("1");
  await expect(page.locator("#scene")).toContainText("A cake is missing");
  await page.keyboard.press("Enter");
  await play(page, (g) => g.place(-311.5, 111.5));
  await expect(page.locator("#ride")).toHaveText(/Look closer/);
  await page.keyboard.press("e");
  await expect(page.locator("output")).toContainText("Clue 1");
  await play(page, (g) => [1, 2].forEach((i) => g.job!.got.add(i)));
  await expect(page.locator("#shop")).toHaveAttribute("data-ask", /green wool/);
  await expect(rows).toHaveCount(3);
  // A wrong name first, then the right one.
  await page.keyboard.press("1");
  await expect(page.locator("output")).toContainText("somewhere else");
  await page.keyboard.press("3");
  await expect(page.locator("#goal")).toContainText("Pim");
  await play(page, (g) => g.abandon());
  await play(page, (g) => {
    g.make({ x: 104.6, z: -240, model: 8, hp: 900 });
    g.place(104.6, -236.6);
  });
  await expect(page.locator("#ride")).toHaveText(/Take the/);
  await page.keyboard.press("e");
  await expect(rows.first()).toContainText("Patrol calls");
  await page.keyboard.press("1");
  await expect.poll(() => play(page, (g) => g.roads)).toBe(1);
  // They start anywhere in the city. A road closes up to 260 m away.
  await play(page, (g) => {
    const c = g.cars.find((c: any) => c.tag === "suspect");
    Object.assign(c, { x: g.player.x, z: g.player.z - 60 });
  });
  await page.keyboard.press("g");
  await expect.poll(() => play(page, (g) => g.roads)).toBe(0);
  expect(errors).toEqual([]);
});
test("drives out to the country, fishes, races and climbs the summit", async ({
  page,
}) => {
  const errors = await open(page, { cash: 200 });
  const map = page.locator("#cityMap");
  await play(page, (g) => g.place(1470, -176, -0.2));
  await expect(page.locator("#ride")).toHaveText(/Cast a line/);
  await page.keyboard.press("e");
  await expect(page.locator("#goal")).toContainText("Wait for a bite");
  await expect(page.locator("#ride")).toHaveText(/Wait for a bite/);
  // The map opens on the page where the player is.
  await page.keyboard.press("t");
  await page.keyboard.press("1");
  await expect(map.locator(".swap")).toHaveText("Show the city");
  await expect(map.locator("ul")).toContainText("Kinds of fish");
  await page.screenshot({ path: "test-results/country-map.png" });
  await map.locator(".swap").click();
  await expect(map.locator(".swap")).toHaveText("Show the country");
  await page.keyboard.press("Escape");
  await expect(map).toBeHidden();
  // A timed run needs a car at its start.
  await play(page, (g) => {
    g.land.reset();
    g.place(1690, 3);
    g.make({ x: 1690, z: 0, yaw: -1.57, model: 0 });
  });
  await expect(page.locator("#ride")).toHaveText(/Take the/);
  await page.keyboard.press("e");
  await expect(page.locator("#ride")).toHaveText(/Once Around the Lake/);
  await page.keyboard.press("e");
  await expect(page.locator("#goal")).toContainText("gate 1 of 11");
  await page.reload();
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await page.locator("#go").click();
  await play(page, (g) => g.place(1950, 330));
  await expect(page.locator("#headline")).toContainText("The Summit");
  await expect
    .poll(() => play(page, (g) => [g.land.peak, g.player.y > 40]))
    .toEqual([true, true]);
  // What was found is still there after a reload.
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  expect(await play(page, (g) => g.land.peak)).toBe(true);
  expect(errors).toEqual([]);
});
test("reads the paper, hears the news and hangs up a photo", async ({
  page,
}) => {
  const errors = await open(page, {
    cash: 100,
    estate: { owned: ["loft"], home: "loft" },
  });
  const sheet = page.locator("#sheet"),
    rows = page.locator("#shop button:visible");
  await play(page, (g) => {
    g.talk.print({
      head: "Goose elected",
      line: "It won by a mile.",
      tone: "good",
    });
    g.place(-89.8, 125.6);
  });
  await expect(page.locator("#ride")).toHaveText(/Read the paper/);
  await page.keyboard.press("e");
  await expect(sheet.locator("h3")).toHaveText("Goose elected");
  await page.screenshot({ path: "test-results/paper.png" });
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.locator("main")).toBeHidden();
  // The same story on the radio of a car.
  await play(page, (g) => {
    g.place(-100, 150);
    g.make({ x: -103, z: 150, model: 0 });
  });
  await expect(page.locator("#ride")).toHaveText(/Take the/);
  await page.keyboard.press("e");
  await expect(page.locator("#wire")).toContainText("It won by a mile", {
    timeout: 20000,
  });
  // A photo hangs at home at once.
  await page.keyboard.press("t");
  await page.keyboard.press("2");
  await Promise.all([
    page.waitForEvent("download"),
    page.locator("#photo").getByRole("button", { name: "Take photo" }).click(),
  ]);
  await page.keyboard.press("Escape");
  await play(page, (g) => {
    g.action()?.run();
    g.place(-488.5, -188.5);
  });
  await expect(rows).toHaveCount(3, { timeout: 15000 });
  await page.keyboard.press("1");
  await expect(sheet.locator("figure")).toHaveCount(1);
  // A sight in the picture gives it its name.
  await expect(sheet.locator("figcaption")).toHaveText("Quick coat");
  await page.reload();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("wb-wall")!)),
  ).toHaveLength(1);
  expect(errors).toEqual([]);
});
test("shows the week and the ghost, replays and saves a clip", async ({
  page,
}) => {
  const errors = await open(page, { cash: 100 });
  const rows = page.locator("#shop button:visible"),
    replay = page.locator("#replay");
  await play(page, (g) => {
    g.place(-100, 150);
    g.make({ x: -103, z: 150, model: 0 });
  });
  await expect(page.locator("#ride")).toHaveText(/Take the/);
  await page.keyboard.press("e");
  await page.keyboard.down("w");
  await page.waitForTimeout(3000);
  await page.keyboard.up("w");
  await page.keyboard.press("t");
  await page.keyboard.press("4");
  await expect(rows).toHaveCount(8);
  await page.keyboard.press("1");
  await expect(rows).toHaveCount(7);
  await expect(rows.nth(5)).toContainText("This week");
  await page.keyboard.press("6");
  await expect(rows.nth(5)).toContainText("Last week");
  await page.keyboard.press("7");
  await page.keyboard.press("2");
  await expect(rows.nth(3)).toContainText("Drives along");
  await page.keyboard.press("4");
  await expect(rows.nth(3)).toContainText("Stays away");
  await page.keyboard.press("t");
  // The camera of the phone looks back.
  await page.keyboard.press("t");
  await page.keyboard.press("2");
  const now = await play(page, (g) => [g.player.x, g.player.z, g.time]);
  await page.locator("#photo").getByRole("button", { name: "Replay" }).click();
  await expect(replay).toBeVisible();
  await expect(page.locator("#photo")).toBeHidden();
  await page.waitForTimeout(700);
  await page.screenshot({ path: "test-results/replay.png" });
  const save = replay.getByRole("button", { name: "Save clip" });
  if (await save.isVisible()) {
    const [film] = await Promise.all([
      page.waitForEvent("download", { timeout: 60000 }),
      save.click(),
    ]);
    expect(film.suggestedFilename()).toMatch(/clip-\d+\.(mp4|webm)$/);
    await expect(replay).toContainText("Clip saved");
  }
  await page.keyboard.press("Escape");
  await expect(replay).toBeHidden();
  await expect(page.locator("#photo")).toBeVisible();
  // Everything is where it was.
  expect(await play(page, (g) => [g.player.x, g.player.z, g.time])).toEqual(
    now,
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("#photo")).toBeHidden();
  expect(errors).toEqual([]);
});
test("lets a second player join, drive and leave again", async ({ page }) => {
  // One controller: the first player keeps the keyboard.
  await page.addInitScript(() => {
    const pad = {
      index: 0,
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    (window as any).pad = pad;
    navigator.getGamepads = () => [pad] as any;
  });
  const errors = await open(page, { cash: 100 }),
    pair = page.locator("#second"),
    hold = (n: number, value: number) =>
      page.evaluate(
        ([i, v]) =>
          void ((window as any).pad.buttons[i] = { pressed: !!v, value: v }),
        [n, value],
      );
  await play(page, (g) => g.place(-100, 150));
  await expect(pair).toBeHidden();
  await page.keyboard.press("Escape");
  await page.locator("#together").click();
  await expect(page.locator("#together")).toContainText("leave");
  await page.locator("#go").click();
  await expect(pair).toBeVisible();
  await expect(page.locator("#outbreak")).toHaveClass(/duo/);
  await expect(pair).toContainText("Pistol");
  // The stick moves the second player only.
  const spots = () =>
      play(page, (g) => [
        [g.player.x, g.player.z],
        [g.friend.body.x, g.friend.body.z],
      ]),
    [one, two] = await spots();
  await page.evaluate(() => void ((window as any).pad.axes = [0, -1, 0, 0]));
  await expect
    .poll(async () => {
      const [, now] = await spots();
      return Math.hypot(now[0] - two[0], now[1] - two[1]);
    })
    .toBeGreaterThan(3);
  await page.evaluate(() => void ((window as any).pad.axes = [0, 0, 0, 0]));
  expect((await spots())[0]).toEqual(one);
  await play(page, (g) => {
    const q = g.friend.body;
    g.make({ x: q.x - 2.4, z: q.z, model: 0 });
  });
  await expect(pair.locator(".do")).toContainText("Take the wheel");
  await hold(2, 1);
  await expect(pair.locator(".do")).toContainText("Get out");
  await hold(2, 0);
  await hold(7, 1);
  await expect
    .poll(() => play(page, (g) => g.friend.car.v.speed), { timeout: 20000 })
    .toBeGreaterThan(3);
  await hold(7, 0);
  await page.screenshot({ path: "test-results/duo.png" });
  await page.keyboard.press("Escape");
  await expect(pair).toBeHidden();
  await page.locator("#together").click();
  await page.locator("#go").click();
  await expect(page.locator("#outbreak")).not.toHaveClass(/duo/);
  await expect(pair).toBeHidden();
  expect(await play(page, (g) => !!g.friend.body)).toBe(false);
  expect(errors).toEqual([]);
});
test("builds a track, shares it as a link, and drives it from there", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors = await open(page, { cash: 0 });
  // The mouse looks around, so the rows are chosen by their number.
  const press = async (name: string) => {
    const row = page.locator("#shop button", { hasText: name }).first();
    await page.keyboard.press((await row.textContent())!.trim()[0]);
  };
  await page.keyboard.press("t");
  await press("Work");
  await press("Street races");
  await press("Your own tracks");
  await press("New track");
  await play(page, (g) => g.place(-98, 340));
  await press("Gate");
  await play(page, (g) => g.place(-98, 300));
  await press("Ramp");
  await play(page, (g) => g.place(-98, 260));
  await press("Gate");
  await expect(
    page.locator("#shop button", { hasText: "Gate" }).first(),
  ).toContainText("2 of 30");
  await press("Ready");
  await press("Share it");
  await expect(page.locator("output")).toContainText("The link is copied");
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\/\?world=heat#track=[\w-]{20,60}$/);
  // The own list stays over a reload.
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("wb-tracks")))
    .toContain(link.split("#track=")[1]);
  // Somebody else opens it.
  const other = await context.newPage();
  await other.goto(link.replace("?", "?quality=low&"));
  await expect(other.locator("#go")).toBeEnabled({ timeout: 60000 });
  await expect(other.locator("#invited")).toContainText("2 gates");
  await other.locator("#invited").click();
  await expect(other.locator("#goal")).toContainText("Get ready");
  await expect(other.locator("#goal")).toContainText("gate 1 of 1", {
    timeout: 60000,
  });
  await play(other, (g) => {
    g.car.v.speed = 14;
  });
  await other.keyboard.down("w");
  await expect(other.locator("#headline")).toContainText("Track from a link", {
    timeout: 90000,
  });
  await other.keyboard.up("w");
  await other.goto("about:blank");
  await other.goto("/?quality=low&world=heat#track=broken");
  await expect(other.locator("#invited")).toContainText("damaged", {
    timeout: 60000,
  });
  await expect(other.locator("#invited")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("ends in prison after four stars, and leaves by van or with one key", async ({
  page,
}) => {
  const errors = await open(page, { cash: 1000, guns: [1] });
  // An officer beside a player who stands still, with four stars.
  const arrest = () =>
    play(page, (g) => {
      g.law.raise(4, g.player.x, g.player.z);
      const q = g.people.find((q: { role: string }) => q.role === "civil");
      const held = setInterval(() => {
        if (g.jail.on) return clearInterval(held);
        if (g.down) return;
        g.player.hp = 100;
        if (!g.people.includes(q)) g.people.push(q);
        Object.assign(q, { role: "police", state: "fight", hp: 85, cool: 9 });
        Object.assign(q, { x: g.player.x + 1, z: g.player.z, y: g.player.y });
      }, 30);
    });
  await arrest();
  await expect(page.locator("#goal")).toContainText("Cormorant Rock", {
    timeout: 90000,
  });
  await expect(page.locator("#serve")).toBeVisible();
  await page.keyboard.press("t");
  await expect(page.locator("output")).toContainText("They kept your phone");
  await page.keyboard.press("h");
  await expect(page.locator("#serve")).toBeHidden();
  expect(await play(page, (g) => [g.player.cash, g.owned.has(1)])).toEqual([
    800,
    true,
  ]);
  await arrest();
  await expect(page.locator("#serve")).toBeVisible({ timeout: 90000 });
  // The wardens look at the wall.
  await play(page, (g) => {
    for (const q of g.people)
      if (q.tag === "rock" && q.role === "police") {
        const spot = { x: -918, z: 592 };
        Object.assign(q, { ...spot, post: [spot, spot], yaw: -Math.PI / 2 });
      }
    Object.assign(g.player, { x: -997, z: 569 });
  });
  await expect(page.locator("#ride")).toContainText("laundry bag");
  await page.keyboard.press("e");
  await expect(page.locator("#goal")).toContainText("Clean sheets");
  await play(page, (g) => Object.assign(g.player, { x: -929, z: 564 }));
  await expect(page.locator("#ride")).toContainText("Hide among the sheets", {
    timeout: 90000,
  });
  await page.keyboard.press("e");
  await expect(page.locator("#headline")).toContainText("Out! Clean sheets");
  expect(errors).toEqual([]);
});

test("calls a storm on the phone, changes a fuse and helps somebody", async ({
  page,
}) => {
  const errors = await open(page, { cash: 100 });
  // The mouse looks around, so the rows are chosen by their number.
  const press = async (name: string) => {
    const row = page.locator("#shop button", { hasText: name }).first();
    await page.keyboard.press((await row.textContent())!.trim()[0]);
  };
  await page.keyboard.press("t");
  await press("Work");
  await expect(
    page.locator("#shop button", { hasText: "Storm watch" }),
  ).toBeVisible();
  await expect(page.locator("#shop button")).toHaveCount(8);
  await press("Storm watch");
  await expect(page.locator("#goal")).toContainText("Storm warning");
  // It gets dark for it.
  expect(await page.evaluate(() => (window as any).heat.clock)).toBeGreaterThan(
    500,
  );
  // The minutes until somewhere in the middle of it.
  await play(page, (g) => {
    while (g.storm.stage !== "on" || g.storm.time < 40) {
      g.player.hp = 100;
      g.storm.step(0.05);
    }
    g.place(211.5, 112.9);
  });
  await expect(page.locator("#goal")).toContainText("1 of 4 parts dark");
  await expect(page.locator("#ride")).toContainText("Change the fuses");
  await page.keyboard.press("e");
  await expect(page.locator("#goal")).toContainText("0 of 4 parts dark", {
    timeout: 60000,
  });
  await play(page, (g) => g.place(-93.4, 62));
  await expect(page.locator("#ride")).toContainText("Help them out");
  await page.keyboard.press("e");
  await expect(page.locator("#goal")).toContainText("5 wait for help");
  expect(await play(page, (g) => g.player.cash)).toBe(400);
  expect(errors).toEqual([]);
});
