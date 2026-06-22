import { createFileRoute } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Sparkles, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { analyzeImage } from "@/lib/ai.functions";
import { PageHeader, Panel } from "@/components/dashboard-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/images")({
  head: () => ({ meta: [{ title: "Image Analysis — Nova AI" }] }),
  component: ImagesPage,
});

const COMMANDS = [
  "Explain this image",
  "Describe this screenshot",
  "What is happening here?",
  "Analyze this chart",
  "Explain this workflow",
];

function fileToDataUrl(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(f);
  });
}

function ImagesPage() {
  const [preview, setPreview] = useState<string | null>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const analyzeFn = useServerFn(analyzeImage);

  async function run(promptText: string, sourceDataUrl?: string) {
    const src = sourceDataUrl ?? dataUrl;
    if (!src) return;
    setLoading(true);
    setAnalysis("");
    try {
      const { text } = await analyzeFn({ data: { dataUrl: src, prompt: promptText } });
      setAnalysis(text);
    } catch (err) {
      const m = err instanceof Error ? err.message : "Analysis failed";
      setAnalysis(`⚠️ ${m}`);
      toast.error(m);
    } finally {
      setLoading(false);
    }
  }

  async function handle(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setPreview(URL.createObjectURL(f));
    try {
      const url = await fileToDataUrl(f);
      setDataUrl(url);
      run("Explain this image", url);
    } catch {
      toast.error("Could not read image");
    }
  }

  return (
    <div>
      <PageHeader title="Image Analysis" subtitle="Upload screenshots, photos, charts, diagrams, or UI for AI-powered analysis." />

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handle(e.dataTransfer.files); }}
          className={cn(
            "flex min-h-[300px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border p-6 text-center transition-colors",
            dragOver && "border-primary bg-primary/5",
          )}
        >
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handle(e.target.files)} />
          {preview ? (
            <img src={preview} alt="Uploaded preview" className="max-h-[420px] rounded-xl object-contain" />
          ) : (
            <>
              <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-aurora glow animate-float">
                <Upload className="h-6 w-6 text-primary-foreground" />
              </span>
              <p className="font-medium">Drop an image or click to upload</p>
              <p className="text-sm text-muted-foreground">PNG · JPG · WEBP</p>
            </>
          )}
        </div>

        <AnimatePresence mode="wait">
          {preview ? (
            <motion.div key="result" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Panel className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {COMMANDS.map((c) => (
                    <Button key={c} variant="glass" size="sm" disabled={loading} onClick={() => run(c)}>
                      {c}
                    </Button>
                  ))}
                </div>
                <div className="rounded-xl bg-aurora/10 p-4">
                  <p className="flex items-center gap-2 text-sm font-medium text-primary">
                    <Sparkles className="h-4 w-4" /> AI analysis
                  </p>
                  {loading ? (
                    <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> Analyzing image…
                    </div>
                  ) : analysis ? (
                    <div className="prose prose-sm prose-invert mt-2 max-w-none">
                      <ReactMarkdown>{analysis}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">Choose a command above.</p>
                  )}
                </div>
              </Panel>
            </motion.div>
          ) : (
            <Panel className="flex min-h-[300px] items-center justify-center text-center text-sm text-muted-foreground">
              Analysis results will appear here.
            </Panel>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
