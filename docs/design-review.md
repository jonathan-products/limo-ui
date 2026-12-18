# Limo UI design review

**Current decision** · Soft is the visual baseline. Review motion in six React samples before promoting components to stable. Shape and motion can still be adjusted independently.

## Three starting points

| Preset | Base spacing | Control radius | Panel radius | Typical transition | Behavior |
| --- | ---: | ---: | ---: | ---: | --- |
| Soft | 4 px | 11.25 px | 22.5 px | 220 ms | Rounded surfaces, soft shadows and a gentle return |
| Precise | 3.5 px | 6.75 px | 13.5 px | 165 ms | Tighter alignment and fast settling |
| Fluid | 4.5 px | 15.75 px | 31.5 px | 275 ms | Roomier controls and a pronounced spring |

Try Soft with Bouncy under **Customize → Motion feel** to separate the response of a control from its shape. The visual palette is neutral. Primary actions use ink. Blue identifies focus, selected controls and assistant activity. Success, warning and failure have their own semantic colors and text or icons.

## Soft interaction details

- Focus **Workspace name** or the chat composer. A 4 px translucent ring grows around a stationary field over 220 ms and fades out in 130 ms. A field with an error keeps its error color.
- Open **Editor** in Team Access. A checkmark identifies the selected role. A subtle gray fill tracks the highlighted option. The trigger's chevron turns as the popup opens.
- Open **Mentions** or **Auto** with a pointer. The popup starts at 95% scale, 5 px toward its trigger, then settles over 220 ms. Closing takes 130 ms without a bounce. Near a viewport edge, the origin and direction follow the resolved placement.
- Repeat with the keyboard and with reduced motion. Menu options should appear immediately. Escape should return focus to the trigger.

## What to try

| Demo | Interaction | Check |
| --- | --- | --- |
| Preferences | Choose Compare, then Play motion twice. Reverse before the first animation settles. | Compare thumb stretch, rebound and panel height. Does the final state match the switch? |
| Multi-step Form | Edit a name. Move forward and back. Try an empty name and a long name. | The field keeps its value. Travel follows direction, text reflows and the footer moves to fit the active step. |
| AI Chat | Type a draft, change the preset and expand the sample. Try Shift + Enter, Chinese composition, attachments and Stop. | Keep the draft, distinguish Send from Stop and keep the input usable. The response is local. |
| AI Task | Open several steps. Pause, resume, then restart after completion. | The disclosure arrow follows the row. The running indicator stops on pause. Text explains each status. |
| Team Access | Change roles, add a long email and shrink the preview. | Names yield space to controls. Read-only roles stay fixed. No invitation is sent. |
| Animated Text | Replay the phrase. Hover over the control and use Tab to return. | The label changes without moving the button. The accessible text stays stable. |

## Acceptance checklist

- [ ] Choose the geometry, density and motion feel independently.
- [ ] Review resting, hovered, pressed, focused, disabled, busy, success and error states.
- [ ] Try 224–364 px preview widths and a wide expanded view. Check long English, CJK, enlarged text and RTL.
- [ ] Check touch targets, soft-keyboard behavior and scrolling on a real phone.
- [ ] Reverse a transition before it finishes. Confirm there is no stale focus, duplicate action or animation queue.
- [ ] Use keyboard-only navigation and a screen reader. Verify Escape, focus restoration and status announcements.
- [ ] Compare light and dark themes, high contrast and reduced motion. The interaction must work without travel or rotation.
- [ ] Review page-level performance, visible clipping and layout stability with real content.

## Record the choice

Use **Tokens → Copy code** for the candidate CSS. Keep a note of the sample, action and state that felt too fast, too soft or too crowded. After design approval, apply the selected rules to the [component inventory](roadmap.md) in stages. Before each release, verify docs, package imports, theming, keyboard and touch behavior, browser tests and bundle impact.
