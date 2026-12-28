# Water Polo 3D

## Passing and possession

Start with the outlet to #6. Aim up and right for #8, then down towards #9. When two players line up, a longer hold favours the farther receiver. The direction and distance controls follow [EA's FIFA manual](https://eaassets-a.akamaihd.net/eahelp/manuals/fifa-13-manuals_Sony%20Playstation%203.pdf#page=2).

The passer glides through release. Use the left stick during flight to move into the catch. You can queue another pass or shot in the last 260 ms. The next throw starts after the catch. Passes currently reach the selected teammate without interception.

Hold LT / L2 and back away to shield. If blue steals the ball, hold A / × to chase alongside the carrier. Recover within five seconds to continue the same attack. The time limit and the first scripted save are drill settings.

Field players handle the ball with one hand. Only a keeper in their own six-metre area can save with both hands. The drill awards a steal only when a hand reaches the exposed ball and the arm clears the opponent. It does not adjudicate fouls or penalties.

- [World Aquatics, Part Six](https://resources.fina.org/fina/document/2026/11/26/a63658dd-6078-4ef8-ab2a-2da081347f6b/_2026-11-26_World-Aquatics_CR.pdf) covers handling and contact in 8.2.7–8.2.11, 10.1.4 and 11.1.1.4.
- [KNZB Spelregels Waterpolo](https://owow-knzb-production.s3.eu-central-1.amazonaws.com/Sporten/Waterpolo/Spelregels-Waterpolo-2025-v120826.pdf) covers the Dutch rules in 8.6, 8.8–8.10, 9.8–9.10 and 10.11.

## Team positioning

The two wings spread out around #6. The passer cuts forward briefly. Each defender marks an attacker and a closer defender can take over pressure.

Future positioning work can build on the [USA Water Polo camp notes on spacing](https://www.txwaterpolo.com/wp-content/uploads/2019/09/2017-GIRLS-Holiday-Camp.pdf#page=21).

1. After #6 passes to #8, cut towards goal if #4 turns to help. Otherwise widen for a return pass.
2. When #6 drives inside, rotate #9 back to keep two passing options. Check the line of the ball inside the goal area before sending a receiver forward.
3. Compare defender reach time with ball arrival time. Test a flat pass and a lofted pass over the same arm before allowing interceptions.

## Replay release check

Close-ups expose limitations in the current player models. Keep public replay off until the updated models look convincing during a catch, a one-handed steal and a two-handed save. Check the hand contact and shoulder motion frame by frame from both wings.

| Command           | Default replay |
| ----------------- | -------------- |
| `npm run dev`     | On             |
| `npm run build`   | Off            |
| `npm run dry-run` | Off            |
| `npm run deploy`  | Off            |

The build reads `WATER_POLO_REPLAY` from the process environment. Set it to `off` to preview release behaviour locally. Use `on` for an intentional opt-in after model approval. Rebuild or restart the dev server after changing it. The setting travels with the HTML file, so publish a fresh release build.

- With replay off, finish an attack. Only Next attack should appear. X / □ and V should do nothing. The build skips recording and omits the replay shortcuts from help.
- With replay on, press X / □ or V after an attack. Pause with A / × or Space and step with the D-pad or arrow keys. Exit with B / ○ or Escape.
