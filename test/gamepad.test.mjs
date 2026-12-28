import { Drill, step, goalCrossed } from "../src/game/drill.js";
import { skeleton, world, radius, goalLine } from "../src/game/motion.js";
import { stick, Controller } from "../src/game/gamepad.js";
import assert from "node:assert/strict";
const pad = new Controller();
const dev = {
  id: "Xbox Wireless Controller",
  connected: true,
  index: 0,
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  axes: [0, 0, 0, 0],
};
const poll = () => pad.poll([null, dev]);
assert.equal(poll().used, false);
assert(!pad.sony);
dev.buttons[5].pressed = true;
assert(!poll().used);
dev.buttons[0].pressed = true;
assert.deepEqual(poll().down, ["confirm"]);
dev.buttons[5].pressed = false;
assert.deepEqual(poll().up, []);
dev.buttons[0].pressed = false;
assert.deepEqual(poll().up, ["confirm"]);
dev.buttons[7].value = 0.37;
assert.deepEqual(poll().down, ["sweep"]);
dev.buttons[7].value = 0.19;
assert.deepEqual(poll().down, []);
assert(pad.last.has("sweep"));
dev.buttons[7].value = 0.07;
assert.deepEqual(poll().up, ["sweep"]);
dev.buttons[1].pressed = true;
assert.deepEqual(poll().down, ["shot"]);
dev.buttons[1].pressed = false;
assert.deepEqual(poll().up, ["shot"]);
dev.axes = [0.08, -0.06, 0.08, 0.08];
assert(!poll().used);
assert.deepEqual(stick(1, 0), { x: 1, y: 0 });
assert(Math.abs(Math.hypot(...Object.values(stick(-1, 1))) - 1) < 1e-7);
assert.equal(pad.poll([]).lost, true);
dev.id = "DualSense Wireless Controller";
dev.buttons[0].value = 1;
assert.deepEqual(poll().down, []);
assert(pad.sony);
dev.buttons[0].value = 0;
poll();
dev.buttons[0].value = 1;
assert.deepEqual(poll().down, ["confirm"]);
assert.deepEqual(poll().down, []);
const g = new Drill();
function tick() {
  g.update(step, { x: 0, z: 0, ms: 0 });
}
g.press();
for (let n = 0; n < 200 && !g.incoming; n++) tick();
assert(g.incoming);
g.pass();
for (let n = 0; n < 40; n++) tick();
assert.equal(g.throwing.receiver, g.attackers[1]);
for (let n = 0; n < 200 && !g.incoming; n++) tick();
assert(g.incoming);
g.press();
g.release(235);
for (let n = 0; n < 440; n++) tick();
assert.equal(g.phase, "result");
assert.equal(g.shot.save, true);
assert(Math.abs(g.shot.charge - 235 / 350) < 1e-8);
console.log("Controller edges, reconnect, deadzones, trigger hysteresis and queued pass + shot passed");
let minBar = Infinity,
  minPost = Infinity,
  maxMiss = 0,
  saves = 0,
  goals = 0,
  clipped = 0,
  example;
for (const x of [-10.15, -6, -2, 0, 2, 6, 9.4])
  for (const z of [-9.06, -5, 0, 5, 9.06])
    for (const mx of [-1, -0.85, -0.37, 0, 0.37, 0.85, 1])
      for (const my of [-1, 0, 1])
        for (const ms of [0, 164, 304, 350])
          for (const forced of [true, false]) {
            g.saves = forced ? 0 : 1;
            g.goals = g.blocks = 0;
            g.reset();
            g.you.x = x;
            g.you.z = z;
            g.you.turn = 1.57;
            g.keeper.z = Math.max(-0.81, Math.min(0.81, 0.24 * z));
            g.you.carry = g.you.pickup = 1;
            g.enter("attack");
            g.aim(mx, my);
            g.press();
            g.release(ms);
            for (let t = 0; t < 4.2; t += step) {
              tick();
              const b = g.ball;
              if (g.phase === "flight" || g.phase === "goal") {
                const front = Math.max(0, Math.abs(b.x - goalLine - 0.04) - 0.04);
                const post = Math.hypot(front, Math.max(1.5 - Math.abs(b.z), 0));
                const bar = Math.hypot(front, Math.max(0.9 - b.y, 0));
                minBar = Math.min(minBar, bar - radius);
                minPost = Math.min(minPost, post - radius);
                if (Math.min(post, bar) < radius) {
                  clipped++;
                  example ??= { x, z, mx, my, ms, forced, ball: { ...g.ball } };
                }
                if (g.phase === "flight") assert(!goalCrossed(b));
              }
              if (g.phase === "save") {
                const k = g.keeper;
                for (const arm of skeleton(k).arms) {
                  const p = world(k, arm.palm);
                  const miss = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z);
                  maxMiss = Math.max(maxMiss, miss);
                }
              }
              if (g.phase === "result") {
                if (g.shot.save) saves++;
                else {
                  goals++;
                  assert(!forced);
                  assert(goalCrossed(g.ball));
                }
                break;
              }
            }
            assert.equal(g.phase, "result");
          }
console.log({ saves, goals, minBar, minPost, maxMiss, clipped, example });
assert.equal(clipped, 0);
assert(maxMiss < 0.001);
