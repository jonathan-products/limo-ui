import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderToString } from "react-dom/server"
import { afterEach, expect, it, vi } from "vitest"
import { Carousel, ImageCropper, ImageGalleryPicker, ImageLightbox } from "../src/media/images"
import { AudioTrim, ChapterScrubber, MediaPlayer, WaveformPlayer } from "../src/media/playback"
import {
  AudioRecorder,
  LiveTranscript,
  VoiceActivityIndicator,
  VoiceConversation,
} from "../src/media/voice"

const images = [
  { id: "one", src: "/first.jpg", alt: "Mountain lake" },
  { id: "two", src: "/second.jpg", alt: "Forest trail" },
]

afterEach(() => {
  vi.restoreAllMocks()
})

it("changes carousel and lightbox slides and respects selection limits", async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(
    <>
      <Carousel label="Walk" images={images} />
      <ImageLightbox trigger={<button>Enlarge</button>} title="Photos" images={images} />
      <ImageGalleryPicker label="Gallery" images={images} maxSelected={1} onValueChange={onChange} />
    </>,
  )
  const carousel = screen.getByRole("region", { name: "Walk" })
  await user.click(within(carousel).getByRole("button", { name: "Next image" }))
  expect(within(carousel).getByRole("img", { name: "Forest trail" })).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Enlarge" }))
  expect(await screen.findByRole("dialog", { name: "Photos" })).toBeVisible()
  await user.keyboard("{Escape}")
  expect(screen.getByRole("button", { name: "Enlarge" })).toHaveFocus()
  const picker = screen.getByRole("group", { name: "Gallery" })
  await user.click(within(picker).getByRole("button", { name: "Mountain lake" }))
  expect(onChange).toHaveBeenCalledWith(["one"])
  expect(within(picker).getByRole("button", { name: "Forest trail" })).toBeDisabled()
})

it("commits a crop in intrinsic pixels after adjusting zoom", async () => {
  const onCrop = vi.fn()
  render(<ImageCropper src="/first.jpg" alt="Mountain lake" aspect={1} onCrop={onCrop} />)
  const image = screen.getByRole("img", { name: "Mountain lake" })
  Object.defineProperties(image, { naturalWidth: { value: 800 }, naturalHeight: { value: 600 } })
  fireEvent.load(image)
  fireEvent.change(screen.getByRole("slider", { name: "Zoom" }), { target: { value: "2" } })
  await userEvent.click(screen.getByRole("button", { name: "Apply crop" }))
  expect(onCrop).toHaveBeenCalledWith({ x: 250, y: 150, width: 300, height: 300 })
})

it("seeks chapters, guards trim endpoints, and exposes media controls", async () => {
  const seek = vi.fn()
  const trim = vi.fn()
  const { container } = render(
    <>
      <ChapterScrubber duration={20} time={0} chapters={[{ label: "Bridge", start: 10 }]} onSeek={seek} />
      <AudioTrim duration={20} value={{ start: 2, end: 12 }} onValueChange={trim} />
      <WaveformPlayer label="Track" src="/sample.wav" samples={[0.1, 0.4, 0.9]} />
      <MediaPlayer kind="video" src="/sample.webm" label="Tour" />
    </>,
  )
  await userEvent.click(screen.getByRole("button", { name: "Bridge" }))
  expect(seek).toHaveBeenCalledWith(10)
  fireEvent.change(screen.getByRole("slider", { name: "Trim start" }), { target: { value: "11" } })
  expect(trim).toHaveBeenCalledWith({ start: 11, end: 12 })
  expect(container.querySelector("video")).toHaveAttribute("controls")
  expect(screen.getByRole("group", { name: "Track" }).querySelector("audio")).toHaveAttribute(
    "src",
    "/sample.wav",
  )
})

it("renders host audio state and transcript, and reports unavailable recording", async () => {
  const user = userEvent.setup()
  const onStop = vi.fn()
  render(
    <>
      <AudioRecorder onRecording={vi.fn()} />
      <VoiceActivityIndicator state="speaking" level={1.8} />
      <VoiceConversation state="listening" onStart={vi.fn()} onStop={onStop} />
      <LiveTranscript lines={[{ id: "1", speaker: "Guest", text: "Where is my draft?" }]} />
    </>,
  )
  expect(screen.getByText("Speaking")).toBeVisible()
  expect(screen.getByText("Where is my draft?")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "End conversation" }))
  expect(onStop).toHaveBeenCalledOnce()
  await user.click(screen.getByRole("button", { name: "Record audio" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("Recording is unavailable")
})

it.each([false, true])("releases stale mic requests (re-enabled: %s)", async (reenabled) => {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, "mediaDevices")
  const stop = vi.fn()
  const construct = vi.fn()
  let resolve!: (stream: MediaStream) => void
  const pending = new Promise<MediaStream>((ready) => {
    resolve = ready
  })
  const getUserMedia = vi.fn(() => pending)
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } })
  vi.stubGlobal("MediaRecorder", construct)
  const onRecording = vi.fn()
  try {
    const { rerender } = render(<AudioRecorder onRecording={onRecording} />)
    await userEvent.click(screen.getByRole("button", { name: "Record audio" }))
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true })
    rerender(<AudioRecorder onRecording={onRecording} disabled />)
    if (reenabled) rerender(<AudioRecorder onRecording={onRecording} />)
    await act(async () => resolve({ getTracks: () => [{ stop }] } as unknown as MediaStream))
    expect(stop).toHaveBeenCalledOnce()
    expect(construct).not.toHaveBeenCalled()
    const button = screen.getByRole("button", { name: "Record audio" })
    if (reenabled) expect(button).toBeEnabled()
    else expect(button).toBeDisabled()
  } finally {
    vi.unstubAllGlobals()
    if (descriptor) Object.defineProperty(navigator, "mediaDevices", descriptor)
    else Reflect.deleteProperty(navigator, "mediaDevices")
  }
})

