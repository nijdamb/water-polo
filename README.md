# Water Polo (Cloudflare Worker)

A simple in-browser, top-down water polo game. A Cloudflare Worker serves the
static game (HTML + canvas JS) and a small JSON endpoint. You play blue against
an AI attacker in red; each side has a goalie. First draft: single player vs
AI, all game logic runs client-side.

For future gameplay changes, see the [water polo rules guide](docs/water-polo-rules.md).
It covers World Aquatics and Dutch KNZB matches. The current game simplifies both.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:8787 to play (`/`), worker info at `/api/info`.

## Controls

- Move: WASD or arrow keys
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
- Pool edges are low: the ball can go out of bounds (no wall bounces). The
  opponent then gets a free ball at the spot where it went out
- Goals and out-of-bounds freeze play until you press Space to continue
- The AI reacts with a randomized delay (~0.15-0.4s) to a new ball carrier or a
  new sprint, so the attacker always has the first move
- Goalies hold their line for a randomized reaction delay (~0.2-0.5s) when a
  shot comes in, then dive to the predicted crossing point, so close hard
  shots can beat them
- Restart after full time: R
- Kit follows water polo convention. Home wears white, the visiting team
  navy, and both keepers wear red caps with a team-colour accent

## Deploy

```bash
npx wrangler login   # once, to authenticate
npm run deploy
```

`npm run dry-run` validates a deploy without publishing.

## SEO / sharing

- `public/index.html` carries meta description, canonical URL, Open Graph and
  Twitter card tags pointing at `/og-image.png` (1200x630).
- `public/og-image.png` is a real screenshot of the game, rendered with
  Playwright at 1200x630. `public/favicon.svg` + `public/favicon-32.png` are
  the favicons. Regenerate the images by screenshotting the dev server with
  Playwright (see git history for the one-off script approach).

## How it works

- `src/index.ts`: Worker entrypoint. Serves `/api/info` as JSON and delegates
  everything else to the static assets binding (`public/`).
- `public/index.html` + `public/game.js`: the game. Canvas 2D, fixed pool
  size 960x540, requestAnimationFrame loop with delta-time physics.
- `wrangler.jsonc`: Worker config: assets served through the Worker
  (`run_worker_first`), observability enabled.

## Ideas for next steps

- Real-time multiplayer: a Durable Object per match running the authoritative
  game loop over WebSockets (clients send inputs, the DO broadcasts state).
- Leaderboard: persist high scores in KV or D1.
- More players per team, passing, and a shot clock.
