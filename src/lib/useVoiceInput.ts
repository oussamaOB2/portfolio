"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { rmsLevel } from "@/lib/lipsync";
import {
  blobToBase64,
  canRecordAudio,
  getSpeechRecognition,
  pickRecorderMime,
  SPEECH_LOCALE,
  transcribeRecording,
  type SpeechRecognitionLike,
} from "@/lib/voice";

export type VoiceInputMessages = {
  /** Shown while recording and waiting for speech. */
  listening: string;
  /** Shown while the recorded clip is being transcribed. */
  transcribing: string;
  /** Neither MediaRecorder nor SpeechRecognition is available. */
  unsupported: string;
  /** Microphone permission denied. */
  permission: string;
  /** No microphone device found. */
  noMic: string;
  /** Recording finished without audible speech. */
  noSpeech: string;
  /** Server transcription failed (network/upstream). */
  failed: string;
};

export type UseVoiceInputOptions = {
  language: Locale;
  messages: VoiceInputMessages;
  onTranscript: (text: string) => void;
  disabled?: boolean;
};

export type VoiceInputState = {
  listening: boolean;
  transcribing: boolean;
  note: string;
  toggle: () => void;
  stop: () => void;
  clearNote: () => void;
  /** Live microphone RMS 0..1 while recording, 0 otherwise (for avatar reactivity). */
  getLevel: () => number;
};

type MicGraph = {
  stream: MediaStream;
  context: AudioContext;
  analyser: AnalyserNode;
  data: Uint8Array;
};

/**
 * Voice input that works without the browser's cloud-only Web Speech API:
 * records with MediaRecorder (auto-stops after a silence gap), sends the clip
 * to /api/transcribe (Gemini free tier) and returns the transcript. Falls back
 * to browser SpeechRecognition when recording is unavailable or when the
 * server reports no key configured, and to typing when neither path works.
 */
