# Static Audio and Future Voice Architecture

## Current state

BodySignal already has native `<audio controls>` support through `AudioPlayer` and pattern-specific audio data/components. MP3s are present under `public/audio/patterns/`; the existing `docs/media-content-workflow.md` identifies Cloudflare R2 as the external media store for audio, video, slides, and PDFs. A pattern-specific floating player exists, but there is no app-wide persistent player, playback-rate control, media-session integration, manifest, or service worker found in this audit. The existing floating player's touch-only 4px seek region was not keyboard-usable; it is now an accessible range input, and the dock accounts for the bottom safe-area inset.

## Guided Practices audio — implemented contract and player

Guided Practices implement the static-audio first phase for practices, text-first:

- **Contract.** `PracticeAudioTrack` (`src/lib/practices/guidedPractice.ts`) carries `src`, `durationSeconds`, `transcript`, and optional decorative `artwork`. A practice with no real asset must not declare `audio` at all. `sanitizePracticeAudioTrack` (`src/lib/practices/practiceAudio.ts`) rejects unsafe URLs (via `isMediaUrlSafe`), non-positive durations, and missing transcripts, and drops unsafe artwork rather than the whole track.
- **Player.** `PracticePlayer` (`src/components/practices/PracticePlayer.tsx`) is a persistent, text-first player. Audio controls render only when a validated track exists: play/pause, seek (accessible range input with `aria-valuetext`), elapsed/duration, playback speed (0.75–1.5×), minimize/expand, close, and a `<details>` transcript. There is no autoplay.
- **Text-only behavior.** The 53 published practices declare no audio, so no audio affordances are rendered for them — never a placeholder or fake control.
- **Media Session.** Metadata and play/pause action handlers are set as progressive enhancement only, feature-detected, and never promise background or lock-screen playback.
- **Fixture separation.** `AUDIO_FIXTURE_PRACTICE` (`src/lib/practices/library/breathing.ts`) is `published: false`, excluded from `PRACTICE_LIBRARY`, unified search, and the browse UI. It exists solely to exercise player mechanics against a real file at `tests/fixtures/audio/development-fixture.wav` — deliberately outside `public/`, so it is never copied into a production build. The dev server serves it at `/audio/practices/development-fixture.wav` only when `NODE_ENV=development`; production never serves it. It is not a production asset.
- **Hosting/range/CORS/cache.** Production tracks are expected to be R2-hosted (`media-src` CSP already allows the existing R2 host), served over HTTPS with range-request support and appropriate cache headers. None of that is exercised yet because there are no production recordings.

**Production audio asset status: none. Player architecture exists; production recordings do not.**

## Recommended first phase: static audio only

Use the existing media catalog/resource contract and player rather than building a CMS. A small typed catalog may include:

```ts
interface AudioTrack {
  id: string;
  title: string;
  description?: string;
  audioUrl: string;
  durationSeconds?: number;
  artworkUrl?: string;
  category: string;
  relatedFeature?: string;
  transcriptUrl?: string;
  publishedAt?: string;
  premium?: boolean;
}
```

Serve production files from the already-documented Cloudflare R2 origin/custom media domain, not the Node app bundle or localStorage. Keep only metadata/URLs in source. Validate MIME type, CORS, HTTPS, byte-range support, and stable URLs; use versioned object names/cache headers on publishing. Avoid pre-caching multi-megabyte tracks. The current `public/audio` assets are reasonable for local development but should not silently become a large production app payload.

Build on `src/components/media/AudioPlayer.tsx`: native controls are the lowest-risk accessible baseline and avoid a custom scrubber/player state machine. A compact persistent player can be a later, separately scoped enhancement, mounted above the app content and offset for navigation/safe areas. It must have explicit play, pause, seek, speed selection, elapsed/remaining time, close/minimize, and transcript access; never autoplay. Do not ship it until audio continuity across in-app tab changes and route ownership are specified and tested. Complexity: **low** for a catalog of native players; **medium** for a persistent custom player and integration tests.

## Cost and operations

No exact price is asserted. R2/object storage cost is driven by stored GB, request count, and egress/plan rules; verify current provider pricing and budget before publication. Compress/normalize audio to appropriate bitrates, publish transcript text, and monitor monthly storage/requests. No user recording or upload is required for static guided content.

## Browser and mobile limits

- Playback generally requires a user gesture; do not assume autoplay.
- iOS Safari may interrupt or suspend playback when calls, other media, power-saving, or backgrounding occur. PWA background playback is not native-app parity and varies by OS/browser version.
- Bluetooth routing is controlled by browser/OS.
- The Media Session API may progressively enhance title/artist/artwork and lock-screen controls, but feature-detect it and do not treat it as a cross-browser guarantee.
- Test iPhone Safari and Android Chrome directly for backgrounding, interruptions, lock screen, wired/Bluetooth routing, and control reachability before promising those behaviors.
- Transcripts should be available as readable text and associated with the track. Artwork is decorative when the track title already labels the player (`alt=""`); meaningful cover art needs useful alt text.

## Staged voice path — not implemented

1. **Static playback:** R2-hosted, editorially reviewed audio and transcripts; no microphone access.
2. **Speech-to-text journal input:** optional user-initiated recording/transcription with clear microphone consent, preview/edit before saving, local draft preservation, deletion controls, and explicit disclosure of where audio/transcripts are processed and retained. Evaluate browser recognition only as a capability fallback; it is inconsistent and may use remote processing.
3. **Realtime voice assistant:** only after separate privacy, consent, retention, cost, latency, moderation, interruption/cancellation, safety escalation, and accessibility designs. Keep provider choice abstract; no vendor-specific realtime integration is justified now.

**No live conversational voice AI is part of this design or current implementation.**
