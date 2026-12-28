function replayLabel(game, camera, taking, goal) {
  const number = " · #" + game.actors[camera].cap;
  if (game.phase === "blocked") return "Field block";
  if (game.phase === "turnover") return "Steal · #" + game.thief.cap;
  if (game.phase === "chase") return "Pursuit";
  if (game.phase === "regain") return "Won back" + number;
  if (game.phase === "attack" && game.shielding && !game.held) return "Shield" + number;
  if (goal) {
    if (game.phase === "goal") return "Goal";
    return game.phase === "save" ? "Two-hand save" : "Goalkeeper";
  }
  if (camera === game.home.index) return "Keeper outlet";
  if (taking) return "Catch" + number;
  if (game.phase === "passing" || game.phase === "pass") return "Pass" + number;
  if (game.phase === "attack" && !game.held) return "Control" + number;
  return (game.shot?.sweep ? "Sweep" : "Shot") + number;
}

export function recordFrame(g, saved) {
  const { phase, elapsed, actors, ball, focus, throwing, route } = g;
  const passing = phase === "pass";
  const receiving = passing && elapsed > route.duration * 0.44;
  const shot = phase === "flight" || phase === "goal" || phase === "save";
  const goal = shot && (phase !== "flight" || elapsed > Math.min(0.17, g.shot.flight * 0.4));
  const duel = g.duringChase || phase === "regain";
  let camera = focus;
  if (phase === "blocked") camera = g.defender.index;
  else if (goal) camera = g.keeper.index;
  else if (receiving) camera = throwing.receiver.index;
  else if (duel) camera = g.you.index;
  const who = actors[camera];
  const taking = receiving || (phase === "attack" && elapsed < 0.32);
  const label = replayLabel(g, camera, taking, goal);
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
