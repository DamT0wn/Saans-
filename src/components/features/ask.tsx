"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import type { PlanRequest } from "../../ai/schemas";
import { sources } from "../../knowledge/air";

const words = {
  en: {
    title: "Ask Saans",
    intro: "Ask about the forecast, indoor air or a lower-emission trip.",
    input: "Your question",
    send: "Ask",
    clear: "Clear history",
    waiting: "Looking up air information…",
    error: "The answer could not be loaded. Try again.",
    modes: { ai: "AI-ordered facts", fallback: "Reference answer", demo: "Demo answer" },
    suggestions: [
      "What is the AQI now?",
      "When is the best time to open the windows?",
      "Compare a metro trip with a car.",
    ],
  },
  hi: {
    title: "साँस से पूछें",
    intro: "पूर्वानुमान, घर की हवा या कम उत्सर्जन वाली यात्रा के बारे में पूछें।",
    input: "आपका सवाल",
    send: "पूछें",
    clear: "इतिहास मिटाएँ",
    waiting: "हवा की जानकारी देख रहे हैं…",
    error: "जवाब नहीं मिला। फिर कोशिश करें।",
    modes: { ai: "AI के क्रम में तथ्य", fallback: "संदर्भ से जवाब", demo: "डेमो जवाब" },
    suggestions: ["अभी वायु गुणवत्ता क्या है?", "खिड़की कब खोलें?", "मेट्रो और कार की तुलना करें।"],
  },
};
const blockSchema = z.object({
  id: z.string(),
  text: z.string(),
  refs: z.array(z.enum(["air", "indoor", "smoke", "grap", "method", "challenge"])),
});
const modeSchema = z.enum(["ai", "fallback", "demo"]);
const historySchema = z
  .array(
    z.object({
      question: z.string().max(600),
      blocks: z.array(blockSchema).max(8),
      mode: modeSchema.optional(),
    }),
  )
  .max(20);
type Turn = z.infer<typeof historySchema>[number];
const key = "saans:ask:v1";

export function Ask({ initial }: { initial: Pick<PlanRequest, "city" | "language" | "demo"> }) {
  const [language, setLanguage] = useState(initial.language);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [active, setActive] = useState<Turn | null>(null);
  const [error, setError] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const t = words[language];
  useEffect(() => {
    const load = () => {
      try {
        setTurns(historySchema.parse(JSON.parse(localStorage.getItem(key) ?? "[]")));
      } catch {
        setTurns([]);
      }
    };
    load();
    const sync = (event: StorageEvent) => {
      if (event.key === key) load();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim() || active) return;
    setError(false);
    const turn: Turn = { question: question.trim(), blocks: [] };
    setActive(turn);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: initial.city,
          demo: initial.demo,
          language,
          question: turn.question,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok || !response.body) throw new Error("Chat unavailable");
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const part = await reader.read();
        if (part.done) break;
        buffer += part.value;
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const frame of events) {
          const event = z
            .object({
              type: z.string(),
              block: blockSchema.optional(),
              mode: modeSchema.optional(),
            })
            .parse(JSON.parse(frame.slice(6)));
          if (event.type === "error") throw new Error("Chat unavailable");
          if (event.type === "block" && event.block) {
            turn.blocks = [...turn.blocks, event.block];
            setActive({ ...turn });
          }
          if (event.type === "done") turn.mode = event.mode;
        }
      }
      if (!turn.mode || !turn.blocks.length) throw new Error("Incomplete reply");
      const updates = [...turns, turn].slice(-20);
      setTurns(updates);
      try {
        localStorage.setItem(key, JSON.stringify(updates));
      } catch {
        /* Keep this session usable. */
      }
      setQuestion("");
    } catch {
      setError(true);
    } finally {
      setActive(null);
    }
  }

  return (
    <div className="ask-panel" lang={language}>
      <div className="dialog-head">
        <h1>{t.title}</h1>
        <button className="outline" onClick={() => setLanguage(language === "en" ? "hi" : "en")}>
          {language === "en" ? "हिन्दी" : "English"}
        </button>
      </div>
      <p>{t.intro}</p>
      <div className="plan-options">
        {t.suggestions.map((suggestion) => (
          <button
            className="outline"
            key={suggestion}
            onClick={() => {
              setQuestion(suggestion);
              field.current?.focus();
            }}
          >
            {suggestion}
          </button>
        ))}
      </div>
      <div role="log" aria-live="polite" aria-label={t.title}>
        {[...turns, ...(active ? [active] : [])].map((turn, index) => (
          <article key={index} className="plan-item">
            <h2>{turn.question}</h2>
            {turn.mode && <p className="muted">{t.modes[turn.mode]}</p>}
            {turn.blocks.map((block) => (
              <div className="chat-block" key={block.id}>
                <p>{block.text}</p>
                {block.refs.map((id) =>
                  sources[id].href.startsWith("/") ? (
                    <Link key={id} className="text-button" href={sources[id].href}>
                      {sources[id].title}
                    </Link>
                  ) : (
                    <a key={id} className="text-button" href={sources[id].href}>
                      {sources[id].title}
                    </a>
                  ),
                )}
              </div>
            ))}
          </article>
        ))}
      </div>
      <p role="status">{active && !active.blocks.length ? t.waiting : error ? t.error : ""}</p>
      <form className="ask-form" onSubmit={ask}>
        <label htmlFor="ask-question">{t.input}</label>
        <textarea
          id="ask-question"
          ref={field}
          rows={3}
          maxLength={600}
          required
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <div className="plan-options">
          <button className="primary" disabled={!!active}>
            {t.send}
          </button>
          <button
            className="text-button"
            type="button"
            disabled={!!active || !turns.length}
            onClick={() => {
              try {
                localStorage.removeItem(key);
              } catch {
                /* The visible history can still be cleared. */
              }
              setTurns([]);
            }}
          >
            {t.clear}
          </button>
        </div>
      </form>
    </div>
  );
}
