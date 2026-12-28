import { Controller, stick as stickVector } from "./gamepad.js";
import { Drill, step } from "./drill.js";
import { createView } from "./view.js";
const el = (id) => document.getElementById(id);
if (location.protocol === "file:") document.querySelectorAll(".classic").forEach((link) => link.remove());
el("replay").hidden = !REPLAY_ENABLED;
let view;
try {
  view = createView(el("pool"));
} catch (error) {
  el("unavailable").hidden = false;
  throw error;
}
let ctx,
  muted = false;
function enableAudio() {
  if (muted || !window.AudioContext) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
}
function sound(event) {
  if (!ctx || muted) return;
  const duration = { block: 0.27, catch: 0.14, splash: 0.52, throw: 0.28, goal: 0.75 }[event];
  const freq = { block: 490, catch: 740, splash: 2300, throw: 1300, goal: 1350 }[event];
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain(),
    now = ctx.currentTime;
  noise.buffer = buffer;
  noise.connect(filter).connect(gain).connect(ctx.destination);
  filter.type = "lowpass";
  filter.frequency.value = freq;
  filter.frequency.exponentialRampToValueAtTime(175, now + duration);
  gain.gain.value = 0.0001;
  gain.gain.exponentialRampToValueAtTime(0.32, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  noise.start();
  if (["block", "goal", "catch"].includes(event)) {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain();
    osc.connect(amp).connect(ctx.destination);
    osc.frequency.setValueAtTime(event === "goal" ? 112 : 194, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.13);
    amp.gain.setValueAtTime(0.16, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.start();
    osc.stop(now + 0.16);
  }
}
const game = new Drill(sound);
const coarse = matchMedia("(pointer:coarse)");
const portrait = matchMedia("(orientation:portrait)");
const marks = { marker: el("marker"), ring: el("ring"), receiver: el("receiver"), thief: el("thief") };
const keys = new Set(),
  pad = new Controller();
let scheme = coarse.matches ? "touch" : "pad";
let saved = [],
  replayAt = -1,
  frozen = false,
  paused = false,
  prev = 0,
  lag = 0,
  button,
  start,
  stick,
  sx = 0,
  sz = 0,
  sprint = false,
  shield = false,
  prevMode = "";
let challenge = false,
  lost = false,
  dirty = true,
  ignorePad = false,
  aimFinger;
const blocked = () => paused || document.hidden || portrait.matches;
const key = (label) => '<span class="key' + (label.length === 1 ? " round" : "") + '">' + label + "</span>";
const binding = (label, verb) => '<span class="binding">' + key(label) + verb + "</span>";
const trigger = () => (pad.sony ? "L2" : "LT");
const names = () =>
  pad.sony ? ["×", "○", "□", "△", "L1", "R2", "Options"] : ["A", "B", "X", "Y", "LB", "RT", "Menu"];
function layout() {
  el("app").classList.toggle("touch", scheme === "touch");
  view.resize();
  dirty = true;
}
function mode(next) {
  if (scheme === next) return;
  clear();
  const resize = scheme === "touch" || next === "touch";
  scheme = next;
  prevMode = "";
  dirty = true;
  if (resize) layout();
  if (paused) help();
}
function stopStick() {
  stick = undefined;
  sx = sz = 0;
  el("knob").style.transform = "";
}
function clear() {
  challenge = false;
  game.cancel();
  keys.clear();
  button = undefined;
  stopStick();
  sprint = false;
  shield = false;
  aimFinger = undefined;
  el("sprint").setAttribute("aria-pressed", "false");
  el("shield").setAttribute("aria-pressed", "false");
}
function resetAttack() {
  clear();
  saved = [];
  replayAt = -1;
  game.reset();
  prevMode = "";
  lag = 0;
  prev = 0;
  dirty = true;
}
function help() {
  const [a, , x, y, lb, rt, startKey] = names();
  const ctrl = scheme === "pad",
    touch = scheme === "touch";
  el("modalHeading").textContent = lost ? "Controller disconnected" : "Paused";
  el("explain").textContent = lost
    ? "Reconnect, let go of the controls, then press the bottom face button. Or press Enter to use the keyboard."
    : ctrl
      ? "Aim a pass with the left stick. Hold " +
        a +
        " for distance, then release to switch on the catch. If stripped, hold " +
        a +
        " to chase for five seconds."
      : touch
        ? "Hold Pass and point the stick at a teammate. Release to pass. If stripped, hold Chase to win the ball back."
        : "Hold F and aim with WASD. Release to pass and switch on the catch. After a steal, hold F to chase for five seconds.";
  const items = ctrl
    ? [
        ["LS", "Swim"],
        ["RS", "Aim"],
        [lb, "Sprint"],
        [trigger(), "Hold to shield"],
        ["R3", "Centre aim"],
        [a, "Pass or chase"],
        [rt, "Hold, release to fire"],
        [startKey, "Pause"],
      ]
    : touch
      ? [
          ["Stick", "Swim"],
          ["Shield", "Toggle shield"],
          ["Sprint", "Toggle sprint"],
          ["Pass", "Outlet to #6"],
          ["Stick", "Aim pass"],
          ["Shoot", "Hold for power"],
          ["Drag", "Aim"],
        ]
      : [
          ["WASD", "Swim"],
          ["IJKL", "Aim"],
          ["Shift", "Sprint"],
          ["Q", "Hold to shield"],
          ["C", "Centre aim"],
          ["F", "Pass or chase"],
          ["Space", "Outlet or shoot"],
          ["P", "Pause"],
        ];
  if (REPLAY_ENABLED && !touch) items.push([ctrl ? x : "V", "Replay attack"], ["← →", "Step replay"]);
  el("bindings").innerHTML = items.map(([label, verb]) => "<div>" + key(label) + verb + "</div>").join("");
  el("resume").innerHTML = (ctrl ? key(a) : touch ? "" : key("Enter")) + "Resume";
  el("restart").innerHTML = (ctrl ? key(y) : touch ? "" : key("R")) + "Restart drill";
}
function pause(on, disconnect = false) {
  clear();
  paused = on;
  lost = disconnect;
  el("modal").hidden = !on;
  prev = 0;
  dirty = true;
  if (on) help();
}
function restart() {
  game.goals = game.saves = game.blocks = game.losses = game.steals = game.wonBack = 0;
  resetAttack();
  pause(false);
}
function press(from) {
  if (blocked() || button !== undefined) return;
  enableAudio();
  if (replayAt >= 0) {
    stopReplay();
    return;
  }
  if (game.phase === "result") {
    resetAttack();
    return;
  }
  if (!["ready", "attack"].includes(game.phase) && !game.incoming) return;
  if (game.phase === "ready") {
    game.press();
    return;
  }
  button = from;
  start = performance.now();
  game.press();
}
function release(from) {
  if (button !== from) return;
  button = undefined;
  if (game.held) game.release(Math.max(0, performance.now() - start));
}
function sync() {
  dirty = true;
}
function toggleAudio() {
  muted = !muted;
  el("waves").setAttribute("d", muted ? "M16 9l6 6m0-6-6 6" : "M16 8q4 4 0 8M19 5q7 7 0 14");
  el("audio").setAttribute("aria-label", muted ? "Enable sounds" : "Mute sounds");
  if (!muted) enableAudio();
}
function stopReplay() {
  replayAt = -1;
  prevMode = "";
  sync();
}
function startReplay() {
  if (!REPLAY_ENABLED || !saved.length) return;
  clear();
  replayAt = 0;
  frozen = false;
  el("seek").max = saved.length - 1;
  sync();
}
function replayFrame(g) {
  const { phase, elapsed, actors, ball, focus, throwing, route } = g;
  const passing = phase === "pass";
  const receiving = passing && elapsed > route.duration * 0.44;
  const shot = phase === "flight" || phase === "goal" || phase === "save";
  const goal = shot && (phase !== "flight" || elapsed > Math.min(0.17, g.shot.flight * 0.4));
  const duel = g.duringChase || phase === "regain";
  const camera =
    phase === "blocked"
      ? g.defender.index
      : goal
        ? 3
        : receiving
          ? throwing.receiver.index
          : duel
            ? g.you.index
            : focus;
  const who = actors[camera],
    number = " · #" + who.cap;
  const taking = receiving || (phase === "attack" && elapsed < 0.32);
  const label =
    phase === "blocked"
      ? "Field block"
      : phase === "turnover"
        ? "Steal · #" + g.thief.cap
        : phase === "chase"
          ? "Pursuit"
          : phase === "regain"
            ? "Won back" + number
            : phase === "attack" && g.shielding && !g.held
              ? "Shield" + number
              : goal
                ? phase === "goal"
                  ? "Goal"
                  : phase === "save"
                    ? "Two-hand save"
                    : "Goalkeeper"
                : camera === 0
                  ? "Keeper outlet"
                  : taking
                    ? "Catch" + number
                    : phase === "passing" || passing
                      ? "Pass" + number
                      : phase === "attack" && !g.held
                        ? "Control" + number
                        : "Shot" + number;
  const previous = saved.at(-1);
  let angle = phase === "blocked" ? -0.74 : goal ? -1.56 : duel ? 0.18 : who.turn - (taking ? 1.39 : 1.08);
  if (previous && camera === previous.camera && g.time - previous.time < 0.05 && !goal) {
    const diff = angle - previous.angle;
    angle = previous.angle + 0.088 * Math.atan2(Math.sin(diff), Math.cos(diff));
  }
  const pair = duel ? 1 : camera === g.you.index ? Math.max(who.shield, g.pressure) : 0;
  const frame = {
    phase,
    elapsed,
    actors: actors.map((a) => ({ ...a })),
    ball: { ...ball },
    time: g.time,
    net: g.net,
    camera,
    label,
    angle,
    pair,
    guard: g.defender.index,
  };
  if (phase === "blocked" && previous?.phase !== "blocked") {
    for (let i = saved.length - 1; i >= 0 && saved[i].time > g.time - 0.24; i--) {
      Object.assign(saved[i], { angle, camera, label, pair: 0 });
    }
  }
  saved.push(frame);
  if (saved.length > 1100) saved.shift();
}
function toggleReplay() {
  if (replayAt >= saved.length - 1) {
    replayAt = 0;
    frozen = false;
  } else frozen = !frozen;
  sync();
}
el("playback").onclick = toggleReplay;
el("seek").oninput = (e) => {
  replayAt = Number(e.target.value);
  frozen = true;
  sync();
};
function beginGive() {
  if (blocked() || replayAt >= 0 || game.held) return;
  enableAudio();
  if (game.duringChase) challenge = true;
  else game.beginPass(readInput(0));
}
function endGive() {
  challenge = false;
  if (game.passHeld) game.endPass(readInput(0));
}
function seek(offset) {
  frozen = true;
  replayAt = Math.min(saved.length - 1, Math.max(0, replayAt + offset));
  sync();
}
for (const b of [el("give"), el("pass")]) {
  b.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    beginGive();
  };
  b.onpointerup = endGive;
  b.onpointercancel = () => {
    challenge = false;
    game.passHeld = false;
  };
  b.oncontextmenu = (e) => e.preventDefault();
  b.onclick = (e) => {
    if (e.detail === 0) {
      beginGive();
      endGive();
    }
  };
}
el("pause").onclick = el("device").onclick = () => pause(true);
el("audio").onclick = toggleAudio;
el("resume").onclick = () => pause(false);
el("restart").onclick = restart;
el("retry").onclick = resetAttack;
el("replay").onclick = startReplay;
el("exit").onclick = stopReplay;
function toggleStance(name) {
  if (blocked()) return;
  sprint = name === "sprint" && !sprint;
  shield = name === "shield" && !shield;
  el("sprint").setAttribute("aria-pressed", String(sprint));
  el("shield").setAttribute("aria-pressed", String(shield));
}
el("sprint").onclick = () => toggleStance("sprint");
el("shield").onclick = () => toggleStance("shield");
for (const b of [el("action"), el("touchAction")]) {
  let origin;
  b.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    origin = { x: e.clientX, y: e.clientY };
    press(e.pointerId);
  };
  b.onpointermove = (e) => {
    if (button !== e.pointerId || !game.held) return;
    const dx = e.clientX - origin.x,
      dy = e.clientY - origin.y;
    if (Math.hypot(dx, dy) > 6) game.aim(dx / 41, dy / 39);
  };
  b.onpointerup = (e) => release(e.pointerId);
  b.onlostpointercapture = b.onpointercancel = (e) => {
    if (e.pointerId === button) {
      game.cancel();
      button = undefined;
    }
  };
  b.onclick = (e) => {
    if (e.detail === 0) {
      press("click");
      release("click");
    }
  };
  b.oncontextmenu = (e) => e.preventDefault();
}
const goal = el("aim");
function aimAt(e) {
  const box = goal.getBoundingClientRect();
  game.aim(
    (e.clientX - box.x - box.width * 0.5) / (0.423 * box.width),
    (e.clientY - box.y - box.height * 0.5) / (0.32 * box.height),
  );
}
goal.onpointerdown = (e) => {
  aimFinger = e.pointerId;
  goal.setPointerCapture(e.pointerId);
  aimAt(e);
};
goal.onpointermove = (e) => {
  if (e.pointerId === aimFinger || (scheme === "keys" && e.pointerType === "mouse")) aimAt(e);
};
goal.onlostpointercapture = () => (aimFinger = undefined);
const joystick = el("joystick");
function moveStick(e) {
  if (e.pointerId !== stick) return;
  const rect = joystick.getBoundingClientRect();
  const x = e.clientX - rect.x - rect.width / 2,
    z = e.clientY - rect.y - rect.height / 2;
  const v = stickVector(x / (rect.width * 0.36), z / (rect.height * 0.36), 0.105);
  sx = v.x;
  sz = v.y;
  el("knob").style.transform = "translate(" + sx * 49 + "%," + sz * 49 + "%)";
}
joystick.onpointerdown = (e) => {
  if (stick !== undefined || blocked()) return;
  stick = e.pointerId;
  joystick.setPointerCapture(stick);
  moveStick(e);
};
joystick.onpointermove = moveStick;
joystick.onlostpointercapture =
  joystick.onpointerup =
  joystick.onpointercancel =
    (e) => {
      if (e.pointerId === stick) stopStick();
    };
