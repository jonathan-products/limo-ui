# CommandTerminal

A controlled, text-only transcript and command input. This case-local component
has no command interpreter, network access or process execution. The host owns
the allowlist and must reject unknown submissions, including pasted text.

```tsx
import { CommandTerminal } from "./CommandTerminal"

const panel = (
  <CommandTerminal
    key={session.id}
    locale={locale}
    label={locale === "zh-CN" ? "模拟命令" : "Simulated command"}
    prompt={session.branch}
    lines={session.lines}
    commands={["help", "status", "files", "check"]}
    value={session.command}
    onValueChange={editDraft}
    onSubmit={dispatchLocalCommand}
    disabled={offline}
  />
)
```

Provide a bounded-height parent. Set a stable key per session so history
navigation and scroll tracking reset when the source changes.
Keep that key stable when changing languages to retain the draft and command
history cursor. Prompts, commands, drafts and transcript lines stay as supplied.

| Prop                     | Contract                                                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `locale`                 | Optional. Use `en` (default) or `zh-CN` for controls, empty state and accessibility labels.                                   |
| `label`                  | Localized input name from the host. The log name appends “output” or “输出”.                                                  |
| `prompt`                 | Short visible scope or branch. The full value is retained when truncated.                                                     |
| `lines`                  | Immutable array of `{ text: string, tone?: "command" \| "success" \| "error" \| "muted" }`. Use bare command text for recall. |
| `commands`               | Read-only list of unique command shortcuts. The host still validates typed text.                                              |
| `value`, `onValueChange` | Controlled text and draft updates.                                                                                            |
| `onSubmit`               | Receives a trimmed, nonempty string. Enter, Run command and shortcuts then clear the draft and refocus the input.             |
| `disabled`               | Optional. Blocks command controls while the transcript remains scrollable.                                                    |

Up and Down traverse command lines and restore the pending draft at the end.
The log follows new output when within 16 pixels of the bottom. Scrolling up
keeps the reading position until the reader returns or submits a command.
All scroll corrections are immediate, including with reduced motion.
