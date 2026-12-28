import { Vector3, Euler, Quaternion, Matrix4 } from "three";

const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
export const size = 1.02,
  radius = 0.108 * size,
  goalLine = 12.5,
  sideLine = 10;
export const localGrip = vec(0, 0.075, 0.126);
export const keeperDepth = 0.435;
export function keeperRights(a) {
  return a.isKeeper && goalLine + a.dir * a.x >= 0 && goalLine + a.dir * a.x <= 6;
}
export function world(a, local) {
  const c = Math.cos(a.turn),
    s = Math.sin(a.turn);
  return vec(
    a.x + size * (local.x * c + local.z * s),
    lift(a) + local.y * size,
    a.z + size * (local.z * c - local.x * s),
  );
}
export function localBall(a, b) {
  const c = Math.cos(a.turn),
    s = Math.sin(a.turn);
  const dx = b.x - a.x,
    dz = b.z - a.z;
  return vec((dx * c - dz * s) / size, (b.y - lift(a)) / size, (dz * c + dx * s) / size);
}
function frame(normal, fingers) {
  const z = normal.normalize(),
    x = fingers.clone().cross(z).normalize(),
    y = z.clone().cross(x);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}
function pose(x, y, z, n, f = vec(0, 1, 0)) {
  return { point: vec(x, y, z), q: frame(n, f) };
}
function blend(a, b, t) {
  a.point.lerp(b.point, t);
  a.q.slerp(b.q, t);
  return a;
}
function wristAt(grip) {
  return grip.point.clone().sub(localGrip.clone().applyQuaternion(grip.q));
}
function lift(a) {
  return (
    0.103 +
    0.017 * Math.sin(a.phase + a.index * 2) +
    0.066 * Math.max(a.carry, a.take) +
    0.106 * a.load +
    0.038 * a.shield +
    0.118 * a.guard +
    a.block * (0.098 + Math.max(0, a.trapHeight - 0.64)) +
    (0.023 * Math.cos(2 * a.phase) - 0.067) * a.swim +
    0.072 * Math.sin(a.swing * Math.PI)
  );
}
function sweepGrip(a, grip) {
  const low = pose(-0.31, (0.134 - lift(a)) / size, 0.46, vec(-0.22, -0.78, 0.58), vec(-0.4, 0.32, 0.92));
  const set = blend(grip, low, a.load);
  const u = a.swing;
  const wide = pose(-0.62, -0.12, 0.34, vec(-0.8, -0.26, 0.2), vec(-0.3, 0.02, 0.96));
  if (u <= 0.4) return blend(set, wide, u / 0.4);
  const release = pose(-0.72, -0.025, 0.095, vec(-0.93, 0.18, -0.23), vec(-0.23, -0.06, 0.95));
  if (u <= 0.78) return blend(wide, release, (u - 0.4) / 0.38);
  const finish = pose(-0.52, -0.11, -0.28, vec(-0.45, -0.67, -0.69), vec(-0.9, 0.17, 0.1));
  return blend(release, finish, ease((u - 0.78) / 0.22));
}
function delivery(a) {
  const high = pose(-0.366, 0.285, 0.212, vec(0.58, 0.78, 0.23), vec(0.12, 0.22, -0.95));
  const reach = pose(-0.32, 0.37, 0.548, vec(0.05, 0.46, 1), vec(0.12, 1, -0.38));
  const cocked = pose(-0.421, 0.445, -0.274, vec(0.12, 0.55, 0.88), vec(0.12, 0.87, -0.52));
  const grip = blend(high, reach, a.take);
  if (!a.sweep) blend(grip, cocked, a.load);
  if (a.shield) {
    const protectedGrip = pose(-0.438, 0.294, -0.285, vec(0.54, 0.825, 0.19), vec(-0.11, 0.22, -0.969));
    blend(grip, protectedGrip, a.shield * (1 - a.load));
  }
  if (a.sweep) return sweepGrip(a, grip);
  const u = a.swing;
  if (u > 0) {
    const whip = pose(-0.318, 0.61, 0.038, vec(0.09, 0.24, 1));
    const release = pose(-0.181, 0.384, 0.602, vec(0.02, -0.26, 1), vec(0.3, 0.85, 0.39));
    const finish = pose(0.048, -0.035, 0.62, vec(0.49, -0.84, 0.12), vec(0.38, 0.65, 0.94));
    if (u <= 0.46) return blend(grip, whip, u / 0.46);
    if (u <= 0.78) return blend(whip, release, (u - 0.46) / 0.32);
    return blend(release, finish, ease((u - 0.78) / 0.22));
  }
  return grip;
}
function scoop(a) {
  return pose(-0.194, (0.113 - lift(a)) / size, 0.474, vec(0.38, 0.92, 0.01), vec(0.28, -0.15, 1));
}
function gatherGrip(a) {
  return pose(a.grabX, a.grabY, a.grabZ, vec(0.09, 0.36, 1), vec(0.04, 1, -0.36));
}
function contact(a) {
  const grip = delivery(a);
  const ball = blend(scoop(a), grip, Math.max(a.carry, a.take));
  return a.transfer ? blend(ball, gatherGrip(a), a.transfer) : ball;
}
function trap(a, side) {
  const depth = keeperDepth - 0.112 * a.absorb;
  return pose(
    a.offset / size,
    (a.trapHeight - lift(a)) / size,
    depth,
    vec(-side * 0.937, 0.115 + 0.24 * a.absorb, 0.332),
    vec(side * 0.15, 0.96, -0.24),
  );
}
export function ballAtHand(a) {
  return world(a, keeperRights(a) && a.block === 1 ? trap(a, 1).point : contact(a).point);
}
export function looseBall(a) {
  const side = -0.194 + 0.194 * a.swim;
  return world(
    a,
    vec(side, (0.113 + 0.017 * a.swim * Math.sin(a.phase * 2) - lift(a)) / size, 0.474 + 0.145 * a.swim),
  );
}

