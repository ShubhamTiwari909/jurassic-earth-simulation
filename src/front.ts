import earth from "./cards/earth.jpg";
import city from "./cards/city.jpg";
import zombie from "./cards/zombie.jpg";
import race from "./cards/race.jpg";
import escape from "./cards/escape.jpg";
import hunt from "./cards/hunt.jpg";
import heat from "./cards/heat.jpg";

// The offline file embeds pictures as text. The site serves them as files.
const url = (picture: unknown) =>
  typeof picture === "string" ? picture : (picture as { src: string }).src;
// The two worlds come first. The others open their own page.
export const doors = [
  {
    key: "earth",
    name: "Jurassic Earth",
    hook: "Befriend, ride and fly dinosaurs",
    picture: url(earth),
  },
  {
    key: "city",
    name: "Future Civilization",
    hook: "Drive, glide and grapple across a city",
    picture: url(city),
  },
  {
    key: "zombie",
    name: "Dead Streets",
    hook: "Outlast the horde and call a rescue",
    picture: url(zombie),
  },
  {
    key: "race",
    name: "Street Racing",
    hook: "Race, knock out rivals or drift",
    picture: url(race),
  },
  {
    key: "escape",
    name: "Eruption Escape",
    hook: "Outrun the lava on a dinosaur",
    picture: url(escape),
  },
  {
    key: "hunt",
    name: "Dino Survival",
    hook: "Hold out against raptor packs",
    picture: url(hunt),
  },
  {
    key: "heat",
    name: "Crosstown Heat",
    hook: "Take jobs, cars and a tank. Lose the police",
    picture: url(heat),
  },
] as const;
// One line about the player's own progress, or nothing before the first game.
export function note(
  key: string,
  store: Pick<Storage, "getItem" | "key" | "length">,
) {
  try {
    if (key === "zombie" || key === "hunt") {
      const run = JSON.parse(
          store.getItem(key === "hunt" ? "wb-hunt" : "wb-run") ?? "null",
        ),
        wave = run?.player?.wave;
      return Number.isInteger(wave) && wave > 0 ? "Continue wave " + wave : "";
    }
    if (key === "heat") {
      const done = JSON.parse(store.getItem("wb-heat") ?? "null")?.done;
      return Number.isInteger(done) && done > 0
        ? done > 7
          ? "All jobs done"
          : "Jobs " + done + " of 20"
        : "";
    }
    const names = Array.from(
        { length: store.length },
        (_, i) => store.key(i) ?? "",
      ),
      best = (test: RegExp) =>
        names.filter((n) => test.test(n)).map((n) => Number(store.getItem(n)));
    if (key === "race") {
      const won = best(/^wb-best-(wb-race-.*-place-|wb-knock-)/).filter(
        (n) => n === 1,
      ).length;
      return won ? "Won " + won + (won > 1 ? " events" : " event") : "";
    }
    if (key === "escape") {
      const time = Math.min(...best(/^wb-best-escape-/).filter((n) => n > 0));
      return Number.isFinite(time) ? "Best " + time.toFixed(1) + " s" : "";
    }
  } catch {}
  return "";
}
