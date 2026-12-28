import { Drill, step, goalCrossed } from "../src/game/drill.js";
import { skeleton, world, keeperRights, radius, goalLine, size } from "../src/game/motion.js";
import assert from "node:assert/strict";
import { Vector3 } from "three";
const g = new Drill();
assert(keeperRights(g.keeper) && keeperRights(g.home));
assert([...g.attackers, ...g.defenders].every((a) => !keeperRights(a)));
for (const keeper of [g.keeper, g.home]) {
  assert(keeperRights({ ...keeper, x: -keeper.dir * (goalLine - 6) }));
  assert(!keeperRights({ ...keeper, x: -keeper.dir * (goalLine - 6.01) }));
  assert(!keeperRights({ ...keeper, x: keeper.dir * 11.7 }));
}
for (const [x, y, z, result] of [
  [goalLine + radius - 0.001, 0.37, 0, false],
  [goalLine + radius + 0.001, 0.61, 1.255, true],
  [goalLine + 0.25, 0.82, 0.22, false],
  [goalLine + 0.27, 0.37, 1.43, false],
  [goalLine + 0.25, 0.82, -1.46, false],
  [goalLine + radius + 0.001, 0.38, -1.28, true],
]) {
  assert.equal(goalCrossed({ x, y, z }), result);
}
let holds = 0,
  saves = 0,
  clearance = 10;
function verifyHands(a, expected) {
  const pose = skeleton(a);
  const b = new Vector3().copy(g.ball);
  for (const [i, h] of pose.arms.entries()) {
    assert(Math.abs(h.shoulder.distanceTo(h.elbow) - 0.31) < 1e-6);
    assert(Math.abs(h.elbow.distanceTo(h.wrist) - 0.277) < 1e-6);
    const gap = world(a, h.palm).distanceTo(b);
    if (i < expected) {
      assert(gap < 0.001, `${g.phase} ${a.role} palm ${i} missed by ${gap}`);
    } else {
      const off = world(a, h.wrist).distanceTo(b);
      clearance = Math.min(clearance, off);
      assert(off > radius + 0.18 * size);
    }
  }
  expected === 1 ? holds++ : saves++;
}
function time(seconds, x = 0, z = 0, ms = 0) {
  for (let i = 0; i < Math.round(seconds / step); i++) {
    g.update(step, { x, z, ms, sprint: true });
    if (["pass", "flight", "result", "goal"].includes(g.phase)) continue;
    const a = g.actors[g.focus];
    if (g.phase === "save") verifyHands(g.keeper, 2);
    else if (a.carry || a.take) verifyHands(a, 1);
  }
}
for (const x of [-10.15, -3.48, 1, 3, 9.4])
  for (const z of [-9, -4, 0, 4, 9])
    for (const ms of [0, 350]) {
      g.reset();
      g.press();
      time(1.3);
      g.you.z = z;
      g.you.x = x;
      if (!ms) {
        g.pass();
        time(1.95);
        time(0.33, -1, 0.3);
      }
      g.press();
      time(ms / 1000, 0, 0, ms);
      g.release(ms);
      time(3.85);
      assert.equal(g.phase, "result");
    }
g.goals = g.saves = g.blocks = 0;
g.reset();
g.press();
time(1.2);
const before = g.you.x;
g.pass(g.attackers[1]);
time(1.6);
assert.equal(g.phase, "attack");
assert(g.you.x > before + 1);
assert.equal(g.focus, g.attackers[1].index);
g.pass(g.attackers[0]);
time(1.55);
assert.equal(g.phase, "attack");
assert.equal(g.focus, g.attackers[0].index);
assert.equal(g.passes, 2);
console.log({ oneHandPoses: holds, twoHandPoses: saves, minOffWristClearance: clearance });
g.saves = 1;
let attempts = 0,
  goals = 0,
  blocks = 0;
for (let x = -10.15; x <= 9.4; x += 0.48)
  for (let z = -9.06; z <= 9.06; z += 0.38)
    for (let ms of [0, 350]) {
      g.reset();
      g.you.x = x;
      g.you.z = z;
      g.you.turn = 1.57;
      g.you.carry = g.you.pickup = 1;
      g.enter("attack");
      g.press();
      g.release(ms);
      for (let t = 0; t < 4.2; t += step) {
        g.update(step, { x: 0, z: 0 });
        if (g.phase === "flight") {
          const b = g.ball;
          const front = Math.max(0, Math.abs(b.x - goalLine - 0.04) - 0.04);
          const post = Math.hypot(front, Math.max(1.5 - Math.abs(b.z), 0));
          const bar = Math.hypot(front, Math.max(0.9 - b.y, 0));
          assert(Math.min(post, bar) > radius, "Ball clips frame");
          assert(!goalCrossed(b));
        }
        if (g.phase === "result") {
          if (g.shot.save) blocks++;
          else {
            goals++;
            assert(goalCrossed(g.ball));
          }
          break;
        }
      }
      assert.equal(g.phase, "result");
      attempts++;
    }
assert.equal(g.goals + g.saves - 1, attempts);
assert.equal(goals, g.goals);
assert.equal(blocks, g.saves - 1);
console.log({ attempts, goals, blocks });
