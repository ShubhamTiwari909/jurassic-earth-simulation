import { it, expect } from "vitest";
import { Scene } from "three";
import { create } from "./city";
import { destinations } from "./downtown";
import { obstructed } from "./driving";
import { safe } from "./navigation";
it.each(Object.entries(destinations))(
  "keeps the street entrance and centre aisle clear at %s",
  (name, [x, z]) => {
    const city = create(new Scene());
    const tile = city.tile(
      Math.floor(x / 100) * 100 + 50,
      Math.floor(z / 100) * 100 + 50,
      true,
    );
    try {
      for (let i = 0; i < 22; i += 0.25) {
        expect(safe("city", x, z - i, tile.blocks), String(i)).toBe(true);
        if (name === "Canal Parking")
          expect(obstructed({ x, z: z - i, yaw: 0 }, 1, tile.blocks)).toBe(
            false,
          );
      }
      expect(
        safe(
          "city",
          x + 6,
          z - (name === "Harbor Apartments" ? 13 : 11),
          tile.blocks,
        ),
      ).toBe(name === "Canal Parking");
    } finally {
      tile.dispose();
      city.dispose();
    }
  },
);
