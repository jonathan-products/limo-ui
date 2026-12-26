import { useState } from "react"
import { AdaptiveHeight, ChatComposer, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { FileCheck2, NotebookPen } from "lucide-react"

const en = {
  placeholder: "What needs a follow-up?",
  title: "Design review",
  hint: "Paste 120+ characters to attach an editable note. You can also drop files here.",
  last: "Last sent locally",
  bytes: "bytes",
}
const messages = {
  en,
  "zh-CN": {
    placeholder: "有哪些事项需要跟进？",
    title: "设计评审",
    hint: "粘贴满 120 个字符的文本，即可生成可编辑的笔记。也可以拖入文件。",
    last: "上次在本地发送",
    bytes: "字节",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = messages[locale]
  const [last, setLast] = useState<{ message: string; files: readonly File[] }>()
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 12, minWidth: 0 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 550 }}>
        <NotebookPen aria-hidden size={18} />
        {t.title}
      </div>
      <ChatComposer
        allowAttachments
        pasteTextThreshold={120}
        onSend={(message, files) => setLast({ message, files })}
        placeholder={t.placeholder}
      />
      <AdaptiveHeight>
        <output
          style={{
            display: "grid",
            gap: 6,
            fontSize: 13,
            lineHeight: 1.5,
            color: "var(--limo-muted)",
            overflowWrap: "anywhere",
          }}
        >
          {last ? (
            <>
              <strong>{t.last}</strong>
              {last.message && (
                <span
                  style={{
                    whiteSpace: "pre-wrap",
                    maxHeight: "7rem",
                    overflow: "auto",
                    color: "var(--limo-fg)",
                  }}
                >
                  {last.message}
                </span>
              )}
              {last.files.map((file, index) => (
                <span key={index} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <FileCheck2 aria-hidden size={16} style={{ flex: "none" }} />
                  {file.name} · {file.size.toLocaleString(locale)} {t.bytes}
                </span>
              ))}
            </>
          ) : (
            t.hint
          )}
        </output>
      </AdaptiveHeight>
    </div>
  )
}
