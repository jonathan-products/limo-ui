import { EmojiPicker, type EmojiOption } from "@limo-ui/react"
import { useState } from "react"

export default function EmojiPickerExample() {
  const [emoji, setEmoji] = useState<EmojiOption>()
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--limo-space-3)", flexWrap: "wrap" }}>
      <EmojiPicker label="Add reaction" onSelect={setEmoji} />
      {emoji && <output aria-label={emoji.label}>{emoji.glyph}</output>}
    </div>
  )
}
