import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search, Star, MessageSquare, Download, Bot } from "lucide-react";
import { useEffect, useState } from "react";
import { PageHeader, Panel } from "@/components/dashboard-ui";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard/history")({
  head: () => ({ meta: [{ title: "Conversation History — Nova AI" }] }),
  component: HistoryPage,
});

const folders = ["All", "Starred"];
const LS_KEY = "nova_chat_cache_v1";

type Msg = { role: "user" | "assistant"; text: string };
type Item = {
  id: string;
  title: string;
  starred: boolean;
  msgs: number;
  date: string;
  updatedAt: number;
  preview: Msg[];
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const day = 86400000;
  if (diffMs < day && now.getDate() === d.getDate()) return "Today";
  if (diffMs < 2 * day) return "Yesterday";
  const days = Math.floor(diffMs / day);
  if (days < 7) return `${days} days ago`;
  return d.toLocaleDateString();
}

function HistoryPage() {
  const navigate = useNavigate();
  const [folder, setFolder] = useState("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Item | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user?.id;
      if (!userId) {
        if (!cancelled) setLoading(false);
        return;
      }
      const { data: convs } = await supabase
        .from("conversations")
        .select("id, title, starred, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

      if (!convs) {
        if (!cancelled) setLoading(false);
        return;
      }

      const ids = convs.map((c) => c.id);
      const { data: msgs } = ids.length
        ? await supabase
            .from("messages")
            .select("conversation_id, role, content, created_at")
            .in("conversation_id", ids)
            .order("created_at", { ascending: true })
        : { data: [] as { conversation_id: string; role: string; content: string; created_at: string }[] };

      const byConv = new Map<string, { role: string; content: string }[]>();
      (msgs ?? []).forEach((m) => {
        const arr = byConv.get(m.conversation_id) ?? [];
        arr.push({ role: m.role, content: m.content });
        byConv.set(m.conversation_id, arr);
      });

      const result: Item[] = convs
        .map((c) => {
          const ms = byConv.get(c.id) ?? [];
          return {
            id: c.id,
            title: c.title || "New conversation",
            starred: !!c.starred,
            msgs: ms.length,
            date: formatDate(c.updated_at),
            updatedAt: new Date(c.updated_at).getTime(),
            preview: ms.slice(0, 8).map((m) => ({
              role: m.role === "user" ? "user" : "assistant",
              text: m.content,
            })) as Msg[],
          };
        })
        .filter((i) => i.msgs > 0);

      if (!cancelled) {
        setItems(result);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = items.filter((i) => {
    const inFolder = folder === "All" || (folder === "Starred" ? i.starred : true);
    return inFolder && i.title.toLowerCase().includes(q.toLowerCase());
  });

  const openConversation = (id: string) => {
    try {
      const cached = localStorage.getItem(LS_KEY);
      const parsed = cached ? JSON.parse(cached) : { conversations: [], activeId: "" };
      parsed.activeId = id;
      localStorage.setItem(LS_KEY, JSON.stringify(parsed));
    } catch {
      // ignore
    }
    navigate({ to: "/dashboard/chat" });
  };

  return (
    <div>
      <PageHeader
        title="Conversation History"
        subtitle="Search, organize and revisit every conversation."
        action={<Button variant="glass"><Download className="h-4 w-4" /> Export</Button>}
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations…" className="pl-9" aria-label="Search conversations" />
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by folder">
          {folders.map((f) => (
            <button
              key={f}
              onClick={() => setFolder(f)}
              role="tab"
              aria-selected={folder === f}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                folder === f ? "bg-aurora text-primary-foreground" : "glass text-muted-foreground hover:text-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Panel><p className="text-sm text-muted-foreground">Loading conversations…</p></Panel>
      ) : filtered.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">
            No conversations yet. Start chatting to build your history.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((i) => (
            <button
              key={i.id}
              onClick={() => setOpen(i)}
              className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
              aria-label={`Open conversation: ${i.title}`}
            >
              <Panel className="transition-transform hover:-translate-y-1 cursor-pointer">
                <div className="flex items-start justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-aurora">
                    <MessageSquare className="h-5 w-5 text-primary-foreground" />
                  </span>
                  <Star className={cn("h-4 w-4", i.starred ? "fill-primary text-primary" : "text-muted-foreground")} />
                </div>
                <h3 className="mt-3 truncate font-medium">{i.title}</h3>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{i.msgs} messages</span>
                  <span>· {i.date}</span>
                </div>
              </Panel>
            </button>
          ))}
        </div>
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-2xl glass border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-aurora">
                <Bot className="h-4 w-4 text-primary-foreground" />
              </span>
              {open?.title}
            </DialogTitle>
            <DialogDescription>
              {open?.msgs} messages · {open?.date}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
            {open?.preview.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" && "justify-end")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
                    m.role === "user" ? "bg-primary text-primary-foreground" : "glass",
                  )}
                >
                  <span className="mb-1 block text-[10px] uppercase opacity-70">{m.role}</span>
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="glass" size="sm" onClick={() => setOpen(null)}>Close</Button>
            <Button variant="hero" size="sm" onClick={() => open && openConversation(open.id)}>
              <MessageSquare className="h-4 w-4" /> Continue chat
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
