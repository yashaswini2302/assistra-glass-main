import { createFileRoute } from "@tanstack/react-router";
import { FileText, FileSpreadsheet, FileType, Download } from "lucide-react";
import { toast } from "sonner";
import { GlassCard } from "@/components/glass";
import { PageHeader, Panel } from "@/components/dashboard-ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard/reports")({
  head: () => ({ meta: [{ title: "Reports — Nova AI" }] }),
  component: ReportsPage,
});

const reports = [
  { name: "Weekly support summary", desc: "Volume, resolution times and CSAT for the past 7 days.", date: "Generated today" },
  { name: "Monthly performance", desc: "Full breakdown of team and AI performance.", date: "Generated Jun 1" },
  { name: "Customer satisfaction", desc: "Sentiment trends and satisfaction scoring.", date: "Generated May 28" },
  { name: "Document usage", desc: "Most referenced knowledge base documents.", date: "Generated May 20" },
];

const formats = [
  { label: "Export PDF", icon: FileText },
  { label: "Export Excel", icon: FileSpreadsheet },
  { label: "Export CSV", icon: FileType },
];

function ReportsPage() {
  return (
    <div>
      <PageHeader title="Reports" subtitle="Generate and export detailed support reports." />

      <Panel className="mb-6">
        <h2 className="mb-3 font-semibold">Quick export</h2>
        <div className="flex flex-wrap gap-2">
          {formats.map((f) => (
            <Button key={f.label} variant="glass" onClick={() => toast.success(`${f.label} ready`)}>
              <f.icon className="h-4 w-4" /> {f.label}
            </Button>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2">
        {reports.map((r, i) => (
          <GlassCard key={r.name} delay={i * 0.06}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold">{r.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{r.desc}</p>
                <p className="mt-2 text-xs text-muted-foreground">{r.date}</p>
              </div>
              <Button variant="hero" size="icon" onClick={() => toast.success("Downloaded")} aria-label="Download report">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
