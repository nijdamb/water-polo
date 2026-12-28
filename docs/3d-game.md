# Water Polo 3D

## Passing and possession

Start with the outlet to #6. Aim up and right for #8, then down towards #9. When two players line up, a longer hold favours the farther receiver. The direction and distance controls follow [EA's FIFA manual](https://eaassets-a.akamaihd.net/eahelp/manuals/fifa-13-manuals_Sony%20Playstation%203.pdf#page=2).

The passer glides through release. Use the left stick during flight to move into the catch. You can queue another pass or shot in the last 260 ms. The next throw starts after the catch. Passes currently reach the selected teammate without interception.

Hold LT / L2 and back away to shield. If blue steals the ball, hold A / × to chase alongside the carrier. Recover within five seconds to continue the same attack. The time limit and the first scripted save are drill settings.

Field players handle the ball with one hand. Only a keeper in their own six-metre area can save with both hands. The drill awards a steal only when a hand reaches the exposed ball and the arm clears the opponent. It does not adjudicate fouls or penalties.

- [World Aquatics, Part Six](https://resources.fina.org/fina/document/2026/11/26/a63658dd-6078-4ef8-ab2a-2da081347f6b/_2026-11-26_World-Aquatics_CR.pdf) covers handling and contact in 8.2.7–8.2.11, 10.1.4 and 11.1.1.4.
- [KNZB Spelregels Waterpolo](https://owow-knzb-production.s3.eu-central-1.amazonaws.com/Sporten/Waterpolo/Spelregels-Waterpolo-2025-v120826.pdf) covers the Dutch rules in 8.6, 8.8–8.10, 9.8–9.10 and 10.11.

## Team positioning

One attacker drives towards goal while the other offers a shorter return pass. They read the defenders, the ball carrier’s direction and the space between both passing lanes. A wing pass can send the far attacker towards centre. A passer with a better route can make that run instead. The spacing follows the [USA Water Polo camp notes](https://www.txwaterpolo.com/wp-content/uploads/2019/09/2017-GIRLS-Holiday-Camp.pdf#page=21).

Try passing from #6 to #8 and holding LT / L2. Watch #9 cut inside. If blue #4 leaves #6 to help, pass back to #6 before #4 recovers. To try the inside finish, wait for #9 to reach the front of goal and pass to #9 instead.

## Playing centre-forward

The drill treats the central five metres across the pool within 5.25 m of the goal line as the centre position. Any white field player can fill it. These distances are game settings.

- **Sweep.** Aim towards a post with the right stick and tap RT / R2, E or the touch Sweep button. You can queue it in the final 260 ms of an entry pass. The centre brings the ball down in one hand, turns the hips and sweeps a long arm low across the water. Use it when the shooting side is open.
- **Overarm.** If you have room to turn, hold B / ○ or Space and release for a normal shot. A sweep has a fixed low release and needs no charge.
- **Pass out.** A perimeter defender can leave their mark as the entry pass travels. If both defenders close the shooting lane, pass back to the free teammate. The helper returns when the ball moves out.
- **Backhand (planned).** When the defender takes away the shooting side, step towards the pass, control it with one hand and snap the wrist to finish behind the body on the opposite side. This needs a separate release animation and a check for room behind the shoulder.

The [TISCA coaching manual, pp. 21–22](https://www.txwaterpolo.com/wp-content/uploads/2019/09/TISCA-Water-Polo-High-School-Coaching-Manual.pdf#page=21) distinguishes the strong-side sweep from the weak-side backhand. Pete Snyder covers [centre pickups and shot selection on pp. 60–63](https://collegiatewaterpolo.org/wp-content/uploads/2023/05/Snyder-water-polo-book.pdf#page=60) and [help defence on pp. 76–77](https://collegiatewaterpolo.org/wp-content/uploads/2023/05/Snyder-water-polo-book.pdf#page=76). An early drop covers space before the pass. A crash starts as the ball travels into centre.

The drill still delivers the pass to the receiver’s hand. A future water pass should land in front of the centre so the player can step out to collect it. Before adding interceptions, compare defender reach time with arrival time for flat and lofted passes over the same arm.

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
