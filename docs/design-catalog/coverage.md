# How to read the style gaps

[Design catalog](README.md) · [Current class exceptions](components/class-index-without-a-measured-sample.md) · [Selector coverage](components/README.md#coverage-key)

The first 278 screen captures left **55 of 706 CSS classes** without a measured box. Five conditional examples and twelve pointer studies brought that number down to **43**. The remaining classes include parent flags, hidden nodes, zero-height paths and type samples. Three names found only in markup, `.ar-ball`, `.co-probe` and `.is-blank`, fall outside the CSS count.

## Conditional visuals

Eight variations across nine classes needed targeted captures. The first column links to the new Magic Patterns examples. See [conditional screenshots and comparisons](screens.md#conditional-visuals).

| Area | Classes | What brings the variation into view |
| --- | --- | --- |
| [Locker](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=qbHsNqTgSh6V9sif6qNv1h) | `.b` | Missing portraits use a [silhouette](../../frontend/src/ui/shared/athletes.js#L14) on the roster. The [custom player card](screens/local-custom.webp) [hides the roster](../../frontend/src/assets/game.css#L285). |
| [Local play](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=ag9vL2Ntp5wPDePJqYM8tc) | `.hn-who` | A [hint](screens/live-play.webp) gains a player number with [two or three local players](../../frontend/src/ui/hud/hints.js#L332), hints enabled and the tutorial closed. |
| [Player tags](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=ag9vL2Ntp5wPDePJqYM8tc) | `.tg-aka` | An [announcer nickname](../../frontend/src/ui/hud/director.js#L93) adds an alias to the controlled athlete’s [name tag](../../frontend/src/ui/hud/indicators.js#L284). |
| [Online match](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=rksCShnhrBqRXMLzLRGXRW) | `.is-low` | The [network notice](screens/live-line.webp) [moves down](../../frontend/src/ui/hud/overlay.js#L220) while a special call occupies the space below the score. The notice was hidden in [Loaded specials](screens/live-charged.webp). |
| [Score change](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=sNqoTcjvmEeCCJZVoLjXoy) | `.sb-flash`, `.sb-plus` | [Scoring](../../frontend/src/ui/hud/score.js#L149) flashes the team panel for 620 ms and shows the point gain for 1.5 s. Both default to zero opacity between scores. |
| [Block](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=uvD7kqQvnKmuwZKhNHf5Cm) | `.is-black` | The [block sign](screens/live-block.webp) has a [dark plate variant](../../frontend/src/ui/hud/cards.js#L316) when the card’s luck value exceeds 0.5. |
| [Callout lettering](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=uvD7kqQvnKmuwZKhNHf5Cm) | `.pt-no` | [Painted text](../../frontend/src/ui/hud/paint.js#L233) strikes through words between tildes. The prepared text included `LAST SEEN BELOW ~out~` on an inactive card. |
| [Poster](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=sNqoTcjvmEeCCJZVoLjXoy) | `.no-pic` | The [poster](screens/live-poster.webp) [hides the picture area](../../frontend/src/ui/hud/cards.js#L429) when the card has no image. |

## Where the effect appears on another element

The audit found **33 ancestor classes** with measured children. Root flags change the whole screen. Other containers position children from a zero-size origin or use `display: contents`. The [element tables](components/README.md#elements) contain the children’s measurements.

| Example | Classes on the parent | What to inspect |
| --- | --- | --- |
| [Alternate colors](screens/settings-access.webp) and [replay](screens/live-replay.webp) | `.alt-lights`, `.replaying` | Team colors, replay mark and HUD visibility |
| [Creator](screens/local-creator-extras.webp), [team selection](screens/compact-local-sides.webp) and [comparison](screens/compact-local-compare.webp) | `.bare`, `.hung`, `.sides-strips`, `.beef` | Option labels, seat strips and player dialogue |
| [Offscreen arrows](screens/live-arrows.webp) and [alley-oop](screens/live-lob.webp) | `.ar`, `.ar-back`, `.ar-line` | Direction marker and the lettering around the arc |
| [Live scoreboard](screens/live-air.webp) and [Lights Out](screens/live-lights-out.webp) | `.sb`, `.sb-box`, `.sb-wing`, `.sb-w0`, `.sb-w1`, `.poss0`, `.poss1`, `.has-ball`, `.is-full`, `.is-lightsout` | Clock, score panels, possession color and special meter |
| [Player indicators](screens/live-charged.webp) | `.tg`, `.sh`, `.is-dry`, `.is-free`, `.is-human`, `.is-mine`, `.is-target` | Player labels, stamina and pass targets |
| [Trick chain](screens/live-repeat.webp) and [commentary](screens/variant-voice.webp) | `.ch`, `.mb`, `.tt`, `.to-left`, `.to-right`, `.is-live`, `.is-slim` | Chain alignment, microphone waves and speech bubble tails |

Two more classes have indirect evidence. The [clock edge](../../frontend/src/ui/hud/score.js#L296) is a horizontal SVG path, `.sb-boxedge`. Its stroke can paint even though the path has zero height. In [Lights Out](screens/live-lights-out.webp), `.is-dim` changes the second team’s name and score. The capture grouped repeated child classes together. The [replay table](components/selectors-replay-a-l.md) records both affected boxes separately.

## Hidden states and type samples

| Classes | Why they lacked a screen measurement |
| --- | --- |
| `.m-share`, `.menu-share`, `.online-share` | The [menu](screens/menu.webp) and [online directory](screens/online-directory.webp) emit a hidden [Share the game control](../../frontend/src/online/invites.js#L20) for the host page to expose. [Main menu](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=xxsUNUdwV2pRHCPwV3N5rD) and [directory](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=c9rEU1K4BTEg38jrgCkCVK) pointer studies show the exposed control. The [room invitation](screens/online-invite.webp) is a separate control. |
| `.hud-heap`, `.is-shut`, `.is-held`, `.is-mute`, `.is-rehearsal` | The game [stores inactive effects](../../frontend/src/assets/game.css#L2509), [hides the HUD](../../frontend/src/assets/game.css#L1249), [fades hints to zero](../../frontend/src/assets/game.css#L2000) and briefly [prepares the match display](../../frontend/src/ui/hud/overlay.js#L287) at 0.004 opacity. |
| `.rl-label`, `.rl-xc`, `.rl-xp` | The [type board](screens/library-type.webp) shows the label, condensed and expanded styles. The [typography reference](foundations.md#text) links to the designs. The component inventory excludes specimen boards. |

[Unmatched selectors](components/selectors-no-match.md) include combinations such as calm mode during a transition and individual draft seats. [Inactive conditions](components/selectors-inactive-condition.md) identify viewport or feature requirements. A selector can be missing even when all its classes appear elsewhere.
