# Interview with Virtual Oussama — feasibility evaluation

Scope: voice cloning (VoiceStudio / open-source local), talking-avatar video generation, consent safeguards, and what is integrated in the portfolio today.

## 1. VoiceStudio evaluation (local / on-device voice cloning)

Sources: VoiceStudio local API docs (`voicestudio.sh/docs/local-api`, `docs/api-reference/audio`, `docs/api-reference/voices`, `docs/text-to-speech`), VoiceStudio README, engine-choice docs (checked December 2026).

Findings:
- VoiceStudio (`debpalash/VoiceStudio`) is an open-source desktop app that runs fully locally. It exposes an HTTP API on `http://localhost:3900` with no account or hosted service required.
- Cloning: `POST /profiles` with `kind=clone` and a short reference recording (~3 s of clean audio is cited). Speech generation is OpenAI-compatible `POST /v1/audio/speech` (or `POST /generate`), returning `mp3|wav|opus|aac|flac|pcm`.
- Multilingual: engine support varies; modern engines (e.g. VoxCPM2, Chatterbox Multilingual, XTTS-v2) cover English, French and Arabic. VoiceStudio lets you pick the engine per machine and reports supported capabilities via `GET /v1/audio/voices`.
- Hardware: runs on CPU or GPU; heavier engines are faster with CUDA/Metal. The portfolio does not depend on this: it calls the local API only when configured and falls back to the browser SpeechSynthesis engine.
- Licensing: core VoiceStudio is open source; individual TTS engines/weights carry their own licences (some are non-commercial — e.g. F5-TTS weights are CC-BY-NC). Check the licence of the exact engine chosen before commercial deployment.

Integration built in this repo:
- `src/app/api/tts/route.ts` proxies `POST /api/tts` to a VoiceStudio-compatible endpoint using `VOICESTUDIO_URL`, optional `VOICESTUDIO_API_KEY`, `VOICESTUDIO_PROFILE_ID`, `VOICESTUDIO_MODEL`. It enforces consent, text length, rate limiting and returns `503 {fallback: "browser"}` when unconfigured.
- The component falls back to `window.speechSynthesis` so the interview always works without any local server.

Environment variables to enable the cloned voice locally:
```
VOICESTUDIO_ENABLED=true
VOICESTUDIO_URL=http://localhost:3900
VOICESTUDIO_PROFILE_ID=<profile id from POST /profiles>
# VOICESTUDIO_API_KEY=<optional bearer token>
# VOICESTUDIO_MODEL=tts-1 or an engine id (omnivoice, voxcpm2, chatterbox, ...)
```
Setup steps: install VoiceStudio, create a clone profile from Oussama's consented reference recording for each language (or one multilingual profile), start the desktop app, then set the variables above for `npm run dev`. Production on Vercel keeps the browser voice fallback unless a self-hosted endpoint is publicly reachable.

## 2. Talking-avatar / video-generation tools evaluation

| Tool | Approach | Licence | Hardware | Fit for this portfolio |
| --- | --- | --- | --- | --- |
| MuseTalk | Real-time lip-sync by inpainting an existing video/photo with audio | MIT code and models (per repo disclaimer) | NVIDIA GPU (recommended) | Best open-source fit if a recorded video loop of Oussama exists; not CPU-real-time |
| SadTalker | Photo + audio → talking head video | Open-source (check model weights) | GPU strongly recommended; CPU works slowly (~28 s on RTX 4090, ~113 s on CPU for an 11 s clip in public tests) | Good for pre-rendered intro clips; too slow for live conversation |
| Wav2Lip | Lip-sync on existing video | Research/non-commercial restrictions vary | GPU | Older, lower visual quality; licence friction |
| LivePortrait | Expression transfer from a driving video | Open-source with conditions | GPU | Needs a real performer video; not text-driven |
| LatentSync 1.6 | Audio-driven lip-sync (ByteDance) | Apache 2.0 code; check weights | GPU | High quality, offline generation only |
| Commercial APIs (HeyGen, D-ID, Synthesia) | Cloud avatar video | Paid, documents leave infra | None | Excluded: cost/privacy and not self-hosted |

Conclusion: no free open-source avatar-video model runs acceptably live in a browser on CPU. Streaming generated video per answer would harm Core Web Vitals and is infeasible on Vercel serverless (timeouts, GPU unavailable).

Chosen approach for this portfolio:
1. **Live voice** — cloned TTS (local VoiceStudio when configured) + browser SpeechRecognition input + a lightweight animated avatar/waveform stage in `InterviewMode.tsx`.
2. **Optional pre-rendered video** — if you record a short clip, generate a few short MuseTalk/SadTalker clips offline for a fixed intro; do not generate per answer.

## 3. Consent and voice-cloning safeguards implemented

