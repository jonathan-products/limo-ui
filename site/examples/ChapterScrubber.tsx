import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useRef, useState } from "react"
import { ChapterScrubber } from "@limo-ui/react"

const chapters = [
  { label: "Opening", start: 0 },
  { label: "Bridge", start: 3 },
  { label: "Closing", start: 6 },
]

const en = {
  audio: "Morning chime",
  playback: "Playback position",
  chapters: ["Opening", "Bridge", "Closing"],
}
const messages = {
  en,
  "zh-CN": { audio: "晨间钟声", playback: "播放进度", chapters: ["开场", "过渡", "结尾"] },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const audio = useRef<HTMLAudioElement>(null)
  const [time, setTime] = useState(0)
  return (
    <div>
      <audio
        aria-label={copy.audio}
        style={{ width: "100%" }}
        controls
        preload="none"
        ref={audio}
        src="./media/roadmap-chime.mp3"
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
      />
      <ChapterScrubber
        duration={9}
        time={time}
        label={copy.playback}
        chapters={chapters.map((chapter, index) => ({ ...chapter, label: copy.chapters[index] }))}
        onSeek={(next) => {
          if (audio.current) audio.current.currentTime = next
          setTime(next)
        }}
      />
    </div>
  )
}
