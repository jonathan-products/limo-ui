import { useState } from "react"
import { Button, CodeBlock, PermissionMatrix } from "@limo-ui/react"
import { ArrowRight, Check, ShieldCheck } from "lucide-react"
import { roles, canEdit, canRead, visible, type Issue, type Role } from "./store"
import type { Copy } from "./copy"

type Props = {
  t: Copy
  rows: readonly Issue[]
  role: Role
  team: boolean
  draft: boolean
  preview: (value: boolean) => void
  apply: () => void
  view: (role: Role) => void
}

function CheckRow({ rows, role, draft, team, t }: Props) {
  const [id, select] = useState("")
  const allowed = visible(rows, role, team)
  const row = allowed.find((r) => r.id === id) ?? allowed[0]
  if (!row) return <p>{t.noMatch}</p>
  const grants = roles.flatMap((roleId) => [
    { roleId, permissionId: "select", allowed: canRead(roleId, row, draft) },
    { roleId, permissionId: "update", allowed: canEdit(roleId, row) },
  ])
  return (
    <div className="gv-check">
      <label>
        {t.inspect}
        <select value={row.id} onChange={(e) => select(e.target.value)}>
          {allowed.map((r) => (
            <option key={r.id} value={r.id}>
              {r.id} · {r.title}
            </option>
          ))}
        </select>
      </label>
      <p>
        {t.owner} · {row.owner} &nbsp; / &nbsp; {t.scope} · {t[row.scope]}
      </p>
      {!canRead(role, row, draft) && (
        <strong role="status" className="gv-removed">
          {t[role]} · {t.removed}
        </strong>
      )}
      <PermissionMatrix
        caption={t.matrix}
        roles={roles.map((id) => ({ id, label: t[id] }))}
        permissions={[
          { id: "select", label: t.read },
          { id: "update", label: t.update },
        ]}
        grants={grants}
      />
    </div>
  )
}
export function Policies(props: Props) {
  const { t, rows, role, team, draft, apply, preview, view } = props
  const sql =
    "-- SELECT · anon, authenticated\nUSING (\n  scope = 'public'\n  OR owner = auth.jwt() ->> 'sub'" +
    (draft ? "\n  OR (auth.role() = 'authenticated'\n      AND scope = 'team')" : "") +
    "\n)\n\n-- UPDATE · authenticated\nUSING (owner = auth.jwt() ->> 'sub')\nWITH CHECK (owner = auth.jwt() ->> 'sub')"
  return (
    <section className="gv-policies">
      <div>
        <h2>
          <ShieldCheck size={19} />
          {t.accessTitle}
        </h2>
        <p>{t.ruleHelp}</p>
        <div className="gv-rules" role="group" aria-label={t.rule}>
          {[true, false].map((shared) => (
            <button
              type="button"
              key={String(shared)}
              aria-pressed={draft === shared}
              onClick={() => preview(shared)}
            >
              <span>{shared ? t.shared : t.strict}</span>
              {team === shared && <small>{t.applied}</small>}
              {draft === shared && <Check size={15} />}
            </button>
          ))}
        </div>
        <CodeBlock filename={t.ruleCode} language="SQL" code={sql} copyLabel={t.copy} />
        <div className="gv-row gv-apply">
          <Button size="sm" variant="secondary" disabled={team === draft} onClick={() => preview(team)}>
            {t.discard}
          </Button>
          <Button className="gv-primary" size="sm" disabled={team === draft} onClick={apply}>
            {t.apply}
          </Button>
        </div>
      </div>
      <div>
        <h2>{t.impact}</h2>
        <p>{t.impactHint}</p>
        <div className="gv-counts">
          {roles.map((id) => {
            const before = visible(rows, id, team).length
            const after = visible(rows, id, draft).length
            return (
              <div className="gv-impact" data-changed={before !== after} key={id}>
                <strong>{t[id]}</strong>
                <div className="gv-bars">
                  <i style={{ width: (before / rows.length) * 100 + "%" }} />
                  <b style={{ width: (after / rows.length) * 100 + "%" }} />
                </div>
                <span>
                  {before} → {after}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={(id === role ? t.currentRole : t.simulate) + " " + t[id]}
                  disabled={draft !== team}
                  title={draft !== team ? t.apply : undefined}
                  onClick={() => view(id)}
                >
                  {id === role ? t.currentRole : t.simulate}
                  <ArrowRight size={13} />
                </Button>
              </div>
            )
          })}
        </div>
        <CheckRow key={role} {...props} />
      </div>
    </section>
  )
}
