import {
  AIOrb,
  BorderBeam,
  Button,
  ChatComposer,
  ClarificationRequest,
  ThinkingOrb,
  type LimoLocale,
  type TidalMaterial,
} from "@limo-ui/react"
import { Image, ArrowLeft } from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { copy } from "./copy"
import { Poster } from "./Poster"
import ink from "./ink.webp?inline"
import light from "./light.webp?inline"
import film from "./film.webp?inline"
import "./tide.css"

const materials = { ink, light, film }
type Scene = "compose" | "thinking" | "choose" | "develop" | "edit" | "present" | "finish"
const timedScenes = {
  thinking: ["choose", 1010],
  develop: ["edit", 3040],
  present: ["finish", 3370],
} as const

export function TideCase({ locale = "en" }: { locale?: LimoLocale }) {
  const t = copy[locale]
  const root = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<Scene>("compose")
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [draft, setDraft] = useState<string>()
  // Only user-authored text survives a locale change verbatim.
  const [prompt, setPrompt] = useState<string>()
  const [attachments, setAttachments] = useState<readonly File[]>([])
  const [material, setMaterial] = useState<TidalMaterial>()
  const [level, setLevel] = useState(28)
  const [origin, setOrigin] = useState<CSSProperties>({})
  const [count, setCount] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)")
    const change = () => setReduced(query.matches)
    query.addEventListener("change", change)
    return () => query.removeEventListener("change", change)
  }, [])
  // The sample yields to the very first edit, including a deliberate empty value.
  useEffect(() => {
    if (draft !== undefined || reduced || scene !== "compose" || count >= t.prompt.length) return
    const timer = setTimeout(() => setCount((n) => n + 1), count === 0 ? 170 : 1290 / t.prompt.length)
    return () => clearTimeout(timer)
  }, [count, draft, scene, reduced, t.prompt])
  useEffect(() => {
    if (!(scene === "thinking" || scene === "develop" || scene === "present")) return
    const [next, duration] = timedScenes[scene]
    if (reduced) {
      setScene(next)
      return
    }
    const timer = setTimeout(() => setScene(next), duration)
    return () => clearTimeout(timer)
  }, [scene, reduced])

  const previous = useRef(scene)
  useLayoutEffect(() => {
    const container = root.current!
    const last = previous.current
    previous.current = scene
    if (
      last === scene ||
      (document.activeElement !== document.body && !container.contains(document.activeElement))
    )
      return
    const selector = {
      compose: "textarea",
      thinking: ".tide-return",
      choose: "input:checked, fieldset:not(:has(:checked)) input",
      develop: ".tide-return",
      edit: 'input[type="range"]',
      present: ".tide-return",
      finish: ".tide-restart",
    }[scene]
    container.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
  }, [scene])

  function toPrompt() {
    setDraft(prompt)
    setCount(Math.max(copy.en.prompt.length, copy["zh-CN"].prompt.length))
    setScene("compose")
  }
  function back() {
    if (scene === "choose" || scene === "thinking") toPrompt()
    else if (scene === "develop" || scene === "edit") setScene("choose")
    else if (scene === "present" || scene === "finish") setScene("edit")
  }
  function answer(id?: string) {
    if (id !== "light" && id !== "ink" && id !== "film") return
    const area = root.current!.getBoundingClientRect()
    const card = root.current!.querySelector("label:has(input:checked) img")?.getBoundingClientRect()
    if (card)
      setOrigin({
        "--tide-x": card.left + card.width / 2 - area.left - area.width / 2 + "px",
        "--tide-y": card.top + card.height / 2 - area.top - area.height / 2 + "px",
        "--tide-width": card.width + "px",
      } as CSSProperties)
    setMaterial(id)
    setPaused(false)
    setScene("develop")
  }
  const composing = scene === "compose"
  const selecting = scene === "choose" || scene === "thinking"
  const sample = reduced ? t.prompt : t.prompt.slice(0, count)
  return (
    <div
      className="tide-case"
      data-scene={scene}
      ref={root}
      style={origin}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) back()
      }}
    >
      <div className="tide-rings" aria-hidden="true" />
      {scene !== "finish" && scene !== "present" && (
        <div className="tide-brand">
          <img alt="" src="./limo.svg" />
          Limo UI
        </div>
      )}
      {(composing || scene === "thinking") && (
        <div className="tide-intro" inert={!composing}>
          <div className="tide-orb">
            <AIOrb size={160} active />
          </div>
          <div className="tide-compose">
            <BorderBeam palette="accent" duration={2100} radius={29} intensity={0.87}>
              <ChatComposer
                value={composing ? (draft ?? sample) : (prompt ?? t.prompt)}
                onValueChange={setDraft}
                placeholder={t.prompt}
                label={t.label}
                allowAttachments
                accept="image/*"
                actions={
                  <span className="tide-mode">
                    <Image size={17} />
                    {t.mode}
                  </span>
                }
                onSend={(value, files) => {
                  setPrompt(draft === undefined ? undefined : value)
                  setAttachments(files.filter((f) => f.type.startsWith("image/")))
                  setScene("thinking")
                }}
              />
            </BorderBeam>
            <p className="tide-hint">{t.hint}</p>
          </div>
        </div>
      )}
      {selecting && (
        <div className="tide-ask">
          <div className="tide-thought">
            <ThinkingOrb
              state={scene === "thinking" ? "working" : "composing"}
              size={240}
              speed={2.15}
              label={t.working}
            />
          </div>
          {scene === "choose" && (
            <ClarificationRequest
              question={copy.en.question}
              displayQuestion={t.question}
              defaultOptionId={material}
              options={(Object.keys(materials) as TidalMaterial[]).map((id) => ({
                id,
                image: materials[id],
                label: t[id],
              }))}
              onAnswer={({ optionId }) => answer(optionId)}
            />
          )}
        </div>
      )}
      {(selecting || scene === "develop" || scene === "present") && (
        <Button className="tide-return" variant="ghost" onClick={back}>
          <ArrowLeft size={16} />
          {scene === "choose" ? t.edit : t.cancel}
        </Button>
      )}
      {(composing || scene === "choose") && (
        <div className="tide-credit" aria-hidden="true">
          {composing ? "ChatComposer" : "ThinkingOrb"}
          <i />
          {composing ? "AIOrb" : "ClarificationRequest"}
        </div>
      )}
      {!composing && !selecting && material && (
        <Poster
          scene={scene}
          t={t}
          material={material}
          level={level}
          setLevel={setLevel}
          paused={paused}
          reduced={reduced}
          toggle={() => setPaused(!paused)}
          caption={prompt || t.caption}
          textures={attachments}
          image={materials[material]}
          change={back}
          present={() => setScene("present")}
          restart={() => {
            setDraft(undefined)
            setCount(0)
            setPrompt(undefined)
            setOrigin({})
            setMaterial(undefined)
            setLevel(28)
            setAttachments([])
            setPaused(false)
            setScene("compose")
          }}
        />
      )}
    </div>
  )
}
