"use client";

import { useEffect, useRef, useState } from "react";
import { Globe, Mic, MicOff, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
}

const LANGUAGES = [
  { code: "en-US", label: "English (US)" },
  { code: "hi-IN", label: "Hindi (हिंदी)" },
  { code: "te-IN", label: "Telugu (తెలుగు)" },
  { code: "es-ES", label: "Spanish (Español)" },
];

export function ChatInput({
  value,
  onChange,
  onSubmit,
  placeholder = "Describe your symptoms, lab test questions, or ask about medical conditions...",
}: Readonly<ChatInputProps>) {
  const [isListening, setIsListening] = useState(false);
  const [selectedLang, setSelectedLang] = useState("en-US");
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setVoiceSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript.trim()) {
          onChange(value ? `${value} ${transcript}` : transcript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [onChange, value]);

  function toggleListening() {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.lang = selectedLang;
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        // Recognition already started
      }
    }
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-3xl border border-border bg-card/90 p-4 sm:p-5 shadow-sm backdrop-blur-md"
      onSubmit={(event) => {
        event.preventDefault();
        if (isListening && recognitionRef.current) {
          recognitionRef.current.stop();
          setIsListening(false);
        }
        onSubmit();
      }}
      aria-label="Chat input"
    >
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-foreground flex items-center gap-1.5" htmlFor="ai-chat-input">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span>Ask Velora AI Clinical Assistant</span>
        </label>

        {/* Language Selector for Voice & Text */}
        <div className="flex items-center gap-1 text-xs">
          <Globe className="h-3 w-3 text-muted-foreground" />
          <select
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value)}
            className="rounded-lg border border-border bg-background px-2 py-0.5 text-[11px] text-foreground focus:outline-none"
            aria-label="Select voice language"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="relative">
        <textarea
          id="ai-chat-input"
          className="min-h-24 w-full rounded-2xl border border-border bg-background/80 p-3.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 leading-relaxed resize-none"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label="Type a message"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSubmit();
            }
          }}
        />

        {/* Live Audio Pulsing Wave when recording */}
        {isListening && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-red-500/10 text-red-600 dark:text-red-400 px-2.5 py-1 rounded-full text-[10px] font-bold border border-red-500/20">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
            <span>Listening in {LANGUAGES.find((l) => l.code === selectedLang)?.label.split(" ")[0]}...</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          {voiceSupported && (
            <Button
              type="button"
              onClick={toggleListening}
              variant="outline"
              size="sm"
              className={`h-8 text-xs font-semibold gap-1.5 rounded-xl transition ${
                isListening
                  ? "bg-red-500 text-white hover:bg-red-600 border-red-500 animate-pulse shadow-md"
                  : "hover:bg-muted"
              }`}
            >
              {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-primary" />}
              <span>{isListening ? "Stop Listening" : "Voice Dictate"}</span>
            </Button>
          )}
          <span className="text-[10px] text-muted-foreground hidden sm:inline">Press Enter to send</span>
        </div>

        <Button
          type="submit"
          disabled={!value.trim()}
          className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold gap-1.5 h-8 rounded-xl shadow-sm"
          aria-label="Send message"
        >
          <span>Send Message</span>
          <Send className="h-3.5 w-3.5" />
        </Button>
      </div>
    </form>
  );
}
