"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Flag, LoaderCircle, MessageCircle, Send, ShieldBan, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { ConversationMessage, ConversationMessagesResponse, ConversationSummary } from "@/types/message";
import { getConversationMessages, getConversations, moderateConversation, sendConversationMessage } from "@/lib/fetching/messages/messages";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

const control = "h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/10";

function messageError(body: { message?: string }, fallback: string) {
  return body.message || fallback;
}

export default function MessagesPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const inboxPath = pathname === "/dashboard/messages" ? "/dashboard/messages" : "/messages";
  const backHref = pathname === "/dashboard/messages" ? "/dashboard" : "/search";
  const backLabel = pathname === "/dashboard/messages" ? "Back to dashboard" : "Donors";
  const { data: session, isPending } = authClient.useSession();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get("conversation"));
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const requestedMessagePage = Number(searchParams.get("page"));
  const [messagePage, setMessagePage] = useState(Number.isInteger(requestedMessagePage) && requestedMessagePage > 0 ? requestedMessagePage : 1);
  const [messageTotalPages, setMessageTotalPages] = useState(1);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messageErrorText, setMessageErrorText] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const requestedPage = Number(params.get("page"));
    // Conversation and message pagination can be restored by browser history.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedId(params.get("conversation"));
    setMessagePage(Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  }, [queryString]);

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    if (selectedId) params.set("conversation", selectedId);
    else params.delete("conversation");
    if (selectedId && messagePage > 1) params.set("page", String(messagePage));
    else params.delete("page");
    const next = params.toString();
    if (next !== queryString) router.replace(`${inboxPath}${next ? `?${next}` : ""}`, { scroll: false });
  }, [inboxPath, messagePage, queryString, router, selectedId]);

  const loadConversations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getConversations({ credentials: "include", cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(messageError(body, "Unable to load inbox."));
      setConversations(body.conversations as ConversationSummary[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load inbox.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isPending || !session?.user) return;
    const timer = window.setTimeout(() => {
      void loadConversations();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isPending, session?.user, loadConversations]);

  const refreshLatestMessages = useCallback(async (conversationId: string, appendLatest = false, throughPage = 1) => {
    const pages = appendLatest ? [1] : Array.from({ length: throughPage }, (_, index) => index + 1);
    const results = await Promise.all(pages.map(async (page) => {
      const response = await getConversationMessages(conversationId, page, { credentials: "include", cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(messageError(body, "Unable to load messages."));
      return body as ConversationMessagesResponse;
    }));
    const latest = results.flatMap((result) => result.messages);
    setMessageTotalPages(results[0]?.pagination.totalPages ?? 1);
    setMessages((current) => appendLatest ? [...new Map([...current, ...latest].map((item) => [item.id, item])).values()].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) : [...latest].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
    if (!appendLatest) setMessagePage(throughPage);
  }, []);

  useEffect(() => {
    if (!selectedId || !session?.user) return;
    let active = true;
    let poll: number | undefined;
    const timer = window.setTimeout(() => {
      setMessages([]);
      setMessageErrorText(null);
      setMessagesLoading(true);
      void refreshLatestMessages(selectedId, false, messagePage).catch((cause: unknown) => {
        if (active) setMessageErrorText(cause instanceof Error ? cause.message : "Unable to load messages.");
      }).finally(() => { if (active) setMessagesLoading(false); });
      poll = window.setInterval(() => {
        void refreshLatestMessages(selectedId, true).catch(() => undefined);
      }, 5000);
    }, 0);
    return () => { active = false; window.clearTimeout(timer); if (poll !== undefined) window.clearInterval(poll); };
  }, [selectedId, messagePage, session?.user, refreshLatestMessages]);

  async function loadOlderMessages() {
    if (!selectedId) return;
    const nextPage = messagePage + 1;
    try {
      const response = await getConversationMessages(selectedId, nextPage, { credentials: "include", cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(messageError(body, "Unable to load older messages."));
      const older = (body as ConversationMessagesResponse).messages;
      setMessageTotalPages((body as ConversationMessagesResponse).pagination.totalPages);
      setMessages((current) => [...older, ...current.filter((item) => !older.some((old) => old.id === item.id))]);
      setMessagePage(nextPage);
    } catch (cause) {
      setMessageErrorText(cause instanceof Error ? cause.message : "Unable to load older messages.");
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId || sending || !draft.trim()) return;
    setSending(true);
    setMessageErrorText(null);
    try {
      const response = await sendConversationMessage(selectedId, draft);
      const body = await response.json();
      if (!response.ok) throw new Error(messageError(body, "Unable to send message."));
      const message = body as ConversationMessage;
      setMessages((current) => [...current, message]);
      setDraft("");
      await loadConversations();
    } catch (cause) {
      setMessageErrorText(cause instanceof Error ? cause.message : "Unable to send message.");
    } finally {
      setSending(false);
    }
  }

  async function safetyAction(action: "report" | "block" | "unblock") {
    if (!selectedId) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const response = await moderateConversation(selectedId, action, reportReason);
      const body = await response.json();
      if (!response.ok) throw new Error(messageError(body, `Unable to ${action} participant.`));
      setConversations((items) => items.map((item) => item.id === selectedId ? { ...item, blockedByMe: action === "block" ? true : action === "unblock" ? false : item.blockedByMe } : item));
      if (action === "report") { setReportOpen(false); setReportReason(""); }
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : `Unable to ${action} participant.`);
    } finally {
      setActionBusy(false);
    }
  }

  const selected = conversations.find((item) => item.id === selectedId);
  const blocked = Boolean(selected?.blockedByMe || selected?.blockedByOther);

  if (isPending) return <main className="mx-auto max-w-6xl px-4 py-10"><SkeletonRegion label="Loading inbox" className="grid h-[36rem] overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-[20rem_1fr]"><div className="space-y-4 p-4">{[0, 1, 2, 3, 4].map((row) => <div key={row} className="flex gap-3"><Skeleton className="h-10 w-10 rounded-full" /><div className="flex-1"><Skeleton className="h-3 w-32" /><Skeleton className="mt-2 h-3 w-44" /></div></div>)}</div><div className="hidden space-y-4 p-5 md:block"><Skeleton className="h-14 w-2/3 rounded-2xl" /><Skeleton className="ml-auto h-14 w-3/4 rounded-2xl" /></div></SkeletonRegion></main>;
  if (!session?.user) return (
    <main className="mx-auto max-w-6xl px-4 py-12 text-center">
      <MessageCircle className="mx-auto h-9 w-9 text-red-600" />
      <h1 className="mt-3 text-2xl font-bold text-slate-900">Sign in to view messages</h1>
      <p className="mt-2 text-sm text-slate-600">Your conversations are private to you and their participants.</p>
      <Link href="/login" className="mt-5 inline-flex rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">Sign in</Link>
    </main>
  );

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F7F8FA] px-3 py-5 text-[#0F172A] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-red-700"><ArrowLeft className="h-4 w-4" /> {backLabel}</Link>
        <header className="mb-5 mt-4"><p className="text-xs font-bold uppercase tracking-widest text-red-700">RedLink inbox</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Messages</h1></header>
        <div className="grid min-h-[560px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-[280px_1fr]">
          <aside className={`${selectedId ? "hidden md:block" : "block"} border-b border-slate-200 md:border-b-0 md:border-r`}>
            <div className="border-b border-slate-100 px-4 py-3 font-semibold">Conversations</div>
            {loading ? <SkeletonRegion label="Loading conversations" className="p-3">{[0, 1, 2, 3, 4].map((row) => <div key={row} className="flex items-center gap-3 border-b border-slate-100 px-2 py-3"><Skeleton className="h-10 w-10 shrink-0 rounded-full" /><div className="min-w-0 flex-1"><Skeleton className="h-3 w-32" /><Skeleton className="mt-2 h-3 w-44 max-w-full" /></div></div>)}</SkeletonRegion> : error ? <div role="alert" className="p-4 text-sm text-rose-700">{error}<button className="ml-2 underline" onClick={() => void loadConversations()}>Retry</button></div> : conversations.length === 0 ? <p className="p-5 text-sm text-slate-500">No conversations yet. Open a donor profile and choose Contact donor to start one.</p> : conversations.map((conversation) => (
              <button key={conversation.id} type="button" onClick={() => { setSelectedId(conversation.id); setMessagePage(1); }} className={`flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${selectedId === conversation.id ? "bg-[#FEF2F2]" : ""}`}>
                <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#FEF2F2] font-semibold text-red-700">{conversation.otherUser?.image ? <Image src={conversation.otherUser.image} alt="" fill sizes="40px" unoptimized className="object-cover" /> : conversation.otherUser?.name.slice(0, 1).toUpperCase() ?? "?"}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{conversation.otherUser?.name ?? "RedLink user"}</span><span className="block text-xs text-slate-500">{new Date(conversation.updatedAt).toLocaleString()}</span></span>
              </button>
            ))}
          </aside>
          <section className={`${selectedId ? "flex" : "hidden md:flex"} min-w-0 flex-col`}>
            {!selected ? <div className="grid flex-1 place-items-center p-6 text-center text-sm text-slate-500"><div><MessageCircle className="mx-auto h-9 w-9 text-slate-300" /><p className="mt-3">Choose a conversation to view messages.</p></div></div> : <>
              <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3"><button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden" onClick={() => { setSelectedId(null); router.replace(inboxPath); }} aria-label="Back to conversations"><ArrowLeft className="h-4 w-4" /></button><div className="min-w-0"><h2 className="truncate font-semibold">{selected.otherUser?.name ?? "RedLink user"}</h2><p className="text-xs text-slate-500">Private conversation</p></div></div>
                <div className="flex shrink-0 gap-1"><button type="button" disabled={actionBusy} onClick={() => setReportOpen((open) => !open)} title="Report conversation" aria-label="Report conversation" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700"><Flag className="h-4 w-4" /></button><button type="button" disabled={actionBusy} onClick={() => void safetyAction(selected.blockedByMe ? "unblock" : "block")} title={selected.blockedByMe ? "Unblock user" : "Block user"} aria-label={selected.blockedByMe ? "Unblock user" : "Block user"} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700">{selected.blockedByMe ? <ShieldCheck className="h-4 w-4" /> : <ShieldBan className="h-4 w-4" />}</button></div>
              </header>
              {reportOpen && <form className="flex gap-2 border-b border-slate-100 p-3" onSubmit={(event) => { event.preventDefault(); void safetyAction("report"); }}><input className={`${control} min-w-0 flex-1`} value={reportReason} onChange={(event) => setReportReason(event.target.value)} minLength={5} maxLength={1000} required placeholder="Briefly explain the concern" /><button disabled={actionBusy} className="rounded-xl bg-amber-600 px-3 text-sm font-semibold text-white disabled:opacity-50">Report</button></form>}
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4 sm:p-5">
                {messagePage < messageTotalPages && <button className="mx-auto block text-xs font-semibold text-slate-600 underline" onClick={() => void loadOlderMessages()}>Load older messages</button>}
                {messagesLoading ? <SkeletonRegion label="Loading messages" className="space-y-4 py-2">{[0, 1, 2, 3].map((row) => <div key={row} className={`flex ${row % 2 ? "justify-end" : "justify-start"}`}><Skeleton className={`h-16 w-3/4 max-w-sm rounded-2xl ${row % 2 ? "bg-rose-100" : "bg-white"}`} /></div>)}</SkeletonRegion> : messageErrorText && messages.length === 0 ? <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{messageErrorText}</p> : messages.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No messages yet. Say hello to start the conversation.</p> : messages.map((message) => {
                  const mine = message.senderId === session.user.id;
                  return <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[72%] ${mine ? "rounded-br-md bg-red-600 text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-800"}`}><p className="whitespace-pre-wrap break-words text-sm">{message.text}</p><time className={`mt-1 block text-right text-[10px] ${mine ? "text-red-100" : "text-slate-400"}`} dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time></div></div>;
                })}
              </div>
              {(actionError || (blocked && !selected.blockedByMe)) && <p role="alert" className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-700">{actionError || "This user has blocked messaging in this conversation."}</p>}
              <form onSubmit={send} className="flex items-end gap-2 border-t border-slate-100 p-3 sm:p-4"><textarea aria-label="Message" rows={2} maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} disabled={blocked || sending} placeholder={blocked ? "Messaging is blocked" : "Write a message…"} className="min-h-11 min-w-0 flex-1 resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 disabled:bg-slate-50" /><button disabled={blocked || sending || !draft.trim()} aria-label="Send message" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">{sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}<span className="hidden sm:inline">Send</span></button></form>
              <p className="px-4 pb-3 text-[11px] text-slate-400">Keep messages respectful. Never share sensitive information.</p>
            </>}
          </section>
        </div>
      </div>
    </main>
  );
}
