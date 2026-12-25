"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { Bot, LoaderCircle, MessageCircle, Minimize2, Send, X } from "lucide-react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  donors?: ChatDonor[];
  donorTotal?: number;
};

type ChatDonor = {
  id: string;
  name: string;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  donationAvailability: boolean;
};

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");
const nowForChatTiming = () => performance.now();
const SUGGESTIONS = [
  "Find available O+ donors in Dhaka",
  "Show pending A+ donation requests in Rangpur",
  "How should I prepare to donate blood?",
];

function AssistantText({ text }: { text: string }) {
  return (
    <div className="space-y-1.5">
      {text.split("\n").map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="h-1" />;

        const heading = trimmed.match(/^#{1,3}\s+(.+)$/);
        const bullet = trimmed.match(/^[-*]\s+(.+)$/);
        const numbered = trimmed.match(/^(\d+)\.\s+(.+)$/);
        const body = heading?.[1] ?? bullet?.[1] ?? numbered?.[2] ?? trimmed;
        const parts = body.split(/(\*\*[^*]+\*\*)/g);

        return (
          <p key={index} className={`${heading ? "font-semibold text-slate-900" : ""} ${bullet || numbered ? "pl-2" : ""}`}>
            {bullet && <span aria-hidden="true" className="mr-2 text-[#DC2626]">•</span>}
            {numbered && <span className="mr-2 font-semibold text-[#DC2626]">{numbered[1]}.</span>}
            {parts.map((part, partIndex) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={partIndex} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>
              ) : (
                <span key={partIndex}>{part.replace(/\*\*/g, "").replace(/__/g, "")}</span>
              ),
            )}
          </p>
        );
      })}
    </div>
  );
}

