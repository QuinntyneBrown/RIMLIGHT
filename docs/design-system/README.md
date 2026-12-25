# RIMLIGHT design system

[Open the library](index.html) · [Browse the mock gallery](../mocks/index.html) · [See the tracked work](../issues/131-design-system.md)

Extracted on 23 December 2026 from the [720 HTML states](../mocks/README.md). The library contains 12 foundations, 64 components and 8 patterns. The component comparisons show 235 variants and 1,352 variant and state combinations. Screen references preserve the distinction between the legacy game and the proposed player services. Core additions such as breadcrumb navigation use related screens to illustrate their intended use.

## Use the library

Open [index.html](index.html) in a browser from this checkout, or run `python tools/design-system/serve.py` and visit `http://127.0.0.1:49181/`. The reference works offline. Keep the folders together so that the relative links to the [art catalog](../design-catalog/README.md), [fonts](../../frontend/src/assets/court.css) and [license notices](../../frontend/public/licences.txt) resolve.

Find a component using the sidebar search. On a phone choose **Browse the library** first. Press **T** away from an input to switch themes, or append `?theme=dark` or `?theme=light` to the URL. The two-theme comparisons stay fixed so that the same component is easy to compare. Wide matrices and token tables scroll horizontally inside the page.

For a page in this folder, load the styles in this order.

```html
<link rel="stylesheet" href="tokens/tokens.css">
<link rel="stylesheet" href="assets/components.css">
<button class="btn btn--primary" type="button">Join room</button>
```

Copy the markup from a component’s **Code** section. Preserve its accessible names, relationships and keyboard behavior. The `data-state` attributes demonstrate hard-to-capture states. Use native focus, pressed, checked, disabled, busy and validation states in an implementation. The [reference scripts](assets/ds.js) operate local examples. Player services, network changes, court timing and game progress remain simulated.

## Tokens

