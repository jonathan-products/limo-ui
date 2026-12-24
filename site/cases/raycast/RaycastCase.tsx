import { useReducer, useState } from "react"
import { Aperture, ShieldCheck } from "lucide-react"
import type { Locale } from "../../i18n"
import { useLocale } from "../../i18n"
import { copy, type Copy } from "./copy"
import { initial, reduce, type Id, type Data } from "./model"
import { Launcher } from "./Launcher"
import { Workbench } from "./Workbench"
import { Landscape } from "./Landscape"
import "./glint.css"

function useDesk(t: Copy) {
  const [s, dispatch] = useReducer(reduce, initial)
  const [screen, show] = useState<"home" | Id | "bind">("home")
  const [selected, select] = useState<Id>("extract")
  const [query, search] = useState("")
  const [notice, notify] = useState<keyof Copy | null>(null)
  function home(message: keyof Copy | null = null) {
    notify(message)
    show("home")
  }
  function run(id: Id) {
    select(id)
    notify(null)
    if (id !== "log" && (id !== "vault" || s.access)) dispatch({ type: "visit", id })
    show(id)
  }
  function write(data: Data, message: keyof Copy, next: "home" | "board" = "home") {
    dispatch({ type: "write", data })
    notify(message)
    show(next)
  }
  function undo() {
    dispatch({ type: "undo" })
    notify("undone")
  }
  return {
    t,
    s,
    dispatch,
    screen,
    show,
    selected,
    select,
    query,
    search,
    notice,
    notify,
    home,
    run,
    write,
    undo,
  }
}
export type Desk = ReturnType<typeof useDesk>

export function RaycastCase({ locale }: { locale?: Locale } = {}) {
  const provider = useLocale()
  const lang = locale ?? provider.locale
  const t = copy[lang]
  const desk = useDesk(t)
  return (
    <div className="glint" lang={lang}>
      <Landscape />
      <div className="gl-sky">
        <div>
          <Aperture aria-hidden size={19} />
          <strong>Glint</strong>
          <i />
          {t.project}
        </div>
        <span>
          <ShieldCheck size={15} aria-hidden />
          {t.local}
        </span>
      </div>
      <section aria-label={t.title} className="gl-window">
        {desk.screen === "home" ? <Launcher {...desk} /> : <Workbench key={desk.screen} {...desk} />}
      </section>
      <div className="gl-credit">{t.inspired}</div>
    </div>
  )
}
