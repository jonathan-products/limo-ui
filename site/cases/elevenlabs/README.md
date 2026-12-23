# Sonora · ElevenLabs-inspired sound studio

A fictional ferry ride becomes a short instrumental sound postcard. Edit a scene, select an instrument, change tempo or brightness, then render a take. Compare versions, trim a selection, and export the active clip or all current takes in timeline order. No speech generation, voice cloning, recordings, real identities, API keys, paid services or network services are involved.

## Registration for integration

The proposed entry is `#/cases/elevenlabs` in Creation & productivity. The integration owner can register the following metadata, gallery illustration and source files centrally and remove the now implemented roadmap proposal.

```ts
{
  id: "elevenlabs", group: "creation", name: "ElevenLabs",
  category: "Audio production", categoryZh: "音频制作",
  summary: "Score a script, compare takes, trim audio and export a WAV.",
  summaryZh: "为脚本配乐，试听不同版本，裁剪并导出 WAV。"
}

// Reviewed source globs
"./elevenlabs/{ElevenLabsCase,Inspector,SoundDeck}.tsx",
"./elevenlabs/{model,copy,synth}.ts",
"./elevenlabs/sonora.css",

elevenlabs: {
  loadView: async () => (await import("./elevenlabs/ElevenLabsCase")).ElevenLabsCase,
  files: files("elevenlabs", "ElevenLabsCase.tsx"),
  components: ["WaveformPlayer","AudioTrim","ArtifactVersionHistory","Slider","Progress","Textarea","Dialog","Button"],
}
```

Mount the existing locale provider and pass its `locale` without remounting the case. The case also reads `useLocale()` directly when the prop is omitted. AdaptiveHeight handles expanding settings and task feedback. It has no separate catalog link. No shared CSS, component API or registration changes are included.

## Local boundaries

- All sounds come from original oscillators in `synth.ts`. Input characters determine a pentatonic pattern. Tempo changes note spacing and brightness scales harmonics. The native player, waveform peaks and WAV download use the same 24 kHz mono 16-bit PCM. No microphone permission or system voice is needed.
- Factory takes have a fixed original score with localized descriptions. Rendering snapshots the displayed script. Existing takes and user drafts remain stable across language switches.
- The render stages are a deterministic local simulation. Each job has a per-clip run number. The last stage synthesizes the actual samples. Cancel or simulate an interruption before completion. Retry creates a new run and keeps previous takes. Switching clips leaves active renders running.
- Versions contain immutable settings and PCM. Selecting an older take changes audition and single-file download. Only restoring it changes the mix. Trim saves a new take, rounded to sample indices with 5 ms ramps. The minimum selection is 250 ms. Full mix takes a snapshot of current takes in order. Reopen it to include newly completed renders. A blank clip blocks mixing until rendered.
- This in-memory project accepts up to six clips of 240 UTF-16 code units each. Reload resets the session. Export downloads a local WAV. No file uploads, real TTS, remote persistence or collaboration.
- The case uses WaveformPlayer with a transport connected to its single native audio element, plus AudioTrim for independent selection preview. A future optional audio-element ref on WaveformPlayer would let app-specific transports avoid the local element lookup.

## Acceptance

Run from the repository root after registration, one worker per suite.

```sh
npm run coverage -- --config site/cases/elevenlabs/vitest.config.ts
npm run typecheck
npm run e2e -- --config site/cases/elevenlabs/playwright.config.ts
```

For the temporary preview, point `SONORA_PORT` to a loopback Vite server with the proposed registration. The Playwright suite opens the real Cases page, follows the case card, checks source selection, plays and seeks actual media and inspects downloaded RIFF bytes. Test mobile layouts with touch emulation. Escape returns from trimming. Switching clips stops old audio. Check a running job, a forced interruption, retry and a language switch without clearing the draft. Progress remains meaningful with reduced motion.

Public workflow references include [Studio timeline](https://elevenlabs.io/docs/help-center/product/studio/studio/what-is-the-timeline-in-studio), [generation history](https://elevenlabs.io/docs/help-center/product/studio/studio/what-is-generation-history-in-studio) and [per-paragraph settings](https://elevenlabs.io/docs/help-center/product/studio/studio/how-can-i-change-the-voice-and-settings-across-multiple-paragraphs-in-studio). The sonic interpretation, score, illustration and fixtures are original.