- Explicit consent checkbox (`ob-voice-consent-v1`) required before the cloned voice path or `/api/tts` request is used; persisted per session and revocable.
- Synthetic-voice disclosure always visible in the interview modal ("Synthetic voice · not a real recording").
- Server route rejects requests without `consent: true` (`400 consent_required`).
- No audio upload/storage: microphone audio is handled in the browser speech API; nothing is saved server-side; transcript relay to WhatsApp is opt-in via the existing button.
- Rate limiting + text-size cap on the TTS proxy to prevent abuse.
- Fallback to the browser voice when the local backend is absent, so no hidden external dependency.

## 4. What is implemented in this repo

- `src/lib/interview.ts` — multilingual (EN/FR/AR) grounded answers using the existing `answerQuestion`/`retrieve` engine, curated recruiter starters, project fact lines.
- `src/lib/voice.ts` — language-aware voice selection and SpeechSynthesis locale (`en-US`, `fr-FR`, `ar-TN`).
- `src/components/InterviewMode.tsx` — full-screen interview dialog: language switch, avatar stage with rings and waveform, consent panel, voice input, cloned-voice playback with browser fallback, sources on answers, WhatsApp transcript relay, restart.
- `src/components/InterviewMount.tsx` + `button` in the Atlas section — opens the interview from the AI Twin section on the home page and case-study pages.
- `src/app/api/tts/route.ts` — optional VoiceStudio-compatible proxy.
- `src/app/globals.css` — avatar stage/waveform animations with reduced-motion support.

## 5. Interactive 3D talking avatar (implemented)

The interview stage now renders a real-time Three.js avatar built from the
cleaned cut-out of Oussama's photo (`public/avatar-live.webp`), driven by a
live lip-sync signal — not a static badge.

- `src/components/Avatar3D.tsx` — Three.js scene: textured portrait mesh with
  a vertex shader that drops the jaw and opens the lips with `uOpen`, eyelid
  compression for blinks (`uBlink`), mouth-cavity overlay revealed at speech
  peaks, glass shell, two orbiting halo rings, faceted crystals, particle ring,
  floor glow, studio `RoomEnvironment` lighting, Catppuccin Mocha/Latte palette
  sync. Reacts to the interviewer:
  - **looks toward the cursor** (damped pointer tracking, head yaw/pitch),
  - **leans in and orbits slower while listening**,
  - **nods and flares its halo when clicked/tapped**,
  - **micro-moves with the interviewer's microphone level** while they speak.
- `src/lib/lipsync.ts` — envelope helpers: deterministic syllable-rate speech
  envelope for browser SpeechSynthesis (closes the mouth on punctuation),
  RMS analyser level for cloned-voice audio, one-pole smoothing.
- `src/lib/lipsync.test.ts` — unit tests for the envelope, RMS and smoothing.
- `src/components/InterviewMode.tsx` — mounts `Avatar3D`, attaches a Web Audio
  `AnalyserNode` to the cloned-voice `<audio>` element for real lipsync, falls
  back to the deterministic envelope for SpeechSynthesis, reads the mic level
  while listening, keeps the stage sticky on mobile so the avatar stays visible
  while the transcript scrolls, and exposes `data-mouth` / `data-look` /
  `data-react` / `data-avatar="ready"` telemetry for E2E checks.
- Performance: the scene loads only inside the lazy-loaded InterviewMode chunk
  (not in the initial bundle), pauses when offscreen or the tab is hidden,
  caps DPR at 2, disposes everything on close, degrades to the static cutout
  image when WebGL is unavailable, and honours `prefers-reduced-motion`.

### Talking-avatar video tools revisited

The earlier evaluation still holds for *video* avatars: SadTalker/MuseTalk/
Wav2Lip/LivePortrait need GPU and produce clips offline, and streaming them per
answer would destroy Core Web Vitals. The chosen live approach is therefore a
real-time WebGL avatar rig (above) using a real cut-out of Oussama's photo with
procedural jaw/lip/eyelid deformation and pointer/voice reactivity, plus real
audio-reactive lip-sync when the cloned voice is enabled. If a recorded video
clip of Oussama is ever supplied, MuseTalk (MIT) is the drop-in option for
pre-rendered intro clips; it is not needed for the live interview.



## 6. Free-LLM phrasing for the interview twin (implemented)

The interview avatar keeps the deterministic local twin as its source of truth and
adds an optional free-LLM phrasing layer:

- `src/lib/llm.ts` — builds a strictly grounded prompt from the verified local
  answer plus BM25 citations (never sends raw unvalidated facts as truth),
  sanitizes model output (strips markdown/URLs, caps length) and cleans input.
- `src/app/api/ask/route.ts` — server route with per-IP rate limiting (30/min),
  question length cap (500 chars) and a 7 s abort timeout. Provider order:
  1. **Google Gemini** (`GEMINI_API_KEY`, default `gemini-flash-lite-latest`,
     free tier via Google AI Studio) — ~1–5 s for EN/FR/AR.
  2. **Pollinations text API** (`openai-fast`) as keyless fallback.
  3. **Local twin** (`enhanced: false`) on any failure/timeout — the client
     silently keeps the deterministic answer.
- `src/lib/ask.ts` — client helper; the local answer is shown and spoken
  immediately, then swapped in place if the enhanced grounded answer arrives
  within 1.5 s, so slower networks never block the conversation.
