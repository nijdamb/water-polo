import assert from "node:assert/strict";
import { Drill, step, planShot } from "../src/game/drill.js";
const game = new Drill();
function tick(seconds, input = {}) {
  for (let i = 0; i < Math.round(seconds / step); i++) game.update(step, { x: 0, z: 0, ms: 0, ...input });
}
function receive() {
  game.press();
  tick(0.3);
  assert.equal(game.phase, "pass");
  for (let n = 0; n < 120 && game.phase === "pass"; n++) tick(step);
  tick(0.1);
  assert.equal(game.phase, "attack");
}
function shoot(ms) {
  game.press();
  tick(ms / 1000, { ms });
  game.release(ms);
  tick(2.7);
  assert.equal(game.phase, "result");
  assert.equal(game.shot.power, ms >= 350);
}
for (const z of [-3, 0, 3]) assert.ok(planShot(6, z, true, true).save);
receive();
tick(1.38, { x: 1, z: 1, sprint: true });
shoot(350);
assert.equal(game.saves, 1);
game.press();
receive();
tick(0.85, { x: 1, z: -1, sprint: true });
game.aim(1, -0.5);
shoot(500);
assert.equal(game.blocks, 1);
game.press();
receive();
tick(1.66, { x: 1, z: -1, sprint: true });
game.aim(1, -0.5);
shoot(500);
assert.equal(game.goals, 1);
game.press();
receive();
game.aim(1, 0);
shoot(349);
assert.equal(game.saves, 2);
assert.equal(planShot(4, 2.4, true, false).save, false);
assert.equal(planShot(4, 2.4, false, false).save, true);
console.log("Pass, forced save, retry goal, quick shot, positioning and power OK");
