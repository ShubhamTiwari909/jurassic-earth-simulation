// Entries are filled by photographing the subject. Append only: the index is
// the saved value.
export const species = [
  [
    "Giant sauropod",
    "Four walk between the meadow and the river near River bend.",
    "A long neck let it browse a wide arc of plants without moving its feet.",
  ],
  [
    "Runner",
    "Fern lives at Amber prairie, Brook at Blue Reach.",
    "A quick two-legged plant eater, similar to Dryosaurus.",
  ],
  [
    "Stegosaurus",
    "Ember waits at River bend.",
    "Its tail spikes are known as a thagomizer, a name borrowed from a cartoon.",
  ],
  [
    "Camarasaurus",
    "Willow lives in Sunlit basin.",
    "One of the most common large dinosaurs found in Late Jurassic rocks of North America.",
  ],
  [
    "Raptor",
    "Flint hunts on the Floodplain.",
    "Small meat eaters shared this world with giants many times their size.",
  ],
  [
    "Pterosaur",
    "Look above the river, or visit High fern downs.",
    "Not a dinosaur. Long-tailed kinds carried a vane at the tip of the tail.",
  ],
  [
    "Hatchlings",
    "They stay close to a nest.",
    "Giant dinosaurs hatched small and grew quickly.",
  ],
  [
    "Nest",
    "One sits a short walk from River bend.",
    "Many dinosaurs laid their eggs in a scraped hollow in the ground.",
  ],
  [
    "Stampede",
    "Wait at Ember Peak for an eruption.",
    "Fossil trackways show that some dinosaurs moved in groups.",
  ],
  [
    "Erupting volcano",
    "Ember Peak erupts about once a minute.",
    "Volcanic ash layers let geologists date the rocks above and below them.",
  ],
] as const;
export type Subject = {
  id: number;
  x: number;
  y: number;
  z: number;
  size: number;
  range?: number;
};
export function readGuide(raw: string | null) {
  try {
    const list = JSON.parse(raw ?? "[]");
    if (Array.isArray(list))
      return new Set(
        list.filter(
          (i): i is number =>
            Number.isInteger(i) && i >= 0 && i < species.length,
        ),
      );
  } catch {}
  return new Set<number>();
}
export function loadGuide() {
  try {
    return readGuide(localStorage.getItem("wb-guide"));
  } catch {
    return new Set<number>();
  }
}
export function saveGuide(found: Set<number>) {
  try {
    localStorage.setItem("wb-guide", JSON.stringify([...found]));
  } catch {}
}
