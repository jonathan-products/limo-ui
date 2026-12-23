# Grove · Database studio

Grove is a fictional Supabase-inspired database workspace for the Limo UI Cases gallery.
The [database product views](https://supabase.com/database), [table guide](https://supabase.com/docs/guides/database/tables),
[role preview](https://supabase.com/blog/studio-introducing-assistant) and
[row security guide](https://supabase.com/docs/guides/database/postgres/row-level-security)
informed the workflow. The layout and fixture are original.

## Try it

1. Open **Table editor** as Mira. Select row 1042 and change its owner to Sol.
   The local `WITH CHECK` rule rejects this. Restore the owner, change visibility
   to public and check the visitor's new access. Save, switch to Visitor and
   find 1042. Switch back to Mira to undo the change.
2. In **SQL editor**, choose **Broken column**. Run it with ⌘/Ctrl + Enter.
   Inspect `42703`, replace `assignee` with `owner` using the recovery action and
   compare the results as Mira and Visitor. A role, data or applied rule change
   clears previous results while keeping the SQL draft. **Empty result** is a
   valid query with no matches.
3. As Mira, open **Policies** and inspect 1041. Preview **Owners and public**.
   The row stays selected so you can see the loss of read access. Until you
   apply the rule, the table and SQL still use the current policy. Apply to
   see 8 rows instead of 14, then preview and apply the team rule to reverse it.

Grid arrows move between cells. Enter or Space on a cell opens its row.
Escape dismisses the drawer and returns focus. If the edited row leaves the
current filter, focus moves to the table heading. On narrow screens the title
includes secondary fields and wide SQL projections expand into name/value pairs.
Policy counts change immediately. The preview bar moves from the current width
and can reverse during the transition. Reduced motion skips that transition.

## Simulation boundaries

- All 18 issues and identities are fictional, held in React state and reset on
  remount. Locale changes preserve edits, filters, selection and drafts.
  UI strings use the site locale. Field names, SQL, identities and data are literal.
- The local admin sees all rows, visitors see the three public rows and each
  member initially sees 14. Members can write their own rows only. Both the old
  and proposed owner are checked. Only the last writer can undo the most recent
  insert or update. Policy controls are available to the person exploring the
  demo regardless of preview role.
- This is an educational visibility preview. The entire fixture is client-side.
  There is no authentication, data protection boundary, live JWT, network request
  to a database, SQL engine, persistence or schema editing. The predicate in the
  policy pane illustrates the local rule. It is unsuitable for deployment.
- `query.ts` accepts one SELECT of up to 2,000 characters over `[public.]issues`,
  with `*`, a list of unique field names or `count(*)`. Optional clauses are a
  single equality comparison to a quoted string or unsigned integer, one
  ascending or descending sort and LIMIT 0–100. Omit ORDER BY and LIMIT when
  counting. Comparisons use exact fixture strings. No functions other than
  count, joins, comments, writes or multiple statements are evaluated.

```sql
SELECT id, title, owner, points
FROM public.issues
WHERE status = 'open'
ORDER BY points DESC
LIMIT 8;
```

## Registration for integration

Use the existing site provider. The entry exports `SupabaseCase({ locale?: Locale })`
with a `useLocale()` fallback. The gallery route is `#/cases/supabase`.
Add an original table-and-shield illustration in the gallery integration.

```ts
// projects.ts
{
  id: "supabase", group: "engineering", name: "Supabase",
  category: "Database studio", categoryZh: "数据库工作台",
  summary: "Edit rows, test a query and preview access by role.",
  summaryZh: "编辑记录、调试查询，并按角色预览行级访问权限。",
}

// registry.ts source patterns
"./supabase/{SupabaseCase,Rows,RowEditor,SqlPane,Policies}.tsx",
"./supabase/{store,query,copy}.ts",
"./supabase/{grove,workbench}.css",

// registry.ts implementations
supabase: {
  loadView: async () => (await import("./supabase/SupabaseCase")).SupabaseCase,
  files: files("supabase", "SupabaseCase.tsx"),
  components: ["DataGrid", "CodeEditor", "PermissionMatrix", "CodeBlock",
    "Drawer", "Button", "SearchField", "Input", "Field"],
},
```

The form also uses Limo's AdaptiveHeight. No package exports or global styles
are required. Source inspection should start at `SupabaseCase.tsx` and include
the ten runtime files only.

## Focused verification

From the repository root, run the last command after gallery registration.
For a server with the proposed registration already mounted, set `GROVE_PORT`
to its loopback port. The browser tests follow the gallery link and open Source.

```sh
npm run typecheck
npm run coverage -- --config site/cases/supabase/vitest.config.ts
npm run e2e -- --config site/cases/supabase/playwright.config.ts
```
