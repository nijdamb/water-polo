import { goalLine } from "./motion.js";

const goal = { x: goalLine, z: 0 };
export const atCentre = (player) => player.x >= goalLine - 5.25 && Math.abs(player.z) <= 2.5;
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function clearance(a, b, player, start = 0) {
  const x = b.x - a.x,
    z = b.z - a.z;
  const t = clamp(((player.x - a.x) * x + (player.z - a.z) * z) / (x * x + z * z || 1), start, 1);
  return Math.hypot(player.x - a.x - t * x, player.z - a.z - t * z);
}

function openings(carrier, ahead, defenders, depths, widths) {
  const options = [];
  for (const x of depths) {
    for (const z of widths) {
      const target = { x, z };
      const length = gap(carrier, target);
      if (length < 3.3 || clearance(carrier, goal, target) < 1.2) continue;
      const room = Math.min(3.2, ...defenders.map((d) => gap(d, target)));
      // Ignore pressure right at the thrower's hand when comparing passing lanes.
      const lane = Math.min(2.2, ...defenders.map((d) => clearance(carrier, target, d, 0.24)));
      const crowding = Math.max(0, 3.8 - clearance(carrier, ahead, target)) * 2;
      const angle = Math.atan2(x - carrier.x, z - carrier.z);
      options.push({ target, length, space: room - crowding, lane, angle });
    }
  }
  return options;
}

function routeCost(player, target, defenders, previous) {
  const nearest = Math.min(...defenders.map((d) => clearance(player, target, d)));
  const detour = Math.max(0, 1.35 - nearest) * 2;
  const change = previous ? gap(target, previous) : 0;
  return (gap(player, target) + change) * 0.32 + detour;
}

function spacing(runner, outlet, drive, support) {
  const angle = Math.cos(drive.angle - support.angle);
  const crossDrive = Math.max(0, 2 - clearance(runner, drive.target, support.target));
  const crossOutlet = Math.max(0, 2 - clearance(outlet, support.target, drive.target));
  return 2.3 * (1 - Math.max(0, angle)) - crossDrive - crossOutlet;
}

export function planAttack(carrier, teammates, defenders, previous, passer) {
  const ahead = {
    x: carrier.x + Math.sin(carrier.travel) * carrier.speed * 0.66,
    z: carrier.z + Math.cos(carrier.travel) * carrier.speed * 0.66,
  };
  const high = goalLine - 3.25;
  const deep = clamp(carrier.x + 5.4, 6.6, high);
  const retreat = Math.min(0, carrier.x + 3);
  const point = clamp(carrier.x - 2.65, 0.3 + retreat, 6.2);
  const wide = clamp(carrier.x + 2.6, 2.6 + retreat, 6.4);
  const drives = openings(carrier, ahead, defenders, new Set([deep, high]), [-4.2, -2.25, 0, 2.25, 4.2]);
  const outlets = openings(carrier, ahead, defenders, [point, wide], [-6.4, -3.6, 0, 3.6, 6.4]);
  let best = -Infinity,
    plan;
  for (const [i, runner] of teammates.entries()) {
    const outlet = teammates[1 - i];
    const keep = previous?.runner === runner;
    const supports = outlets.map((option) => {
      const { target, length, space, lane } = option;
      const distanceCost = 0.26 * Math.abs(target.z) + 0.52 * Math.abs(length - 5.8);
      const crossing = Math.max(0, 2.7 - clearance(outlet, target, ahead)) * 1.6;
      const swim = routeCost(outlet, target, defenders, keep && previous.support);
      return { ...option, score: space + 1.6 * lane - distanceCost - crossing - swim };
    });
    for (const drive of drives) {
      const swim = routeCost(runner, drive.target, defenders, keep && previous.drive);
      const finishRun = keep ? 3.2 - 1.1 * Math.max(0, runner.x - drive.target.x) : 0;
      const threat = drive.space + 0.95 * drive.lane - 0.85 * gap(drive.target, goal);
      const centre = atCentre(drive.target) && Math.abs(carrier.z) > 3 ? 2 : 0;
      const advanced = 0.23 * clamp(runner.x - outlet.x, -6, 6);
      const driveScore = advanced + centre + threat - swim + finishRun + (passer === runner ? 0.65 : 0);
      for (const support of supports) {
        if (gap(drive.target, support.target) < 4.2) continue;
        const score = driveScore + support.score + spacing(runner, outlet, drive, support);
        if (score <= best) continue;
        best = score;
        plan = { runner, outlet, drive: drive.target, support: support.target };
      }
    }
  }
  return plan;
}

export function supportVelocity(player, target, players, pace) {
  const length = gap(player, target);
  const speed = Math.min(pace, length * 2.35);
  const x = (target.x - player.x) / (length || 1),
    z = (target.z - player.z) / (length || 1);
  let lateral = 0;
  for (const other of players) {
    if (other === player) continue;
    const dx = other.x - player.x,
      dz = other.z - player.z;
    const ahead = dx * x + dz * z;
    const side = dx * z - dz * x;
    if (ahead <= 0 || ahead >= 2.6 || Math.abs(side) > 1.45) continue;
    lateral -= Math.sign(side || 1) * (1.45 - Math.abs(side)) * (2.6 - ahead);
  }
  const scale = speed / Math.hypot(1, lateral);
  return { x: (x + z * lateral) * scale, z: (z - x * lateral) * scale };
}
