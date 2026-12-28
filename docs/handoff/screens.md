# Screen references

No screen has been formally approved yet, so these are **reference pictures of the current build**, taken on 27 December 2026 (UTC). Each file is `screens/<width>-<name>.webp` for 390×844, 768×1024 and 1440×900.

They were taken by `walkthrough.py`, which repeats every step below. To do it by hand, press **Reset demo** first, then follow the steps in order.

| Picture                                                  | Steps                                                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `01-start`                                               | Open `/`                                                                                                                 |
| `02-board`                                               | Use this question, Start lesson                                                                                          |
| `03-needs-correction`                                    | On small screens open **Lesson**. Type `2x + 3 = 14`, Check, then Stop as soon as the tutor speaks                       |
| `04-timeout`                                             | Demo state **Timeout**. Check `2x + 6 = 14`, then Ask me a question                                                      |
| `05-verified`                                            | Demo state **Guest**. Try again; then open the state under `2x + 6 = 14` and Check step                                  |
| `06-step-detail`                                         | Open the state under `2x + 6 = 14`                                                                                       |
| `07-mic-denied`                                          | In the lesson panel press **Speak**                                                                                      |
| `08-no-minutes`                                          | Demo state **No minutes**, Ask me a question                                                                             |
| `09-expired`, `10-sign-in-again`                         | Demo state **Expired sign-in**. Check `2x = 8`, Ask me a question, then Sign in again                                    |
| `11-long-equation-form`, `12-save-failure-long-equation` | Continue as a returning learner. Demo state **Save failure**. Equation tool, paste the long equation below, Add equation |
| `13-long-equation-panel`                                 | Demo state **Guest**, Try again. Check the long equation in the lesson panel                                             |
| `14-export-picture`, `-steps`, `-data`                   | Export, then each format                                                                                                 |
| `15-replay`                                              | Replay                                                                                                                   |
| `16-start-with-boards`, `17-find`                        | Back to live board, Back, then Find another board and search for `tickets`                                               |
| `18-recap`, `19-review`                                  | Open the board, See the recap, Try another, answer `5`                                                                   |
| `20-pricing`                                             | Open `/pricing`                                                                                                          |

Long equation:

```text
\frac{3(x + 2)}{4} + \frac{5(2x - 1)}{6} - \frac{7(x + 9)}{12} = \sqrt{x^{2} + 14x + 49} + 128
```
