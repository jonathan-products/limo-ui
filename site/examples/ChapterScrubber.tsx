import { useRef, useState } from "react"
import { ChapterScrubber } from "@limo-ui/react"

const chapters = [
  { label: "Opening", start: 0 },
  { label: "Bridge", start: 3 },
  { label: "Closing", start: 6 },
]

export default function Example() {
  const audio = useRef<HTMLAudioElement>(null)
  const [time, setTime] = useState(0)
  return (
    <div>
      <audio
        aria-label="Morning chime"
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
        chapters={chapters}
        onSeek={(next) => {
          if (audio.current) audio.current.currentTime = next
          setTime(next)
        }}
      />
    </div>
  )
}