| File | How to use it |
| --- | --- |
| [tokens.css](tokens/tokens.css) | Edit the 320 named CSS variables here. Light is the base theme. Dark overrides surface, accent, text, status and shadow roles. |
| [tokens.json](tokens/tokens.json) | DTCG export from the skill converter. Read `$value`, resolve aliases, then apply dark overrides under `$extensions`. CSS expressions such as fluid type use CSS syntax. |
| [contrast-pairs.json](tokens/contrast-pairs.json) | Foreground, background, applicable themes, minimum ratio and purpose. See the [live contrast table](foundations/color.html#accessibility). |
| [components.css](assets/components.css) | Shared controls and game layout CSS consumed by all 724 states. Component aliases scope roles to controls. |
| [ds.css](assets/ds.css) | Layout and navigation for this library. |

## Drift found in the mocks

| Source | Observation | Resolution |
| --- | --- | --- |
| [Main menu](../mocks/pages/menu/default.html) | Orange paint used a palette prefix inherited from the blue starter. | Named the ramp `--palette-orange-*` and kept the existing semantic roles. Reused the ink primitive for the darkest neutral. |
| [Settings](../mocks/pages/settings/default.html) | Small and medium corners were both 4px. CSS size names encoded individual measurements. | Aliased the medium radius to the small one. Kept five distinct corner shapes including the pill and four elevation levels. Replaced numeric aliases with purpose names or scale steps. |
| [Controls](../mocks/pages/controls/default.html) | Keycap padding, arrow offsets and fine rules sat between scale steps. | Aligned keycaps and select glyphs to the spacing scale, using a 2px inset for optical alignment. Preserved proportional icon and type measurements. |
| [Room browser](../mocks/pages/online/default.html) and [court](../mocks/pages/match/default.html) | Decorative slats, board lines and small gaps used isolated fractions of a rem. | Set strokes and dots to the 4px step and panel gaps to 8px. Kept fluid display text and court positioning. |
| [Scoreboard](components/scoreboard.html) | The isolated scoreboard inherited dark text on ink in the light theme. | Bound team names and clock text to chalk on ink. The final-seconds clock retains its danger roles. |
| [Message actions](../mocks/notifications/save-notice/stacked.html) | A hovered button link could inherit the ordinary link color. Toast eyebrows had no dedicated contrast rows. | Linked buttons keep their own foreground role. Added raised-surface checks for each status tone. |
| [Theme comparisons](foundations/theming.html) | A nested light preview could inherit the surrounding dark roles. | Declared a local light scope, synchronized automatic and explicit dark roles and resolved each cell in its own scope. |
| [State comparisons](components/table.html#states) | A nested table could select rows from its enclosing matrix. Wide samples could extend the page. | Scoped row selection to the sample table, bounded positioned descendants and kept overflow inside the comparison. |

We compared the 4,320 Chromium screenshots with local renders of the mocks at `0f87acc`. Of those, 2,033 PNGs matched byte for byte and 2,287 changed. We reviewed the affected screens on contact sheets and inspected selected examples at full size. The visible changes included keycap padding, glyph spacing, court markings and dialog spacing. We found no new clipping, missing artwork or obscured controls at the tested sizes. The file comparison identifies images for review. It does not measure the percentage of matching pixels.

## Maintain and verify

The source modules in [tools/design-system](../../tools/design-system/) generate the HTML, common navigation, component catalog, styles and interactive examples. Edit the shared CSS and JavaScript above `Generated component examples`. Edit individual component rules and behaviors in their modules. The builder regenerates the section below the marker. The group lists are shared between the index, navigation and Markdown catalog.

Run from the repository root with Node.js 20 or later and Python 3. The browser scripts require Python Playwright with Chromium installed.

```sh
python .agents/skills/writing-html-mocks/scripts/check_mocks.py docs/mocks
python .agents/skills/extracting-design-systems/scripts/harvest_styles.py docs/mocks --classes
python .agents/skills/extracting-design-systems/scripts/tokens_to_json.py docs/design-system/tokens/tokens.css
node tools/design-system/build.mjs
python .agents/skills/extracting-design-systems/scripts/check_design_system.py docs/design-system
python .agents/skills/extracting-design-systems/scripts/check_contrast.py docs/design-system/tokens/tokens.css
python tools/design-system/review.py
python tools/design-system/navigation.py
python tools/mocks/review.py --force --name system
python tools/mocks/navigation.py
```

## Verification record

| Review | Result |
| --- | --- |
| Mock inventory | 71 screens and 724 states, zero errors or warnings |
| Structure and links | 85 HTML pages including the index, zero errors or warnings |
| Token inventory | Each of 320 names has one foundation table entry and appears in the JSON export |
| Contrast | 134 theme-specific checks passed, zero failures or unresolved values |
| Browser review | 510 library screenshots and 4,320 mock screenshots across light and dark at 360 × 800, 768 × 1024 and 1280 × 800 |
| Interaction | Tested search, theme switching, keyboard focus and restoration, field correction, table sorting, notification dismissal and reflow at 320 and 640 CSS pixels |
| Accessibility scope | Checked Chromium accessibility trees for the dialog, form and table. Screen-reader testing with a human operator remains outstanding. The checks do not certify WCAG conformance. |

Generated PNGs and reports are local in `docs/design-system/.cache/` and `docs/mocks/.cache/`. The [source catalog](../design-catalog/README.md) retains the original game captures.

<!-- catalog:start -->

## Foundations

| Page | Purpose |
| --- | --- |
| [Color](foundations/color.html) | Orange identifies the action. Blue distinguishes the other side of the court. |
| [Typography](foundations/typography.html) | Archivo carries the game. Hand lettering marks a moment on the court. |
| [Spacing](foundations/spacing.html) | Four pixels set the rhythm from a field label to a full game screen. |
| [Layout](foundations/layout.html) | A four, eight or twelve-column grid gives game information a predictable place. |
| [Elevation](foundations/elevation.html) | Surface tone and four shadow levels separate the court, cards and overlays. |
| [Shape](foundations/shape.html) | Square cuts and small corners keep controls distinct from portraits and score pills. |
| [Motion](foundations/motion.html) | A change in position or timing should explain what happened to the last action. |
| [Iconography](foundations/iconography.html) | Use the same input glyph whenever the same controller action is available. |
| [Theming](foundations/theming.html) | A semantic name keeps its meaning as the surface and text change together. |
| [Responsive behavior](foundations/responsive.html) | Reflow choices before hiding information. |
| [Accessibility](foundations/accessibility.html) | Check the complete path from entering a screen to returning after a decision. |
| [Content](foundations/content.html) | Use short action verbs and let the court names carry the character. |

## Components

| Component | Variants | States | Source mocks |
| --- | --- | --- | --- |
| [Button](components/button.html) | Primary, Secondary, Ghost, Link, Danger, Leading icon, Trailing icon, Icon only, Block | default, hover, focus, active, disabled, loading, pressed, expanded | [online · default](../mocks/pages/online/default.html), [lobby-remove · default](../mocks/dialogs/lobby-remove/default.html), [lobby-message · busy](../mocks/dialogs/lobby-message/busy.html) |
| [Button group](components/button-group.html) | Segmented, Toolbar | default, hover, focus, active, disabled, pressed | [sides · default](../mocks/pages/sides/default.html), [settings · access](../mocks/pages/settings/access.html) |
| [Link](components/link.html) | Inline, Standalone with icon, External | default, hover, focus, active, disabled, visited | [search · default](../mocks/pages/search/default.html), [online · default](../mocks/pages/online/default.html), [lobby-invite · default](../mocks/dialogs/lobby-invite/default.html) |
| [Menu](components/menu.html) | With icons, With shortcuts, With sections, Danger item, Checkable items | default, hover, focus, active, disabled, open, item-disabled, checked | [lobby · default](../mocks/pages/lobby/default.html), [lobby-remove · default](../mocks/dialogs/lobby-remove/default.html), [lobby-chat · default](../mocks/dialogs/lobby-chat/default.html) |
| [Text field](components/text-field.html) | Text, Email, Password, Number, Search, Prefix, Suffix, With icon, Counter | default, hover, focus, active, disabled, invalid, read-only, required | [sign-in · default](../mocks/pages/sign-in/default.html), [search · default](../mocks/pages/search/default.html), [player-entry · invalid-number](../mocks/dialogs/player-entry/invalid-number.html), [online-name · default](../mocks/dialogs/online-name/default.html) |
| [Textarea](components/textarea.html) | Auto-grow, Message counter | default, hover, focus, active, disabled, invalid, read-only, required | [lobby-message · default](../mocks/dialogs/lobby-message/default.html), [lobby-message · failed](../mocks/dialogs/lobby-message/failed.html), [lobby-invite · default](../mocks/dialogs/lobby-invite/default.html), [player-entry · bio](../mocks/dialogs/player-entry/bio.html) |
| [Select](components/select.html) | Native, Prompt option | default, hover, focus, active, disabled, invalid, required | [lobby-rules · default](../mocks/dialogs/lobby-rules/default.html), [lobby-rules · invalid](../mocks/dialogs/lobby-rules/invalid.html), [settings · picture](../mocks/pages/settings/picture.html) |
| [Checkbox](components/checkbox.html) | Single, Group, Description | default, hover, focus, active, disabled, checked, indeterminate, invalid | [squad · default](../mocks/pages/squad/default.html), [squad · empty](../mocks/pages/squad/empty.html) |
| [Radio group](components/radio-group.html) | Vertical, Horizontal, Cards, Swatches | default, hover, focus, active, disabled, checked, invalid | [online-privacy · default](../mocks/dialogs/online-privacy/default.html), [draft · default](../mocks/pages/draft/default.html), [creator · skin](../mocks/pages/creator/skin.html) |
| [Switch](components/switch.html) | Label left, Label right, Description | default, hover, focus, active, disabled, on, off | [settings · access](../mocks/pages/settings/access.html), [lobby-rules · default](../mocks/dialogs/lobby-rules/default.html) |
| [Slider](components/slider.html) | Single, Range, Value and ticks | default, hover, focus, active, disabled, minimum, maximum | [settings · default](../mocks/pages/settings/default.html), [creator · default](../mocks/pages/creator/default.html), [pause · settings](../mocks/dialogs/pause/settings.html) |
| [Form field](components/form-field.html) | Counter, Message counter | default, hover, focus, active, disabled, invalid, read-only, required | [online-name · invalid](../mocks/dialogs/online-name/invalid.html), [lobby-message · edge](../mocks/dialogs/lobby-message/edge.html), [player-entry · bio](../mocks/dialogs/player-entry/bio.html) |
| [Form layout](components/form-layout.html) | Single column, Two columns, Inline, Actions bar, Error summary | default, hover, focus, active, disabled, invalid, submitting | [account · default](../mocks/pages/account/default.html), [sign-up · invalid](../mocks/pages/sign-up/invalid.html), [account · submitting](../mocks/pages/account/submitting.html) |
| [On-screen keyboard](components/on-screen-keyboard.html) | Room code, Name, Chat, Number | default, hover, focus, active, disabled, invalid, full | [online-code · default](../mocks/dialogs/online-code/default.html), [online-name · default](../mocks/dialogs/online-name/default.html), [lobby-message · controller](../mocks/dialogs/lobby-message/controller.html), [player-entry · invalid-number](../mocks/dialogs/player-entry/invalid-number.html) |
| [Top bar](components/top-bar.html) | With search, With actions, With tabs, Compact | default, hover, focus, active, disabled, expanded | [locker · default](../mocks/pages/locker/default.html), [search · default](../mocks/pages/search/default.html), [settings · default](../mocks/pages/settings/default.html) |
| [Sidebar navigation](components/sidebar.html) | Grouped, Collapsible, With badges, Icon rail | default, hover, focus, active, disabled, current, expanded | [menu · default](../mocks/pages/menu/default.html), [locker · default](../mocks/pages/locker/default.html), [online · default](../mocks/pages/online/default.html) |
| [Tabs](components/tabs.html) | Underline, Pill, With counts, Scrollable | default, hover, focus, active, disabled, selected | [locker · default](../mocks/pages/locker/default.html), [locker · crews](../mocks/pages/locker/crews.html), [results · numbers](../mocks/pages/results/numbers.html), [moves · default](../mocks/pages/moves/default.html) |
| [Breadcrumb](components/breadcrumb.html) | Full, Collapsed | default, hover, focus, active, disabled, current, expanded | [locker · default](../mocks/pages/locker/default.html), [athlete · cannonball](../mocks/pages/athlete/cannonball.html) |
| [Pagination](components/pagination.html) | Numbered, Previous and next, With page size | default, hover, focus, active, disabled, current | [search · long](../mocks/pages/search/long.html), [online · long](../mocks/pages/online/long.html), [moves · default](../mocks/pages/moves/default.html) |
| [Progress steps](components/stepper.html) | Horizontal, Vertical, With descriptions | default, current, complete, error | [draft · default](../mocks/pages/draft/default.html), [lesson · complete](../mocks/pages/lesson/complete.html) |
| [Footer](components/footer.html) | Simple, Multi-column | default, hover, focus, active, disabled | [menu · default](../mocks/pages/menu/default.html), [help · default](../mocks/pages/help/default.html), [privacy · default](../mocks/pages/privacy/default.html) |
| [Skip link](components/skip-link.html) | Content, Dialog | default, hover, focus, active | [draft · default](../mocks/pages/draft/default.html), [pause · default](../mocks/dialogs/pause/default.html) |
| [Card](components/card.html) | Default, Interactive, Header and footer, Flush media, Selected | default, hover, focus, active, disabled, selected | [courts · default](../mocks/pages/courts/default.html), [courts · hover](../mocks/pages/courts/hover.html), [athlete · default](../mocks/pages/athlete/default.html) |
| [Accordion](components/accordion.html) | Single open, Multi-open, With icons | default, hover, focus, active, disabled, expanded | [moves · default](../mocks/pages/moves/default.html), [moves · shooting](../mocks/pages/moves/shooting.html) |
| [Dialog](components/dialog.html) | Default, Destructive, Form, Scrollable, Full screen | default, hover, focus, active, disabled, open, busy, invalid, failed | [pause · confirm](../mocks/dialogs/pause/confirm.html), [player-name · invalid](../mocks/dialogs/player-name/invalid.html), [pause · scroll](../mocks/dialogs/pause/scroll.html) |
| [Drawer and sheet](components/drawer.html) | Right, Left, Bottom | default, hover, focus, active, disabled, open, busy | [lobby-invite · default](../mocks/dialogs/lobby-invite/default.html), [lobby-chat · default](../mocks/dialogs/lobby-chat/default.html), [pause · default](../mocks/dialogs/pause/default.html) |
| [Popover](components/popover.html) | With title, With actions, With form | default, hover, focus, active, disabled, open | [courts · default](../mocks/pages/courts/default.html), [pause · settings](../mocks/dialogs/pause/settings.html) |
| [Tooltip](components/tooltip.html) | Text, With shortcut | default, hover, focus, active, disabled, visible | [match · default](../mocks/pages/match/default.html), [box-score · default](../mocks/dialogs/box-score/default.html) |
| [Divider](components/divider.html) | Horizontal, Vertical, With label | default | [results · default](../mocks/pages/results/default.html), [pause · moves](../mocks/dialogs/pause/moves.html) |
| [Container, grid and stack](components/container.html) | Container, Grid, Stack, Cluster | default | [draft · default](../mocks/pages/draft/default.html), [locker · default](../mocks/pages/locker/default.html), [online · default](../mocks/pages/online/default.html) |
| [Table](components/table.html) | Default, Dense, Sortable, Selectable, Row actions, Sticky header, Expandable rows, Scroll, Cards | default, hover, focus, active, disabled, selected, expanded, loading, empty, error | [box-score · mid-game](../mocks/dialogs/box-score/mid-game.html), [results · numbers](../mocks/pages/results/numbers.html), [matchup · default](../mocks/pages/matchup/default.html) |
| [List](components/list.html) | Simple, Two-line, With avatar, Interactive, Dividers | default, hover, focus, active, disabled, selected | [search · default](../mocks/pages/search/default.html), [search · selected](../mocks/pages/search/selected.html), [inbox · default](../mocks/pages/inbox/default.html) |
| [Description list](components/description-list.html) | Horizontal, Vertical | default | [athlete · custom](../mocks/pages/athlete/custom.html), [locker · numbers](../mocks/pages/locker/numbers.html) |
| [Avatar](components/avatar.html) | Image, Initials, Icon, Group, With status | default | [search · edge](../mocks/pages/search/edge.html), [locker · fallback](../mocks/pages/locker/fallback.html), [lobby · ready](../mocks/pages/lobby/ready.html) |
| [Badge](components/badge.html) | Neutral, Info, Success, Warning, Danger, Solid, Count | default | [lobby · ready](../mocks/pages/lobby/ready.html), [online · default](../mocks/pages/online/default.html), [inbox · unread](../mocks/pages/inbox/unread.html) |
| [Chip](components/chip.html) | Filter, Removable, Static | default, hover, focus, active, disabled, selected | [draft · guards](../mocks/pages/draft/guards.html), [search · selected](../mocks/pages/search/selected.html) |
| [Stat](components/stat.html) | With delta, With sparkline | default, loading | [locker · numbers](../mocks/pages/locker/numbers.html), [results · numbers](../mocks/pages/results/numbers.html) |
| [Timeline](components/timeline.html) | Activity feed | default | [inbox · default](../mocks/pages/inbox/default.html), [inbox · unread](../mocks/pages/inbox/unread.html) |
| [Toast](components/toast.html) | Info, Success, Warning, Danger, Undo, View, Retry, Stacked | default, hover, focus, active, disabled, leaving | [save-notice · success](../mocks/notifications/save-notice/success.html), [device-notice · warning](../mocks/notifications/device-notice/warning.html), [lobby-notice · stacked](../mocks/notifications/lobby-notice/stacked.html), [match-connection · with-action](../mocks/notifications/match-connection/with-action.html) |
| [Alert](components/alert.html) | Info, Success, Warning, Danger, Page banner, With actions, Dismissible | default, hover, focus, active, disabled | [online · offline](../mocks/pages/online/offline.html), [lobby · reconnecting](../mocks/pages/lobby/reconnecting.html), [sides · disconnected](../mocks/pages/sides/disconnected.html), [creator · success](../mocks/pages/creator/success.html) |
| [Inline message](components/inline-message.html) | Hint, Field error, Success | default, hover, focus, active, disabled | [player-entry · invalid](../mocks/dialogs/player-entry/invalid.html), [player-entry · default](../mocks/dialogs/player-entry/default.html), [online-name · invalid](../mocks/dialogs/online-name/invalid.html) |
| [Progress bar](components/progress-bar.html) | Determinate, Indeterminate, Label and value, Success, Danger | default | [city · lit](../mocks/pages/city/lit.html), [match · loading](../mocks/pages/match/loading.html), [title · startup](../mocks/pages/title/startup.html) |
| [Spinner](components/spinner.html) | Ring, Inline with text | loading | [online-code · busy](../mocks/dialogs/online-code/busy.html), [online · calling](../mocks/pages/online/calling.html) |
| [Skeleton](components/skeleton.html) | Text, Title, Circle, Rectangle, Card, Row | loading | [locker · loading](../mocks/pages/locker/loading.html), [courts · loading](../mocks/pages/courts/loading.html), [results · loading](../mocks/pages/results/loading.html) |
| [Empty state](components/empty-state.html) | First run, No results, Permission, Error | default, hover, focus, active, disabled | [welcome · empty](../mocks/pages/welcome/empty.html), [search · no-results](../mocks/pages/search/no-results.html), [invitation · forbidden](../mocks/pages/invitation/forbidden.html), [locker · error](../mocks/pages/locker/error.html) |
| [Error page](components/error-page.html) | 404, 403, 500, Offline, Maintenance | default, hover, focus, active, disabled | [service · not-found](../mocks/pages/service/not-found.html), [service · forbidden](../mocks/pages/service/forbidden.html), [service · error](../mocks/pages/service/error.html), [service · offline](../mocks/pages/service/offline.html), [service · maintenance](../mocks/pages/service/maintenance.html) |
| [Wordmark](components/wordmark.html) | Title, Masthead | default, hover, focus, active | [title · default](../mocks/pages/title/default.html), [menu · default](../mocks/pages/menu/default.html) |
| [Mode menu](components/mode-menu.html) | Pick-up, Online, Locker | default, hover, focus, active, current | [menu · default](../mocks/pages/menu/default.html), [menu · online](../mocks/pages/menu/online.html), [menu · compact](../mocks/pages/menu/compact.html) |
| [Audio mixer](components/audio-mixer.html) | Everything, Music, Court sounds | default, hover, focus, active, disabled, muted | [settings · default](../mocks/pages/settings/default.html), [settings · muted](../mocks/pages/settings/muted.html) |
| [Player card](components/player-card.html) | Draft preview, Locker profile, Custom player | default, hover, focus, active, disabled, loading | [athlete · cannonball](../mocks/pages/athlete/cannonball.html), [athlete · custom](../mocks/pages/athlete/custom.html), [draft · default](../mocks/pages/draft/default.html) |
| [Draft tile](components/draft-tile.html) | Pick-up, Afterhours squad, Custom slot | default, hover, focus, active, disabled, selected, loading | [draft · default](../mocks/pages/draft/default.html), [draft · selected](../mocks/pages/draft/selected.html), [squad · ready](../mocks/pages/squad/ready.html), [locker · fallback](../mocks/pages/locker/fallback.html) |
| [Court picker](components/court-picker.html) | Venue pair, District, Anywhere | default, hover, focus, active, disabled, selected, loading | [courts · pier](../mocks/pages/courts/pier.html), [courts · random](../mocks/pages/courts/random.html), [courts · hover](../mocks/pages/courts/hover.html) |
| [City map](components/city-map.html) | Opening district, Last block, Complete | default, hover, focus, active, disabled, current, loading | [city · default](../mocks/pages/city/default.html), [city · locked](../mocks/pages/city/locked.html), [city · crown](../mocks/pages/city/crown.html), [city · complete](../mocks/pages/city/complete.html) |
| [Rating meter](components/rating-meter.html) | Single, Pair, Full set | default, loading, missing | [athlete · cannonball](../mocks/pages/athlete/cannonball.html), [draft · default](../mocks/pages/draft/default.html), [squad · default](../mocks/pages/squad/default.html) |
| [Room card](components/room-card.html) | Open court, In play, Watch only | default, hover, focus, active, disabled, loading, missing art, long name | [online · default](../mocks/pages/online/default.html), [online · selected](../mocks/pages/online/selected.html), [online · partial](../mocks/pages/online/partial.html), [online · edge](../mocks/pages/online/edge.html) |
| [Lobby seat](components/lobby-seat.html) | Your seat, Guest, CPU, Open | default, hover, focus, active, disabled, loading, locked | [lobby · default](../mocks/pages/lobby/default.html), [lobby · private](../mocks/pages/lobby/private.html), [lobby · countdown](../mocks/pages/lobby/countdown.html), [lobby · loading](../mocks/pages/lobby/loading.html) |
| [Room code](components/room-code.html) | Invitation, Entry | default, hover, focus, active, disabled, busy, invalid | [lobby-invite · default](../mocks/dialogs/lobby-invite/default.html), [lobby-invite · failed](../mocks/dialogs/lobby-invite/failed.html), [online-code · default](../mocks/dialogs/online-code/default.html), [online-code · invalid](../mocks/dialogs/online-code/invalid.html) |
| [Chat](components/chat.html) | Room history, Quick replies | default, hover, focus, active, disabled, busy, failed | [lobby · edge](../mocks/pages/lobby/edge.html), [lobby-chat · default](../mocks/dialogs/lobby-chat/default.html), [lobby-chat · failed](../mocks/dialogs/lobby-chat/failed.html), [lobby-message · default](../mocks/dialogs/lobby-message/default.html) |
| [Connection status](components/connection-status.html) | Compact, Notice | default, connecting, reconnecting, failed, recovered, seat released | [lobby · reconnecting](../mocks/pages/lobby/reconnecting.html), [lobby · retry](../mocks/pages/lobby/retry.html), [lobby · error](../mocks/pages/lobby/error.html), [lobby · seat-released](../mocks/pages/lobby/seat-released.html), [lobby · success](../mocks/pages/lobby/success.html) |
| [Scoreboard](components/scoreboard.html) | Pick-up, Open run, Online | default, tip, critical, loaded, game-point, final | [match · default](../mocks/pages/match/default.html), [match · charged](../mocks/pages/match/charged.html), [match · practice](../mocks/pages/match/practice.html), [match · winner](../mocks/pages/match/winner.html) |
| [Shot meter](components/shot-meter.html) | Ring, Reduced motion, Controller | default, hover, focus, active, disabled, early, perfect, late | [match · shooting](../mocks/pages/match/shooting.html), [match · early](../mocks/pages/match/early.html), [match · release](../mocks/pages/match/release.html), [match · late](../mocks/pages/match/late.html) |
| [Coaching prompt](components/coaching-prompt.html) | Offense, Defense, Controller | default, hover, focus, active, disabled, hint, complete, possession-change | [lesson · run](../mocks/pages/lesson/run.html), [lesson · defense](../mocks/pages/lesson/defense.html), [lesson · defense-hint](../mocks/pages/lesson/defense-hint.html), [lesson · complete](../mocks/pages/lesson/complete.html) |
| [Match callout](components/match-callout.html) | Trick chain, Timing, Block, Special, Win | default, stacked, quiet, expired | [match · seven](../mocks/pages/match/seven.html), [match · block](../mocks/pages/match/block.html), [match · lights-out](../mocks/pages/match/lights-out.html), [match · winner](../mocks/pages/match/winner.html) |
| [Results panel](components/results-panel.html) | Front page, Box score, Online | default, hover, focus, active, disabled, loss, waiting, edge | [results · default](../mocks/pages/results/default.html), [results · numbers](../mocks/pages/results/numbers.html), [results · rematch](../mocks/pages/results/rematch.html), [results · edge](../mocks/pages/results/edge.html) |

## Patterns

| Page | Purpose |
| --- | --- |
| [Forms](patterns/forms.html) | Collect one decision at a time and keep the player’s draft intact. |
| [Feedback and loading](patterns/feedback.html) | Show progress where the player started the action. |
| [Empty and error states](patterns/empty-states.html) | Explain why a space is empty and offer a way forward. |
| [Navigation and page structure](patterns/navigation.html) | Make it clear which mode is active and how to get back. |
| [Dialogs and overlays](patterns/dialogs.html) | Isolate a decision while preserving context behind it. |
| [Data tables and lists](patterns/tables.html) | Use rows for comparison and lists for choosing one item. |
| [Notifications](patterns/notifications.html) | Match the interruption to the urgency of the event. |
| [Content and tone](patterns/content.html) | Tell the player what happened and what to do next. |

<!-- catalog:end -->
