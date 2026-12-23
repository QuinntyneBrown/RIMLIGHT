# 01 · Rooftop practice

For English-speaking players starting from a fresh profile with a keyboard and mouse. In about 42 seconds, learn how to change only the practice court and identify your team.

[Script](script.md) · [Slides](slides.html) · [Capture](capture.mjs) · [Build and packaging commands](../README.md)

| Start | On screen | Player action or check |
|---|---|---|
| 00:00 | Nine Clouds artwork | Recognize the rooftop |
| 00:05 | Objective | Keep Lanes |
| 00:11 | Main menu after Enter | Select Open Gym |
| 00:17 | Open Gym | Select Shoot Around |
| 00:21 | Where | Click The Underline once |
| 00:27 | Nine Clouds | Select Get the Ball |
| 00:31 | Live practice view | Find the orange team circles |
| 00:36–00:42 | Outcome | Choose a first shot |

The capture takes the real route in frontend/src/modes/gym/screen.js through launchPractice in practice.js. It holds stills for readability. A saved player or changed court order can invalidate the directions. Check both Where values before encoding. See [practice requirements](../../specs/L2.md#l2-036-practice-without-a-match-limit).
