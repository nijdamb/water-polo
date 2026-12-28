import { atCentre, planAttack, supportVelocity } from "./tactics.js";
import { roster } from "./roster.js";
import { exposed, reachFor, cleanTouch } from "./contest.js";
import {
  ballAtHand,
  looseBall,
  keeperRights,
  size,
  keeperDepth,
  goalLine,
  radius,
  sideLine,
  skeleton,
  world,
} from "./motion.js";
import { Vector3, Line3 } from "three";
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
const mix = (a, b, t) => a + (b - a) * t;
export const unit = (x) => clamp(x, 0, 1);
function smooth(t) {
  t = unit(t);
  return t * t * (3 - 2 * t);
}
const POWER_MS = 350;
const planInterval = 0.38;
export const step = 1 / 120;
const direction = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const shotSwing = 0.165,
  sweepSwing = 0.135,
  passSwing = 0.097,
  passSpeed = 15.8;
const keeperX = goalLine - 0.51;
const contactX = keeperX - keeperDepth * size;
const minX = -goalLine + 2.35,
  maxX = goalLine - 3.1,
  wide = sideLine - 0.94;
const aimPoint = (z) => clamp(z / 2.45, -1, 1) * 1.265;
export function goalCrossed(ball) {
  return ball.x - radius >= goalLine && Math.abs(ball.z) + radius <= 1.5 && ball.y + radius <= 0.9;
}
export function planShot(x, z, power, first, selection = null, charge = Number(power), keeperZ = 0) {
  const aim = selection ? selection.x * 1.275 : aimPoint(z);
  const speed = mix(10, 17.4, smooth(charge));
  const height = selection?.height ?? mix(0.32, 0.61, charge);
  const flight = Math.max(0.06, Math.hypot(contactX - x, aim - z) - 0.64) / speed;
  const reach = 0.395 + Math.max(0, flight - 0.2) * 2.28;
  const save = first || Math.hypot(aim - keeperZ * 0.4, (height - 0.45) * 0.7) <= reach;
  return { aim, flight, power, speed, charge, save, height, reach };
}
function actor(x, z, dir, index) {
  const { role, cap } = roster[index];
  return {
    x,
    z,
    dir,
    role,
    index,
    cap,
    energy: 1,
    reach: 0,
    transfer: 0,
    grabX: 0,
    grabY: 0,
    grabZ: 0,
    isKeeper: role === "keeper" || role === "home",
    turn: (dir * Math.PI) / 2,
    shield: 0,
    guard: 0,
    cover: 0,
    reverse: 0,
    slide: 0,
    tread: 0,
    travel: (dir * Math.PI) / 2,
    bank: 0,
    swim: 0,
    phase: index * 1.7,
    carry: 0,
    take: 0,
    load: 0,
    swing: 0,
    sweep: false,
    pickup: 0,
    block: 0,
    lean: 0,
    trapHeight: 0.62,
    offset: 0,
    absorb: 0,
    speed: 0,
    recover: 0,
  };
}
function arc(from, to, duration, u) {
  return {
    x: mix(from.x, to.x, u),
    z: mix(from.z, to.z, u),
    y: mix(from.y, to.y, u) + 4.905 * duration * duration * u * (1 - u),
  };
}
function shotEndpoint(start, shot) {
  const x = goalLine + radius + 0.004;
  const enter = (goalLine - radius - start.x) / (x - start.x);
  const margin = 1.5 - radius - 0.004;
  const z = clamp(
    shot.aim,
    (-margin - start.z * (1 - enter)) / enter,
    (margin - start.z * (1 - enter)) / enter,
  );
  return { x, y: shot.height, z };
}
function gather(a, t) {
  a.take = (1 - unit(t / 0.29)) ** 2.25;
  a.carry = 1;
  a.pickup = 1;
}
function follow(a, dt) {
  if (!a.recover) return;
  a.recover += dt;
  const t = a.recover;
  a.swing = 0.78 + 0.22 * unit(t / 0.113);
  a.load = 1 - smooth(t / 0.22);
  a.carry = a.pickup = 1 - smooth((t - 0.127) / 0.23);
  if (t > 0.36) {
    a.recover = 0;
    a.sweep = false;
    a.swing = a.carry = a.pickup = a.load = 0;
  }
}
function movement(a, x, z, dt) {
  const vx = (a.x - x) / dt,
    vz = (a.z - z) / dt;
  a.speed = Math.hypot(vx, vz);
  if (a.speed > 0.05) a.travel = Math.atan2(vx, vz);
  const stance = Math.max(a.shield, a.guard);
  const scale = stance / Math.max(1.6, a.speed);
  a.tread = unit(a.speed / 1.6) * stance;
  a.reverse = mix(a.reverse, -scale * (vx * Math.sin(a.turn) + vz * Math.cos(a.turn)), dt * 12);
  a.slide = mix(a.slide, scale * (vx * Math.cos(a.turn) - vz * Math.sin(a.turn)), dt * 12);
}
function separate(a, b, limit) {
  const gap = distance(a, b);
  if (gap >= limit) return;
  const ux = gap ? (a.x - b.x) / gap : 0,
    uz = gap ? (a.z - b.z) / gap : 1;
  const inset = a.role === "defender" ? 0.8 : 0;
  const left = minX - inset,
    right = maxX + inset * 2,
    bound = wide + 0.05;
  const x = b.x + limit * ux,
    z = b.z + limit * uz;
  a.x = clamp(x, left, right);
  a.z = clamp(z, -bound, bound);
  if (a.x === x && a.z === z) return;
  const shift = Math.sqrt(Math.max(0, limit * limit - (a.x - b.x) ** 2));
  const offset = Math.sqrt(Math.max(0, limit * limit - (a.z - b.z) ** 2));
  const edges = [
    [a.x, b.z + shift],
    [a.x, b.z - shift],
    [b.x + offset, a.z],
    [b.x - offset, a.z],
  ];
  let best = Infinity;
  for (const [tx, tz] of edges) {
    if (tx < left || tx > right || Math.abs(tz) > bound) continue;
    const change = (x - tx) ** 2 + (z - tz) ** 2;
    if (change < best) {
      best = change;
      a.x = tx;
      a.z = tz;
    }
  }
}
function touchesBlocker(d, ball) {
  if (d.guard < 0.5 || distance(d, ball) > 1.03) return false;
  const arm = skeleton(d).arms[1];
  const wrist = world(d, arm.wrist);
  const tips = world(d, new Vector3(0, 0.162, 0.042).applyQuaternion(arm.rotation).add(arm.wrist));
  const forearm = world(d, arm.elbow);
  const point = new Vector3().copy(ball);
  const gap = (a, b) => new Line3(a, b).closestPointToPoint(point, true, new Vector3()).distanceTo(point);
  return gap(wrist, tips) <= radius + 0.044 || gap(forearm, wrist) <= radius + 0.047;
}
function stroke(a, dt) {
  a.swim = mix(
    a.swim,
    unit(a.speed / 2.8) * (1 - Math.max(a.take, a.pickup, a.carry, a.shield, a.guard, a.reach, a.transfer)),
    dt * 13,
  );
  if (!a.speed) a.bank = (a.bank || 0) * (1 - 9 * dt);
  a.phase += dt * (2.45 + Math.min(6, a.speed) * 1.54 + 2 * a.tread);
}
export class Drill {
  constructor(sound = () => {}) {
    this.sound = sound;
    this.goals = 0;
    this.saves = 0;
    this.blocks = 0;
    this.steals = this.losses = this.wonBack = 0;
    this.reset();
  }
  reset() {
    this.home = actor(-goalLine + 0.92, -0.23, 1, 0);
    this.home.load = this.home.carry = this.home.pickup = 1;
    this.keeper = actor(keeperX, 0, -1, 3);
    this.attackers = [actor(-2.39, 0.14, 1, 1), actor(4.62, -5.7, 1, 4), actor(4.36, 5.7, 1, 5)];
    this.defenders = [actor(1.46, -0.57, -1, 2), actor(6.39, -4.41, -1, 6), actor(6.15, 4.46, -1, 7)];
    this.actors = [this.home, this.keeper, ...this.attackers, ...this.defenders].sort(
      (a, b) => a.index - b.index,
    );
    this.you = this.attackers[0];
    this.defender = this.defenders[0];
    for (const a of this.attackers) a.turn = direction(a, a === this.you ? this.home : this.you);
    this.phase = "ready";
    this.elapsed = this.time = this.net = this.focus = 0;
    this.chaseSide = this.passes = 0;
    this.charge = this.pressure = this.recovery = this.cooldown = 0;
    this.shielding = this.sprinting = this.passHeld = this.held = this.regained = false;
    this.selection = this.queued = this.shot = this.throwing = this.route = this.thief = null;
    this.motion = { x: 0, z: 0 };
    this.plan = null;
    this.helper = null;
    this.crashSide = 0;
    this.fieldPlayers = [...this.attackers, ...this.defenders];
    this.targets = this.attackers.slice(1);
    this.selected = this.targets[0];
    this.attempt = this.goals + this.saves + this.blocks + this.losses + 1;
    this.ball = { ...ballAtHand(this.home), spin: 0 };
  }
  get energy() {
    return this.you.energy;
  }
  get opening() {
    return this.saves + this.blocks + this.goals === 0;
  }
  get duringChase() {
    return this.phase === "chase" || this.phase === "turnover";
  }
  get timeLeft() {
    return Math.max(0, 5 - this.elapsed);
  }
  enter(phase) {
    this.phase = phase;
    this.elapsed = 0;
  }
  aim(x, y) {
    this.selection = { x: clamp(x, -1, 1), height: 0.424 - clamp(y, -1, 1) * 0.19 };
  }
  get target() {
    const s = this.selection;
    return s ? { z: s.x * 1.275, y: s.height } : { z: aimPoint(this.you.z), y: mix(0.32, 0.61, this.charge) };
  }
  get passTarget() {
    if (this.phase === "ready") return this.you;
    if (this.phase === "attack" || this.passHeld) return this.selected;
    return this.throwing?.receiver;
  }
  get incoming() {
    return this.phase === "pass" && this.route.duration - this.elapsed < 0.26;
  }
  press() {
    if (this.phase === "result") {
      this.reset();
      return;
    }
    if (this.phase === "ready") {
      this.wind(this.home, this.you);
      return;
    }
    if (!this.passHeld && (this.phase === "attack" || this.incoming)) this.held = true;
  }
  choose(x = 0, z = 0, ms = 0) {
    const from = this.incoming ? this.throwing.receiver : this.you;
    const [a, b] = this.attackers.filter((p) => p !== from);
    const power = unit(ms / 490);
    const rangeA = distance(from, a),
      rangeB = distance(from, b);
    const preference = mix(Math.min(4.3, rangeA, rangeB), Math.max(16, rangeA, rangeB), power);
    const score = (receiver, range) => {
      const dx = receiver.x - from.x,
        dz = (receiver.z - from.z) * 0.55;
      const angle =
        Math.hypot(x, z) > 0.14 ? (dx * x + dz * z) / (Math.hypot(dx, dz) * Math.hypot(x, z) || 1) : 0;
      return angle - 0.033 * Math.abs(range - preference);
    };
    return score(a, rangeA) >= score(b, rangeB) ? a : b;
  }
  beginPass(input) {
    if (this.held || this.passHeld || !(this.phase === "attack" || this.incoming)) return;
    this.passHeld = true;
    this.passAge = 0;
    this.passVector = { x: input.x, z: input.z };
    this.selected = this.choose(input.x, input.z);
  }
  updatePass(input, dt) {
    if (!this.passHeld) return;
    this.passAge += dt * 1000;
    if (Math.hypot(input.x, input.z) > 0.14) this.passVector = { x: input.x, z: input.z };
    this.selected = this.choose(this.passVector.x, this.passVector.z, this.passAge);
  }
  endPass(input) {
    if (!this.passHeld) return;
    this.updatePass(input, 0);
    this.passHeld = false;
    this.pass(this.selected);
  }
  pass(receiver = this.selected) {
    if (this.held || !this.attackers.includes(receiver)) return;
    if (this.incoming && receiver !== this.throwing.receiver) {
      this.queued = { receiver };
      return;
    }
    if (this.phase !== "attack" || receiver === this.you) return;
    this.passHeld = false;
    this.wind(this.you, receiver);
  }
  get canSweep() {
    if (this.passHeld || this.held || this.queued) return false;
    if (this.incoming) return atCentre(this.throwing.receiver);
    return this.phase === "attack" && atCentre(this.you);
  }
  sweep() {
    if (this.canSweep) this.shoot(0, true);
  }
  release(ms) {
    if (!this.held) return;
    this.held = false;
    this.shoot(ms, false);
  }
  shoot(ms, sweep) {
    if (this.incoming) {
      this.queued = { ms, sweep };
      return;
    }
    if (this.phase !== "attack") return;
    const power = ms >= POWER_MS;
    this.charge = sweep ? 0.57 : unit(ms / POWER_MS);
    const aim = sweep ? { x: this.target.z / 1.275, height: 0.265 } : this.selection;
    this.shot = planShot(this.you.x, this.you.z, power, this.opening, aim, this.charge, this.keeper.z);
    this.shot.first = this.opening;
    this.shot.sweep = this.you.sweep = sweep;
    this.wind(this.you, null);
  }
  cancel() {
    this.passHeld = false;
    this.held = false;
    this.shielding = false;
    this.charge = 0;
    this.queued = null;
    this.motion.x = this.motion.z = 0;
  }
  wind(a, receiver) {
    const target = receiver ?? { x: goalLine, z: this.shot.aim };
    const rotation = delta(a.turn, direction(a, target) + (a.sweep ? Math.PI / 2 : 0));
    const prep =
      receiver || a.sweep
        ? Math.max(0.069, 0.11 * (1 - a.load), Math.abs(rotation) * 0.062, 0.17 * (1 - a.carry))
        : Math.max(0.065, 0.244 * (1 - a.load), Math.abs(rotation) * 0.137, 0.308 * (1 - a.carry));
    this.throwing = { a, receiver, rotation, prep, from: { ...a }, facing: receiver?.turn };
    if (!receiver) {
      const k = this.keeper,
        s = this.shot;
      const start = ballAtHand({
        ...a,
        turn: a.turn + rotation,
        swim: 0,
        carry: 1,
        take: 0,
        load: 1,
        swing: 0.78,
      });
      const end = shotEndpoint(start, s);
      const ratio = (contactX - start.x) / (end.x - start.x);
      const lateral = mix(start.z, end.z, ratio);
      const targetZ = s.save ? lateral : Math.sign(s.aim) * Math.min(s.reach, Math.abs(lateral) - 0.48);
      if (this.opening) {
        const d = this.defender;
        const fraction = unit((d.x - start.x) / (end.x - start.x));
        const lane = mix(start.z, end.z, fraction);
        const edge = d.z > lane + 0.13 ? 0.55 : -0.76;
        const slide = Math.sign(edge) * Math.max(0, Math.abs(edge) - (d.z - lane) * Math.sign(edge));
        this.throwing.opening = { z: d.z, slide };
      }
      s.set = k.z;
      s.read = targetZ * clamp(1 - s.flight * 1.57, 0.14, 0.83);
    }
    this.pressure = 0;
    for (const d of this.defenders) d.reach = 0;
    this.focus = a.index;
    this.enter(receiver ? "passing" : "release");
    this.helper = null;
    this.crashSide = 0;
    if (receiver) {
      if (!a.isKeeper) {
        const teammates = this.attackers.filter((player) => player !== receiver);
        this.plan = planAttack(receiver, teammates, this.defenders, null, a);
      }
      this.motion.x = receiver.speed * Math.sin(receiver.travel);
      this.motion.z = receiver.speed * Math.cos(receiver.travel);
    } else {
      this.motion.x = this.motion.z = 0;
      for (const player of this.actors) player.speed = player.reverse = player.tread = player.slide = 0;
    }
    this.shielding = false;
    this.sprinting = false;
  }
  moveDuringPass(input, dt) {
    const { a, receiver } = this.throwing;
    if (!a.isKeeper) {
      const x = a.x,
        z = a.z;
      const glide = a.speed * Math.exp(-dt * 5.5);
      a.x = clamp(x + Math.sin(a.travel) * glide * dt, minX, maxX);
      a.z = clamp(z + Math.cos(a.travel) * glide * dt, -wide, wide);
      movement(a, x, z, dt);
    }
    const x = receiver.x,
      z = receiver.z;
    const velocity = this.motion;
    const steer =
      this.phase === "pass" && !this.passHeld && !this.held
        ? 1.72 / Math.max(1, Math.hypot(input.x, input.z))
        : 0;
    const response = 1 - Math.exp(-dt * 7);
    velocity.x = mix(velocity.x, input.x * steer, response);
    velocity.z = mix(velocity.z, input.z * steer, response);
    receiver.x = clamp(x + velocity.x * dt, minX, maxX);
    receiver.z = clamp(z + velocity.z * dt, -wide, wide);
    if (!a.isKeeper) separate(receiver, a, 1.65);
    movement(receiver, x, z, dt);
    receiver.tread = unit(receiver.speed / 2);
    this.support(dt, receiver);
    this.defence(dt, receiver);
  }
  windup(t, dt) {
    const { a, receiver, rotation, prep, from, facing } = this.throwing;
    const windTime = receiver ? passSwing : a.sweep ? sweepSwing : shotSwing;
    const u = smooth(t / prep);
    a.turn = from.turn + rotation * smooth(t / (prep + 0.04));
    a.shield = from.shield * (1 - u);
    a.take = from.take * (1 - u);
    a.pickup = mix(from.pickup, 1, smooth(t / (prep * 0.39)));
    a.swim = from.swim * (1 - smooth(t / (prep * 0.39)));
    a.carry = mix(from.carry, 1, smooth((t / prep - 0.4) / 0.6));
    a.load = mix(from.load, 1, smooth((t / prep - 0.46) / 0.54));
    a.swing = 0.78 * unit((t - prep) / windTime) ** 1.48;
    if (receiver) {
      receiver.turn = facing + delta(facing, direction(receiver, a)) * smooth(t / (prep + windTime));
      receiver.swim *= 1 - u;
    }
    if (!receiver) {
      const s = this.shot;
      const u = smooth(t / (prep + windTime));
      this.keeper.z = mix(s.set, s.read, u);
      const opening = this.throwing.opening;
      if (opening) {
        const d = this.defender;
        const z = d.z;
        d.z = opening.z + opening.slide * u;
        d.turn = direction(d, a);
        movement(d, d.x, z, dt);
      }
    }
    if (t < prep + windTime) return;
    a.recover = 0.0001;
    const start = ballAtHand(a);
    this.sound("throw");
    if (receiver) {
      const end = ballAtHand({ ...receiver, take: 1 });
      const seconds = clamp(distance(start, end) / passSpeed, 0.32, 1.3);
      const ticks = Math.round(seconds / step);
      const duration = ticks * step;
      this.selection = null;
      this.route = { start, duration };
      this.enter("pass");
    } else {
      const s = this.shot,
        k = this.keeper;
      this.defender.speed = this.defender.slide = this.defender.tread = 0;
      const end = shotEndpoint(start, s);
      const duration = distance(start, end) / s.speed;
      const ratio = (contactX - start.x) / (end.x - start.x);
      const intercept = arc(start, end, duration, ratio);
      s.flight = duration * ratio;
      s.save = s.save && keeperRights(k);
      s.startZ = k.z;
      s.target = s.save ? intercept.z : Math.sign(s.aim) * Math.min(s.reach, Math.abs(intercept.z) - 0.48);
      k.offset = clamp(s.target * 0.145, -0.143, 0.143);
      k.trapHeight = intercept.y;
      this.route = { start, end, duration, intercept };
      this.enter("flight");
    }
    Object.assign(this.ball, start);
  }
  move(input, dt) {
    const p = this.you,
      d = this.defender;
    if (!this.passHeld) this.selected = this.choose(input.x, input.z);
    const n = Math.hypot(input.x, input.z);
    this.shielding = !!input.shield;
    const sprint =
      !this.passHeld &&
      !this.shielding &&
      !this.held &&
      input.sprint &&
      n > 0.01 &&
      this.energy > (this.sprinting ? 0 : 0.2);
    this.sprinting = sprint;
    p.energy = unit(p.energy + dt * (sprint ? -0.29 : 0.24));
    const speed =
      (this.passHeld ? 1.65 : this.held ? 1.12 : this.shielding ? 2.16 : sprint ? 5.65 : 3.8) *
      Math.min(1, n);
    const protect = this.shielding && !this.held && this.elapsed > 0.085;
    p.shield = clamp(p.shield + (protect ? 1 : -1) * dt * 5.7, 0, 1);
    const x0 = p.x,
      z0 = p.z;
    const v = this.motion;
    const response =
      1 - Math.exp(-dt * (!n ? 17 : this.held ? 19 : v.x * input.x + v.z * input.z < 0 ? 15 : 11));
    v.x = mix(v.x, n ? (input.x / n) * speed : 0, response);
    v.z = mix(v.z, n ? (input.z / n) * speed : 0, response);
    if (!n && Math.hypot(v.x, v.z) < 0.065) v.x = v.z = 0;
    p.x = clamp(p.x + v.x * dt, minX, maxX);
    p.z = clamp(p.z + v.z * dt, -wide, wide);
    movement(p, x0, z0, dt);
    const target = this.shielding
      ? direction(p, d)
      : this.passHeld
        ? direction(p, this.selected)
        : this.held || !n
          ? direction(p, { x: goalLine, z: this.target.z })
          : Math.atan2(v.x, v.z);
    const setAtCentre =
      this.crashSide && this.elapsed < 0.6 && !n && !this.shielding && !this.passHeld && !this.held;
    const yaw = setAtCentre ? 0 : delta(p.turn, target);
    p.bank = mix(p.bank, clamp(yaw, -1, 1) * unit(p.speed / 2), dt * 8);
    p.turn += clamp(yaw * dt * 12, -dt * 8.6, dt * 8.6) * smooth((this.elapsed - 0.07) / 0.122);
    this.support(dt);
    this.charge = this.held ? unit(input.ms / POWER_MS) : 0;
    p.take = this.regained ? 0 : (1 - unit(this.elapsed / 0.29)) ** 2.25;
    const carry = this.passHeld || this.shielding || this.held || p.speed < 0.67 || this.elapsed < 0.185;
    if (carry) {
      p.pickup = unit(p.pickup + dt * 9);
      if (p.pickup === 1) p.carry = unit(p.carry + dt * 5.2);
    } else {
      p.carry = unit(p.carry - dt * 4.3);
      if (p.carry === 0) p.pickup = unit(p.pickup - dt * 8);
    }
    p.load = mix(p.load, this.held ? (0.25 + 0.75 * this.charge) * p.carry : 0, dt * 16);
  }
  possess(p, { regained = false, passer }) {
    this.regained = regained;
    this.you = p;
    this.focus = p.index;
    this.defender = this.defenders[this.attackers.indexOf(p)];
    this.targets = this.attackers.filter((a) => a !== p);
    this.plan = planAttack(p, this.targets, this.defenders, null, passer);
    this.rethinkAt = this.time + planInterval;
    this.recoverUntil = this.time + 0.35;
    if (!this.passHeld) this.selected = this.choose();
    this.pressure = 0;
    this.shielding = this.sprinting = false;
    this.cooldown = 0.62;
    if (regained) this.selection = null;
    this.charge = 0;
    this.enter("attack");
  }
  support(dt, p = this.you) {
    const k = this.keeper;
    const slide = clamp(0.24 * p.z, -0.81, 0.81);
    k.z += clamp(slide - k.z, -dt * 2, dt * 2);
    if (!this.plan) return;
    if (this.phase === "attack" && this.time >= this.rethinkAt) {
      this.plan = planAttack(p, this.targets, this.defenders, this.plan);
      this.rethinkAt = this.time + planInterval;
    }
    const { runner, drive, support } = this.plan;
    const response = 1 - Math.exp(-dt * 8);
    for (const a of this.targets) {
      if (a === p) continue;
      const x = a.x,
        z = a.z;
      const driving = a === runner;
      const target = driving ? drive : support;
      const velocity = supportVelocity(a, target, this.fieldPlayers, driving ? 3.35 : 2.55);
      const speed = Math.min(a.speed, 3.35);
      const vx = mix(speed * Math.sin(a.travel), velocity.x, response);
      const vz = mix(speed * Math.cos(a.travel), velocity.z, response);
      a.x = clamp(x + vx * dt, minX, maxX);
      a.z = clamp(z + vz * dt, -wide, wide);
      separate(a, p, 1.65);
      for (const other of this.attackers) if (other !== a && other !== p) separate(a, other, 1.65);
      movement(a, x, z, dt);
      const swimming = a.speed > 1.3 && distance(a, target) > 0.65;
      const heading = swimming ? a.travel : direction(a, p);
      a.turn += clamp(delta(a.turn, heading), -dt * 6.4, dt * 6.4);
      a.tread = unit(a.speed / 2) * (1 - a.swim);
      a.energy = unit(a.energy + dt * 0.22);
    }
  }
  coverDrive(primary, paired) {
    if (this.phase !== "attack" || this.time < this.recoverUntil) return;
    const { runner, outlet, drive } = this.plan;
    const guard = this.defenders[this.attackers.indexOf(outlet)];
    const help = guard === primary ? paired : guard;
    const dangerous = runner.x > 5.6 && Math.abs(runner.z) < 4.5 && distance(this.you, runner) > 3.2;
    if (this.helper) {
      if (!dangerous || this.time >= this.helpUntil || this.helper !== help) {
        this.helper = null;
        this.recoverUntil = this.time + 1.7;
      }
    } else if (dangerous && runner.speed > 1.35 && drive.x > runner.x + 0.25) {
      this.helper = help;
      this.helpUntil = this.time + 1.26;
    }
  }
  coverCentre(p, paired) {
    if (this.crashSide && !atCentre(p)) {
      this.crashSide = 0;
      this.helper = null;
      this.recoverUntil = this.time + 1.7;
    }
    if (this.phase !== "pass" || this.crashSide || !atCentre(p)) return;
    const [a, b] = this.defenders.filter((d) => d !== paired);
    this.helper = distance(a, p) < distance(b, p) ? a : b;
    this.crashSide = Math.sign(this.helper.z - p.z || 1);
  }
  defence(dt, p = this.you) {
    const b = this.ball;
    this.cooldown = Math.max(0, this.cooldown - dt);
    const canPress = this.phase === "attack" && !this.cooldown && !this.held && !this.shielding;
    const paired = this.defenders[this.attackers.indexOf(p)];
    this.coverCentre(p, paired);
    let primary = paired;
    for (const d of this.defenders) {
      if (this.crashSide && d === this.helper) continue;
      if (distance(p, d) + 0.64 < distance(p, primary)) primary = d;
    }
    if (primary !== this.defender) this.pressure = 0;
    this.defender = primary;
    if (!this.crashSide) this.coverDrive(primary, paired);
    for (const [i, d] of this.defenders.entries()) {
      const x = d.x,
        z = d.z;
      const onBall = d === primary;
      const mark = onBall
        ? p
        : d === paired
          ? this.attackers[this.defenders.indexOf(primary)]
          : this.attackers[i];
      const crash = d === this.helper && this.crashSide !== 0;
      const watch = d === this.helper ? (crash ? p : this.plan.runner) : mark;
      const gap = distance(watch, d);
      const close = onBall && canPress && exposed(p, b, d);
      const holdOff = onBall ? (this.shielding ? 1.52 : 2.06) : 1.5;
      let tx = clamp(
        mark.x + holdOff + (onBall ? clamp(this.motion.x * 0.17, 0, 0.62) : 0),
        minX,
        goalLine - 1.42,
      );
      let tz = (mark.z * (goalLine - tx)) / (goalLine - mark.x) - 0.115;
      if (crash) {
        tx = p.x;
        tz = p.z + this.crashSide * 1.14;
      } else if (d === this.helper) {
        tx = mix(tx, watch.x + 1.2, 0.72);
        tz = mix(tz, watch.z * 0.55, 0.72);
      }
      if (close) {
        const heading = direction(p, { x: goalLine, z: 0 });
        tx = b.x + 0.54 * Math.sin(heading) - 0.12 * Math.cos(heading);
        tz = b.z + 0.54 * Math.cos(heading) + 0.12 * Math.sin(heading);
      }
      const rate = Math.min(
        dt * 8,
        ((close ? 2.35 : onBall || crash ? 3.48 : 2.6) * dt) / Math.max(0.01, Math.hypot(tx - x, tz - z)),
      );
      d.x += (tx - x) * rate;
      d.z += (tz - z) * rate;
      for (const a of this.attackers) separate(d, a, onBall && a === p ? 0.87 : 1.1);
      for (const other of this.defenders) if (d !== other) separate(d, other, 1.04);
      const look = close ? direction(d, b) + 0.45 : direction(d, watch);
      d.turn += clamp(delta(d.turn, look), -dt * 9, dt * 9);
      const up = gap < 5.4 && d.x > watch.x - 0.15 && (!close || distance(d, b) > 1.05);
      d.guard = clamp(d.guard + dt * (up ? 4.6 : -6.7), 0, 1);
      d.cover = mix(d.cover, clamp((b.z - p.z) * 0.36, -0.21, 0.17), dt * 8);
      movement(d, x, z, dt);
      if (!onBall) d.reach = 0;
      if (!close) d.reach = Math.max(0, d.reach - dt * 9);
      if (onBall) {
        const threat = close && distance(d, b) < 0.97;
        this.pressure = threat ? unit(this.pressure + dt / 0.61) : 0;
        if (threat) {
          reachFor(d, b, smooth((this.pressure - 0.42) / 0.58));
          if (cleanTouch(d, p, b)) {
            this.transferBall(p, d);
            return;
          }
          if (this.pressure === 1) {
            this.cooldown = 0.38;
            this.pressure = 0;
          }
        } else d.reach = Math.max(0, d.reach - dt * 10);
      }
    }
  }
  transferBall(loser, winner) {
    this.plan = this.helper = null;
    this.crashSide = 0;
    const stolen = winner.role === "defender";
    this.thief = stolen ? winner : loser;
    this.chaseSide = 0;
    this.pressure = this.recovery = 0;
    this.passHeld = this.sprinting = this.shielding = this.held = false;
    this.queued = null;
    this.motion.x = this.motion.z = 0;
    for (const a of this.actors) {
      a.reach = a.speed = a.tread = 0;
      if (a.role === "defender") a.guard = 0;
    }
    loser.carry = loser.take = loser.pickup = loser.load = loser.shield = 0;
    winner.swim = winner.carry = winner.take = 0;
    winner.pickup = 1;
    winner.transfer = 1;
    reachFor(winner, this.ball, 0);
    this.focus = winner.index;
    this.enter(stolen ? "turnover" : "regain");
    this.sound("splash");
    if (stolen) this.steals++;
    else this.wonBack++;
  }
  clearChaseLane(dt, escape) {
    const d = this.thief;
    const dx = Math.sin(escape),
      dz = Math.cos(escape);
    for (const a of this.fieldPlayers) {
      if (a === this.you || a === d) continue;
      const x = a.x,
        z = a.z;
      const ahead = (x - d.x) * dx + (z - d.z) * dz;
      const side = (x - d.x) * dz - (z - d.z) * dx;
      if (ahead > -0.5 && ahead < 4.5 && Math.abs(side) < 2.2) {
        const slide = Math.sign(side || 1) * Math.min(dt * 2.35, 2.2 - Math.abs(side));
        a.x = clamp(x + slide * dz, Math.min(x, minX), Math.max(x, maxX));
        a.z = clamp(z - slide * dx, -wide, wide);
        for (const other of this.fieldPlayers) if (other !== a) separate(a, other, 0.89);
        a.turn += clamp(delta(a.turn, direction(a, d)), -dt * 6.4, dt * 6.4);
      }
      movement(a, x, z, dt);
    }
  }
  chase(input, dt) {
    const p = this.you,
      d = this.thief;
    const x = d.x,
      z = d.z;
    const escape = direction(d, { x: -goalLine, z: d.z * 0.32 });
    this.clearChaseLane(dt, escape);
    const aheadOfPath = (p.x - x) * Math.sin(escape) + (p.z - z) * Math.cos(escape);
    const lateral = (p.x - x) * Math.cos(escape) - (p.z - z) * Math.sin(escape);
    if (!this.chaseSide) this.chaseSide = lateral < 0 ? -1 : 1;
    const dodge = unit(1.3 - Math.abs(lateral)) * unit(2.35 - aheadOfPath) * unit(aheadOfPath * 2);
    const heading = escape - this.chaseSide * dodge * 0.91;
    d.turn += clamp(delta(d.turn, heading), -dt * 7, dt * 7);
    const pace = smooth(this.elapsed / 0.48) * 1.79;
    d.x = clamp(x + Math.sin(d.turn) * pace * dt, minX + 0.7, maxX);
    d.z = clamp(z + Math.cos(d.turn) * pace * dt, -wide, wide);
    separate(d, p, 0.89);
    for (const a of this.actors) {
      if (a !== d && a !== p && !a.isKeeper) separate(d, a, 0.89);
    }
    movement(d, x, z, dt);
    Object.assign(this.ball, looseBall(d));
    const b = this.ball;
    const pursuing = input.challenge;
    const fromX = p.x,
      fromZ = p.z;
    const dx = Math.sin(d.turn),
      dz = Math.cos(d.turn);
    const ahead = (p.x - d.x) * dx + (p.z - d.z) * dz;
    const side = this.chaseSide;
    const lane = ahead < 0.51 ? 1.02 : 0.52;
    const lead = ahead < 0.51 ? 1.25 : 0.87;
    const targetX = d.x + lead * dx + lane * side * dz,
      targetZ = d.z + lead * dz - lane * side * dx;
    const ix = pursuing ? targetX - p.x : input.x,
      iz = pursuing ? targetZ - p.z : input.z;
    const n = Math.hypot(ix, iz);
    const speed = pursuing
      ? Math.min(input.sprint ? 5.36 : 4.15, n * 9)
      : Math.min(1, n) * (input.sprint ? 5.65 : 3.8);
    p.x += (dt * speed * ix) / (n || 1);
    p.z += (dt * speed * iz) / (n || 1);
    for (const a of this.actors) {
      if (a !== p && !a.isKeeper) separate(p, a, 0.89);
    }
    p.x = clamp(p.x, minX - 0.22, maxX);
    p.z = clamp(p.z, -wide, wide);
    const angle =
      pursuing && distance(p, b) < 1.07 ? direction(p, b) + 0.28 : n ? Math.atan2(ix, iz) : direction(p, d);
    p.turn += clamp(delta(p.turn, angle), -dt * 10, dt * 10);
    movement(p, fromX, fromZ, dt);
    const open = pursuing && this.elapsed > 0.39 && distance(p, b) < 0.74 && exposed(d, b, p);
    this.recovery = open ? unit(this.recovery + dt / 0.22) : 0;
    if (open) {
      reachFor(p, b, smooth(this.recovery));
      if (cleanTouch(p, d, b)) {
        this.transferBall(d, p);
        return;
      }
    } else p.reach = Math.max(0, p.reach - dt * 9);
    if (!this.timeLeft) {
      this.losses++;
      this.enter("result");
    }
  }
  update(dt, input) {
    if (this.phase === "result") return;
    this.time += dt;
    this.elapsed += dt;
    const t = this.elapsed,
      p = this.you,
      k = this.keeper,
      b = this.ball;
    for (const a of this.actors) {
      follow(a, dt);
      stroke(a, dt);
    }
    this.updatePass(input, dt);
    if (this.phase === "turnover" || this.phase === "regain") {
      const a = this.actors[this.focus];
      a.transfer = 1 - smooth(t / 0.32);
      Object.assign(b, ballAtHand(a));
      if (t >= 0.32) {
        if (this.phase === "turnover") {
          a.pickup = 0;
          this.enter("chase");
        } else {
          this.possess(a, { regained: true });
          this.cooldown = 1.42;
          this.thief = null;
        }
      }
      return;
    }
    if (this.phase === "chase") {
      this.chase(input, dt);
      return;
    }
    if (this.phase === "passing" || this.phase === "pass") this.moveDuringPass(input, dt);
    if (this.phase === "passing" || this.phase === "release") {
      this.windup(t, dt);
    } else if (this.phase === "pass") {
      const { receiver } = this.throwing;
      const { start, duration } = this.route;
      const u = unit(t / duration);
      const end = ballAtHand({ ...receiver, take: 1 });
      receiver.take = smooth((u - 0.24) / 0.76);
      Object.assign(b, arc(start, end, duration, u));
      b.spin += dt * 8;
      if (t >= duration - 1e-8) {
        const passer = this.throwing.a;
        if (!passer.isKeeper) this.passes++;
        this.possess(receiver, { passer });
        gather(receiver, 0);
        Object.assign(b, ballAtHand(receiver));
        this.sound("catch");
      }
    } else if (this.phase === "attack") {
      this.move(input, dt);
      if (this.queued !== null && t >= 0.058) {
        const queued = this.queued;
        this.queued = null;
        if (queued.receiver) this.pass(queued.receiver);
        else this.shoot(queued.ms, queued.sweep);
      }
    } else if (this.phase === "flight") {
      const s = this.shot,
        { start, end, duration } = this.route;
      const react = Math.min(0.14, s.flight * 0.23);
      const push = smooth((t - react) / (s.flight - react));
      k.block = push;
      k.lean = s.target * 0.35 * push;
      k.z = mix(s.startZ, s.target - k.offset, push);
      Object.assign(b, arc(start, end, duration, unit(t / duration)));
      b.spin += dt * 17;
      const block = !this.opening && t < s.flight && this.defenders.find((d) => touchesBlocker(d, b));
      if (block) {
        this.defender = block;
        s.blocked = true;
        s.save = false;
        s.tip = { ...b };
        this.blocks++;
        this.sound("block");
        this.enter("blocked");
      } else if (t >= s.flight && s.save) {
        this.enter("save");
        this.saves++;
        this.sound("block");
        Object.assign(b, ballAtHand(k));
      } else if (goalCrossed(b)) {
        this.enter("goal");
        this.goals++;
        this.sound("goal");
      }
    } else if (this.phase === "blocked") {
      const tip = this.shot.tip;
      const u = unit(t / 0.57);
      b.x = tip.x - 1.28 * u;
      b.z = tip.z + (tip.z >= this.defender.z ? 1 : -1) * 0.86 * u;
      b.y = mix(tip.y, 0.078, u) + 1.55 * u * (1 - u);
      b.spin += dt * 13;
      this.defender.guard = 1 - smooth(t / 0.48);
      if (t > 0.85) this.enter("result");
    } else if (this.phase === "save" || this.phase === "goal") {
      const s = this.shot;
      const u = smooth((t - 0.09) / 0.62);
      k.lean = s.target * 0.35 * (1 - u);
      k.z = (s.target - k.offset) * (1 - u * 0.48);
      if (s.save) {
        k.absorb = smooth(t / 0.18);
        k.trapHeight = mix(this.route.intercept.y, 0.34, smooth((t - 0.12) / 0.51));
        k.offset = clamp(s.target * 0.145, -0.143, 0.143) * (1 - u);
        Object.assign(b, ballAtHand(k));
      } else {
        k.block = 1 - u;
        b.spin += dt * 9;
        b.x = mix(this.route.end.x, goalLine + 0.64, smooth(t / 0.109)) - 0.32 * smooth((t - 0.1) / 0.61);
        b.y = mix(s.height, 0.086, smooth(t / 0.38));
        this.net = Math.sin(unit(t / 0.44) * Math.PI) * 0.34;
      }
      if (t > 0.85) this.enter("result");
    }
    if (["ready", "attack", "passing", "release"].includes(this.phase)) {
      const a = this.actors[this.focus];
      Object.assign(b, a.carry > 0 || a.take > 0 ? ballAtHand(a) : looseBall(a));
      if (this.phase === "attack") this.defence(dt);
    }
  }
}
