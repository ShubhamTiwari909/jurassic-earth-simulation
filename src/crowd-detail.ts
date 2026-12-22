type Target = { x: number; z: number; hp: number; kind: number };

// Keep the simulation order intact. Separate pools have different skins and proportions.
export function nearestRigs(
  enemies: Target[],
  p: { x: number; z: number },
  hordeStart: number,
  kinds: number,
  boss?: Target,
) {
  const slots = new Map<number, number>();
  const groups = new Map<number, { index: number; distance: number }[]>();
  enemies.forEach((e, index) => {
    if (e.hp <= 0 || e === boss) return;
    const distance = (e.x - p.x) ** 2 + (e.z - p.z) ** 2;
    if (distance >= 144) return;
    const type = e.kind + (index >= hordeStart ? kinds : 0);
    const group = groups.get(type) ?? [];
    if (group.length === 4 && group[3].distance <= distance) return;
    let at = group.findIndex((a) => a.distance > distance);
    if (at < 0) at = group.length;
    group.splice(at, 0, { index, distance });
    if (group.length > 4) group.pop();
    groups.set(type, group);
  });
  groups.forEach((group, type) =>
    group.forEach(({ index }, slot) =>
      slots.set(index, type + slot * kinds * 2),
    ),
  );
  return slots;
}

// Track the enemy, not the reusable mesh. A reassigned rig never inherits recoil.
export function reactions() {
  const history = new WeakMap<Target, { hp: number; hit: number }>();
  return (e: Target, now: number) => {
    let state = history.get(e);
    if (!state) {
      state = { hp: e.hp, hit: -Infinity };
      history.set(e, state);
    }
    if (e.hp < state.hp) state.hit = now;
    state.hp = e.hp;
    return Math.max(0, 1 - (now - state.hit) / 0.24) ** 2;
  };
}
