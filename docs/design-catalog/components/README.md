# Browser components

[Design catalog](../README.md)

This reference groups 16683 browser measurements from 295 legacy captures. It excludes the separate library and effects boards. The screen name opens the corresponding WebP. Magic Patterns opens the same named design in the RIMLIGHT project.

## Reading the measurements

Dimensions are width × height in CSS pixels, rounded after transforms. The origin is the top-left corner relative to the viewport. A negative coordinate can indicate a partially visible element. Font values show the first computed family, size, weight and stretch. Color and background are the CSS color and background-color values before compositing. A dash in the animation column means the computed animation-name was none.

The capture checked box dimensions, viewport intersection, visibility and opacity. It grouped repeated elements with the same tag, class and identifier except for buttons, inputs and SVGs. A measured box can still be obscured by another layer. Counts describe the captured examples and do not establish visual parity.

## Controls

The browser recorded 519 distinct `data-f` identifiers. Rows distinguish class variants and labels when an identifier serves several actions. A dash marks buttons or links without an identifier. Labels can include displayed values or keyboard hints.

| Section | Rows |
| --- | --- |
| [Actions and options A–L](controls-actions-and-options-a-l.md) | 153 |
| [Actions and options M–Z](controls-actions-and-options-m-z.md) | 190 |
| [Athletes, courts, rooms and seats](controls-athletes-courts-rooms-and-seats.md) | 111 |
| [Bindings and on-screen keys](controls-bindings-and-on-screen-keys.md) | 154 |
| [Other buttons and links](controls-other-buttons-and-links.md) | 184 |
| [Player customization](controls-player-customization.md) | 89 |

## Elements

Each row identifies a tag and its ordered class list. The captures contain 711 nonempty combinations. A sample shows one use, including inherited type and color on containers.

| Section | Rows |
| --- | --- |
| [Elements without classes](elements-elements-without-classes.md) | 37 |
| [Match, HUD and results](elements-match-hud-and-results.md) | 253 |
| [Screen details A–L](elements-screen-details-a-l.md) | 116 |
| [Screen details M–Z](elements-screen-details-m-z.md) | 187 |
| [Shared menu and input](elements-shared-menu-and-input.md) | 166 |

## Vectors

Visible inline SVGs are grouped by their artwork and use. Counts include path, circle, rectangle, ellipse, line, polyline and polygon elements. Fill and stroke come from the first path, polygon, circle or rectangle in the replay. They can vary across a drawing.

| Section | Rows |
| --- | --- |
| [Icons and illustrations](vectors-icons-and-illustrations.md) | 61 |

## Class index

The legacy stylesheets reference 706 class names. 43 have no measured example. The index also includes names found only in markup. Uses count distinct measured tag and class combinations. An ancestor link points to a screen containing a measured child. The parent may have a zero-size box or be outside the capture inventory.

| Section | Rows |
| --- | --- |
| [A–E](class-index-a-e.md) | 133 |
| [F–L](class-index-f-l.md) | 164 |
| [M](class-index-m.md) | 96 |
| [N–R](class-index-n-r.md) | 139 |
| [S–Z](class-index-s-z.md) | 171 |
| [Without a measured sample](class-index-without-a-measured-sample.md) | 45 |

## Selectors

These tables cover 1835 selector, source and condition combinations. 1462 have a measured element or pseudo-element host. The first class name determines the alphabetical section. The unmeasured sections separate replay evidence from missing coverage. [Read the coverage key](README.md#coverage-key).

| Section | Rows |
| --- | --- |
| [DOM only](selectors-dom-only.md) | 100 |
| [Inactive condition](selectors-inactive-condition.md) | 43 |
| [Measured A–E](selectors-measured-a-e.md) | 276 |
| [Measured F–L](selectors-measured-f-l.md) | 281 |
| [Measured M](selectors-measured-m.md) | 216 |
| [Measured N–R](selectors-measured-n-r.md) | 295 |
| [Measured S–Z](selectors-measured-s-z.md) | 390 |
| [Measured without class selectors](selectors-measured-without-class-selectors.md) | 4 |
| [No match](selectors-no-match.md) | 60 |
| [Replay A–L](selectors-replay-a-l.md) | 62 |
| [Replay M–Z](selectors-replay-m-z.md) | 108 |

## Coverage key

| Evidence | Combinations | Meaning |
| --- | --- | --- |
| Recorded | 1308 | A matched node corresponds to a measured inventory row. |
| Recorded host | 154 | The host of this pseudo-element corresponds to a measured row. The generated part has no separate measurement. |
| Layout only | 170 | A matching box occupies the viewport in the replay. The capture may have grouped it with another instance. The example is a lead. |
| DOM only | 100 | The selector or pseudo-element host matches stored markup but no corresponding visible box was found. |
| Inactive condition | 43 | The host exists in one or more snapshots, but the enclosing media query or feature test was inactive there. |
| No match | 60 | No matching node was found. Pointer, player-count and transient states can be absent from static captures. |

Selectors come from the [inline styles](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/index.html) and the [compiled stylesheet](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-D04asImT.css). Chromium normalizes selector syntax. Each top-level comma-separated selector is listed separately. Repeated selectors in the same source and condition share a count. Font faces, keyframes and property registrations are outside the selector list.

Matches use the saved DOM and viewport with the legacy styles in Chromium. The generator associates a node with an inventory row by tag, classes, identifier, caption and bounding box within three CSS pixels. Media and feature conditions are evaluated in the replay. A matching selector does not establish that its declarations won the cascade or that a pseudo-element painted pixels.
