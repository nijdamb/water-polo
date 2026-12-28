import { Drill, step } from "../src/game/drill.js";
import { skeleton, world, radius, goalLine, sideLine } from "../src/game/motion.js";
import assert from "node:assert/strict";
import { Vector3 } from "three";
assert.equal(2 * goalLine, 25);
assert.equal(2 * sideLine, 20);
assert(radius * 2 * Math.PI >= 0.68 && radius * 2 * Math.PI <= 0.71);
const g = new Drill();
let held = 0,
  guarded = 0,
  maxMiss = 0,
  minOff = 2,
  maxCatchSpeed = 0;
const facing = (p, d) =>
  ((d.x - p.x) * Math.sin(p.turn) + (d.z - p.z) * Math.cos(p.turn)) / Math.hypot(d.x - p.x, d.z - p.z);
function tick(time, input = {}) {
  for (let i = 0; i < Math.round(time / step); i++) {
    const last = new Vector3().copy(g.ball);
    const p = g.you,
      d = g.defender;
    g.update(step, { x: 0, z: 0, ms: 0, ...input });
    if (g.phase === "attack" && p.carry > 0) {
      const b = new Vector3().copy(g.ball);
      const { arms } = skeleton(p);
      maxMiss = Math.max(maxMiss, b.distanceTo(world(p, arms[0].palm)));
      minOff = Math.min(minOff, b.distanceTo(world(p, arms[1].wrist)));
      held++;
      if (p.shield > 0.9) maxCatchSpeed = Math.max(maxCatchSpeed, last.distanceTo(b) / step);
    }
    if (d.guard === 1) {
      const { arms } = skeleton(d);
      assert(world(d, arms[1].wrist).y > 0.58);
      assert(world(d, arms[0].wrist).y < 0.12);
      guarded++;
    }
  }
}
function begin() {
  g.reset();
  g.press();
  for (let n = 0; n < 160 && g.phase !== "attack"; n++) tick(step);
  tick(0.65);
  assert.equal(g.phase, "attack");
}
begin();
const x = g.you.x;
tick(1, { shield: true, x: -1, sprint: true });
assert(g.you.x < x - 1.6 && g.you.reverse > 0.85);
assert.equal(g.energy, 1);
assert(facing(g.you, g.defender) > 0.99);
assert(g.ball.x < g.you.x - 0.16);
assert.equal(g.you.shield, 1);
tick(0.64, { shield: true, z: 1 });
assert(facing(g.you, g.defender) > 0.96);
assert(Math.abs(g.you.slide) > 0.8);
tick(0.63, { x: -1 });
assert(facing(g.you, g.defender) < -0.8);
assert.equal(g.you.shield, 0);
begin();
const start = g.defender.x;
tick(1.43, { x: 1, shield: true });
assert(g.defender.x > start + 0.8);
assert(g.defender.reverse > 0.7 && g.defender.guard === 1);
assert(facing(g.defender, g.you) > 0.99);
g.pass();
tick(1.66);
assert.equal(g.phase, "attack");
tick(0.52, { x: -1, shield: true });
g.press();
tick(0.51, { shield: true, x: -0.3, ms: 465 });
g.release(510);
tick(3);
assert.equal(g.saves, 1);
begin();
tick(0.7, { x: 1, sprint: true });
g.aim(0, 0);
g.press();
tick(0.56, { ms: 500 });
g.release(550);
tick(2);
assert.equal(g.blocks, 1);
assert(g.shot.blocked);
begin();
tick(0.7, { x: 1, sprint: true });
g.aim(-1, -0.5);
g.press();
tick(0.56, { ms: 500 });
g.release(550);
tick(2);
assert.equal(g.goals, 1);
assert.equal(g.attempt, 3);
for (let i = 0; i < 40; i++) {
  begin();
  for (let n = 0; n < 10; n++) {
    const angle = i * 1.521 + n * 0.77;
    tick(0.34, { shield: n % 2 > 0, x: Math.sin(angle), z: Math.cos(angle), sprint: n % 3 === 0 });
  }
}
console.log({ held, guarded, minOff, maxMiss, maxCatchSpeed });
assert(maxMiss < 0.001);
assert(minOff > radius + 0.18);