// Intersect the two bone-length spheres. The pole chooses the elbow's side of the arm.
function bend(shoulder, wrist, pole) {
  const upper = 0.31,
    fore = 0.277;
  const axis = wrist.clone().sub(shoulder);
  const reach = clamp(axis.length(), 0.094, upper + fore - 0.002);
  axis.normalize();
  wrist.copy(shoulder).addScaledVector(axis, reach);
  const along = (upper * upper - fore * fore + reach * reach) / (2 * reach);
  const normal = pole.sub(shoulder);
  normal.addScaledVector(axis, -normal.dot(axis)).normalize();
  return shoulder
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(normal, Math.sqrt(Math.max(0, upper * upper - along * along)));
}
export function skeleton(a) {
  const { carry, load, take, swim, phase: f, swing, block } = a;
  const body = new Euler(
    0.073 + 1.14 * swim - 0.13 * load + 0.28 * swing - 0.148 * a.reverse + 0.085 * a.guard,
    -0.54 * load + 0.68 * swing + 0.14 * take - 0.78 * a.shield * (1 - load),
    (0.28 * Math.cos(f) - 0.12 * (a.bank || 0)) * swim - 0.22 * a.lean - 0.074 * load - 0.117 * a.slide,
    "YXZ",
  );
  if (a.sweep) {
    body.y = 0.14 * take + 0.45 * load - 0.82 * swing;
    body.z += 0.22 * load;
  }
  const head = vec(0, 0.195, 0.037).applyEuler(body);
  head.y += 0.074 * swim;
  const gaze = new Euler(
    -0.1 + 0.08 * swim - 0.19 * take - 0.22 * block * (1 - a.absorb),
    -0.09 * load - 0.22 * take + 0.22 * a.lean + 0.3 * (a.bank || 0) * (1 - a.shield) - 0.094 * a.shield,
    -0.11 * a.lean,
  );
  const arms = [-1, 1].map((s, i) => {
    const phase = f + i * Math.PI,
      cycle = Math.sin(phase),
      rise = Math.cos(phase);
    const shoulder = vec(s * 0.21, 0, 0).applyEuler(body);
    const pole = vec(s * 0.47, -0.235, -0.05);
    const depth = -lift(a) / size;
    const hand = pose(
      s * (0.456 + 0.072 * cycle),
      depth + 0.035 * rise,
      0.32 + 0.1 * rise,
      vec(-s * 0.23, -1, 0.21),
      vec(-s * 0.4, 0.04, 0.96),
    );
    if (a.isKeeper)
      blend(
        hand,
        pose(
          s * (0.57 + 0.046 * cycle),
          0.016 + 0.037 * rise,
          0.26 + 0.085 * rise,
          vec(-s * 0.28, -0.76, 0.55),
          vec(s * 0.3, 0.29, 0.88),
        ),
        1,
      );
    if (swim > 0) {
      const recovery = Math.max(0, rise);
      const width = 0.267 + 0.167 * recovery;
      const stroke = pose(
        s * width,
        0.262 * rise - 0.052,
        0.515 * cycle + 0.064,
        vec(-s * 0.24, -0.8, -0.52 * cycle),
        vec(-s * 0.17, -0.41 * cycle, 0.82),
      );
      blend(hand, stroke, swim);
      pole.lerp(vec(s * 0.442, 0.3 * rise + 0.148, 0.245 * cycle - 0.048), swim);
    }
    const handling = Math.max(carry, take, a.pickup);
    if (i === 0 && handling > 0) {
      const grip = contact(a);
      grip.point = wristAt(grip);
      blend(hand, grip, handling);
      const elbow = vec(-0.465, -0.12, 0.03).lerp(vec(-0.51, -0.08, 0.24), take);
      elbow.lerp(vec(-0.566, -0.074, -0.327), a.shield);
      elbow.lerp(vec(-0.58, 0.116, -0.219), load);
      elbow.lerp(vec(-0.366, 0.157, 0.478), ease(swing / 0.48));
      elbow.lerp(vec(-0.393, -0.025, 0.291), ease((swing - 0.55) / 0.43));
      if (a.sweep) elbow.lerp(vec(-0.52, -0.21, 0.23 - 0.45 * swing), Math.max(load, swing));
      pole.lerp(elbow, handling);
    } else if (i === 1 && handling > 0) {
      blend(
        hand,
        pose(
          0.415 + 0.055 * cycle,
          depth + 0.025 * rise,
          0.428 + 0.051 * rise - 0.14 * swing,
          vec(-0.11, -0.95, 0.22),
          vec(-0.47, 0.05, 0.97),
        ),
        handling,
      );
    }
    const support = i === 1 ? a.shield : a.guard;
    if (support > 0) {
      const sweep = Math.sin(f * 1.63);
      const beat = Math.cos(f * 1.63);
      const scull = pose(
        s * (0.384 + 0.109 * sweep),
        depth - 0.018 + 0.026 * beat,
        0.343 + 0.094 * beat + 0.053 * a.reverse,
        vec(s * 0.51 * beat, -0.88, 0.42 * a.reverse),
        vec(-s * 0.36, 0.05, 1),
      );
      blend(hand, scull, support);
      pole.lerp(vec(s * 0.444, -0.215, 0.137), support);
    }
    if (i === 1 && a.guard > 0) {
      const reach = pose(
        0.202 + a.cover,
        0.493 + 0.027 * rise,
        0.235,
        vec(0.046, -0.06, 1),
        vec(-0.085, 1, 0.082),
      );
      blend(hand, reach, a.guard);
      pole.lerp(vec(0.47, 0.153, 0.143), a.guard);
    }
    if (a.reach > 0) {
      if (i === 0) {
        const intercept = gatherGrip(a);
        intercept.point = wristAt(intercept);
        blend(hand, intercept, a.reach);
        pole.lerp(vec(-0.4, -0.17, 0.15), a.reach);
      } else
        blend(
          hand,
          pose(0.415, depth - 0.028, 0.184, vec(-0.11, -0.95, 0.22), vec(-0.47, 0.05, 0.97)),
          a.reach,
        );
    }
    if (block > 0 && keeperRights(a)) {
      const grip = trap(a, s);
      grip.point = wristAt(grip);
      blend(hand, grip, block);
      pole.lerp(vec(0.46 * s, -0.257, 0.09), block);
    }
    const wrist = hand.point;
    const elbow = bend(shoulder, wrist, pole);
    return {
      shoulder,
      elbow,
      wrist,
      rotation: hand.q,
      palm: localGrip.clone().applyQuaternion(hand.q).add(wrist),
    };
  });
  return { arms, head, body, gaze, y: lift(a) };
}
