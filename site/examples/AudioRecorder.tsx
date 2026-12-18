import { useEffect, useState } from "react"
import { AudioRecorder, MediaPlayer } from "@limo-ui/react"

export default function Example() {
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
      {url && <MediaPlayer kind="audio" src={url} label="Recorded audio" />}
    </div>
  )
}
