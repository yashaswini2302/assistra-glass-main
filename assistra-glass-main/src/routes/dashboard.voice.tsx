import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Mic, Volume2, VolumeX, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/dashboard-ui";

export const Route = createFileRoute("/dashboard/voice")({
  head: () => ({ meta: [{ title: "Voice Assistant — Nova AI" }] }),
  component: VoicePage,
});

type Turn = { role: "user" | "assistant"; text: string };

function generateReply(input: string): string {
  const q = input.toLowerCase();
  if (q.includes("password") || q.includes("reset"))
    return "To reset a customer's password, open their profile, click Security, then Send reset link. They'll receive an email instantly.";
  if (q.includes("refund"))
    return "Refunds can be issued within 30 days of purchase from the Billing tab. Go to the order, click Refund, and confirm the amount.";
  if (q.includes("invoice") || q.includes("billing"))
    return "You can find all invoices under Billing. Each invoice can be downloaded as PDF or resent to the customer.";
  if (q.includes("hello") || q.includes("hi") || q.includes("hey"))
    return "Hi there! I'm Nova, your AI support assistant. How can I help you today?";
  if (q.includes("integration") || q.includes("api"))
    return "For integrations, head to Settings then Integrations. You can regenerate API tokens and view connection status there.";
  return `I heard: "${input}". I'm a demo voice assistant — try asking about passwords, refunds, invoices, or integrations.`;
}

function VoicePage() {
  const [listening, setListening] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [interim, setInterim] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SR =
      (typeof window !== "undefined" &&
        ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) ||
      null;
    if (!SR) {
      setSupported(false);
      return;
    }
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onresult = (event: any) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interimText += res[0].transcript;
      }
      setInterim(interimText);
      if (finalText.trim()) {
        handleFinalTranscript(finalText.trim());
      }
    };
    rec.onerror = (e: any) => {
      toast.error(`Voice error: ${e.error || "unknown"}`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;

    return () => {
      try {
        rec.stop();
      } catch {}
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  function handleFinalTranscript(text: string) {
    setInterim("");
    const reply = generateReply(text);
    setTurns((t) => [...t, { role: "user", text }, { role: "assistant", text: reply }]);
    if (voiceOn && typeof window !== "undefined" && "speechSynthesis" in window) {
      // Create utterance synchronously in the gesture/event context.
      const u = new SpeechSynthesisUtterance(reply);
      u.lang = "en-US";
      u.rate = 1;
      u.pitch = 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    }
  }

  function toggleListening() {
    if (!supported) {
      toast.error("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    // Pre-create a primer utterance inside the user gesture so subsequent
    // speech calls are allowed by the browser's autoplay policy.
    if (voiceOn && typeof window !== "undefined" && "speechSynthesis" in window) {
      const primer = new SpeechSynthesisUtterance("");
      window.speechSynthesis.speak(primer);
    }

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setListening(true);
        setInterim("");
      } catch (e) {
        toast.error("Could not start microphone. Check permissions.");
      }
    }
  }

  return (
    <div>
      <PageHeader title="Voice Assistant" subtitle="Speak naturally — Nova responds with speech and text." />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Panel className="flex flex-col items-center justify-center py-12">
          <div className="relative">
            {listening && (
              <>
                <motion.span className="absolute inset-0 rounded-full bg-primary/30" animate={{ scale: [1, 1.8], opacity: [0.6, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />
                <motion.span className="absolute inset-0 rounded-full bg-primary/20" animate={{ scale: [1, 2.4], opacity: [0.4, 0] }} transition={{ duration: 1.6, repeat: Infinity, delay: 0.4 }} />
              </>
            )}
            <button
              onClick={toggleListening}
              aria-label={listening ? "Stop listening" : "Start listening"}
              className="relative grid h-28 w-28 place-items-center rounded-full bg-aurora glow transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {listening ? <Square className="h-9 w-9 text-primary-foreground" /> : <Mic className="h-10 w-10 text-primary-foreground" />}
            </button>
          </div>
          <p className="mt-6 font-medium">{listening ? "Listening…" : "Tap to start"}</p>
          <p className="text-sm text-muted-foreground">
            {!supported
              ? "Voice not supported in this browser"
              : listening
              ? interim || "Speak now, Nova is transcribing"
              : "Start a voice conversation"}
          </p>
        </Panel>

        <Panel>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Live transcript</h2>
            <button
              onClick={() => {
                setVoiceOn((v) => !v);
                if (voiceOn && typeof window !== "undefined") window.speechSynthesis?.cancel();
              }}
              className="flex items-center gap-1.5 text-sm text-primary"
              aria-label={voiceOn ? "Disable voice output" : "Enable voice output"}
            >
              {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              Voice output {voiceOn ? "on" : "off"}
            </button>
          </div>
          <div className="space-y-4">
            {turns.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Tap the mic and ask something like "How do I reset a customer's password?"
              </p>
            )}
            {turns.map((t, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: t.role === "user" ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className={t.role === "user" ? "text-right" : ""}>
                <span className="mb-1 block text-xs uppercase text-muted-foreground">{t.role}</span>
                <div className={`inline-block max-w-[85%] rounded-2xl px-4 py-3 text-left text-sm ${t.role === "user" ? "bg-primary text-primary-foreground" : "glass"}`}>
                  {t.text}
                </div>
              </motion.div>
            ))}
            {interim && listening && (
              <div className="text-right">
                <span className="mb-1 block text-xs uppercase text-muted-foreground">user</span>
                <div className="inline-block max-w-[85%] rounded-2xl bg-primary/40 px-4 py-3 text-left text-sm italic text-primary-foreground">
                  {interim}…
                </div>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
