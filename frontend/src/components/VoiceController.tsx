"use client";

import React, { useState } from "react";

interface VoiceControllerProps {
  onTranscript: (text: string) => void;
  placeholder?: string;
}

interface SpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const QUICK_MEAL_CHIPS = [
  "2 rotis, dal tadka & curd",
  "Paneer bhurji with 1 paratha",
  "Oats bowl with banana & almonds",
];

export default function VoiceController({
  onTranscript,
  placeholder = "Type or speak what you ate...",
}: VoiceControllerProps) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  function startVoiceCapture() {
    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError("Voice input isn’t available in this browser. Type your meal or choose a quick suggestion.");
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    setVoiceError(null);
    setListening(true);

    recognition.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript || "";
      setText(spoken);
      setListening(false);
      if (spoken.trim()) onTranscript(spoken.trim());
    };

    recognition.onerror = () => {
      setListening(false);
      setVoiceError("Couldn’t capture speech. Check microphone permission or type your meal instead.");
    };
    recognition.onend = () => setListening(false);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setVoiceError("Couldn’t start the microphone. Check microphone permission or type your meal instead.");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onTranscript(text.trim());
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          className="min-h-[44px] flex-1 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#FF5A1F] focus:bg-white"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={startVoiceCapture}
            className="min-h-[44px] rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-2 text-sm font-semibold text-[#111827] hover:bg-gray-100"
          >
            {listening ? "Listening..." : "Mic"}
          </button>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[#10B981] px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
          >
            Log Meal
          </button>
        </div>
      </form>

      {/* One-tap prompt chips so users don't have to type */}
      {voiceError && <p role="status" className="text-xs text-amber-800">{voiceError}</p>}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-[#6B7280]">Quick try:</span>
        {QUICK_MEAL_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => {
              setText(chip);
              onTranscript(chip);
            }}
            className="rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1 text-xs font-medium text-[#111827] transition hover:border-[#FF5A1F] hover:text-[#FF5A1F]"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
