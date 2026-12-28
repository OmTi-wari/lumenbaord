# Component inventory

## Shared (`src/components`)

| Component                | Role                                                |
| ------------------------ | --------------------------------------------------- |
| `BrandMark`              | Logo and link to the start                          |
| `AppHeader`              | Your boards (from 640 px), Pricing, sign-in or name |
| `DemoBar`                | Demo state and reset with Undo                      |
| `QuestionComposer`       | Question, mode, files, blank board and start        |
| `ModeSwitch`             | Learn a topic, Homework, Exam prep                  |
| `SuggestedProblemCard`   | The one example, with a picture of the equation     |
| `SourceChip`             | File name and size                                  |
| `Notice`, `PreviewLabel` | Page notice; label for unfinished parts             |

## Board (`src/components/board`)

| Component                                                  | Role                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------ |
| `BoardWorkspace`                                           | Opens the saved copy, or explains why it can't               |
| `BoardEditor`                                              | Holds the document, tools, view, lesson and dialogs together |
| `BoardCanvas`                                              | Pointer, touch, stylus and keyboard input                    |
| `BoardObjectView`, `LineGraphView`, `Typeset`              | Draw objects, graphs and equations                           |
| `BoardHeader`, `HelpMenu`                                  | Title, course, save status, help and export                  |
| `ToolDock`, `SelectionBar`, `ZoomControls`                 | Tools, actions on one object, zoom and fit                   |
| `ObjectDialog`                                             | Add or edit an equation, note or graph                       |
| `BoardRail`, `LessonTranscript`                            | Transcript and Source; boards without a script               |
| `SaveProblem`, `ExportDialog`, `ReplayBar`, `BoardMessage` | Failed save, export preview, replay, full-page messages      |

## Lesson (`src/components/lesson`)

| Component                         | Role                                                       |
| --------------------------------- | ---------------------------------------------------------- |
| `LessonPanel`                     | Next step, step states, help level and conversation        |
| `StepComposer`                    | Typed step, samples and unclear-symbol question            |
| `StepStatusLabel`, `StepBadges`   | The four states, in lists and on the board                 |
| `StepDetailDialog`, `CheckDetail` | Compared math and the rule                                 |
| `Conversation`                    | Timed transcript, reply and microphone fallback            |
| `CaptionBar`, `TutorProblem`      | Captions with Stop; what to do when the tutor can't answer |
| `SourcePages`                     | Sample pages with pinning                                  |

`src/components/ui` holds shadcn/ui parts. The app uses button, dialog, dropdown-menu, input, label, radio-group, select, sheet, slider, sonner, tabs, textarea, toggle-group and tooltip. The others are unused starter files.
