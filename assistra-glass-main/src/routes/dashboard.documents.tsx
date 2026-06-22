import { createFileRoute } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, FileSpreadsheet, FileImage, File, Sparkles, MessageSquare, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { analyzeDocument } from "@/lib/ai.functions";
import { PageHeader, Panel } from "@/components/dashboard-ui";
import { GlassCard } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/documents")({
  head: () => ({ meta: [{ title: "Documents — Nova AI" }] }),
  component: DocumentsPage,
});

type Doc = {
  id: string;
  name: string;
  type: string;
  mimeType: string;
  size: string;
  rawSize: number;
  preview?: string;
  dataUrl?: string;
  text?: string;
  analysis: string;
  loading: boolean;
};

function iconFor(type: string) {
  if (type === "csv" || type === "xlsx") return FileSpreadsheet;
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(type)) return FileImage;
  if (["txt", "docx", "md", "pdf", "pptx"].includes(type)) return FileText;
  return File;
}

function humanSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const TEXT_EXT = ["txt", "md", "csv", "json", "log", "html", "xml", "yaml", "yml"];
const MULTIMODAL_EXT = ["pdf", "docx", "pptx"];

function fileToDataUrl(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(f);
  });
}

const COMMANDS: { label: string; mode: string }[] = [
  { label: "Executive summary", mode: "summary" },
  { label: "Beginner explanation", mode: "explain" },
  { label: "Detailed analysis", mode: "detailed" },
  { label: "Key concepts", mode: "keypoints" },
  { label: "Action items", mode: "actions" },
];

function DocumentsPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const analyzeFn = useServerFn(analyzeDocument);

  const selected = docs.find((d) => d.id === selectedId) ?? null;

  function updateDoc(id: string, patch: Partial<Doc>) {
    setDocs((p) => p.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  async function runAnalysis(doc: Doc, mode = "summary") {
    updateDoc(doc.id, { loading: true });
    try {
      const { text } = await analyzeFn({
        data: {
          filename: doc.name,
          mimeType: doc.mimeType,
          dataUrl: doc.dataUrl ?? "",
          text: doc.text ?? "",
          mode,
        },
      });
      updateDoc(doc.id, { analysis: text, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Analysis failed";
      updateDoc(doc.id, {
        analysis: `⚠️ ${message}`,
        loading: false,
      });
      toast.error(message);
    }
  }

  async function add(files: FileList | null) {
    if (!files || files.length === 0) return;
    const arr = Array.from(files);
    const built: Doc[] = await Promise.all(
      arr.map(async (f) => {
        const ext = (f.name.split(".").pop() ?? "file").toLowerCase();
        const id = `${Date.now()}-${f.name}`;
        let preview: string | undefined;
        let text: string | undefined;
        let dataUrl: string | undefined;
        if (TEXT_EXT.includes(ext) || f.type.startsWith("text/")) {
          try {
            text = await f.text();
            preview = text.slice(0, 4000);
          } catch {
            /* noop */
          }
        } else if (MULTIMODAL_EXT.includes(ext) || ext === "pdf") {
          try {
            dataUrl = await fileToDataUrl(f);
          } catch {
            /* noop */
          }
        }
        return {
          id,
          name: f.name,
          type: ext,
          mimeType: f.type,
          size: humanSize(f.size),
          rawSize: f.size,
          preview,
          text,
          dataUrl,
          analysis: "",
          loading: true,
        };
      }),
    );
    setDocs((p) => [...built, ...p]);
    setSelectedId(built[0].id);
    toast.success(`${arr.length} document(s) uploaded`);
    for (const d of built) {
      if (d.text || d.dataUrl) {
        runAnalysis(d, "summary");
      } else {
        updateDoc(d.id, {
          analysis: `This file type (${d.type.toUpperCase()}) cannot be inspected directly. Try a PDF, DOCX, TXT, CSV, or PPTX.`,
          loading: false,
        });
      }
    }
  }

  return (
    <div>
      <PageHeader title="Documents" subtitle="Upload PDF, DOCX, TXT, CSV, PPTX. Nova extracts insights with AI." />

      <div
        onClick={() => fileRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") fileRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        aria-label="Upload documents"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          add(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-10 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          dragOver && "border-primary bg-primary/5",
        )}
      >
        <input ref={fileRef} type="file" multiple hidden accept=".pdf,.docx,.txt,.csv,.pptx,.md,.json,.log,.html,.xml,.yaml,.yml" onChange={(e) => add(e.target.files)} />
        <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-aurora glow animate-float">
          <Upload className="h-6 w-6 text-primary-foreground" />
        </span>
        <p className="font-medium">Drag & drop files or click to upload</p>
        <p className="text-sm text-muted-foreground">PDF · DOCX · TXT · CSV · PPTX</p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Panel>
          <h2 className="mb-3 font-semibold">Your files</h2>
          {docs.length === 0 && (
            <p className="text-sm text-muted-foreground">No files yet. Upload one above.</p>
          )}
          <div className="space-y-2">
            {docs.map((d) => {
              const Icon = iconFor(d.type);
              return (
                <button
                  key={d.id}
                  onClick={() => setSelectedId(d.id)}
                  aria-pressed={selectedId === d.id}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    selectedId === d.id ? "bg-aurora/20 border border-primary/30" : "hover:bg-white/5",
                  )}
                >
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="min-w-0 flex-1 truncate">{d.name}</span>
                  {d.loading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : (
                    <span className="text-xs text-muted-foreground">{d.size}</span>
                  )}
                </button>
              );
            })}
          </div>
        </Panel>

        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div key={selected.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <GlassCard hover={false}>
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold truncate">{selected.name}</h2>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs uppercase">{selected.type}</span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {COMMANDS.map((c) => (
                    <Button
                      key={c.mode}
                      variant="glass"
                      size="sm"
                      disabled={selected.loading}
                      onClick={() => runAnalysis(selected, c.mode)}
                    >
                      {c.label}
                    </Button>
                  ))}
                </div>

                <div className="mt-4 rounded-xl bg-aurora/10 p-4">
                  <p className="flex items-center gap-2 text-sm font-medium text-primary">
                    <Sparkles className="h-4 w-4" /> AI analysis
                  </p>
                  {selected.loading ? (
                    <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> Analyzing…
                    </div>
                  ) : selected.analysis ? (
                    <div className="prose prose-sm prose-invert mt-2 max-w-none">
                      <ReactMarkdown>{selected.analysis}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">Run a command above to generate insights.</p>
                  )}
                </div>

                {selected.preview && (
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-medium">File preview</p>
                    <pre className="max-h-60 overflow-auto rounded-xl bg-black/30 p-3 text-xs text-muted-foreground whitespace-pre-wrap">
                      {selected.preview}
                    </pre>
                  </div>
                )}
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button
                    variant="hero"
                    size="sm"
                    disabled={selected.loading}
                    onClick={() => runAnalysis(selected, "summary")}
                  >
                    <Sparkles className="h-4 w-4" /> Regenerate
                  </Button>
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => toast("Open AI Chat to ask about this file.")}
                  >
                    <MessageSquare className="h-4 w-4" /> Ask about this file
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          ) : (
            <Panel className="flex min-h-[200px] items-center justify-center text-sm text-muted-foreground">
              Upload a file to see AI insights.
            </Panel>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
