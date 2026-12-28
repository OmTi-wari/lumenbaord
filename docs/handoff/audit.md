# Audit, 27 December 2026 (UTC)

## Checks

| Check                                                 | Result                                                                                               |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Production build                                      | Passes                                                                                               |
| Types                                                 | Pass                                                                                                 |
| Tests                                                 | 32 pass                                                                                              |
| Lint                                                  | No errors; 9 warnings about how files are split, which only affect live reloading during development |
| Pointer walkthrough at 390×844, 768×1024 and 1440×900 | Passes, with no sideways scrolling                                                                   |
| Keyboard-only walkthrough at the same sizes           | Passes; focus was never lost                                                                         |
| Requests that send data                               | None were made                                                                                       |

The walkthrough covers start, correct, stop, retry, save, find, reopen and export preview, plus long equations, denied microphone, local-save failure, expired sign-in and no minutes. The earlier whiteboard, lesson and start-page checks were also repeated.

## Fixed

| Problem                                                                                        | Fix                                                                                      |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Guests could not find a board again after leaving it                                           | Your boards page with search, and Continue your last board for everyone                  |
| On phones and tablets a tutor failure was hidden inside the closed lesson panel, with no retry | It now shows on the board with the right next action                                     |
| Exports downloaded without a preview                                                           | Export preview with a Download button                                                    |
| Expired sign-in and zero minutes had no state                                                  | Two demo states and their messages; signing in returns to the same board                 |
| Long equations ran off the screen, and a note could sit far to the right                       | The view fits the real width, and notes go under long lines                              |
| The lesson list showed raw equation code                                                       | Equations are typeset there                                                              |
| The tutor's bar could cover the newest line                                                    | The line moves clear of it                                                               |
| Keyboard focus was lost after step detail, Help, Export, Stop and Replay                       | Focus returns to a sensible place                                                        |
| A tutor turn could end before a keyboard user reached Stop                                     | Esc stops the tutor from anywhere                                                        |
| Undoing a demo reset left old lists on screen                                                  | Lists reload once boards are restored                                                    |
| Squares were read out as “to the power of 2”                                                   | Now “squared”                                                                            |
| A hook read fixture data directly                                                              | It goes through `services.demo`, and a lint rule blocks fixture imports outside services |

## Device tests not performed

Everything ran in headless Chromium on Linux with simulated input. Not tested:

- a real iPhone, iPad or Android device, or Safari, Firefox and Edge
- a real stylus: pressure, palm rejection, tilt and the eraser end
- real touch: pinch feel, system gestures and turning a device
- on-screen keyboards covering the lesson fields
- the iPhone share sheet and saving a picture from Safari
- screen readers: VoiceOver, TalkBack, NVDA and JAWS
- a device that is really full, or private browsing that blocks storage; the failure was simulated
- 200% browser zoom, high-contrast modes and very large boards

## Remaining issues

1. Handwriting isn't read, and only the example equation has a lesson.
2. A long line can only be made to fit by zooming out, so it is small on a phone.
3. Undo history ends on reload.
4. Replay shows what is on the board now, without erased marks or earlier wording.
5. The eraser removes whole strokes.
6. The board list, question draft and lesson progress live in localStorage. If the browser blocks it, they last until the page closes, with no warning. Board contents do warn.
7. Clearing browser data deletes every board. Export gives a copy, but there is no import.
8. The offline state is a demo switch; losing the real connection shows nothing.
9. Two tabs on one board ask you to choose a copy; they are not merged.
10. Fonts load from Google Fonts, so a first visit offline uses fallback fonts.
11. The dark theme is not designed.

## Every placeholder

| Where                           | What is not real                                                                       |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| Demo bar                        | The whole bar, its nine states and Reset                                               |
| Sign in                         | Three made-up learners: Priya, Marcus and Elena. No accounts                           |
| Pricing                         | Two invented plans, Guest and Learner, both “Price not set”. Nothing can be bought     |
| Minutes                         | Invented balances of 3 and 0. The rule that checking still works at 0 is an assumption |
| Example and lesson              | The ticket problem, hints, worked steps, rules and replies are written in advance      |
| Step and answer checks          | Compared with a short prepared list, hence “Verified (demo)”                           |
| Tutor voice                     | No sound; the timing is scripted                                                       |
| Speak button                    | Always shows permission denied; the microphone is never requested                      |
| Source: Algebra basics.pdf      | Three invented pages. There is no such file                                            |
| Source: Balancing equations.pdf | One invented excerpt on the returning learner's board                                  |
| Added files                     | Name and size only. Contents are never read or sent                                    |
| Lesson on other questions       | A Preview label and a link to the example                                              |
| Returning learner               | Two sample boards, two sample courses, one conversation                                |
| Checks to do and reviews due    | Sample data and contracts without a screen                                             |
| Practice problem                | One problem, always the same                                                           |