window.addEventListener(
  "pointerdown",
  (e) => {
    if (!e.target.closest("#guide,#aim,#touch,#outcome,#review,#pool")) return;
    if (e.pointerType === "touch") mode("touch");
    else if (e.pointerType === "mouse") mode("keys");
  },
  true,
);
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k.startsWith("arrow") || k === " ") e.preventDefault();
  if (e.repeat) return;
  if (k === "m") {
    toggleAudio();
    return;
  }
  if (
    ![
      " ",
      "enter",
      "escape",
      "shift",
      "w",
      "a",
      "s",
      "d",
      "i",
      "j",
      "k",
      "l",
      "c",
      "q",
      "p",
      "r",
      "v",
      "f",
    ].includes(k) &&
    !k.startsWith("arrow")
  )
    return;
  mode("keys");
  if (k === "escape" || k === "p") {
    if (replayAt >= 0 && !paused) stopReplay();
    else pause(!paused);
    return;
  }
  if (paused) {
    if (k === "enter") {
      e.preventDefault();
      pause(false);
    }
    if (k === "r") restart();
    return;
  }
  if (blocked()) return;
  if (replayAt >= 0) {
    if (k === " ") toggleReplay();
    if (k === "arrowleft" || k === "arrowright") seek(k === "arrowright" ? 1 : -1);
    return;
  }
  if (k === "f") {
    beginGive();
    return;
  }
  if (k === " ") {
    press("space");
    return;
  }
  if (k === "c") {
    game.aim(0, 0);
    return;
  }
  if (k === "r" && game.phase === "result") {
    resetAttack();
    return;
  }
  if (k === "v" && game.phase === "result") startReplay();
  keys.add(k);
});
window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (k === "f") endGive();
  keys.delete(k);
  if (k === " ") release("space");
});
function controllers(dt) {
  let devices;
  try {
    devices = navigator.getGamepads?.();
  } catch {
    devices = [];
  }
  const { used, changed, lost: disconnected, down, up } = pad.poll(devices);
  if (changed) {
    prevMode = "";
    dirty = true;
    if (disconnected && scheme === "pad") {
      pause(true, true);
      return;
    }
    if (pad.active) {
      if (button === undefined) mode("pad");
      if (paused) {
        lost = false;
        help();
      }
    }
  }
  if (ignorePad || document.hidden || portrait.matches) {
    pad.suspend();
    return;
  }
  if (used && button === undefined) mode("pad");
  if (scheme !== "pad") return;
  if (down.includes("pause")) {
    pause(!paused);
    return;
  }
  if (paused) {
    if (down.includes("restart")) restart();
    else if (down.includes("confirm") || down.includes("back")) pause(false);
    return;
  }
  if (replayAt >= 0) {
    if (down.includes("back")) {
      stopReplay();
      return;
    }
    if (down.includes("confirm")) toggleReplay();
    if (down.includes("left") || down.includes("right")) seek(down.includes("right") ? 1 : -1);
    if (pad.move.x) seek(pad.move.x * 110 * dt);
    return;
  }
  if (game.phase === "result") {
    if (down.includes("confirm")) resetAttack();
    else if (down.includes("replay")) startReplay();
    return;
  }
  if (game.phase === "ready") {
    if (down.includes("confirm") || down.includes("pass") || down.includes("shot")) press("pad");
    return;
  }
  if (up.includes("confirm") || up.includes("pass")) endGive();
  if (game.duringChase) {
    if (down.includes("confirm") || down.includes("pass")) beginGive();
    return;
  }
  if (game.phase === "attack" || game.incoming) {
    if (down.includes("centre")) game.aim(0, 0);
    else if (pad.aim.x || pad.aim.y) {
      const { x, y } = pad.aim;
      const diagonal = Math.hypot(x, y) / Math.max(Math.abs(x), Math.abs(y));
      game.aim(x * diagonal, y * diagonal);
    } else if (!game.selection) game.aim(0, 0);
    if (down.includes("confirm") || down.includes("pass")) beginGive();
    else if (down.includes("shot")) press("pad");
  }
  if (up.includes("shot")) release("pad");
}
function readInput(dt) {
  const held = (k, alt) => Number(keys.has(k) || keys.has(alt));
  const manual = scheme === "pad" && pad.active;
  const dx = Number(keys.has("l")) - Number(keys.has("j")),
    dy = Number(keys.has("k")) - Number(keys.has("i"));
  if (!manual && (dx || dy)) {
    const s = game.selection;
    game.aim((s?.x ?? 0) + dx * dt * 3.35, (s ? (0.424 - s.height) / 0.19 : 0) + dy * dt * 3.35);
  }
  return {
    x: manual ? pad.move.x : sx || held("arrowright", "d") - held("arrowleft", "a"),
    z: manual ? pad.move.y : sz || held("arrowdown", "s") - held("arrowup", "w"),
    challenge,
    shield: manual ? pad.last.has("leftTrigger") : shield || keys.has("q"),
    sprint: manual ? pad.boost : sprint || keys.has("shift"),
    ms: game.held ? performance.now() - start : 0,
  };
}
function display() {
  const g = game,
    mode = g.phase,
    review = replayAt >= 0;
  const ready = mode === "ready",
    attack = mode === "attack",
    result = mode === "result",
    chase = g.duringChase;
  const ctrl = scheme === "pad",
    touch = scheme === "touch",
    threat = g.pressure > 0;
  const regain = mode === "regain" || (attack && g.cooldown > 0.65);
  const loss = result && !g.shot;
  const tag = [
    mode,
    review,
    g.held,
    g.shielding,
    g.charge >= 1,
    g.attempt,
    scheme,
    !!pad.active,
    g.focus,
    g.incoming,
    frozen,
    g.passHeld,
    g.selected.cap,
    threat,
    regain,
    g.passes,
  ].join("/");
  if (tag !== prevMode) {
    prevMode = tag;
    const [a, b, x, , lb, rt, startKey] = names();
    const cmd = (button, keyName, text) => key(ctrl ? button : keyName) + text;
    const passKey = ctrl ? a : "F";
    const cap = "#" + g.you.cap;
    el("scheme").textContent = ctrl ? "Gamepad" : touch ? "Touch" : "Keyboard";
    el("padIcon").toggleAttribute("hidden", !ctrl);
    el("device").title = ctrl && !pad.active ? "Press a button on your gamepad or use Space" : "Controls";
    el("status").classList.toggle("active", !ctrl || !!pad.active);
    el("goals").textContent = g.goals;
    el("saves").textContent = g.saves + g.blocks;
    el("losses").textContent = g.losses;
    el("attempt").textContent = String(g.attempt).padStart(2, "0");
    marks.ring.toggleAttribute("hidden", !attack || g.passHeld);
    marks.receiver.hidden = !(ready || (attack && !g.held) || mode === "pass" || mode === "passing");
    const target = g.passTarget;
    if (target) marks.receiver.firstElementChild.textContent = "#" + target.cap;
    el("pass").hidden = !attack && !chase;
    el("give").hidden = !attack && !chase && !g.incoming;
    el("give").disabled = el("pass").disabled = g.held;
    marks.marker.hidden = !attack && !ready && !chase && !regain;
    marks.thief.hidden = !chase;
    if (chase) marks.thief.firstElementChild.textContent = "#" + g.thief.cap;
    el("activeNo").hidden = ready;
    el("activeNo").textContent = threat ? "EXPOSED" : cap;
    goal.hidden = !attack;
    el("guide").hidden = !ready && !attack && !chase;
    el("guide").classList.toggle("attack", attack);
    el("guide").classList.toggle("duel", chase);
    el("feed").hidden = review;
    el("outcome").hidden = !result || review;
    el("review").hidden = !review;
    el("shield").disabled = !attack;
    el("sprint").disabled = !attack && !chase;
    marks.marker.classList.toggle("protected", g.shielding && !g.held);
    marks.marker.classList.toggle("danger", threat);
    el("touchAction").disabled = !(attack || ready || result || g.incoming);
    el("touchAction").hidden = chase;
    el("touchAction").textContent = review
      ? "Back"
      : ready
        ? "Pass"
        : result
          ? "Next"
          : g.charge >= 1
            ? "Release"
            : "Shoot";
    el("eyebrow").textContent = ready
      ? "3 v 3  /  Attack drill"
      : result
        ? "Attack " + String(g.attempt).padStart(2, "0")
        : chase
          ? "Blue  /  #" + g.thief.cap
          : attack
            ? "White  /  " + cap + "   ·   Passes  " + g.passes
            : "In play";
    el("phase").textContent = ready
      ? "Keeper outlet"
      : chase
        ? "Win it back"
        : regain
          ? "Recovered!"
          : attack
            ? g.held
              ? "Take the shot"
              : g.passHeld
                ? "Find a pass"
                : threat
                  ? "Shield or pass"
                  : g.shielding
                    ? "Shielding"
                    : "On the attack"
            : result
              ? loss
                ? "Possession lost"
                : g.shot.blocked
                  ? "Blocked!"
                  : g.shot.save
                    ? "Saved!"
                    : "Goal!"
              : mode === "blocked"
                ? "Field block"
                : mode === "save"
                  ? "Keeper catch"
                  : mode === "goal"
                    ? "Goal!"
                    : mode === "flight" || mode === "release"
                      ? "Shot on goal"
                      : "Pass to #" + g.throwing.receiver.cap;
    el("retry").innerHTML = cmd(a, "Space", "Next attack");
    el("replay").innerHTML = cmd(x, "V", "Replay");
    el("exit").innerHTML = cmd(b, "Esc", "Back");
    el("pass").innerHTML = cmd(
      a,
      "F",
      chase ? "Hold to chase" : (g.passHeld ? "Release to #" : "Pass #") + g.selected.cap,
    );
    el("give").textContent = chase ? "Chase" : g.incoming && !g.passHeld ? "Pass" : "Pass #" + g.selected.cap;
    el("action").hidden = chase;
    if (ready) {
      el("action").innerHTML = cmd(a, "Space", "Pass to #6");
      el("caption").innerHTML = touch
        ? ""
        : ctrl && !pad.active
          ? binding("Space", "or")
          : binding(ctrl ? startKey : "P", "Controls");
      el("tip").textContent = g.opening
        ? "The keeper saves your first shot. Shield or pass to keep the ball."
        : "Pass to either teammate. Control switches on the catch.";
    } else if (chase) {
      el("caption").innerHTML = '<strong id="remaining"></strong>';
      el("tip").textContent = touch
        ? "Hold Chase to reach for the ball."
        : "Close from the side and hold " + passKey + " to reach for the ball.";
    } else if (attack) {
      el("action").innerHTML = cmd(rt, "Space", g.held ? "Release" : "Hold to shoot");
      el("caption").innerHTML = g.held
        ? "<strong>" + (g.charge >= 1 ? "Power shot" : "Charging") + '</strong><span id="fill"><i></i></span>'
        : g.passHeld
          ? binding(ctrl ? "LS" : touch ? "Stick" : "WASD", "Aim pass") + '<span id="fill"><i></i></span>'
          : threat
            ? "<strong>" + (touch ? "Tap Shield" : (ctrl ? trigger() : "Q") + "  Shield") + "</strong>"
            : touch
              ? "<strong>Stick to aim pass</strong>"
              : binding(ctrl ? "LS" : "WASD", g.shielding ? "Move" : "Swim") +
                (g.shielding
                  ? binding(ctrl ? trigger() : "Q", "Release to swim")
                  : binding(ctrl ? lb : "Shift", "Sprint") + binding(ctrl ? trigger() : "Q", "Shield")) +
                binding(ctrl ? "RS" : "IJKL", "Aim");
    } else if (result) {
      el("advice").textContent = loss
        ? "Shield before the reach or move the ball sooner."
        : g.shot.first
          ? "Opening save complete. Your next shot can score."
          : g.shot.blocked
            ? "Move sideways or pass to open a shooting lane."
            : !g.shot.save
              ? "Try the opposite corner next time."
              : !g.shot.power
                ? "Hold until the ring fills for a power shot."
                : Math.abs(g.shot.aim) < 0.74
                  ? "Aim closer to a post."
                  : "Shoot across the keeper or move closer.";
    }
  }
  if (chase) el("remaining").textContent = (mode === "turnover" ? 5 : g.timeLeft).toFixed(1) + " s";
  if (attack) {
    el("power").style.strokeDashoffset = 100 - 100 * g.charge;
    const fill = el("fill")?.firstElementChild;
    if (fill) fill.style.transform = "scaleX(" + (g.passHeld ? Math.min(1, g.passAge / 490) : g.charge) + ")";
    el("pin").style.left = (0.5 + g.target.z / 3) * 100 + "%";
    el("pin").style.top = (0.5 + (0.424 - g.target.y) * 1.46) * 100 + "%";
    el("guard").style.left = (0.5 + g.keeper.z / 3) * 100 + "%";
  }
  el("energy").hidden = !attack;
  el("energy").firstElementChild.style.transform = "scaleX(" + (threat ? 1 - g.pressure : g.energy) + ")";
}
let ticks = 0,
  slow = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = prev ? Math.min(0.15, Math.max(0, (now - prev) / 1000)) : 0;
  controllers(dt);
  if (blocked()) {
    prev = 0;
    return;
  }
  prev = now;
  const reviewing = replayAt >= 0;
  if (!dirty && ((reviewing && frozen) || (!reviewing && game.phase === "result"))) {
    if (!prevMode) display();
    return;
  }
  dirty = false;
  if (dt > 0.031) {
    if (++slow === 30) {
      view.reduce();
      slow = 0;
    }
  } else slow = Math.max(0, slow - 1);
  if (reviewing) {
    if (!frozen) replayAt = Math.min(saved.length - 1, replayAt + dt * 24);
    if (replayAt >= saved.length - 1) frozen = true;
    el("angle").textContent = saved[Math.floor(replayAt)].label;
    if (
      !prevMode ||
      el("playback").dataset.state !== [scheme, frozen, replayAt >= saved.length - 1].join("/")
    ) {
      el("playback").dataset.state = [scheme, frozen, replayAt >= saved.length - 1].join("/");
      el("playback").innerHTML =
        (scheme === "pad" ? key(names()[0]) : "") +
        (!frozen ? "Pause" : replayAt >= saved.length - 1 ? "Again" : "Play");
    }
    el("seek").value = Math.floor(replayAt);
  } else if (game.phase !== "result") {
    lag += dt;
    const input = readInput(dt);
    while (lag >= step) {
      game.update(step, input);
      lag -= step;
      if (REPLAY_ENABLED && ++ticks % 2 === 0 && game.phase !== "ready" && game.phase !== "result")
        replayFrame(game);
    }
  }
  display();
  view.draw(reviewing ? saved[Math.floor(replayAt)] : game, reviewing, reviewing ? null : marks);
}
function resize() {
  clear();
  layout();
  prev = 0;
}
coarse.onchange = portrait.onchange = resize;
window.addEventListener("resize", resize);
window.addEventListener("blur", () => {
  ignorePad = true;
  pad.suspend();
  clear();
  if (!paused && ((game.phase !== "ready" && game.phase !== "result") || replayAt >= 0)) pause(true);
});
window.addEventListener("focus", () => {
  ignorePad = false;
  prev = 0;
});
document.addEventListener("visibilitychange", () => {
  prev = 0;
  if (document.hidden) {
    pad.suspend();
    clear();
    if (game.phase === "attack" || game.duringChase) pause(true);
  }
});
resize();
requestAnimationFrame(animate);
