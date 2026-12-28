# Water Polo

Play a 3D attack drill at `/` or the original 90-second match at `/classic/`. Both games run in the browser. The Cloudflare Worker serves the games and exposes worker information at `/api/info`.

For future gameplay changes, see the [water polo rules guide](docs/water-polo-rules.md).
It covers World Aquatics and Dutch KNZB matches. The current game simplifies both.

## Run locally

```sh
npm ci
npm run dev
```

Open [Water Polo 3D](http://localhost:8787/) or [Classic](http://localhost:8787/classic/). The 3D game requires WebGL 2. Use the Classic link if 3D is unavailable.

## 3D attack drill

Play white and attack the right goal. The keeper saves your first shot. Pass to either wing or shoot directly on the next attack. The turquoise marker shows your intended receiver. Control switches on the catch.

| Action                       | Xbox / PlayStation       | Keyboard               |
| ---------------------------- | ------------------------ | ---------------------- |
| Keeper outlet or next attack | A / ×                    | Space                  |
| Swim and aim a pass          | Left stick               | WASD or arrows         |
| Pass                         | Release A / ×            | Release F              |
| Shield                       | Hold LT / L2             | Hold Q                 |
| Sprint                       | LB / L1                  | Shift                  |
| Aim shot                     | Right stick              | IJKL                   |
| Charge and shoot             | Hold and release RT / R2 | Hold and release Space |
| Chase after a steal          | Hold A / ×               | Hold F                 |
| Pause and see controls       | Menu / Options           | P                      |

Use landscape mode on touchscreens. Hold Pass and aim with the stick. Tap Shield to toggle it or drag Shoot to aim.

See [3D gameplay and release notes](docs/3d-game.md) for passing, team positioning and the replay switch.

## Build and check

```sh
npm run check
npm test
npm run dry-run
```

[Wrangler’s custom build](https://developers.cloudflare.com/workers/wrangler/custom-builds/) runs `npm run build` during development and deployment. Edit the 3D source in `src/game/`. The build bundles Three.js and fonts into `public/index.html`. This generated file can also be opened offline.

**Replay is on in local development and off in hosted builds.** Keep it off on public hosts until the player models pass the [close-up checks](docs/3d-game.md#replay-release-check).

## Classic controls

- Move with WASD or the arrow keys.
- Sprint with Shift or tap Sprint on mobile. The home swimmer has a slightly
  larger stamina reserve and recovers faster.
- Tap Space or the mobile Shoot button for a quick shot. Hold and release for
  a stronger shot. Swim up or down to steer the yellow target.
- You need about 0.9 seconds of contact to steal. The away defender needs
  about 1.5 seconds. Break contact to cancel a tackle.
- Your goalie holds the ball after a catch until you press Space or Pass. The
  away defender drops back near its starting position while the goalie holds it.
  Your goalie leads you on long passes. High passes become catchable near their
  landing point.
- The ball can go out of bounds over the low pool edges. The
  opponent then gets a free ball at the spot where it went out.
- Goals and out-of-bounds freeze play until you press Space to continue.
- The AI reacts with a randomized delay (0.15 to 0.4 seconds) to a new ball carrier or a
  new sprint, so the attacker always has the first move.
- Goalies hold their line for a randomized reaction delay (0.2 to 0.5 seconds) when a
  shot comes in, then dive to the predicted crossing point, so close hard
  shots can beat them.
- Press R to restart after full time.
- Kit follows water polo convention. Home wears white, the visiting team
  navy, and both keepers wear red caps with a team-colour accent.

## Deploy

Use `npm run dry-run` to validate the build without publishing. For an approved release, authenticate once with `npx wrangler login` and run `npm run deploy`.

## Project layout

- `src/index.ts` serves the API and forwards game requests to the static assets binding.
- `src/game/drill.js` runs the 3D simulation at 120 steps per second. The renderer and input handling run in the browser.
- `public/classic/` contains the original canvas game and its controls.
- `public/og-image.png` and `public/classic/og-image.png` are 1200 × 630 screenshots of the respective games. Capture their local routes with Playwright to refresh them.

## Ideas for next steps

- Run multiplayer matches in Durable Objects over WebSockets.
- Persist high scores in KV or D1.
- Add a shot clock and expand the teams.
