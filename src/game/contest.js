import { Vector3, Line3 } from "three";
import { localBall, world, skeleton, radius } from "./motion.js";
const gap = (p, b) => Math.hypot(p.x - b.x, p.z - b.z);
export function exposed(p, b, d) {
  if (p.take > 0.02 || p.transfer || b.y < 0 || b.y > 0.62) return false;
  const x = b.x - p.x,
    z = b.z - p.z,
    dx = d.x - p.x,
    dz = d.z - p.z;
  const forward = x * dx + z * dz;
  if (forward < 0.1 * Math.hypot(dx, dz)) return false;
  const t = Math.max(0, Math.min(1, -(x * (dx - x) + z * (dz - z)) / ((dx - x) ** 2 + (dz - z) ** 2 || 1)));
  return Math.hypot(x + t * (dx - x), z + t * (dz - z)) > 0.312;
}
export function reachFor(d, b, amount) {
  const at = localBall(d, b);
  d.grabX = at.x;
  d.grabY = at.y;
  d.grabZ = at.z;
  d.reach = amount;
}
export function cleanTouch(d, p, b) {
  if (!exposed(p, b, d) || d.reach < 1 || gap(d, b) > 0.79 || d.grabZ < 0.14 || gap(d, p) < 0.77)
    return false;
  const arm = skeleton(d).arms[0];
  if (world(d, arm.palm).distanceTo(b) > 0.012) return false;
  const wrist = world(d, arm.wrist),
    elbow = world(d, arm.elbow);
  const ball = new Vector3().copy(b);
  const forearm = new Line3(elbow, wrist),
    hand = new Line3(wrist, ball);
  const target = skeleton(p);
  const points = [world(p, target.head), world(p, new Vector3())];
  for (const point of points) {
    if (hand.closestPointToPoint(point, true, new Vector3()).distanceTo(point) < 0.255) return false;
    if (forearm.closestPointToPoint(point, true, new Vector3()).distanceTo(point) < 0.27) return false;
  }
  for (const arm of target.arms) {
    const joint = world(p, arm.elbow),
      other = world(p, arm.wrist);
    const line = new Line3(joint, other);
    if (line.closestPointToPoint(wrist, true, new Vector3()).distanceTo(wrist) < 0.102) return false;
    if (forearm.closestPointToPoint(other, true, new Vector3()).distanceTo(other) < 0.105) return false;
  }
  return world(d, skeleton(d).arms[1].wrist).distanceTo(ball) > radius + 0.18;
}
