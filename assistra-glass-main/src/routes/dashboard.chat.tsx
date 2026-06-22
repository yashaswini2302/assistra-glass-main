import { createFileRoute } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Plus,
  Search,
  Star,
  Trash2,
  Pencil,
  Copy,
  RefreshCw,
  Share2,
  Download,
  Paperclip,
  Mic,
  Bot,
  X,
} from "lucide-react";
import { useRef, useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { chatCompletion, generateTitle } from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard/chat")({
  head: () => ({ meta: [{ title: "AI Chat — Nova AI" }] }),
  component: ChatPage,
});

type Message = { id: string; role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; starred: boolean; messages: Message[] };

let idc = 0;
const uid = () => `${Date.now()}-${idc++}`;
const LS_KEY = "nova_chat_cache_v1";

function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [query, setQuery] = useState("");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [attachments, setAttachments] = useState<{ name: string; text?: string }[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatFn = useServerFn(chatCompletion);
  const titleFn = useServerFn(generateTitle);
  const loadedMsgsRef = useRef<Set<string>>(new Set());

  const active = conversations.find((c) => c.id === activeId) ?? conversations[0];

  // Initial load: localStorage cache first (instant), then DB
  useEffect(() => {
    try {
      const cached = localStorage.getItem(LS_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { conversations: Conversation[]; activeId: string };
        if (parsed.conversations?.length) {
          setConversations(parsed.conversations);
          setActiveId(parsed.activeId || parsed.conversations[0].id);
        }
      }
    } catch {}

    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      const uId = auth.user?.id ?? null;
      setUserId(uId);
      if (!uId) return;
      const { data: convs, error } = await supabase
        .from("conversations")
        .select("id,title,starred,updated_at")
        .order("updated_at", { ascending: false });
      if (error || !convs) return;

      // Read cached active id once (synchronous, survives navigation)
      let cachedActiveId = "";
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) cachedActiveId = (JSON.parse(raw)?.activeId as string) || "";
      } catch {}

      // Fetch per-conv message counts so we can prefer a real (non-empty) conv
      const ids = convs.map((c) => c.id);
      let countMap = new Map<string, number>();
      if (ids.length > 0) {
        const { data: msgRows } = await supabase
          .from("messages")
          .select("conversation_id")
          .in("conversation_id", ids);
        if (msgRows) {
          for (const r of msgRows) {
            countMap.set(r.conversation_id, (countMap.get(r.conversation_id) ?? 0) + 1);
          }
        }
      }

      // Auto-cleanup: if there are multiple empty "New conversation" rows, keep only the newest
      const emptyDefaults = convs.filter(
        (c) => (countMap.get(c.id) ?? 0) === 0 && c.title === "New conversation",
      );
      if (emptyDefaults.length > 1) {
        const stale = emptyDefaults.slice(1).map((c) => c.id);
        await supabase.from("conversations").delete().in("id", stale);
        for (const id of stale) countMap.delete(id);
      }
      const cleaned = convs.filter((c) => !(emptyDefaults.slice(1).some((e) => e.id === c.id)));

      if (cleaned.length === 0) {
        const { data: created } = await supabase
          .from("conversations")
          .insert({ user_id: uId, title: "New conversation" })
          .select("id,title,starred")
          .single();
        if (created) {
          const c: Conversation = { id: created.id, title: created.title, starred: created.starred, messages: [] };
          loadedMsgsRef.current.add(c.id);
          setConversations([c]);
          setActiveId(c.id);
        }
        return;
      }

      setConversations((prev) => {
        const prevMap = new Map(prev.map((c) => [c.id, c]));
        return cleaned.map((c) => ({
          id: c.id,
          title: c.title,
          starred: c.starred,
          messages: prevMap.get(c.id)?.messages ?? [],
        }));
      });

      // Prefer: cached active id (if it still exists) → newest conv with messages → newest conv
      const firstWithMsgs = cleaned.find((c) => (countMap.get(c.id) ?? 0) > 0)?.id;
      const resolved =
        (cachedActiveId && cleaned.find((c) => c.id === cachedActiveId) && cachedActiveId) ||
        firstWithMsgs ||
        cleaned[0].id;
      setActiveId(resolved);
    })();
  }, []);

  // Persist to localStorage on every change (fallback if DB fails)
  useEffect(() => {
    if (conversations.length === 0) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ conversations, activeId }));
    } catch {}
  }, [conversations, activeId]);

  // Lazy-load messages for active conversation from DB
  useEffect(() => {
    if (!activeId || !userId) return;
    if (loadedMsgsRef.current.has(activeId)) return;
    loadedMsgsRef.current.add(activeId);
    (async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id,role,content,created_at")
        .eq("conversation_id", activeId)
        .order("created_at", { ascending: true });
      if (error || !data) return;
      const msgs: Message[] = data.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
      }));
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== activeId) return c;
          const dbIds = new Set(msgs.map((m) => m.id));
          const localOnly = c.messages.filter((m) => !dbIds.has(m.id));
          return { ...c, messages: [...msgs, ...localOnly] };
        }),
      );
    })();
  }, [activeId, userId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [active?.messages, streaming]);

  function update(id: string, fn: (c: Conversation) => Conversation) {
    setConversations((prev) => prev.map((c) => (c.id === id ? fn(c) : c)));
  }

  async function persistTitle(id: string, title: string) {
    if (!userId) return;
    await supabase.from("conversations").update({ title, updated_at: new Date().toISOString() }).eq("id", id);
  }

  async function newChat() {
    // Reuse current empty conversation instead of stacking duplicates
    const current = conversations.find((c) => c.id === activeId);
    if (current && current.messages.length === 0) {
      return;
    }
    const existingEmpty = conversations.find(
      (c) => c.messages.length === 0 && c.title === "New conversation",
    );
    if (existingEmpty) {
      setActiveId(existingEmpty.id);
      return;
    }
    if (!userId) {
      const c: Conversation = { id: uid(), title: "New conversation", starred: false, messages: [] };
      setConversations((p) => [c, ...p]);
      setActiveId(c.id);
      return;
    }
    const { data, error } = await supabase
      .from("conversations")
      .insert({ user_id: userId, title: "New conversation" })
      .select("id,title,starred")
      .single();
    if (error || !data) {
      toast.error("Could not create conversation");
      return;
    }
    loadedMsgsRef.current.add(data.id);
    const c: Conversation = { id: data.id, title: data.title, starred: data.starred, messages: [] };
    setConversations((p) => [c, ...p]);
    setActiveId(c.id);
  }

  async function streamReply(convId: string, history: Message[]) {
    setStreaming(true);
    const msgId = uid();
    update(convId, (c) => ({ ...c, messages: [...c.messages, { id: msgId, role: "assistant", content: "" }] }));
    try {
      const { text } = await chatFn({
        data: { messages: history.map((m) => ({ role: m.role, content: m.content })) },
      });
      // Smooth typewriter reveal
      let i = 0;
      const step = Math.max(4, Math.floor(text.length / 120));
      await new Promise<void>((resolve) => {
        const timer = setInterval(() => {
          i += step;
          update(convId, (c) => ({
            ...c,
            messages: c.messages.map((m) => (m.id === msgId ? { ...m, content: text.slice(0, i) } : m)),
          }));
          if (i >= text.length) {
            clearInterval(timer);
            update(convId, (c) => ({
              ...c,
              messages: c.messages.map((m) => (m.id === msgId ? { ...m, content: text } : m)),
            }));
            resolve();
          }
        }, 12);
      });
      // Persist assistant message
      if (userId) {
        const { data: inserted } = await supabase
          .from("messages")
          .insert({ conversation_id: convId, user_id: userId, role: "assistant", content: text })
          .select("id")
          .single();
        if (inserted) {
          update(convId, (c) => ({
            ...c,
            messages: c.messages.map((m) => (m.id === msgId ? { ...m, id: inserted.id } : m)),
          }));
        }
        await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", convId);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      update(convId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === msgId ? { ...m, content: `⚠️ ${message}` } : m,
        ),
      }));
      toast.error(message);
    } finally {
      setStreaming(false);
    }
  }

  async function send() {
    if (!input.trim() || streaming) return;
    const attachmentText = attachments
      .map((a) => (a.text ? `\n\n[Attached file: ${a.name}]\n${a.text.slice(0, 8000)}` : `\n\n[Attached file: ${a.name}]`))
      .join("");
    const userContent = input + attachmentText;
    const convId = active.id;
    const isFirst = active.messages.length === 0;
    const tempMsgId = uid();
    const newMsg: Message = { id: tempMsgId, role: "user", content: userContent };
    const nextHistory = [...active.messages, newMsg];
    const initialTitle = isFirst ? input.slice(0, 40) : active.title;
    update(convId, (c) => ({
      ...c,
      title: initialTitle,
      messages: nextHistory,
    }));
    setInput("");
    setAttachments([]);
    // Persist user message
    if (userId) {
      supabase
        .from("messages")
        .insert({ conversation_id: convId, user_id: userId, role: "user", content: userContent })
        .select("id")
        .single()
        .then(({ data }) => {
          if (data) {
            update(convId, (c) => ({
              ...c,
              messages: c.messages.map((m) => (m.id === tempMsgId ? { ...m, id: data.id } : m)),
            }));
          }
        });
      if (isFirst) {
        persistTitle(convId, initialTitle);
      }
    }
    if (isFirst) {
      titleFn({ data: { firstMessage: input } })
        .then(({ title }) => {
          update(convId, (c) => ({ ...c, title }));
          if (userId) persistTitle(convId, title);
        })
        .catch(() => {});
    }
    streamReply(convId, nextHistory);
  }


  function regenerate() {
    if (streaming) return;
    const conv = active;
    const lastAssistant = [...conv.messages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;
    const history = conv.messages.filter((m) => m.id !== lastAssistant.id);
    update(conv.id, (c) => ({ ...c, messages: history }));
    setTimeout(() => streamReply(conv.id, history), 80);
  }

  function downloadConversation() {
    const text = active.messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
    const blob = new Blob([text], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${active.title}.txt`;
    a.click();
    toast.success("Conversation downloaded");
  }

  async function addFiles(files: FileList | null) {
    if (!files) return;
    const items = await Promise.all(
      Array.from(files).map(async (f) => {
        const isText =
          f.type.startsWith("text/") ||
          /\.(txt|md|csv|json|log|html|xml|yaml|yml)$/i.test(f.name);
        const text = isText ? await f.text().catch(() => undefined) : undefined;
        return { name: f.name, text };
      }),
    );
    setAttachments((p) => [...p, ...items]);
    toast.success(`${files.length} file(s) attached`);
  }

  const filtered = conversations.filter((c) => c.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="grid h-[calc(100vh-7.5rem)] grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
      {/* Conversation list */}
      <div className="hidden flex-col rounded-2xl glass p-3 lg:flex">
        <Button variant="hero" className="w-full" onClick={newChat}>
          <Plus className="h-4 w-4" /> New chat
        </Button>
        <div className="relative my-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…" className="pl-9" />
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {filtered.map((c) => (
            <div
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={cn(
                "group flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors",
                c.id === activeId ? "bg-aurora/20 border border-primary/30" : "hover:bg-white/5",
              )}
            >
              <Star
                className={cn("h-3.5 w-3.5 shrink-0 cursor-pointer", c.starred ? "fill-primary text-primary" : "text-muted-foreground")}
                onClick={(e) => {
                  e.stopPropagation();
                  const next = !c.starred;
                  update(c.id, (x) => ({ ...x, starred: next }));
                  if (userId) supabase.from("conversations").update({ starred: next }).eq("id", c.id).then(() => {});
                }}
              />
              <span className="min-w-0 flex-1 truncate">{c.title}</span>
              <button
                className="opacity-0 transition-opacity group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  const title = prompt("Rename conversation", c.title);
                  if (title) {
                    update(c.id, (x) => ({ ...x, title }));
                    if (userId) persistTitle(c.id, title);
                  }
                }}
                aria-label="Rename"
              >
                <Pencil className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
              </button>
              <button
                className="opacity-0 transition-opacity group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  setConversations((p) => p.filter((x) => x.id !== c.id));
                  if (c.id === activeId && conversations[0]) setActiveId(conversations.find((x) => x.id !== c.id)?.id ?? "");
                  if (userId) supabase.from("conversations").delete().eq("id", c.id).then(() => {});
                }}
                aria-label="Delete"
              >
                <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
              </button>

            </div>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div
        className={cn("relative flex flex-col rounded-2xl glass", dragOver && "ring-2 ring-primary")}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <div className="flex items-center justify-between border-b border-border/50 p-4">
          <div className="flex items-center gap-2 truncate">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-aurora">
              <Bot className="h-4 w-4 text-primary-foreground" />
            </span>
            <span className="truncate font-medium">{active?.title}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={downloadConversation}>
            <Download className="h-4 w-4" /> Export
          </Button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
          {active?.messages.length === 0 && !streaming && (
            <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
              <span className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-aurora glow animate-float">
                <Bot className="h-8 w-8 text-primary-foreground" />
              </span>
              <p className="font-display text-lg text-foreground">How can I help today?</p>
              <p className="mt-1 text-sm">Ask a question, upload a file, or use your voice.</p>
            </div>
          )}

          {active?.messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}
            >
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-semibold",
                  m.role === "assistant" ? "bg-aurora text-primary-foreground" : "bg-secondary",
                )}
              >
                {m.role === "assistant" ? <Bot className="h-4 w-4" /> : "You"}
              </span>
              <div className={cn("max-w-[80%] space-y-2", m.role === "user" && "text-right")}>
                <div
                  className={cn(
                    "inline-block rounded-2xl px-4 py-3 text-left text-sm",
                    m.role === "user" ? "bg-primary text-primary-foreground" : "glass",
                  )}
                >
                  <div className="prose prose-sm prose-invert max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5">
                    <ReactMarkdown>{m.content || "…"}</ReactMarkdown>
                  </div>
                </div>
                {m.role === "assistant" && !streaming && (
                  <div className="flex gap-1">
                    <ActionBtn icon={Copy} label="Copy" onClick={() => { navigator.clipboard.writeText(m.content); toast.success("Copied"); }} />
                    <ActionBtn icon={RefreshCw} label="Regenerate" onClick={regenerate} />
                    <ActionBtn icon={Share2} label="Share" onClick={() => toast.success("Share link copied")} />
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Composer */}
        <div className="border-t border-border/50 p-3 sm:p-4">
          <AnimatePresence>
            {attachments.length > 0 && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-2 flex flex-wrap gap-2">
                {attachments.map((a, i) => (
                  <span key={i} className="flex items-center gap-1 rounded-lg bg-secondary px-2 py-1 text-xs">
                    {a.name}
                    <button onClick={() => setAttachments((p) => p.filter((_, j) => j !== i))}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex items-end gap-2 rounded-xl glass p-2">
            <input ref={fileRef} type="file" multiple hidden onChange={(e) => addFiles(e.target.files)} />
            <Button variant="ghost" size="icon" onClick={() => fileRef.current?.click()} aria-label="Attach file">
              <Paperclip className="h-4.5 w-4.5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => toast("Listening… (demo)")} aria-label="Voice input">
              <Mic className="h-4.5 w-4.5" />
            </Button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder="Message Nova AI…  (drag & drop files anywhere)"
              className="max-h-32 flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
            />
            <Button variant="hero" size="icon" onClick={send} disabled={streaming || !input.trim()} aria-label="Send">
              <Send className="h-4.5 w-4.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionBtn({ icon: Icon, label, onClick }: { icon: typeof Copy; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
