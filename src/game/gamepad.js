const clamp = (x) => Math.max(0, Math.min(x, 1));
export function stick(x = 0, y = 0, dead = 0.145) {
  const r = Math.hypot(x, y);
  if (r <= dead) return { x: 0, y: 0 };
  const v = clamp((r - dead) / (0.97 - dead));
  const scale = (v * (0.68 + 0.32 * v)) / r;
  return { x: x * scale, y: y * scale };
}
const buttons = [
  "confirm",
  "shot",
  "replay",
  "restart",
  "boost",
  null, // RB / R1 is reserved for the backhand.
  "leftTrigger",
  "sweep",
  "view",
  "pause",
  "l3",
  "centre",
  "up",
  "down",
  "left",
  "right",
];
const sampleButtons = (pad, previous) => {
  const hits = new Set();
  buttons.forEach((name, i) => {
    if (name === null) return;
    const button = pad.buttons[i];
    if (button?.pressed || button?.value > (previous.has(name) ? 0.11 : 0.29)) hits.add(name);
  });
  return hits;
};
export class Controller {
  constructor() {
    this.active = null;
    this.last = new Set();
    this.lock = false;
    this.neutral();
  }
  neutral() {
    this.move = { x: 0, y: 0 };
    this.aim = { x: 0, y: 0 };
    this.boost = false;
  }
  suspend() {
    this.lock = true;
    this.neutral();
  }
  poll(list) {
    const live = Array.from(list || []).filter(
      (p) => p && p.connected !== false && p.axes.length >= 4 && p.buttons.length >= 10,
    );
    const previous = this.active;
    const pad = live.find((p) => p.index === previous?.index && p.id === previous.id) ?? live[0] ?? null;
    const changed = pad?.index !== previous?.index || pad?.id !== previous?.id;
    this.active = pad;
    if (changed) {
      this.last.clear();
      this.neutral();
      this.lock = this.lock || !!previous;
    }
    if (!pad) return { changed, lost: !!previous, down: [], up: [], used: false };
    this.sony = /DualShock|DualSense|^Wireless Controller|054c|PlayStation/i.test(pad.id);
    const hits = sampleButtons(pad, this.last);
    const motion = stick(pad.axes[0], pad.axes[1]);
    const aim = stick(pad.axes[2], pad.axes[3], 0.175);
    const down = [...hits].filter((key) => !this.last.has(key));
    const up = [...this.last].filter((key) => !hits.has(key));
    this.last = hits;
    if (this.lock) {
      if (!hits.size && !motion.x && !motion.y && !aim.x && !aim.y) this.lock = false;
      return { changed, lost: changed && !!previous, down: [], up: [], used: false };
    }
    this.move = motion;
    this.aim = aim;
    this.boost = hits.has("boost") || hits.has("l3");
    return {
      changed,
      lost: false,
      down,
      up,
      used: !!(down.length || motion.x || motion.y || aim.x || aim.y),
    };
  }
}