function DonorResultCards({ donors, total }: { donors: ChatDonor[]; total: number }) {
  if (donors.length === 0) {
    return <p className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-600">No matching donors found.</p>;
  }

  return (
    <div className="space-y-2">
      <p className="px-1 text-xs font-medium text-slate-500">Showing {donors.length} of {total} matching donors</p>
      {donors.map((donor) => {
        const donorId = donor.id.trim();
        const profileUrl = donorId ? `/search?${new URLSearchParams({ donorId }).toString()}` : null;
        return (
        <article key={donor.id || donor.name} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-slate-900">{donor.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{[donor.upazila, donor.district].filter(Boolean).join(", ") || "Location not provided"}</p>
            </div>
            <span className="shrink-0 rounded-lg bg-red-50 px-2.5 py-1 text-sm font-bold text-[#B91C1C]">{donor.bloodGroup || "—"}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${donor.donationAvailability ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
              {donor.donationAvailability ? "Available to donate" : "Currently unavailable"}
            </span>
            {profileUrl ? (
              <Link href={profileUrl} className="text-xs font-semibold text-[#B91C1C] underline decoration-red-200 underline-offset-2 hover:text-[#991B1B]">View Donor</Link>
            ) : (
              <span className="text-xs text-slate-500">Not available</span>
            )}
          </div>
        </article>
        );
      })}
    </div>
  );
}

async function readChatStream(
  response: Response,
  onText: (text: string) => void,
  onDonors: (donors: ChatDonor[], total: number) => void,
) {
  if (!response.body) throw new Error("The chat stream is unavailable.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = false;

  const processEvent = (event: string) => {
    const lines = event.split(/\r?\n/);
    const eventName = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
    const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
    if (process.env.NODE_ENV === "development") {
      console.info("[chat sse received]", { event: eventName ?? "message", payload: data });
    }

    if (eventName === "error") {
      let message = "The assistant returned an error event without details.";
      try {
        const payload = JSON.parse(data) as { message?: string; code?: string };
        message = payload.message || (payload.code ? `Assistant request failed (${payload.code}). Please try again.` : message);
      } catch (cause) {
        throw new Error(`The assistant sent an unreadable error response: ${cause instanceof Error ? cause.message : "invalid error payload"}`);
      }
      throw new Error(message);
    }
    if (eventName === "text" && data) {
      const parsed = JSON.parse(data) as { text?: string };
      if (parsed.text) onText(parsed.text);
    }
    if (eventName === "donor_results" && data) {
      const parsed = JSON.parse(data) as { donors?: ChatDonor[]; total?: number };
      onDonors(parsed.donors ?? [], parsed.total ?? parsed.donors?.length ?? 0);
    }
    if (eventName === "done") completed = true;
    return completed;
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      buffer += decoder.decode();
      if (buffer.trim()) processEvent(buffer);
      if (!completed) throw new Error("The connection closed before the assistant finished responding. Please try again.");
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split(/\r?\n\r?\n/);
    buffer = events.pop() ?? "";

    for (const event of events) {
      if (processEvent(event)) return;
    }
  }
}

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState("");
  const reduceMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const messageListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    messageListRef.current?.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [messages, error, reduceMotion]);

  const sendMessage = async (event?: FormEvent, suggestedMessage?: string) => {
    event?.preventDefault();
    const message = (suggestedMessage ?? draft).trim();
    if (!message || isStreaming) return;

    const history = messages
      .filter((item) => item.content.trim())
      .map(({ role, content }) => ({ role, content }));
    const assistantIndex = messages.length + 1;
    setMessages((current) => [
      ...current,
      { role: "user", content: message },
      { role: "assistant", content: "" },
    ]);
    setDraft("");
    setError("");
    setIsStreaming(true);

    const requestStartedAt = nowForChatTiming();
    let firstTextAt: number | null = null;
    let renderTimingLogged = false;
    let receivedVisibleResponse = false;
    const controller = new AbortController();
    let requestTimedOut = false;
    const requestTimeout = window.setTimeout(() => {
      requestTimedOut = true;
      controller.abort();
    }, 185_000);
    try {
      const response = await fetch(`${API_URL}/api/v1/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(result?.message || "Could not reach the RedLink assistant.");
      }

      await readChatStream(response, (text) => {
        if (text.trim()) receivedVisibleResponse = true;
        const receivedAt = nowForChatTiming();
        if (firstTextAt === null) {
          firstTextAt = receivedAt;
          if (process.env.NODE_ENV === "development") {
            console.info("[chat timing]", {
              metric: "frontend_time_to_first_text_ms",
              durationMs: Math.round(receivedAt - requestStartedAt),
            });
          }
        }
        setMessages((current) => current.map((item, index) =>
          index === assistantIndex ? { ...item, content: item.content + text } : item,
        ));
        if (!renderTimingLogged) {
          renderTimingLogged = true;
          requestAnimationFrame(() => {
            if (process.env.NODE_ENV === "development") {
              console.info("[chat timing]", {
                metric: "frontend_first_text_render_ms",
                durationMs: Math.round(nowForChatTiming() - receivedAt),
              });
            }
          });
        }
      }, (donors, total) => {
        receivedVisibleResponse = true;
        setMessages((current) => current.map((item, index) =>
          index === assistantIndex ? { ...item, donors, donorTotal: total } : item,
        ));
      });
      if (!receivedVisibleResponse) {
        throw new Error("The assistant did not return a response. Please try again.");
      }
      setMessages((current) => current.filter((item, index) =>
        index !== assistantIndex || item.content.trim() || item.donors !== undefined,
      ));
      if (process.env.NODE_ENV === "development") {
        console.info("[chat timing]", {
          metric: "frontend_stream_total_ms",
          durationMs: Math.round(nowForChatTiming() - requestStartedAt),
          receivedText: Number(firstTextAt !== null),
        });
      }
    } catch (caught) {
      setMessages((current) => current.filter((item, index) =>
        index !== assistantIndex || item.content.trim() || item.donors !== undefined,
      ));
      setError(requestTimedOut
        ? "The assistant took too long to respond. Please try again."
        : caught instanceof Error
          ? caught.message
          : "Something went wrong. Please try again.");
    } finally {
      window.clearTimeout(requestTimeout);
      setIsStreaming(false);
    }
  };

  return (
    <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-[90] flex flex-col items-end gap-2.5 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
            aria-label="RedLink assistant chat"
            className="flex h-[min(650px,calc(100dvh-7rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_80px_-28px_rgba(15,23,42,0.4)]"
          >
            <header className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                  <Bot className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">RedLink assistant</h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Here to help
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Minimize chat"
                  title="Minimize chat"
                  className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Minimize2 className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div ref={messageListRef} aria-live="polite" className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60 px-4 py-4">
              {messages.length === 0 ? (
                <div className="flex min-h-full flex-col justify-center">
                  <div className="mb-5 text-center">
                    <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-red-100 bg-white text-[#DC2626] shadow-sm">
                      <MessageCircle className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-base font-semibold text-slate-900">How can we help?</h3>
                    <p className="mt-1 text-sm text-slate-500">Ask about donors, requests, or blood donation.</p>
                  </div>
                  <div className="space-y-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => void sendMessage(undefined, suggestion)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left text-sm text-slate-700 transition hover:border-red-200 hover:bg-red-50/50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message, index) => (
                    <div key={`${index}-${message.role}`} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                      {message.role === "user" ? (
                        <div className="max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[#DC2626] px-3.5 py-2.5 text-sm leading-6 text-white">{message.content}</div>
                      ) : (
                        <div className="w-full max-w-[96%] space-y-2.5">
                          {message.content && <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-700"><AssistantText text={message.content} /></div>}
                          {message.donors !== undefined && <DonorResultCards donors={message.donors} total={message.donorTotal ?? message.donors.length} />}
                          {!message.content && message.donors === undefined && isStreaming && index === messages.length - 1 && (
                            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-500"><LoaderCircle className="size-4 animate-spin" />Thinking…</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
                </div>
              )}
            </div>

            {error && messages.length === 0 && <p role="alert" className="mx-4 mt-3 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <form onSubmit={(event) => void sendMessage(event)} className="flex items-end gap-2 border-t border-slate-100 bg-white p-3">
              <label className="sr-only" htmlFor="redlink-chat-message">Your message</label>
              <input
                ref={inputRef}
                id="redlink-chat-message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Ask RedLink…"
                maxLength={2000}
                disabled={isStreaming}
                className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-red-300 focus:bg-white focus:ring-3 focus:ring-red-100 disabled:opacity-70"
              />
              <button
                type="submit"
                disabled={!draft.trim() || isStreaming}
                aria-label={isStreaming ? "RedLink is responding" : "Send message"}
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isStreaming ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
              </button>
            </form>
            <p className="px-3 pb-2 text-center text-[10px] text-slate-400">For personal medical advice, consult a healthcare professional.</p>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((value) => !value)}
        whileHover={reduceMotion ? undefined : { y: -3, scale: 1.04 }}
        whileTap={reduceMotion ? undefined : { scale: 0.96 }}
        transition={{ duration: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
        aria-label={open ? "Close RedLink assistant" : "Open RedLink assistant"}
        aria-expanded={open}
        className="flex size-16 items-center justify-center rounded-full border border-white/90 bg-[#DC2626] text-white shadow-[0_12px_32px_-10px_rgba(153,27,27,0.75),0_3px_10px_-4px_rgba(15,23,42,0.35)] ring-1 ring-red-200/80 transition-colors duration-200 hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200"
      >
        {open ? <X className="size-7" strokeWidth={2.25} aria-hidden="true" /> : <MessageCircle className="size-7" strokeWidth={2.25} aria-hidden="true" />}
      </motion.button>
    </div>
  );
}