function mockRecorder() {
  const stop = vi.fn()
  const stream = { getTracks: () => [{ stop }] }
  const recorder = Object.assign(new EventTarget(), {
    start: vi.fn(),
    stop: vi.fn(),
    state: "recording",
  })
  vi.stubGlobal(
    "navigator",
    Object.create(navigator, {
      mediaDevices: { value: { getUserMedia: async () => stream } },
    }),
  )
  vi.stubGlobal("MediaRecorder", function () {
    return recorder
  })
  return { recorder, stop }
}

it("offers Stop only after the recorder signals that capture has started", async () => {
  const { recorder, stop } = mockRecorder()
  const onRecording = vi.fn()
  try {
    render(<AudioRecorder onRecording={onRecording} />)
    await userEvent.click(screen.getByRole("button", { name: "Record audio" }))
    expect(recorder.start).toHaveBeenCalledOnce()
    expect(screen.queryByRole("button", { name: "Stop recording" })).toBeNull()
    expect(screen.queryByText("Recording")).toBeNull()
    expect(screen.getByRole("button", { name: "Record audio" })).toBeDisabled()
    act(() => {
      recorder.dispatchEvent(new Event("start"))
    })
    expect(screen.getByText("Recording")).toBeVisible()
    await userEvent.click(screen.getByRole("button", { name: "Stop recording" }))
    expect(recorder.stop).toHaveBeenCalledOnce()
    act(() => {
      recorder.dispatchEvent(Object.assign(new Event("dataavailable"), { data: new Blob(["clip"]) }))
      recorder.dispatchEvent(new Event("stop"))
    })
    expect(onRecording).toHaveBeenCalledExactlyOnceWith(expect.any(Blob))
    expect(stop).toHaveBeenCalledOnce()
    expect(screen.getByRole("button", { name: "Record audio" })).toBeEnabled()
  } finally {
    vi.unstubAllGlobals()
  }
})

