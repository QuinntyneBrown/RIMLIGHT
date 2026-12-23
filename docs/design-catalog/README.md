# RIMLIGHT legacy design catalog

[Open the design in Magic Patterns](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=x9iKQ3HmxfctP8ZjKD9rFf) · [Browse the screen table](screens.md) · [See all five comparisons](review.md)

The catalog covers 295 interface views and 17 specimen boards. Each screen name in the tables opens its saved Magic Patterns screenshot. **Open** takes you to its exact project file. Controls and individual specimens link to the screen or board where you can see them. Project access may require sign-in.

[![Title screen in Magic Patterns](screens/title.webp)](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=eF1CRi4J4eHAouRCpCx6V7)

## Find a design

| Reference | Contents |
| --- | --- |
| [Pages, dialogs and states](screens.md) | 312 links with navigation steps, fixture notes, screenshots and the worst of five comparisons |
| [Components](components/README.md) | 519 control identifiers, 711 tag and class combinations, 61 SVG examples, measurements and CSS coverage |
| [Type, art and presentation](foundations.md) | Font files, weights, stretch, display styles, colors, controls, motion and match presentation |
| [Specimens](specimens.md) | 368 samples of artwork, type, color and controls, plus 39 named CSS effects with individual crops |
| [Element measurements](regions.tsv) | Each measured region, bounding box, five pixel differences, Magic Patterns URL and screenshot path |
| [Review](review.md) | Screen differences per pass, largest channel difference, repeatability and [pixel hashes](hashes.tsv) |
| [Coverage notes](coverage.md) | Conditional examples, parent classes, hidden elements and selectors without a recorded example |

In the [project](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ), open the design and press **Enter** at the title to reach the menu. Use **Page Down** and **Page Up** to step through the catalog. **Escape** returns to the menu or title. Selected menu actions jump to related views. Other controls advance to the next example. The `animate` control replays sampled UI effects. Keep it off to inspect the captured poses.

## Inspect or download an element

From the repository root, run the following command and open the [element viewer](http://127.0.0.1:49180/elements.html). Search by label, control or CSS class. Filter by screen and comparison result. The viewer reads the [measurements](regions.tsv) and crops the saved screenshot at native resolution for PNG download. No project login is needed for the local images.

```powershell
python -m http.server 49180 --bind 127.0.0.1 --directory docs/design-catalog
```

| [Local play](screens/local-compare.webp) | [Online](screens/online-host.webp) | [Match](screens/live-play.webp) |
| --- | --- | --- |
| ![Roster comparison](screens/local-compare.webp) | ![Room host](screens/online-host.webp) | ![Live scoreboard and court](screens/live-play.webp) |

## Visual findings

**Exact parity was not reached.** On all five passes, 183 of 312 full screens and 15,120 of 17,465 measured regions matched the legacy reference exactly. Across 1,723,255,800 pixels in 1,560 screen comparisons, 4,756,315 differed in at least one channel. The aggregate pixel match was 99.724%. The screens vary in size and many element boxes overlap, so these figures answer different questions.

The five hosted captures were identical to each other on 311 screens. [Name entry](screens/settings-name.webp) varied slightly across passes. The largest areas of difference appear in the three player-card views, including [Feet](screens/local-card-feet.webp), followed by the [credits](screens/credits-end.webp), [storage warning](screens/extra-storage.webp) and [room host](screens/online-host.webp). The largest per-channel difference can occur in a much smaller area, such as [compact results](screens/compact-live-results.webp). See the [full report](review.md) for every exception. All 39 isolated CSS motion samples matched at their labeled time points.

## Scope and method

- Playwright CLI opened the original [legacy export](https://github.com/QuinntyneBrown/RIMLIGHT/tree/1b9587cec2d701caa699486eba0984850add7e51/legacy/) in a browser. Playwright scripts recorded views and inspected the DOM, inline SVG, styles, fonts, scroll offsets, input values, keyframes and canvas layers. Chromium 161.0.8219.4 ran at one device pixel per CSS pixel. The main viewport was 1280 × 900. The orientation prompt used 390 × 844. Twenty-five compact examples used 1100 × 540.
- The catalog includes startup and recovery, title and menu states, settings, pick-up, Open Gym, Locker, Afterhours, online rooms, live play, lessons, pause, replay and results. Some examples require seeded saves, simulated multiplayer or controller data, injected events or forced errors. Focus, pointer, conditional and compact studies reuse the legacy interface with controlled inputs. The [scenario scripts](../../tools/design-catalog/) record these choices.
- The Magic Patterns design uses editable HTML, CSS, SVG and the original fonts. Photographed WebGL scenes and canvas sprites sit behind or alongside those elements. The prototype presents visual states. Gameplay, live multiplayer, shader animation and continuous camera motion remain in the game. The artwork and motion boards are catalog layouts rendered with the legacy assets and styles.
- The original reference for each state was captured once. Five separately rendered Magic Patterns views were compared to it automatically in Chromium. Each pass checks every RGBA pixel with zero tolerance and counts differences inside each measured region. The saved lossless WebP is the first hosted pass. The [hash table](hashes.tsv) records the reference and five rendered images as decoded RGBA bytes.
- Browser measurements group repeated noninteractive elements with the same tag, classes and control identifier. Buttons, inputs and SVGs retain their individual measurements. The viewer clips rounded boxes to the viewport. It omits seven zero-area results. Overlays remain visible in the crops. Generated pseudo-elements are associated with their hosts. The [selector audit](components/README.md#coverage-key) lists 1,835 combinations, including 60 with no matching node. Some state combinations, viewport conditions and transient effects still lack a visual example.

[Capture and verification instructions](../../tools/design-catalog/README.md) · [Project file IDs](screens.json) · [Issue 129](../issues/129-legacy-design-catalog.md) · [Asset and font notices](../../frontend/public/licences.txt)
