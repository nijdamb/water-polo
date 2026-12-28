# Water polo rules for gameplay

Use [World Aquatics (WA)][wa] for international senior matches. For Dutch matches,
use the [KNZB playing rules][knzb] with the [season and division settings][season].
Dutch amendments take precedence in the Netherlands. A later WA revision does
not automatically change the Dutch competition.

This guide covers seven-a-side play. The [examples](#playable-sequence-and-test-cases)
describe expected behaviour for future builds. Article numbers refer to the
[editions checked on 27 December 2026](#official-sources).

## Who can use two hands?

**A field player can touch the ball with only one hand at a time.** A goalkeeper
can use both hands within their own 6 m area. Check the player's role and the end
their team defends at the moment of contact.

| Action                                                                                   | Decision                                                                              | WA                        | KNZB                  |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------- | --------------------- |
| A field player catches a pass with both hands, even briefly                              | Ordinary foul. Opponents get a free throw. WA explicitly includes accidental contact. | [8.1 and 8.2.11.2][hands] | [8.1 and 8.8][handen] |
| A player releases the ball with one hand and gathers it with the other                   | Legal if the contacts never overlap.                                                  | 8.2.11.2                  | 8.8                   |
| A goalkeeper saves with both hands or punches the ball inside their own 6 m area         | Legal. Outside that area the usual handling restrictions apply.                       | 8.2.11                    | 8.5–8.8               |
| A defender attempts a two-handed block of a pass or shot outside their own 6 m area      | Exclusion, even if the ball misses both hands.                                        | 10.1.2                    | 9.6                   |
| A defending field player attempts that block close to goal or plays the ball with a fist | Penalty inside the **WA penalty area** or the **KNZB 6 m area**.                      | 11.1.2.1–11.1.2.2         | 10.5–10.6             |
| A field player stands in for a keeper excluded for incorrect positioning at a penalty    | The stand-in has no keeper privileges for that throw.                                 | 10.2.3.1                  | 9.17                  |

For animation, distinguish a **block attempt** from raising both arms for
balance. On reception, animate one hand meeting the ball while the other
sculls in the water. Keep the free hand clear during the wind-up and release.

## Pool and player positions

Measure distances from the front of the goalposts. On a standard 25 × 20 m
field the water is at least 2 m deep. Each goal is centred, with 3 m between
the inside edges of the posts and 0.90 m from the surface to the underside
of the crossbar. WA 20–21 and KNZB Appendix 4 cover equipment.

| Region          | Extent at each end                                       | Gameplay use                                 |
| --------------- | -------------------------------------------------------- | -------------------------------------------- |
| Goal area       | First 2 m, extending 2 m beyond the outside of each post | Attacker positioning and corner clearance    |
| WA penalty area | Same lateral limits as the goal area, extending to 6 m   | Specified defensive penalty fouls            |
| 6 m area        | Full width from the goal line to 6 m                     | Keeper privileges and the Dutch 6 m offences |
| 5 m line        | Across the field at 5 m                                  | Release position for a penalty throw         |

At 4 m from goal and 6 m to the side of centre, a defender is inside the
6 m area and outside the WA penalty area. Keep both tests. See WA 20.4–20.5
and [Appendix 10 §2.42][area], and KNZB Appendix 3 §§1.7–1.9.

- **Attackers** may enter the opposing goal area behind the ball. After passing backwards from there, leave promptly. A winger inside 2 m but outside the rectangle may stay there (WA 8.2.8, KNZB 8.10).
- Use **red side ropes** to 2 m, yellow to 6 m and green through midfield. The WA end rope sits 0.30 m behind the goal line (WA 21.8).
- The **ball** weighs 400–450 g. Circumference is 68–71 cm for men and 65–67 cm for women. Divide the circumference by 2π for the collision radius (WA 21.2, KNZB Appendix 4 §3).
- If a **Dutch venue** built before 2018 cannot fit the standard width, it can use 15–20 m without a dispensation. Flying substitutions require 20 m width and at least 0.5 m clear opposite the officials' table ([season rules §2.1][season]).

## Possession, contact and fouls

A swimmer dribbling the ball ahead has possession without holding it. Lifting,
carrying or touching the ball other than while dribbling counts as holding.
Track team possession separately from hand contact and last touch
(WA Appendix 10 §§2.18, 2.34 and 2.49, KNZB 9.8 and Appendix 3 §11.4).

| Situation                                                                                                | Usual decision                                                                                                                        | WA                | KNZB              |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ----------------- |
| Push off an opponent who is not holding the ball                                                         | Ordinary foul and opposing free throw                                                                                                 | 8.2.7             | 8.9               |
| Take or hold the entire ball underwater while tackled or deliberately hide it                            | Ordinary foul. WA includes a defender forcing the holder's hand and ball under. Check for a penalty if a probable goal was prevented. | 8.2.10 and 11.1.1 | 8.6 and 10.2–10.7 |
| Hold, sink, pull back or otherwise impede a player who is not holding the ball, including a dribbler     | Exclusion and opposing free throw                                                                                                     | 10.1.4            | 9.8–9.10          |
| Deny a probable goal by fouling inside the applicable penalty region                                     | Penalty throw                                                                                                                         | 11.1.1            | 10.2              |
| Impede a shooter from behind in that region while they face goal and shoot, unless playing only the ball | Let the shot finish. Count the goal if scored, otherwise award a penalty.                                                             | 11.1.1.4          | 10.1 and 10.11    |

Apply advantage before stopping play. A whistle should not reward the team
that fouled (WA 3.5.7.2, KNZB 3.4). Contact duration alone cannot decide a steal.

### Exclusion and return

- For a regular exclusion, send the player to their own re-entry area. Signal return or substitution after 18 seconds of actual play, or sooner if any of the following happens (WA 10.3–10.5, KNZB 9.1–9.3).
  - Either team scores. Entry is then allowed from anywhere.
  - The excluded player's team recovers possession.
  - That team wins a free throw, goal throw or penalty.
- Count exclusion and penalty fouls against the player. A third personal foul ends their match. If the third is a penalty foul, a substitute may enter immediately. Otherwise use normal re-entry timing (WA 17, KNZB 16.1–16.2).
- Violent action ends the offender's match and delays replacement for four minutes of actual play. Award a penalty if it happens during play. During a stoppage keep the original restart (WA 10.8, KNZB 9.14).

## Match settings and restarts

Start with six field players and one goalkeeper per team. The standard roster
allows up to 12 field players and one or two keepers. Use contrasting team
caps and red keeper caps. After the start, a team may replace its keeper with
a seventh field player. A field player covering the goal gains no special rights
just by swimming there (WA 2.2–2.3 and 21.4, KNZB 2.1 and 6.1).

During play, a substitute entering through the re-entry area waits for the
outgoing player to surface there. A flying substitution uses the marked area
on the team's own half. WA requires the players to touch hands above water
before the substitute enters (WA 2.5, KNZB 2.6–2.9).

### Senior match duration

All times below are minutes. Periods count actual play. The Dutch rows follow
[KNZB 2026–27 Appendix 2, page 38][divisions] under [Reglement E §16.1][reg-e].
Youth formats have separate rows on pages 38–39.

| Competition                                                                    | Periods | Breaks    | Timeouts |
| ------------------------------------------------------------------------------ | ------- | --------- | -------- |
| WA, both KNZB Eredivisie and Reserve Eredivisie competitions, Heren 1e Divisie | 4 × 8   | 2 / 5 / 2 | Yes      |
| Dames 1e Divisie, Heren 2e and 3e Divisie, Heren Reserve 1e Divisie            | 4 × 7   | 2 / 2 / 2 | Yes      |
| Dames 2e Divisie, Heren Reserve 2e Divisie, both 1e Klasse competitions        | 4 × 6   | 2 / 2 / 2 | Yes      |
| Dames 2e–4e Klasse, Heren 2e–5e Klasse                                         | 4 × 5   | 2 / 2 / 2 | No       |

- At **period start**, swim from the defending goal line for the ball released at halfway. WA allows one player between the posts. KNZB allows up to two. Start the clock on first touch. Switch ends before period three (WA 4 and 6, KNZB 4 and 6).
- Pause actual play at a **stoppage**. Resume when the throw leaves the hand or a player touches a neutral throw. After a goal, each team returns to its half. On the whistle, the conceding team restarts with the remaining period time. WA places the throw on or behind halfway (WA 4.2 and 6.7, KNZB 4.1 and 6.4).
- Where enabled, each team normally has two one-minute **timeouts**. The team in possession or entitled to the restart can request one. Resume on or behind halfway. A pending penalty still goes ahead. WA also allows a remaining challenge to become a timeout in the last period after both are spent (WA 5, KNZB 5).
- WA breaks a **tie** with a shootout. Alternate up to five penalties each. If still level, keep alternating until one side leads after equal attempts (WA 4.4 and Appendix 3). Dutch league points are 3 for a win, 1 for a draw and 0 for a loss ([E.9.4][reg-e]). A tied single-match cup round requiring a winner goes to penalties ([cup rules §5.3][cup], KNZB Appendix 6).

### Shot clock

A shot counts when the ball **leaves the hand** on an attempt to score. Starting
a charge or passing just before expiry does not satisfy the clock. Expiry
without a shot is an ordinary foul ([WA 9][clock], KNZB 4.1.1 and 8.12).

| Event                                                                                                 | Time available                                                                   |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| New team possession, goal restart, goal throw or possession won from a neutral throw                  | 28 s                                                                             |
| Pass between teammates or ordinary free throw retaining possession                                    | Continue remaining time                                                          |
| Shot rebounds into play                                                                               | Wait for possession. Attacking recovery gets 18 s, defensive recovery gets 28 s. |
| Defensive exclusion with attack retaining possession                                                  | Keep the greater of 18 s and the time left                                       |
| Corner or penalty without a change of possession                                                      | 18 s                                                                             |
| WA sideline exit caused by an intentional play by the non-possessing team or a keeper blocking a shot | 18 s under WA 9.10.3. KNZB 8.12 has no equivalent listed reset.                  |

### Goals and throws

Award a goal only when the **whole ball** crosses the front plane between the
posts under the bar in legal play. Own goals count. At the period horn,
resolve a ball already in flight. A deflection can still score. New possession
or a deliberate attacking touch ends that chance (WA 7.1–7.3 and 7.7–7.8,
KNZB 7.1–7.3).

| Event                                                                            | Restart                                                                                                                                                                                    | WA        | KNZB      |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------- |
| Ordinary foul                                                                    | Prompt, visible free throw at the ball. If a defender fouls with the ball in the goal area, WA uses the closest point in that area. KNZB uses the point opposite the ball on the 2 m line. | 12.4–12.5 | 11.1–11.3 |
| Ball leaves over the side                                                        | Free throw against the last toucher. A field defender blocking a shot out earns the throw for the defence.                                                                                 | 12.3.1    | 11.4      |
| Untouched shot goes wide and out                                                 | Defensive goal throw                                                                                                                                                                       | 13        | 12        |
| Keeper tips the ball out behind goal or a defender deliberately throws it behind | Attacking corner at the nearer 2 m side mark once attackers clear the goal area                                                                                                            | 14        | 13        |
| Simultaneous ordinary fouls with no identifiable first offender                  | Neutral throw giving both sides equal opportunity                                                                                                                                          | 15        | 14        |
| Penalty                                                                          | On the signal, shoot immediately from 5 m in one continuous motion. Keeper between the posts on the goal line. Other players outside 6 m and at least 3 m from the shooter.                | 16        | 15        |

For a wide shot, WA uses full passage over the end rope. A bounce back into
the field off that rope stays live. KNZB 12–13 use the goal line. WA 14.1 also
awards corners for intentional defensive touches that send a pass or a ball
being carried or dribbled out behind.

The defender who fouled must get at least 1 m from the taker before raising
an arm to block. Interference earns an exclusion (WA 10.1.1, KNZB 9.5 and 11.2).

### When the taker can shoot

Track the restart type and whether the ball visibly left the hand. A visible
toss from one hand to the other puts the ball in play (WA 7.4–7.6 and
Appendix 10 §2.70, KNZB 7.2 and Appendix 3 §6.1).

- A penalty, goal throw or corner can score directly. So can an eligible free throw taken promptly outside the attacking 6 m line. WA requires both head and ball behind that line.
- After a goal, timeout or sideline exit, a direct shot is unavailable. Put the ball visibly into play before shooting from outside 6 m.
- For a free throw inside 6 m, involve a second player other than the defending keeper or visibly put the ball in play and swim back outside 6 m before shooting.
- A penalty rebound is normally live. If the award coincides with the period horn, play ends on the rebound. In the last minute of the match the coach may choose a free throw with 28 s instead of the penalty (WA 16.7–16.9, KNZB 15.5–15.7).

## Playable sequence and test cases

The 350 ms power shot threshold in [controls.js](../public/controls.js) is a
game choice. The checks below describe how [game.js](../public/game.js)
should resolve the same attack under match rules.

| Given                                                                                         | Expected result                                                                                                                                                                                                               |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The keeper catches a shot with both hands 1 m from their own line                             | Live possession and 28 s. The outlet in `pass()` continues that clock. No goal throw.                                                                                                                                         |
| The receiver gathers one-handed and sculls with the other arm                                 | Play continues. Repeat with both hands touching simultaneously and award the other team a free throw.                                                                                                                         |
| The shooter starts charging with 0.20 s left and releases 0.35 s later                        | Possession expires first. Use release in `shoot()` for the decision.                                                                                                                                                          |
| A field defender attempts a two-handed block 7 m from their own goal line and misses the ball | Exclusion. With 7 s left restart at 18 s. With 22 s left keep 22 s. Repeat directly in front of goal at 4 m for a penalty.                                                                                                    |
| The keeper gets a hand to a legal shot                                                        | A loose rebound remains live. An attacking recovery gives 18 s. A catch by the keeper gives 28 s. A tip behind gives a corner and 18 s. `outOfBounds()` needs the exit edge and the last player's role as well as their team. |
| Only the leading edge of the ball crosses the goal plane                                      | No goal yet. In `physics()`, check the trailing edge and goal opening. Once fully across, score once. `goal()` must preserve the period time even though `reset()` currently resets it.                                       |
| The teams change ends                                                                         | Repeat the two-handed catch at the same spot. If now outside their own 6 m area, it is an ordinary foul.                                                                                                                      |

### Open WA interpretations

Keep these cases separate until an official clarification resolves them.

- For a **field player attempting a two-handed block on the wing**, WA 10.1.2 covers attempts outside 6 m. WA 11.1.2.1 covers the narrower penalty area. Neither specifies the sanction between those areas. Simultaneous contact still falls under 8.2.11.2. KNZB 10.5 covers the whole 6 m area.
- When a **field defender deflects a shot out behind**, WA 13.1.2.2.3 excludes a goal throw. WA 14.1 does not expressly award a corner for that deflection alone. KNZB 12.1 and 13.1 give a goal throw for a simple field-player deflection.

## Official sources

| Reference                                    | Edition and scope                                                                                                                                               |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [World Aquatics Competition Regulations][wa] | Part Six, November 2026, updated 26 November. [Current editions](https://www.worldaquatics.com/rules/competition-regulations)                                   |
| [KNZB Spelregels Waterpolo][knzb]            | Version 1.4, August 2026. Dutch playing rules and local exceptions. [Spelregelcommissie](https://www.knzb.nl/kennisartikelen/scheidsrechtersportal-waterpolo)   |
| [KNZB Reglement E][reg-e]                    | 1 September 2025. E.1.2, E.9.4 and E.16.1 govern playing rules, points and timing. [Regulations index](https://www.knzb.nl/reglementen-protocollen/reglementen) |
| [KNZB Algemene bepalingen][season]           | 2026–27, December 2026. Venue requirements and match settings. [Season publications](https://www.knzb.nl/waterpolo/wedstrijdzaken)                              |
| [KNZB Bekercompetitiebepalingen][cup]        | 2026–27, November 2026. Single-match cup decisions.                                                                                                             |

[wa]: https://resources.fina.org/fina/document/2026/11/26/a63658dd-6078-4ef8-ab2a-2da081347f6b/_2026-11-26_World-Aquatics_CR.pdf#page=222
[hands]: https://resources.fina.org/fina/document/2026/11/26/a63658dd-6078-4ef8-ab2a-2da081347f6b/_2026-11-26_World-Aquatics_CR.pdf#page=235
[area]: https://resources.fina.org/fina/document/2026/11/26/a63658dd-6078-4ef8-ab2a-2da081347f6b/_2026-11-26_World-Aquatics_CR.pdf#page=304
[clock]: https://resources.fina.org/fina/document/2026/11/26/a63658dd-6078-4ef8-ab2a-2da081347f6b/_2026-11-26_World-Aquatics_CR.pdf#page=236
[knzb]: https://owow-knzb-production.s3.eu-central-1.amazonaws.com/Sporten/Waterpolo/Spelregels-Waterpolo-2025-v120826.pdf
[handen]: https://owow-knzb-production.s3.eu-central-1.amazonaws.com/Sporten/Waterpolo/Spelregels-Waterpolo-2025-v120826.pdf#page=7
[reg-e]: https://owow-knzb-production.s3.eu-central-1.amazonaws.com/Sporten/Waterpolo/Reglement-E-Waterpolo-01-09-2025_fin-1.pdf
[season]: https://owow-knzb-production.s3.eu-central-1.amazonaws.com/Sporten/Waterpolo/Algemene-bepalingen-2026-2027-v031226.pdf
[divisions]: https://owow-knzb-production.s3.eu-central-1.amazonaws.com/Sporten/Waterpolo/Algemene-bepalingen-2026-2027-v031226.pdf#page=38
[cup]: https://owow-knzb-production.s3.eu-central-1.amazonaws.com/Sporten/Waterpolo/WP-Bekercompetitiebepalingen-2026-2027-v101126.pdf#page=7
