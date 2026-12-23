# Atlas · Editorial planning

Atlas is a fictional travel magazine workspace inspired by Airtable. Compare
the public [product interface](https://www.airtable.com/platform),
[grid workflow](https://support.airtable.com/articles/7905594155-Airtable-grid-view)
and [Kanban stacks](https://support.airtable.com/articles/9686375912-getting-started-with-airtable-kanban-views).
The case uses original bilingual story data, drawn SVG covers and local state.

## Try the workflow

| Starting point          | Action                                                                                                     | Check the result                                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| All stories, 16 records | Select all, sort by date, filter to In review                                                              | Four selections remain. Batch editing skips the other twelve records.                                                                          |
| Four reviewed drafts    | Assign Sam and switch to Scheduled together                                                                | The filtered list empties with an explanation. Undo restores the four original writers and stages in one step. Redo reapplies the entire edit. |
| All stories             | Add a Writer equals Nia rule, group by channel and save a view                                             | Reopen it after a reassignment. The count and records follow the underlying stories. A duplicate name keeps the draft for correction.          |
| Production board        | Drag The last lighthouse to Scheduled or use its move control. Change the stack to Writer and reassign it. | Grid shows both changes. Undo restores the writer first and then the stage.                                                                    |
| A story cell            | Edit the title, then open its illustration to change the date                                              | Invalid titles and dates keep the editor open. Escape cancels. A custom title remains literal after locale changes.                            |

Arrow keys navigate the grid. Space selects a record. Enter on a cell opens
the title editor, focuses a field picker or opens the date drawer. Outside
inputs, use Cmd/Ctrl + Z to undo and Cmd/Ctrl + Shift + Z to redo. New edits
clear redo history. The Filter control and filter inputs support Escape.
At narrow widths the view picker replaces the sidebar, secondary fields move
under the headline and board shortcuts jump to a stack. Touch users can
change columns with the card picker. The filter panel uses AdaptiveHeight
and skips the transition when the system requests reduced motion.

## Scope

All changes stay in this mounted case. Reloading or leaving resets the fixture,
the 50-step record history and named views. Views save the search, rules,
sort, grouping and layout. Each resolves against the current stories. Switching
to another saved view discards unsaved view settings. Only record changes are
undoable. There is no login, persistence, simultaneous remote editing, real
publishing or access to an Airtable account. Dates are calendar days formatted
in UTC. Native input prompts can follow the browser's language.

## Integration notes

The entry exports `AirtableCase({ locale?: Locale })` with the site's
`useLocale()` fallback. The site supplies the existing Limo locale provider.
The route is `#/cases/airtable`. Use an original thumbnail showing an editorial
grid with colored stages. Replace the corresponding data roadmap proposal
during shared integration. No package exports or global styles are needed.

```ts
// projects.ts
{
  id: "airtable", group: "data", name: "Airtable",
  category: "Editorial planning", categoryZh: "内容排期",
  summary: "Plan stories, save filtered views and move assignments from grid to board.",
  summaryZh: "排期稿件、保存筛选视图，在表格与看板间协同分派。",
}

// registry.ts source display
"./airtable/{AirtableCase,Stories,Toolbar,Panels}.tsx",
"./airtable/{model,copy}.ts",
"./airtable/{atlas,stories}.css",

// registry.ts implementations
airtable: {
  loadView: async () => (await import("./airtable/AirtableCase")).AirtableCase,
  files: files("airtable", "AirtableCase.tsx"),
  components: ["DataGrid", "KanbanBoard", "FilterBuilder", "SavedViews",
    "InlineEdit", "BulkActionBar", "Dialog", "Drawer", "Button", "SearchField",
    "Input", "Field"],
},
```

The source drawer should open on AirtableCase.tsx and show eight runtime files.
Use these commands from the repository root. The last command needs gallery
registration. To target a running local preview with the proposed registrations
use `ATLAS_PORT` with its loopback port.

```sh
npm run typecheck
npm run coverage -- --config site/cases/airtable/vitest.config.ts
npm run e2e -- --config site/cases/airtable/playwright.config.ts
```
