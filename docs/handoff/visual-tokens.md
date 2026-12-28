# Visual tokens

Defined in `src/styles.css` and used through class names such as `bg-primary` and `text-tutor`. The values below are the light theme, the only one in use. The `.dark` block is not switched on or designed.

| Token                        | Value (oklch)                                  | Used for                                 |
| ---------------------------- | ---------------------------------------------- | ---------------------------------------- |
| `background`                 | 0.965 0.009 205                                | Page and board                           |
| `card` / `popover`           | 1 0 0                                          | Panels, menus, the question box          |
| `foreground`                 | 0.25 0.035 210                                 | Text and learner ink                     |
| `primary`                    | 0.32 0.05 208                                  | Main buttons, Demo bar, captions         |
| `secondary` / `accent`       | 0.925 0.018 205                                | Quiet buttons, selected mode, highlights |
| `muted` / `muted-foreground` | 0.935 0.013 205 / 0.46 0.03 210                | Quiet areas and text                     |
| `lumen`                      | 0.905 0.175 105                                | Brand yellow: mark, clips, graph points  |
| `tutor`                      | 0.45 0.16 258                                  | Everything the tutor writes              |
| `amber-mark`                 | 0.68 0.17 60                                   | The correction underline only            |
| `caution`                    | 0.47 0.12 50                                   | Needs correction                         |
| `success`                    | 0.45 0.11 155                                  | Verified (demo)                          |
| `destructive`                | 0.5 0.18 27                                    | Save failure and field errors            |
| `border` / `input` / `ring`  | 0.86 0.018 205 / 0.76 0.025 205 / 0.5 0.09 210 | Lines, field edges, focus and graph line |
| `board-dot`                  | 0.82 0.022 205                                 | Dotted board                             |

- **Type:** Instrument Sans for the interface (`font-sans`), Shantell Sans for writing on the board (`font-board`), KaTeX for equations. The first two load from Google Fonts.
- **Shape:** base radius 0.75rem. Panels use `rounded-xl`, buttons `rounded-md`, step states a pill.
- **Size:** controls are 44 px high (`h-11`). Status pills are 24 px with a larger hit area.
- **Board:** 24-unit dot spacing, strokes 4 units, underline 5, equations 28 px, notes 24 px at 100% zoom.
- **Layout:** the board and rail share the width 3:1 from 1024 px. Below that the rail opens as a sheet.
- **Motion:** reduced to almost nothing when the device asks for less motion.