export function useVoiceInput({ language, messages, onTranscript, disabled = false }: UseVoiceInputOptions): VoiceInputState {
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [note, setNote] = useState("");

  const languageRef = useRef(language);
  const messagesRef = useRef(messages);
  const onTranscriptRef = useRef(onTranscript);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const graphRef = useRef<MicGraph | null>(null);
  const monitorRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const listeningRef = useRef(false);
  const discardRef = useRef(false);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const cleanupGraph = useCallback(() => {
    const graph = graphRef.current;
    graphRef.current = null;
    if (!graph) return;
    graph.stream.getTracks().forEach((track) => track.stop());
    try {
      graph.analyser.disconnect();
    } catch {
      // already disconnected
    }
    void graph.context.close().catch(() => {});
  }, []);

  const clearMonitor = useCallback(() => {
    if (monitorRef.current !== null) {
      window.clearInterval(monitorRef.current);
      monitorRef.current = null;
    }
  }, []);

  /** Browser SpeechRecognition path (fallback when MediaRecorder is missing or no server key). */
  const recognizeWithBrowser = useCallback(() => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setNote(messagesRef.current.unsupported);
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = SPEECH_LOCALE[languageRef.current];
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => {
        listeningRef.current = true;
        setListening(true);
        setNote("");
      };
      recognition.onresult = (event) => {
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          if (r.isFinal) finalText += r[0]?.transcript ?? "";
        }
        if (finalText.trim()) {
          listingOff();
          onTranscriptRef.current(finalText.trim());
        }
      };
      recognition.onerror = (event) => {
        listingOff();
        recognitionRef.current = null;
        if (event.error === "not-allowed" || event.error === "service-not-allowed") setNote(messagesRef.current.permission);
        else if (event.error === "audio-capture") setNote(messagesRef.current.noMic);
        else if (event.error === "no-speech") setNote(messagesRef.current.noSpeech);
        else if (event.error !== "aborted") setNote(messagesRef.current.failed);
      };
      recognition.onend = () => {
        listingOff();
        recognitionRef.current = null;
      };
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      listingOff();
      setNote(messagesRef.current.failed);
    }
  }, []);

  function listingOff() {
    listeningRef.current = false;
    setListening(false);
  }

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognitionRef.current = null;
      try {
        recognition.stop();
      } catch {
        // already stopped
      }
      listingOff();
      return;
    }
    const recorder = recorderRef.current;
    if (!recorder) {
      listingOff();
      return;
    }
    discardRef.current = false;
    try {
      if (recorder.state !== "inactive") recorder.stop();
    } catch {
      // already stopped
    }
  }, []);

  const start = useCallback(async () => {
    if (disabled) return;
    setNote("");
    if (!canRecordAudio()) {
      recognizeWithBrowser();
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") setNote(messagesRef.current.permission);
      else if (name === "NotFoundError" || name === "OverconstrainedError") setNote(messagesRef.current.noMic);
      else setNote(messagesRef.current.failed);
      return;
    }

    const Ctor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    let graph: MicGraph | null = null;
    if (Ctor) {
      try {
        const context = new Ctor();
        const source = context.createMediaStreamSource(stream);
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        source.connect(analyser);
        graph = { stream, context, analyser, data: new Uint8Array(analyser.fftSize) };
        void context.resume().catch(() => {});
      } catch {
        graph = null;
      }
    }
    graphRef.current = graph;

    const mime = pickRecorderMime();
    let recorder: MediaRecorder;
    try {
      recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      cleanupGraph();
      recognizeWithBrowser();
      return;
    }

    chunksRef.current = [];
    discardRef.current = false;
    recorderRef.current = recorder;
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    recorder.onstop = () => {
      const wasDiscard = discardRef.current;
      discardRef.current = false;
      recorderRef.current = null;
      cleanupGraph();
      clearMonitor();
      listingOff();
      const blob = new Blob(chunksRef.current, { type: mime || "audio/webm" });
      chunksRef.current = [];
      if (wasDiscard || blob.size < 400) {
        if (!wasDiscard) setNote(messagesRef.current.noSpeech);
        return;
      }
      setTranscribing(true);
      void (async () => {
        try {
          const audioBase64 = await blobToBase64(blob);
          const result = await transcribeRecording(audioBase64, blob.type || mime || "audio/webm", languageRef.current);
          if (result.ok) {
            setNote("");
            onTranscriptRef.current(result.text);
            return;
          }
          if (result.reason === "unconfigured") {
            recognizeWithBrowser();
            return;
          }
          setNote(result.reason === "no-speech" ? messagesRef.current.noSpeech : messagesRef.current.failed);
        } finally {
          setTranscribing(false);
        }
      })();
    };

    try {
      recorder.start(250);
    } catch {
      cleanupGraph();
      recorderRef.current = null;
      setNote(messagesRef.current.failed);
      return;
    }
    listeningRef.current = true;
    setListening(true);

    // Auto-stop: end ~1.2s after speech stops, or after 25s max, or ~9s if nobody speaks.
    const startedAt = performance.now();
    let lastVoiceAt = startedAt;
    let heardSpeech = false;
    clearMonitor();
    monitorRef.current = window.setInterval(() => {
      const g = graphRef.current;
      if (!g || recorder.state === "inactive") return;
      g.analyser.getByteTimeDomainData(g.data as Uint8Array<ArrayBuffer>);
      const level = rmsLevel(g.data, true);
      const now = performance.now();
      if (level > 0.045) {
        heardSpeech = true;
        lastVoiceAt = now;
      }
      const silentFor = now - lastVoiceAt;
      const elapsed = now - startedAt;
      if ((heardSpeech && silentFor > 1200) || elapsed > 25_000 || (!heardSpeech && elapsed > 9000)) {
        const empty = !heardSpeech;
        discardRef.current = false;
        try {
          recorder.stop();
        } catch {
          // ignore
        }
        if (empty) setNote(messagesRef.current.noSpeech);
      }
    }, 80);
  }, [cleanupGraph, clearMonitor, disabled, recognizeWithBrowser]);

  const toggle = useCallback(() => {
    if (listening || listeningRef.current) stop();
    else void start();
  }, [listening, start, stop]);

  const clearNote = useCallback(() => setNote(""), []);

  const getLevel = useCallback(() => {
    const g = graphRef.current;
    if (!g) return 0;
    g.analyser.getByteTimeDomainData(g.data as Uint8Array<ArrayBuffer>);
    return rmsLevel(g.data, true);
  }, []);

  useEffect(() => {
    return () => {
      clearMonitor();
      discardRef.current = true;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanupGraph();
    };
  }, [cleanupGraph, clearMonitor]);

  return { listening, transcribing, note, toggle, stop, clearNote, getLevel };
}
