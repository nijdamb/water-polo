import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { Drill, step } from "../src/game/drill.js";
import { skeleton, world } from "../src/game/motion.js";

const idle = { x: 0, z: 0, ms: 0 };
function advance(game, done, input = idle) {
  const started = game.time;
  while (!done()) {
    assert(game.time - started < 2, "stuck in " + game.phase);
    game.update(step, input);
  }
  return game.time - started;
}
function catchOutlet() {
  const g = new Drill();
  g.press();
  const time = advance(g, () => g.phase === "attack");
  assert(time < 0.8);
  return g;
}

test("all six field passes reach the receiving hand within a second", () => {
  for (const from of [0, 1, 2])
    for (const to of [0, 1, 2]) {
      if (from === to) continue;
      const g = catchOutlet();
      if (from) {
        g.pass(g.attackers[from]);
        advance(g, () => g.phase === "attack");
      }
      advance(g, () => g.elapsed >= 0.33);
      const receiver = g.attackers[to];
      g.pass(receiver);
      const prep = advance(g, () => g.phase === "pass");
      assert(prep < 0.3);
      const flight = advance(g, () => g.phase === "attack");
      assert(prep + flight < 1);
      assert.equal(g.you, receiver);
      const palm = world(receiver, skeleton(receiver).arms[0].palm);
      assert(palm.distanceTo(new Vector3().copy(g.ball)) < 0.001);
    }
});

test("passers glide, defenders track and the receiver can swim into the catch", () => {
  const g = catchOutlet();
  const [passer, receiver] = g.attackers;
  const marker = g.defenders[1];
  const before = passer.x;
  const forward = { ...idle, x: 1 };
  g.beginPass(forward);
  advance(g, () => g.passAge > 220, forward);
  assert(passer.x > before + 0.1);
  const release = passer.x;
  g.endPass({ ...idle, x: 0.5, z: -1 });
  advance(g, () => g.phase === "pass");
  assert(passer.x > release);
  const start = receiver.x,
    guardZ = marker.z;
  advance(g, () => g.incoming, forward);
  assert.equal(g.you, passer);
  assert(Math.abs(marker.z - guardZ) > 0.01);
  advance(g, () => g.phase === "attack", forward);
  assert.equal(g.you, receiver);
  assert(receiver.x > start + 0.3);
  const arrival = receiver.x;
  g.update(step, forward);
  assert(receiver.x > arrival + 0.01);
});

test("a return pass can be aimed before the catch and an early shot keeps its aim", () => {
  const g = catchOutlet();
  const [point, wing] = g.attackers;
  g.pass(wing);
  advance(g, () => g.incoming);
  const back = { ...idle, x: -1, z: 0.45 };
  g.beginPass(back);
  assert.equal(g.passTarget, point);
  g.endPass(back);
  advance(g, () => g.phase === "attack");
  assert.equal(g.you, wing);
  const delay = advance(g, () => g.phase === "passing");
  assert(delay < 0.1);
  advance(g, () => g.incoming);
  g.aim(-1, -1);
  g.press();
  g.release(180);
  advance(g, () => g.phase === "release");
  assert.equal(g.you, point);
  assert.equal(g.passes, 2);
  assert(g.shot.aim < -1.2);
});
