import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useEffect, useState } from "react"
import { AudioRecorder, MediaPlayer } from "@limo-ui/react"

const en = { recorded: "Recorded audio" }
const messages = { en, "zh-CN": { recorded: "录制的音频" } } satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [clip, setClip] = useState<Blob>()
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!clip) return
    const local = URL.createObjectURL(clip)
    setUrl(local)
    return () => URL.revokeObjectURL(local)
  }, [clip])
  return (
    <div>
      <AudioRecorder onRecording={setClip} />
      {url && <MediaPlayer kind="audio" src={url} label={copy.recorded} />}
    </div>
  )
}