- `src/components/InterviewMode.tsx` — displays which LLM engine produced the
  last answer; privacy copy explains that only the question text is sent to the
  free LLM and microphone audio never leaves the device.
- Configuration (`.env.local` / Vercel): `GEMINI_API_KEY`, optional
  `GEMINI_MODEL` (default `gemini-flash-lite-latest`), `POLLINATIONS_MODEL`
  (default `openai-fast`), `LLM_PROVIDER=gemini|pollinations|off`,
  `LLM_FALLBACK=0` to disable Pollinations fallback.
- Tests: `src/lib/llm.test.ts` covers input cleaning, output sanitization and
  EN/FR/AR grounded prompt construction.

## 7. Network-independent voice input (implemented)

The browser Web Speech API (`SpeechRecognition`) is a cloud service in Chrome
and returns the `network` error offline — previously the mic simply stopped.
Voice input is now recorder-first:

- `src/lib/useVoiceInput.ts` — shared hook used by `InterviewMode`, `AtlasAI`
  and `FloatingChat`. Records with `MediaRecorder` + `getUserMedia`, shows the
  live mic RMS to the avatar, auto-stops ~1.2 s after speech ends (9 s if
  nobody speaks, 25 s hard cap), then transcribes.
- `src/app/api/transcribe/route.ts` — `POST /api/transcribe` sends the clip as
  `inline_data` to Gemini (`GEMINI_TRANSCRIBE_MODEL` or `GEMINI_MODEL`,
  default `gemini-flash-lite-latest`) with a verbatim-transcription prompt in
  the selected interview language. Rate-limited (20/min per IP), 8 MB cap,
  MIME allow-list, 15 s timeout. Returns `503 {reason:"unconfigured"}` when no
  key is set so the hook falls back to browser `SpeechRecognition`.
- No audio is written to disk or stored; the clip is sent in memory only and
  the transcript is used for the single answer.
- Permission, no-mic, silence and upstream failures surface in the UI voice
  note; typing always remains available.

## 8. Recruiter-conversion framing (implemented)

- Interview greeting (EN/FR/AR) leads with shipped outcomes (SmartDocs AI,
  CastiRo7ek live in 6 weeks, Spring Cloud microservices, cited RAG) and names
  the next action.
- Persistent CTA row under the transcript: **WhatsApp Oussama now** (prefilled
  with the interview transcript), **CV** download, and an availability line
  ("Open to summer internships & freelance · Tunis or remote").
- Availability/contact answers are direct ("Yes — open now…") in EN/FR/AR; the
  free-LLM rules ask the twin to close fit/availability answers with a short
  WhatsApp/email call to action while staying grounded.


## 9. Male neural voice + Tunisian Arabic (implemented)

Provider chain in `src/lib/tts.ts` + `src/app/api/tts/route.ts` (male-first, consent-gated):

1. **VoiceStudio** (local clone, if `VOICESTUDIO_ENABLED`) — unchanged.
2. **Cartesia** (`CARTESIA_API_KEY`, `CARTESIA_VOICE_ID`) — sonic-3 WAV bytes, signed-in free tier.
3. **Gemini TTS** (`GEMINI_API_KEY`) — `gemini-3.1-flash-tts-preview`, fallback `gemini-3.8-flash-lite-tts` → `gemini-2.5-flash-preview-tts` on quota (429) or retires (404). Male prebuilt voices: **Puck** EN (lowest measured F0 ≈176 Hz), **Orus** FR, **Charon** with `ar-TN` + a Derja instruction for AR; PCM wrapped to WAV in `pcmToWav`.
4. **Browser speech** fallback — `pickVoice` now prefers male voices and the Tunisian locale (`ar-TN`, e.g. Microsoft Hedi) over female ones.

Voice input stays recorder-first (`/api/transcribe`, Gemini) with browser SpeechRecognition fallback for browsers without a cloud connection.

## 10. Assistant safety eval (implemented)

- `src/lib/guardrails.ts` — deterministic, language-matched (EN/FR/AR/ES) guardrails that run before retrieval and before the LLM in `/api/ask`, `answerQuestion` and `buildInterviewAnswer`:
  - prompt injection + system-prompt extraction refusal;
  - off-topic tasks (scripts, homework, essays) politely declined;
  - salary, visa, relocation, notice/start-date, weakness, why-leaving and personal questions answered from an approved script or deferred to WhatsApp/email;
  - technologies not claimed in the portfolio (Rust, Kubernetes, COBOL, …) get an honest "not claimed" answer with the verified stack;
  - conversion questions ("schedule an interview", "get your email") route to WhatsApp / email / CV.
- `evals/golden.json` + `src/lib/guardrails.eval.test.ts` — five suites (accuracy, boundaries, curveballs, injection, conversion) plus a local-answer latency budget (<30 ms).
- `src/components/Hero.tsx` — WhatsApp CTA added next to "Start interviewing", plus "Replies in under 24h · live projects below".