it("recovers from startup errors and ignores a late start event", async () => {
  const { recorder, stop } = mockRecorder()
  const onRecording = vi.fn()
  try {
    render(<AudioRecorder onRecording={onRecording} />)
    await userEvent.click(screen.getByRole("button", { name: "Record audio" }))
    act(() => {
      recorder.dispatchEvent(new Event("error"))
      recorder.dispatchEvent(new Event("start"))
    })
    expect(stop).toHaveBeenCalledOnce()
    expect(screen.getByRole("alert")).toHaveTextContent("stopped unexpectedly")
    expect(screen.getByRole("button", { name: "Record audio" })).toBeEnabled()
    expect(onRecording).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})

it.each([false, true])("stops a disabled mic and drops late audio (started: %s)", async (started) => {
  const { recorder, stop } = mockRecorder()
  const onRecording = vi.fn()
  const signalStart = () => {
    recorder.dispatchEvent(new Event("start"))
  }
  try {
    const { rerender } = render(<AudioRecorder onRecording={onRecording} />)
    await userEvent.click(screen.getByRole("button", { name: "Record audio" }))
    expect(recorder.start).toHaveBeenCalledOnce()
    if (started) act(signalStart)
    rerender(<AudioRecorder onRecording={onRecording} disabled />)
    expect(recorder.stop).toHaveBeenCalledOnce()
    expect(stop).toHaveBeenCalledOnce()
    act(() => {
      if (!started) signalStart()
      recorder.dispatchEvent(Object.assign(new Event("dataavailable"), { data: new Blob(["late"]) }))
      recorder.dispatchEvent(new Event("stop"))
    })
    expect(stop).toHaveBeenCalledOnce()
    expect(onRecording).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Record audio" })).toBeDisabled()
  } finally {
    vi.unstubAllGlobals()
  }
})

it("clears waveform playback position when replacing the source", () => {
  const { container, rerender } = render(
    <WaveformPlayer label="Track" src="/old.wav" samples={[0.4, 0.8, 0.9]} />,
  )
  const audio = container.querySelector("audio")!
  Object.defineProperties(audio, { currentTime: { value: 7 }, duration: { value: 10 } })
  fireEvent.timeUpdate(audio)
  expect(container.querySelectorAll("[data-played]").length).toBeGreaterThan(0)
  rerender(<WaveformPlayer label="Track" src="/new.wav" samples={[0.4, 0.8, 0.9]} />)
  expect(container.querySelectorAll("[data-played]")).toHaveLength(0)
})

function audioRange(end: number): TimeRanges {
  return { length: end > 0 ? 1 : 0, start: () => 0, end: () => end }
}

it("hydrates a waveform whose native audio became seekable before React mounted", () => {
  const player = <WaveformPlayer label="Track" src="/clip.wav" samples={[0.25, 0.5, 1]} />
  const container = document.body.appendChild(document.createElement("div"))
  container.innerHTML = renderToString(player)
  const audio = container.querySelector("audio")!
  Object.defineProperties(audio, {
    duration: { value: 12 },
    currentTime: { value: 5, writable: true },
    seekable: { get: () => audioRange(12) },
    readyState: { value: HTMLMediaElement.HAVE_ENOUGH_DATA },
  })

  render(player, { container, hydrate: true })
  expect(container.querySelector("audio")).toBe(audio)
  const seek = screen.getByRole("slider", { name: "Track seek" })
  expect(seek).toBeEnabled()
  expect(seek).toHaveValue("5")
  expect(seek).toHaveAttribute("aria-valuetext", "0:05 of 0:12")
  expect(container.querySelectorAll("[data-played]")).toHaveLength(2)
  fireEvent.keyDown(seek, { key: "ArrowRight" })
  expect(audio.currentTime).toBe(10)
})

it("recovers waveform seeking when a seekable range becomes available after metadata", () => {
  const { container } = render(<WaveformPlayer label="Track" src="/clip.wav" samples={[0.25, 0.5, 1]} />)
  const audio = container.querySelector("audio")!
  const seek = screen.getByRole("slider", { name: "Track seek" })
  let end = 0
  Object.defineProperties(audio, {
    duration: { value: 12 },
    seekable: { get: () => audioRange(end) },
  })

  fireEvent.loadedMetadata(audio)
  expect(seek).toBeDisabled()
  expect(audio).toHaveAttribute("controls")
  expect(audio).toHaveAttribute("preload", "metadata")

  end = 12
  fireEvent.progress(audio)
  expect(seek).toBeEnabled()
  fireEvent.keyDown(seek, { key: "ArrowRight" })
  expect(audio.currentTime).toBe(5)

  end = 0
  fireEvent.keyDown(seek, { key: "Home" })
  expect(audio.currentTime).toBe(5)
  fireEvent.progress(audio)
  expect(seek).toBeDisabled()

  end = 12
  fireEvent.loadedData(audio)
  expect(seek).toBeEnabled()
  end = 0
  fireEvent.progress(audio)
  expect(seek).toBeDisabled()
  end = 12
  fireEvent.canPlay(audio)
  expect(seek).toBeEnabled()
})

it("keeps waveform seeking bounded as playback metadata changes", () => {
  const { container } = render(<WaveformPlayer label="Track" src="/clip.wav" samples={[0.25, 0.5, 1]} />)
  const audio = container.querySelector("audio")!
  const seek = screen.getByRole("slider", { name: "Track seek" })
  let duration = Number.NaN
  let failed = false
  Object.defineProperties(audio, {
    duration: { get: () => duration },
    seekable: { get: () => audioRange(10) },
    error: { get: () => (failed ? { code: 4, message: "" } : null) },
  })
  expect(seek).toBeDisabled()

  duration = 10
  fireEvent.durationChange(audio)
  expect(seek).toBeEnabled()
  fireEvent.keyDown(seek, { key: "End" })
  expect(audio.currentTime).toBe(10)
  expect(seek).toHaveAttribute("aria-valuetext", "0:10 of 0:10")

  duration = 6
  fireEvent.durationChange(audio)
  expect(seek).toHaveValue("6")
  audio.currentTime = 2
  fireEvent.seeked(audio)
  expect(seek).toHaveValue("2")
  expect(container.querySelectorAll("[data-played]")).toHaveLength(1)

  duration = Number.POSITIVE_INFINITY
  fireEvent.keyDown(seek, { key: "Home" })
  expect(audio.currentTime).toBe(2)
  fireEvent.durationChange(audio)
  expect(seek).toBeDisabled()
  expect(container.querySelectorAll("[data-played]")).toHaveLength(0)

  duration = 6
  fireEvent.loadedMetadata(audio)
  expect(seek).toBeEnabled()
  failed = true
  fireEvent.error(audio)
  expect(seek).toBeDisabled()
  expect(seek).toHaveValue("0")
})

it("keeps the native audio control when no waveform samples are supplied", () => {
  const { container } = render(<WaveformPlayer label="Track" src="/clip.wav" samples={[]} />)
  expect(screen.queryByRole("slider", { name: "Track seek" })).toBeNull()
  const audio = container.querySelector("audio")!
  expect(audio).toHaveAttribute("src", "/clip.wav")
  expect(audio).toHaveAttribute("controls")
  expect(audio).toHaveAttribute("preload", "none")
})
