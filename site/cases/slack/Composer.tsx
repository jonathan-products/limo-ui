import { useRef } from "react"
import { AdaptiveHeight, Button, ChatComposer } from "@limo-ui/react"
import { AtSign, ListTodo, Smile } from "lucide-react"
import { team } from "./messages"
import { title, type Desk } from "./SlackCase"
import { Picker } from "./Message"

export function Composer({ d, id }: { d: Desk; id: string }) {
  const { s, dispatch, offline, t } = d
  const keepDraft = useRef(false)
  const draft = s.drafts[id] ?? ""
  const failed = s.failed[id]
  const label = id === d.channel ? t.message + " " + title(id) : t.reply
  const retry = useRef<HTMLButtonElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  function change(value: string) {
    dispatch({ type: "draft", key: id, value })
  }
  function insert(text: string, task = false) {
    const node = wrap.current?.querySelector("textarea")
    const at = task ? 0 : (node?.selectionStart ?? draft.length)
    const end = task ? 0 : (node?.selectionEnd ?? at)
    change(draft.slice(0, at) + text + draft.slice(end))
    requestAnimationFrame(() => {
      node?.focus()
      node?.setSelectionRange(at + text.length, at + text.length)
    })
  }
  return (
    <div className="cp-compose" ref={wrap}>
      <AdaptiveHeight>
        {failed ? (
          <div className="cp-failure" role="alert">
            <b>{t.failed}</b> · <span>{failed}</span>
            {draft.trim() && <p>{t.warning}</p>}
            <div>
              <Button
                size="sm"
                variant="secondary"
                ref={retry}
                onClick={() => {
                  wrap.current?.querySelector("textarea")?.focus()
                  d.disconnect(false)
                  dispatch({ type: "retry", key: id })
                  d.point({ id: "post-" + s.messages.length, focus: false })
                }}
              >
                {offline ? t.retry : t.resend}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={t.discardNote}
                onClick={() => {
                  dispatch({ type: "discard", key: id })
                  wrap.current?.querySelector("textarea")?.focus()
                }}
              >
                {t.discard}
              </Button>
            </div>
          </div>
        ) : offline ? (
          <div className="cp-offline">{t.offlineHint}</div>
        ) : null}
      </AdaptiveHeight>
      <ChatComposer
        key={id}
        label={label}
        placeholder={label}
        value={draft}
        onValueChange={(value) => {
          if (!keepDraft.current) change(value)
          keepDraft.current = false
        }}
        onSend={(body) => {
          if (failed) {
            keepDraft.current = true
            requestAnimationFrame(() => retry.current?.focus())
            return
          }
          dispatch({ type: "send", key: id, body, offline })
          if (!offline) d.point({ id: "post-" + s.messages.length, focus: false })
        }}
        actions={
          <>
            <Picker title={t.emoji} choose={(icon) => insert(icon)}>
              <Smile size={17} />
            </Picker>
            <Picker title={t.mention} items={team.slice(0, 4)} choose={(item) => insert("@" + item + " ")}>
              <AtSign size={17} />
            </Picker>
            <button
              className="cp-icon"
              title={t.task}
              aria-label={t.task}
              onClick={() => insert("[] ", true)}
            >
              <ListTodo size={18} />
            </button>
            {!failed && <small>{t.sendHint}</small>}
          </>
        }
      />
    </div>
  )
}
