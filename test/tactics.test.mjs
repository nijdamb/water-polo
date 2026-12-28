import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { Drill, step } from "../src/game/drill.js";
import { goalLine, radius, skeleton, world } from "../src/game/motion.js";
import { planAttack } from "../src/game/tactics.js";

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const idle = { x: 0, z: 0, ms: 0 };
const shield = { ...idle, shield: true };

function until(g, done, input = idle) {
  for (let i = 0; i < 4 / step; i++) {
    if (done()) return;
    g.update(step, input);
  }
  assert.fail("Timed out in " + g.phase);
}
function wingAttack(wing) {
  const g = new Drill();
  g.press();
  until(g, () => g.phase === "attack");
  g.pass(g.attackers[wing]);
  until(g, () => g.phase === "attack");
  return g;
}

test("changing only the defence switches the drive to the open side", () => {
  const point = { x: 1, z: 0, speed: 0, travel: 0 };
  const wings = [
    { x: 4, z: -5 },
    { x: 4, z: 5 },
  ];
  for (const side of [-1, 1]) {
    const defenders = [
      { x: 2, z: 0 },
      { x: 7, z: 3.5 * side },
      { x: 7, z: 1.5 * side },
    ];
    const { runner, drive, outlet, support } = planAttack(point, wings, defenders);
    assert(runner.z * side < 0 && drive.z * side < 0);
    assert(outlet.z * side > 0 && support.z * side > 0);
    assert(gap(drive, support) > 4 && gap(point, support) < 8);
  }
});

for (const wing of [1, 2]) {
  test("a drive off #" + (wing + 7) + " frees the return pass until the marker recovers", () => {
    const g = wingAttack(wing);
    const point = g.attackers[0],
      runner = g.attackers[3 - wing],
      guard = g.defenders[0];
    const start = { ...runner },
      initialGap = gap(guard, point);
    until(g, () => g.helper === guard && gap(guard, point) > initialGap + 1, shield);
    assert.notEqual(g.defender, guard);
    assert(runner.x > start.x + 1.5 && Math.abs(runner.z) < Math.abs(start.z));
    assert(gap(point, runner) > 4);
    assert.equal(g.choose(point.x - g.you.x, (point.z - g.you.z) * 0.55), point);
    until(g, () => !g.helper && gap(guard, point) < 2, shield);
    assert.equal(g.phase, "attack");
    assert.equal(g.you, g.attackers[wing]);
  });
}

test("passing back out of a double team releases the helper and switches control", () => {
  const g = wingAttack(1),
    centre = g.attackers[2],
    wing = g.you;
  until(g, () => g.elapsed >= 3.4, shield);
  g.pass(centre);
  until(g, () => g.phase === "pass" && g.helper);
  const helper = g.helper;
  const before = gap(centre, helper);
  until(g, () => g.phase === "attack");
  assert(gap(centre, helper) < before - 1);
  assert.equal(g.you, centre);
  assert.notEqual(g.defender, helper);
  until(g, () => gap(centre, helper) < 1.6, shield);
  assert(gap(centre, g.defender) < 2.2);
  const open = gap(wing, helper);
  g.pass(wing);
  assert.equal(g.helper, null);
  until(g, () => g.phase === "attack");
  assert.equal(g.you, wing);
  assert(gap(wing, helper) < open - 1);
});

test("a centre sweep can be queued, stays in one hand and finishes low", () => {
  const g = wingAttack(1);
  g.sweep();
  assert.equal(g.phase, "attack");
  until(g, () => g.elapsed >= 3.4, shield);
  g.pass(g.attackers[2]);
  until(g, () => g.incoming);
  g.aim(-1, -1);
  g.sweep();
  until(g, () => g.phase === "attack");
  const catchTime = g.time;
  until(g, () => g.phase === "release");
  assert(g.shot.sweep);
  while (g.phase === "release") {
    const [right, left] = skeleton(g.you).arms;
    const ball = new Vector3().copy(g.ball);
    assert(world(g.you, right.palm).distanceTo(ball) < 0.012);
    assert(world(g.you, left.wrist).distanceTo(ball) > radius + 0.18);
    assert(ball.y >= radius);
    g.update(step, idle);
    assert(g.time - catchTime < 0.45);
  }
  assert(g.ball.y < 0.4);
  until(g, () => g.phase === "result");
  assert.equal(g.saves, 1);
});

test("on a retry the centre can sweep to a post or choose an overarm shot", () => {
  for (const sweep of [true, false]) {
    const g = wingAttack(2);
    g.saves = 1;
    until(g, () => g.elapsed >= 3.4, shield);
    g.pass(g.attackers[1]);
    until(g, () => g.phase === "attack");
    assert(g.canSweep);
    g.aim(-1, -1);
    if (sweep) g.sweep();
    else {
      g.press();
      assert(!g.canSweep);
      g.release(450);
    }
    assert.equal(g.shot.sweep, sweep);
    if (!sweep) assert(g.shot.power);
    until(g, () => g.phase === "result");
    if (sweep) {
      assert.equal(g.goals, 1);
      assert(g.ball.x - radius >= goalLine);
    }
  }
});
