import { Drill, step } from "../src/game/drill.js";
import { exposed, cleanTouch } from "../src/game/contest.js";
import { skeleton, world, radius } from "../src/game/motion.js";
import { Vector3 } from "three";
import assert from "node:assert/strict";

const g = new Drill();
function tick(input = {}) {
  g.update(step, { x: 0, z: 0, ms: 0, ...input });
}
function wait(phase, input = {}, seconds = 3) {
  for (let i = 0; i < seconds / step && g.phase !== phase; i++) tick(input);
  assert.equal(g.phase, phase);
}
function run(seconds, input = {}) {
  for (let i = 0; i < Math.round(seconds / step); i++) tick(input);
}
function begin(index) {
  g.reset();
  assert.equal(g.attackers.length, 3);
  assert.equal(g.defenders.length, 3);
  assert.equal(new Set(g.actors.map((p) => p.index)).size, 8);
  g.press();
  wait("attack");
  if (index) {
    g.pass(g.attackers[index]);
    wait("attack");
  }
  assert.equal(g.you, g.attackers[index]);
  assert.equal(g.targets.length, 2);
}
function palm(actor) {
  const point = new Vector3().copy(g.ball);
  const arms = skeleton(actor).arms;
  assert(world(actor, arms[0].palm).distanceTo(point) < 0.012);
  assert(world(actor, arms[1].wrist).distanceTo(point) > radius + 0.18);
}
const original = g.transferBall;
let contacts = 0;
g.transferBall = function (loser, winner) {
  assert(cleanTouch(winner, loser, g.ball));
  palm(winner);
  assert(!cleanTouch({ ...winner, reach: 0.98 }, loser, g.ball));
  assert(!cleanTouch({ ...winner, x: loser.x, z: loser.z }, loser, g.ball));
  assert(!cleanTouch(winner, loser, { ...g.ball, y: -0.04 }));
  assert(!cleanTouch(winner, { ...loser, take: 1 }, g.ball));
  assert(!exposed(loser, g.ball, { x: 2 * loser.x - winner.x, z: 2 * loser.z - winner.z }));
  contacts++;
  original.call(this, loser, winner);
  palm(winner);
};
for (const index of [0, 1, 2]) {
  for (const choose of [0, 1, 2]) {
    if (index === choose) continue;
    begin(index);
    const to = g.attackers[choose],
      from = g.you;
    const direction = { x: to.x - from.x, z: (to.z - from.z) * 0.55 };
    g.beginPass(direction);
    run(0.22, direction);
    assert.equal(g.selected, to);
    g.endPass({ x: 0, z: 0 });
    assert.equal(g.you, from);
    wait("pass");
    assert.equal(g.you, from);
    wait("attack");
    assert.equal(g.you, to);
    assert.equal(g.focus, to.index);
    assert(g.plan.runner === from || g.plan.outlet === from);
    assert.notEqual(g.plan.runner, g.plan.outlet);
    palm(to);
  }
  begin(index);
  run(5, { shield: true });
  assert.equal(g.phase, "attack");
  assert.equal(g.pressure, 0);
  assert(!exposed(g.you, g.ball, g.defender));
  begin(index);
  wait("turnover");
  const controlled = g.you,
    thief = g.thief;
  assert.equal(thief, g.defenders[index]);
  wait("chase");
  const origin = [controlled.x, controlled.z];
  run(1.2);
  assert(Math.hypot(controlled.x - origin[0], controlled.z - origin[1]) < 1e-8);
  wait("regain", { challenge: true });
  wait("attack");
  assert.equal(g.you, controlled);
  assert.equal(g.thief, null);
  assert.equal(g.you.take, 0);
  palm(controlled);
  run(0.7, { shield: true });
  assert.equal(g.phase, "attack");
  begin(index);
  wait("chase");
  run(4.95);
  assert.equal(g.phase, "chase");
  run(0.1);
  assert.equal(g.phase, "result");
  assert.equal(g.shot, null);
  assert(g.opening);
}
assert.equal(contacts, 9);
assert.equal(g.steals, 6);
assert.equal(g.losses, 3);
assert.equal(g.wonBack, 3);
begin(0);
const [near, far] = g.targets;
Object.assign(near, { x: g.you.x + 4, z: g.you.z });
Object.assign(far, { x: g.you.x + 10, z: g.you.z + 0.4 });
assert.equal(g.choose(1, 0), near);
assert.equal(g.choose(1, 0, 490), far);
Object.assign(g.you, { x: -10, z: 0 });
Object.assign(near, { x: 6.25, z: 0 });
Object.assign(far, { x: 9, z: 0.2 });
assert.equal(g.choose(1, 0), near);
assert.equal(g.choose(1, 0, 490), far);
begin(2);
g.press();
g.release(480);
wait("result");
assert(g.shot.first && g.shot.save);
console.log(
  "All six pass directions, both distances, shield, contact, recovery, timeout and opening save passed.",
);
